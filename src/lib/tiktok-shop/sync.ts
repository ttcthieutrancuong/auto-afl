import { createHash } from 'node:crypto';
import { prisma } from '@/lib/db/prisma';
import { callTikTokShopApi } from '@/lib/tiktok-shop/api';

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as UnknownRecord)
    : {};
}

function asString(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim()) return value;
  if (typeof value === 'number' || typeof value === 'bigint')
    return String(value);
  return undefined;
}

function asNumber(value: unknown): number | undefined {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function providerDate(value: unknown): Date | undefined {
  const timestamp = asNumber(value);
  if (!timestamp || timestamp <= 0) return undefined;
  return new Date(timestamp < 10_000_000_000 ? timestamp * 1000 : timestamp);
}

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as UnknownRecord)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, nested]) => [key, stableValue(nested)]),
    );
  }
  return value;
}

function payloadHash(value: unknown): string {
  return createHash('sha256')
    .update(JSON.stringify(stableValue(value)))
    .digest('hex');
}

function firstString(record: UnknownRecord, keys: string[]) {
  for (const key of keys) {
    const value = asString(record[key]);
    if (value) return value;
  }
  return undefined;
}

function parseMoney(value: unknown) {
  const record = asRecord(value);
  const amount = firstString(record, ['amount', 'value', 'price']);
  const currency = firstString(record, ['currency', 'currency_code']);
  return { amount, currency };
}

function parseSkuList(product: UnknownRecord): UnknownRecord[] {
  const value = product.skus || product.sku_list;
  return Array.isArray(value) ? value.map(asRecord) : [];
}

function parseProductList(data: unknown): UnknownRecord[] {
  const record = asRecord(data);
  const products = record.products || record.product_list;
  return Array.isArray(products) ? products.map(asRecord) : [];
}

export type SyncSummary = {
  jobId: string;
  shopCount: number;
  productCount: number;
  skuCount: number;
};

async function createJob(
  organizationId: string,
  shopConnectionId: string | undefined,
  type: 'SHOP' | 'PRODUCT',
) {
  return prisma.syncJob.create({
    data: {
      organizationId,
      shopConnectionId,
      type,
      status: 'RUNNING',
      startedAt: new Date(),
    },
  });
}

async function completeJob(
  jobId: string,
  data: { cursor?: string; providerRequestId?: string },
) {
  await prisma.syncJob.update({
    where: { id: jobId },
    data: {
      ...data,
      status: 'SUCCEEDED',
      completedAt: new Date(),
      errorCode: null,
      errorMessage: null,
    },
  });
}

async function failJob(jobId: string, error: unknown) {
  const message =
    error instanceof Error
      ? error.message
      : 'TikTok Shop synchronization failed.';
  await prisma.syncJob.update({
    where: { id: jobId },
    data: {
      status: 'FAILED',
      completedAt: new Date(),
      errorCode: 'SYNC_FAILED',
      errorMessage: message.slice(0, 500),
    },
  });
}

export async function syncShop(
  organizationId: string,
  shopConnectionId: string,
): Promise<SyncSummary> {
  const job = await createJob(organizationId, shopConnectionId, 'SHOP');
  try {
    const data = await callTikTokShopApi<UnknownRecord>({
      organizationId,
      shopConnectionId,
      path: '/authorization/202309/shops',
    });
    const shops = Array.isArray(data.shops) ? data.shops.map(asRecord) : [];
    const connection = await prisma.shopConnection.findFirst({
      where: { id: shopConnectionId, organizationId },
    });
    const current = shops.find(
      (shop) =>
        firstString(shop, ['shop_id', 'id']) === connection?.providerShopId,
    );
    if (!connection || !current)
      throw new Error(
        'Connected TikTok Shop was not returned by the provider.',
      );

    await prisma.shopConnection.update({
      where: { id: connection.id },
      data: {
        displayName:
          firstString(current, ['shop_name', 'name']) || connection.displayName,
        marketCode:
          firstString(current, ['region', 'market']) || connection.marketCode,
        sourcePayloadHash: payloadHash(current),
        lastSyncedAt: new Date(),
        lastSyncErrorCode: null,
        lastSyncErrorMessage: null,
        status: 'ACTIVE',
      },
    });
    await completeJob(job.id, {});
    return { jobId: job.id, shopCount: 1, productCount: 0, skuCount: 0 };
  } catch (error) {
    await failJob(job.id, error);
    await prisma.shopConnection.updateMany({
      where: { id: shopConnectionId, organizationId },
      data: {
        lastSyncErrorCode: 'SYNC_FAILED',
        lastSyncErrorMessage:
          error instanceof Error ? error.message.slice(0, 500) : 'Sync failed.',
      },
    });
    throw error;
  }
}

