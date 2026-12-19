import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth-server';
import { prisma } from '@/lib/db/prisma';
import { retentionCutoffs, retentionPolicy } from '@/lib/retention/policy';

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const organizationId = new URL(request.url).searchParams.get(
    'organizationId',
  );
  if (!organizationId)
    return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 });
  const membership = await prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: { organizationId, userId: session.user.id },
    },
    select: { status: true },
  });
  if (membership?.status !== 'ACTIVE')
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  const now = new Date();
  const staleSince = new Date(now.getTime() - 30 * 60 * 1000);
  const lastDay = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const [shops, failedJobs24h, failedWebhooks24h, staleJobs] =
    await Promise.all([
      prisma.shopConnection.findMany({
        where: { organizationId },
        select: {
          id: true,
          displayName: true,
          status: true,
          tokenExpiresAt: true,
          refreshTokenExpiresAt: true,
          lastSyncErrorCode: true,
          lastSyncErrorMessage: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.syncJob.count({
        where: {
          organizationId,
          status: 'FAILED',
          createdAt: { gte: lastDay },
        },
      }),
      prisma.webhookEvent.count({
        where: {
          shopConnection: { organizationId },
          status: 'FAILED',
          receivedAt: { gte: lastDay },
        },
      }),
      prisma.syncJob.count({
        where: {
          organizationId,
          status: 'RUNNING',
          startedAt: { lt: staleSince },
        },
      }),
    ]);
  const tokenHealth = shops.map((shop) => ({
    id: shop.id,
    displayName: shop.displayName,
    status: shop.status,
    accessTokenExpiresAt: shop.tokenExpiresAt,
    refreshTokenExpiresAt: shop.refreshTokenExpiresAt,
    needsReauthorization:
      shop.status === 'REAUTH_REQUIRED' ||
      Boolean(
        shop.tokenExpiresAt &&
        shop.tokenExpiresAt <= now &&
        (!shop.refreshTokenExpiresAt || shop.refreshTokenExpiresAt <= now),
      ),
    lastSyncErrorCode: shop.lastSyncErrorCode,
    lastSyncErrorMessage: shop.lastSyncErrorMessage,
  }));
  const alerts = [
    ...(failedJobs24h
      ? [
          {
            code: 'FAILED_SYNC_JOBS',
            severity: 'WARNING',
            count: failedJobs24h,
          },
        ]
      : []),
    ...(failedWebhooks24h
      ? [
          {
            code: 'FAILED_WEBHOOKS',
            severity: 'WARNING',
            count: failedWebhooks24h,
          },
        ]
      : []),
    ...(staleJobs
      ? [{ code: 'STALE_RUNNING_JOBS', severity: 'CRITICAL', count: staleJobs }]
      : []),
    ...(tokenHealth.filter((shop) => shop.needsReauthorization).length
      ? [
          {
            code: 'SHOP_REAUTH_REQUIRED',
            severity: 'CRITICAL',
            count: tokenHealth.filter((shop) => shop.needsReauthorization)
              .length,
          },
        ]
      : []),
  ];
  return NextResponse.json({
    generatedAt: now,
    healthy: alerts.length === 0,
    alerts,
    metrics: { failedJobs24h, failedWebhooks24h, staleJobs },
    tokenHealth,
    retention: { policy: retentionPolicy, cutoffs: retentionCutoffs(now) },
  });
}
