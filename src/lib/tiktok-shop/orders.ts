import { createHash } from 'node:crypto';
import { prisma } from '@/lib/db/prisma';
import { callTikTokShopApi } from '@/lib/tiktok-shop/api';

type RecordValue = Record<string, unknown>;

function record(value: unknown): RecordValue {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as RecordValue)
    : {};
}

function stringValue(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (typeof value === 'number' || typeof value === 'bigint')
    return String(value);
  return undefined;
}

function firstString(value: RecordValue, keys: string[]) {
  for (const key of keys) {
    const result = stringValue(value[key]);
    if (result) return result;
  }
  return undefined;
}

function numberValue(value: unknown, fallback = 0) {
  const result = Number(value);
  return Number.isFinite(result) ? result : fallback;
}

function dateValue(value: unknown): Date | undefined {
  const number = Number(value);
  if (Number.isFinite(number) && number > 0) {
    return new Date(number < 10_000_000_000 ? number * 1000 : number);
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return undefined;
}

function hash(value: unknown) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

function money(value: unknown): { amount?: string; currency?: string } {
  const item = record(value);
  return {
    amount: firstString(item, ['amount', 'value', 'price', 'total_amount']),
    currency: firstString(item, ['currency', 'currency_code']),
  };
}

function listFrom(data: RecordValue, keys: string[]) {
  for (const key of keys) {
    if (Array.isArray(data[key])) return data[key].map(record);
  }
  return [];
}

export type NormalizedOrder = {
  providerOrderId: string;
  providerStatus: string;
  providerPaymentStatus?: string;
  currency?: string;
  totalAmount?: string;
  providerCreatedAt?: Date;
  providerUpdatedAt?: Date;
  lineItems: Array<{
    providerLineItemId: string;
    providerProductId?: string;
    providerSkuId?: string;
    quantity: number;
    currency?: string;
    lineAmount?: string;
    sourcePayloadHash: string;
  }>;
  sourcePayloadHash: string;
};

export function normalizeOrder(value: unknown): NormalizedOrder | undefined {
  const input = record(value);
  const providerOrderId = firstString(input, ['order_id', 'orderId', 'id']);
  if (!providerOrderId) return undefined;
  const total = money(
    input.payment || input.order_amount || input.total_amount,
  );
  const lines = listFrom(input, ['line_items', 'order_line_items', 'items']);

  return {
    providerOrderId,
    providerStatus: firstString(input, ['order_status', 'status']) || 'UNKNOWN',
    providerPaymentStatus: firstString(input, ['payment_status']),
    currency:
      total.currency || firstString(input, ['currency', 'currency_code']),
    totalAmount: total.amount,
    providerCreatedAt: dateValue(input.create_time || input.created_at),
    providerUpdatedAt: dateValue(input.update_time || input.updated_at),
    lineItems: lines.flatMap((line) => {
      const providerLineItemId = firstString(line, [
        'order_line_item_id',
        'line_item_id',
        'id',
      ]);
      if (!providerLineItemId) return [];
      const lineMoney = money(line.price || line.amount || line.line_amount);
      return [
        {
          providerLineItemId,
          providerProductId: firstString(line, ['product_id']),
          providerSkuId: firstString(line, ['sku_id', 'seller_sku_id']),
          quantity: Math.max(1, Math.trunc(numberValue(line.quantity, 1))),
          currency: lineMoney.currency,
          lineAmount: lineMoney.amount,
          sourcePayloadHash: hash(line),
        },
      ];
    }),
    sourcePayloadHash: hash(input),
  };
}

function unwrapOrder(value: unknown) {
  const input = record(value);
  return input.order || input.order_info || input.data || value;
}

export async function upsertOrder(
  organizationId: string,
  shopConnectionId: string,
  rawOrder: unknown,
  options?: {
    eventIdempotencyKey?: string;
    providerEventId?: string;
    eventAt?: Date;
    payloadHash?: string;
  },
) {
  const order = normalizeOrder(unwrapOrder(rawOrder));
  if (!order)
    throw new Error('TikTok Shop webhook/order payload has no order ID.');

  return prisma.$transaction(async (tx) => {
    const connection = await tx.shopConnection.findFirst({
      where: { id: shopConnectionId, organizationId },
      select: { id: true },
    });
    if (!connection) throw new Error('TikTok Shop connection was not found.');

    const existing = await tx.order.findUnique({
      where: {
        shopConnectionId_providerOrderId: {
          shopConnectionId,
          providerOrderId: order.providerOrderId,
        },
      },
      select: { id: true, providerUpdatedAt: true, lastStatusEventAt: true },
    });
    const incomingAt = order.providerUpdatedAt || options?.eventAt;
    const isNewer =
      !existing?.providerUpdatedAt ||
      !incomingAt ||
      incomingAt >= existing.providerUpdatedAt;
    const shouldApplyStatus =
      isNewer &&
      (!existing?.lastStatusEventAt ||
        !options?.eventAt ||
        options.eventAt >= existing.lastStatusEventAt);

    const saved = await tx.order.upsert({
      where: {
        shopConnectionId_providerOrderId: {
          shopConnectionId,
          providerOrderId: order.providerOrderId,
        },
      },
      create: {
        shopConnectionId,
        providerOrderId: order.providerOrderId,
        providerStatus: order.providerStatus,
        providerPaymentStatus: order.providerPaymentStatus,
        currency: order.currency,
        totalAmount: order.totalAmount,
        providerCreatedAt: order.providerCreatedAt,
        providerUpdatedAt: order.providerUpdatedAt,
        sourcePayloadHash: order.sourcePayloadHash,
        lastStatusEventAt: options?.eventAt || order.providerUpdatedAt,
        lastWebhookAt: options?.eventIdempotencyKey ? new Date() : undefined,
        lastSyncedAt: new Date(),
      },
      update: {
        ...(isNewer
          ? {
              providerPaymentStatus: order.providerPaymentStatus,
              currency: order.currency,
              totalAmount: order.totalAmount,
              providerCreatedAt: order.providerCreatedAt,
              providerUpdatedAt: order.providerUpdatedAt,
              sourcePayloadHash: order.sourcePayloadHash,
            }
          : {}),
        ...(shouldApplyStatus
          ? {
              providerStatus: order.providerStatus,
              lastStatusEventAt: options?.eventAt || order.providerUpdatedAt,
            }
          : {}),
        ...(options?.eventIdempotencyKey ? { lastWebhookAt: new Date() } : {}),
        lastSyncedAt: new Date(),
      },
      select: { id: true, providerUpdatedAt: true },
    });

    for (const line of order.lineItems) {
      const product = line.providerProductId
        ? await tx.product.findUnique({
            where: {
              shopConnectionId_providerProductId: {
                shopConnectionId,
                providerProductId: line.providerProductId,
              },
            },
            select: { id: true },
          })
        : null;
      await tx.orderLineItem.upsert({
        where: {
          orderId_providerLineItemId: {
            orderId: saved.id,
            providerLineItemId: line.providerLineItemId,
          },
        },
        create: {
          orderId: saved.id,
          productId: product?.id,
          providerProductId: line.providerProductId,
          providerSkuId: line.providerSkuId,
          providerLineItemId: line.providerLineItemId,
          quantity: line.quantity,
          currency: line.currency,
          lineAmount: line.lineAmount,
          sourcePayloadHash: line.sourcePayloadHash,
        },
        update: {
          productId: product?.id,
          providerProductId: line.providerProductId,
          providerSkuId: line.providerSkuId,
          quantity: line.quantity,
          currency: line.currency,
          lineAmount: line.lineAmount,
          sourcePayloadHash: line.sourcePayloadHash,
        },
      });
    }

    if (options?.eventIdempotencyKey) {
      await tx.orderStatusEvent.create({
        data: {
          shopConnectionId,
          orderId: saved.id,
          idempotencyKey: options.eventIdempotencyKey,
          providerEventId: options.providerEventId,
          providerStatus: order.providerStatus,
          eventAt: options.eventAt,
          payloadHash: options.payloadHash || order.sourcePayloadHash,
          accepted: shouldApplyStatus,
          ignoredReason: shouldApplyStatus ? undefined : 'OUT_OF_ORDER',
        },
      });
    }
    return {
      orderId: saved.id,
      providerOrderId: order.providerOrderId,
      statusApplied: shouldApplyStatus,
    };
  });
}

export async function syncOrders(
  organizationId: string,
  shopConnectionId: string,
  windowStart: Date,
  windowEnd: Date,
) {
  const job = await prisma.syncJob.create({
    data: {
      organizationId,
      shopConnectionId,
      type: 'ORDER',
      status: 'RUNNING',
      startedAt: new Date(),
      windowStart,
      windowEnd,
    },
  });
  let pageToken: string | undefined;
  let count = 0;
  try {
    do {
      const data = await callTikTokShopApi<RecordValue>({
        organizationId,
        shopConnectionId,
        path: '/order/202309/orders/search',
        method: 'POST',
        query: {
          page_size: '100',
          sort_field: 'UPDATE_TIME',
          sort_order: 'ASC',
          ...(pageToken ? { page_token: pageToken } : {}),
        },
        body: {
          page_size: 100,
          update_time_ge: Math.floor(windowStart.getTime() / 1000),
          update_time_lt: Math.floor(windowEnd.getTime() / 1000),
          ...(pageToken ? { page_token: pageToken } : {}),
        },
      });
      const orders = listFrom(data, ['orders', 'order_list']);
      for (const item of orders) {
        if (normalizeOrder(item)) {
          await upsertOrder(organizationId, shopConnectionId, item);
          count += 1;
        }
      }
      pageToken = firstString(data, ['next_page_token', 'page_token']);
    } while (pageToken);
    await prisma.syncJob.update({
      where: { id: job.id },
      data: { status: 'SUCCEEDED', completedAt: new Date(), cursor: pageToken },
    });
    return { jobId: job.id, orderCount: count };
  } catch (error) {
    await prisma.syncJob.update({
      where: { id: job.id },
      data: {
        status: 'FAILED',
        completedAt: new Date(),
        errorCode: 'ORDER_SYNC_FAILED',
        errorMessage:
          error instanceof Error
            ? error.message.slice(0, 500)
            : 'Order synchronization failed.',
      },
    });
    throw error;
  }
}