export async function syncProducts(
  organizationId: string,
  shopConnectionId: string,
): Promise<SyncSummary> {
  const job = await createJob(organizationId, shopConnectionId, 'PRODUCT');
  let productCount = 0;
  let skuCount = 0;
  let pageToken: string | undefined;
  try {
    do {
      const data = await callTikTokShopApi<UnknownRecord>({
        organizationId,
        shopConnectionId,
        path: '/product/202309/products/search',
        method: 'POST',
        query: {
          page_size: '100',
          ...(pageToken ? { page_token: pageToken } : {}),
        },
        body: {
          page_size: 100,
          ...(pageToken ? { page_token: pageToken } : {}),
        },
      });
      const products = parseProductList(data);
      const now = new Date();
      for (const rawProduct of products) {
        const providerProductId = firstString(rawProduct, ['product_id', 'id']);
        if (!providerProductId) continue;
        const price = parseMoney(rawProduct.price || rawProduct.min_price);
        const product = await prisma.product.upsert({
          where: {
            shopConnectionId_providerProductId: {
              shopConnectionId,
              providerProductId,
            },
          },
          create: {
            shopConnectionId,
            providerProductId,
            title:
              firstString(rawProduct, ['title', 'product_name', 'name']) ||
              providerProductId,
            listingStatus: firstString(rawProduct, [
              'status',
              'product_status',
            ]),
            productUrl: firstString(rawProduct, ['detail_url', 'product_url']),
            currency: price.currency,
            providerUpdatedAt: providerDate(
              rawProduct.update_time || rawProduct.updated_at,
            ),
            sourcePayloadHash: payloadHash(rawProduct),
            lastSyncedAt: now,
          },
          update: {
            title: firstString(rawProduct, ['title', 'product_name', 'name']),
            listingStatus: firstString(rawProduct, [
              'status',
              'product_status',
            ]),
            productUrl: firstString(rawProduct, ['detail_url', 'product_url']),
            currency: price.currency,
            providerUpdatedAt: providerDate(
              rawProduct.update_time || rawProduct.updated_at,
            ),
            sourcePayloadHash: payloadHash(rawProduct),
            lastSyncedAt: now,
          },
          select: { id: true },
        });
        productCount += 1;
        for (const rawSku of parseSkuList(rawProduct)) {
          const providerSkuId = firstString(rawSku, ['sku_id', 'id']);
          if (!providerSkuId) continue;
          const skuPrice = parseMoney(rawSku.price || rawSku.sale_price);
          const inventory = asRecord(rawSku.inventory || rawSku.stock);
          const quantity = asNumber(
            inventory.quantity ?? rawSku.quantity ?? rawSku.available_quantity,
          );
          await prisma.productSku.upsert({
            where: {
              productId_providerSkuId: { productId: product.id, providerSkuId },
            },
            create: {
              productId: product.id,
              providerSkuId,
              sellerSku: firstString(rawSku, ['seller_sku', 'sellerSku']),
              title: firstString(rawSku, ['sku_name', 'name', 'title']),
              currency: skuPrice.currency || price.currency,
              price: skuPrice.amount,
              inventoryQuantity:
                quantity === undefined
                  ? undefined
                  : BigInt(Math.trunc(quantity)),
              providerUpdatedAt: providerDate(
                rawSku.update_time || rawSku.updated_at,
              ),
              sourcePayloadHash: payloadHash(rawSku),
              lastSyncedAt: now,
            },
            update: {
              sellerSku: firstString(rawSku, ['seller_sku', 'sellerSku']),
              title: firstString(rawSku, ['sku_name', 'name', 'title']),
              currency: skuPrice.currency || price.currency,
              price: skuPrice.amount,
              inventoryQuantity:
                quantity === undefined
                  ? undefined
                  : BigInt(Math.trunc(quantity)),
              providerUpdatedAt: providerDate(
                rawSku.update_time || rawSku.updated_at,
              ),
              sourcePayloadHash: payloadHash(rawSku),
              lastSyncedAt: now,
            },
          });
          skuCount += 1;
        }
      }
      const pagination = asRecord(data);
      pageToken =
        firstString(pagination, ['next_page_token', 'nextPageToken']) ||
        undefined;
    } while (pageToken);
    await prisma.shopConnection.update({
      where: { id: shopConnectionId },
      data: {
        lastSyncedAt: new Date(),
        lastSyncErrorCode: null,
        lastSyncErrorMessage: null,
      },
    });
    await completeJob(job.id, { cursor: pageToken });
    return { jobId: job.id, shopCount: 0, productCount, skuCount };
  } catch (error) {
    await failJob(job.id, error);
    await prisma.shopConnection.updateMany({
      where: { id: shopConnectionId, organizationId },
      data: {
        lastSyncErrorCode: 'SYNC_FAILED',
        lastSyncErrorMessage:
          error instanceof Error ? error.message.slice(0, 500) : 'Sync failed.',
      },
    });
    throw error;
  }
}
