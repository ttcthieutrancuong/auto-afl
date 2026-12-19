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

function firstValue(value: RecordValue, keys: string[]): unknown {
  for (const key of keys)
    if (value[key] !== undefined && value[key] !== null) return value[key];
  return undefined;
}

function firstRecord(value: RecordValue, keys: string[]) {
  return record(firstValue(value, keys));
}

function nullableString(value: unknown) {
  const result = stringValue(value);
  return result === undefined ? null : result;
}

function nullableInt(value: unknown) {
  if (value === undefined || value === null || value === '') return null;
  const result = Number(value);
  return Number.isFinite(result) ? Math.trunc(result) : null;
}

function payloadHash(value: unknown) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

function parseAmount(value: unknown) {
  const money = record(value);
  return nullableString(firstValue(money, ['amount', 'value']));
}

function parseCurrency(value: unknown) {
  const money = record(value);
  return nullableString(firstValue(money, ['currency', 'currency_code']));
}

function dateFromApi(value: unknown, fallback: string) {
  const date = stringValue(value) || fallback;
  return new Date(`${date}T00:00:00.000Z`);
}

function intervalEnd(interval: RecordValue, fallback: string) {
  return stringValue(interval.end_date) || fallback;
}

function intervalStart(interval: RecordValue, fallback: string) {
  return stringValue(interval.start_date) || fallback;
}

function findMetric(...values: unknown[]) {
  for (const value of values)
    if (value !== undefined && value !== null) return value;
  return undefined;
}

function extractMetrics(interval: RecordValue) {
  const sales = firstRecord(interval, ['sales']);
  const overall = firstRecord(sales, ['overall']);
  const traffic = firstRecord(interval, ['traffic', 'engagement']);
  const gmv = firstValue(overall, ['gmv', 'video_gmv']);
  return {
    currency: parseCurrency(gmv),
    directVideoGmv: parseAmount(firstValue(overall, ['video_gmv', 'gmv'])),
    videoAttributedGmv: parseAmount(
      firstValue(overall, ['video_attributed_gmv', 'attributed_gmv']),
    ),
    indirectVideoGmv: parseAmount(
      firstValue(overall, ['video_indirect_gmv', 'indirect_gmv']),
    ),
    attributedSkuOrders: nullableInt(
      firstValue(overall, [
        'video_attributed_sku_orders',
        'attributed_sku_orders',
        'sku_orders',
      ]),
    ),
    videoViews: nullableInt(
      findMetric(traffic.video_views, traffic.views, overall.video_views),
    ),
    productClicks: nullableInt(
      findMetric(
        traffic.product_clicks,
        traffic.clicks,
        overall.product_clicks,
      ),
    ),
    productImpressions: nullableInt(
      findMetric(
        traffic.product_impressions,
        traffic.impressions,
        overall.product_impressions,
      ),
    ),
    conversionRate: nullableString(
      firstValue(overall, [
        'click_to_sku_order_conversion_rate',
        'conversion_rate',
        'ctr',
      ]),
    ),
  };
}

function list(value: unknown, key: string) {
  const items = record(value)[key];
  return Array.isArray(items) ? items.map(record) : [];
}

export type AnalyticsSyncResult = {
  jobId: string;
  requestedVideos: number;
  snapshotsWritten: number;
  videoErrors: Array<{ videoId?: string; code?: string; message?: string }>;
};

