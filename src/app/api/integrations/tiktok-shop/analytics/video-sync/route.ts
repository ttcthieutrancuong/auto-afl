import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth-server';
import { hasShopConnectionPermission } from '@/lib/tiktok-shop/access';
import { prisma } from '@/lib/db/prisma';
import { syncVideoAnalytics } from '@/lib/tiktok-shop/analytics';

const schema = z.object({
  organizationId: z.string().min(1),
  shopConnectionId: z.string().min(1),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  videoIds: z.array(z.string().min(1)).max(500).optional(),
});

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 });
  if (parsed.data.startDate >= parsed.data.endDate)
    return NextResponse.json({ error: 'INVALID_DATE_RANGE' }, { status: 400 });
  const start = new Date(`${parsed.data.startDate}T00:00:00.000Z`);
  const end = new Date(`${parsed.data.endDate}T00:00:00.000Z`);
  if (end.getTime() - start.getTime() > 60 * 24 * 60 * 60 * 1000) {
    return NextResponse.json(
      { error: 'DATE_RANGE_EXCEEDS_60_DAYS' },
      { status: 400 },
    );
  }
  if (
    !(await hasShopConnectionPermission(
      session.user.id,
      parsed.data.organizationId,
    ))
  ) {
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  }
  const shop = await prisma.shopConnection.findFirst({
    where: {
      id: parsed.data.shopConnectionId,
      organizationId: parsed.data.organizationId,
    },
    select: { id: true },
  });
  if (!shop)
    return NextResponse.json({ error: 'SHOP_NOT_FOUND' }, { status: 404 });
  try {
    return NextResponse.json(await syncVideoAnalytics(parsed.data));
  } catch (error) {
    return NextResponse.json(
      {
        error: 'ANALYTICS_SYNC_FAILED',
        message:
          error instanceof Error
            ? error.message
            : 'Analytics synchronization failed.',
      },
      { status: 502 },
    );
  }
}

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const url = new URL(request.url);
  const organizationId = url.searchParams.get('organizationId');
  if (!organizationId)
    return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 });
  if (!(await hasShopConnectionPermission(session.user.id, organizationId)))
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  const snapshots = await prisma.attributionSnapshot.findMany({
    where: {
      shopConnection: { organizationId },
      snapshotType: 'VIDEO_PERFORMANCE_DETAILS',
    },
    select: {
      id: true,
      shopConnectionId: true,
      tiktokVideoReferenceId: true,
      creatorId: true,
      intervalStart: true,
      intervalEnd: true,
      providerApiVersion: true,
      snapshotType: true,
      currency: true,
      directVideoGmv: true,
      videoAttributedGmv: true,
      indirectVideoGmv: true,
      attributedSkuOrders: true,
      videoViews: true,
      productClicks: true,
      productImpressions: true,
      conversionRate: true,
      sourceSyncedAt: true,
    },
    orderBy: { intervalStart: 'desc' },
    take: 200,
  });
  return NextResponse.json({ snapshots });
}