export async function syncVideoAnalytics(input: {
  organizationId: string;
  shopConnectionId: string;
  startDate: string;
  endDate: string;
  videoIds?: string[];
}): Promise<AnalyticsSyncResult> {
  const job = await prisma.syncJob.create({
    data: {
      organizationId: input.organizationId,
      shopConnectionId: input.shopConnectionId,
      type: 'ATTRIBUTION',
      status: 'RUNNING',
      startedAt: new Date(),
      windowStart: dateFromApi(input.startDate, input.startDate),
      windowEnd: dateFromApi(input.endDate, input.endDate),
    },
  });
  let requestedVideos = 0;
  let snapshotsWritten = 0;
  const videoErrors: AnalyticsSyncResult['videoErrors'] = [];
  try {
    const refs = await prisma.tikTokVideoReference.findMany({
      where: {
        videoAsset: { organizationId: input.organizationId },
        ...(input.videoIds?.length
          ? { providerVideoId: { in: input.videoIds } }
          : {}),
      },
      select: { id: true, providerVideoId: true, creatorId: true },
      orderBy: { providerVideoId: 'asc' },
    });
    const batches: (typeof refs)[] = [];
    for (let index = 0; index < refs.length; index += 500)
      batches.push(refs.slice(index, index + 500));
    requestedVideos = refs.length;

    for (const batch of batches) {
      const data = await callTikTokShopApi<RecordValue>({
        organizationId: input.organizationId,
        shopConnectionId: input.shopConnectionId,
        path: '/analytics/202609/shop_videos/batch_performance',
        query: {
          video_ids: batch.map((ref) => ref.providerVideoId).join(','),
          start_date_ge: input.startDate,
          end_date_lt: input.endDate,
          granularity: '1D',
          currency: 'LOCAL',
        },
      });
      const videos = list(data, 'videos');
      const refsById = new Map(batch.map((ref) => [ref.providerVideoId, ref]));
      for (const video of videos) {
        const providerVideoId = stringValue(
          video.video_id || record(video.video).id,
        );
        const reference = providerVideoId
          ? refsById.get(providerVideoId)
          : undefined;
        const error = record(video.error);
        if (error.code || error.message) {
          videoErrors.push({
            videoId: providerVideoId,
            code: nullableString(error.code) || undefined,
            message: nullableString(error.message) || undefined,
          });
          continue;
        }
        if (!reference) continue;
        const performance = record(video.performance);
        const intervals = list(performance, 'intervals');
        for (const interval of intervals) {
          const startDate = intervalStart(interval, input.startDate);
          const endDate = intervalEnd(interval, input.endDate);
          const metrics = extractMetrics(interval);
          const snapshotKey = {
            shopConnectionId: input.shopConnectionId,
            tiktokVideoReferenceId: reference.id,
            productId: null,
            intervalStart: dateFromApi(startDate, input.startDate),
            intervalEnd: dateFromApi(endDate, input.endDate),
            providerApiVersion: '202609',
            snapshotType: 'VIDEO_PERFORMANCE_DETAILS',
          };
          const existingSnapshot = await prisma.attributionSnapshot.findFirst({
            where: snapshotKey,
            select: { id: true },
          });
          const snapshotData = {
            shopConnectionId: input.shopConnectionId,
            tiktokVideoReferenceId: reference.id,
            creatorId: reference.creatorId,
            intervalStart: dateFromApi(startDate, input.startDate),
            intervalEnd: dateFromApi(endDate, input.endDate),
            providerApiVersion: '202609',
            snapshotType: 'VIDEO_PERFORMANCE_DETAILS',
            ...metrics,
            sourcePayloadHash: payloadHash({ providerVideoId, interval }),
            sourceSyncedAt: new Date(),
          };
          if (existingSnapshot) {
            await prisma.attributionSnapshot.update({
              where: { id: existingSnapshot.id },
              data: snapshotData,
            });
          } else {
            await prisma.attributionSnapshot.create({ data: snapshotData });
          }
          snapshotsWritten += 1;
        }
      }
    }
    await prisma.syncJob.update({
      where: { id: job.id },
      data: { status: 'SUCCEEDED', completedAt: new Date() },
    });
    return { jobId: job.id, requestedVideos, snapshotsWritten, videoErrors };
  } catch (error) {
    await prisma.syncJob.update({
      where: { id: job.id },
      data: {
        status: 'FAILED',
        completedAt: new Date(),
        errorCode: 'ANALYTICS_SYNC_FAILED',
        errorMessage:
          error instanceof Error
            ? error.message.slice(0, 500)
            : 'Analytics synchronization failed.',
      },
    });
    throw error;
  }
}
