import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth-server';
import { prisma } from '@/lib/db/prisma';

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const memberships = await prisma.organizationMember.findMany({
    where: { userId: session.user.id, status: 'ACTIVE' },
    select: {
      role: true,
      organization: { select: { id: true, name: true, status: true } },
    },
    orderBy: { createdAt: 'asc' },
  });
  if (!memberships.length)
    return NextResponse.json(
      { error: 'NO_ACTIVE_ORGANIZATION' },
      { status: 403 },
    );
  const requestedId = new URL(request.url).searchParams.get('organizationId');
  const selected =
    memberships.find(
      (membership) => membership.organization.id === requestedId,
    ) || memberships[0];
  const organizationId = selected.organization.id;

  const [
    shops,
    products,
    creators,
    campaigns,
    assets,
    tests,
    runs,
    orders,
    snapshots,
    jobs,
    failedWebhooks,
    recentRuns,
  ] = await Promise.all([
    prisma.shopConnection.findMany({
      where: { organizationId },
      select: {
        id: true,
        displayName: true,
        providerShopId: true,
        marketCode: true,
        status: true,
        grantedScopes: true,
        tokenExpiresAt: true,
        lastSyncedAt: true,
        lastSyncErrorCode: true,
        lastSyncErrorMessage: true,
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.product.count({ where: { shopConnection: { organizationId } } }),
    prisma.creatorReference.count({ where: { organizationId } }),
    prisma.campaign.count({ where: { organizationId } }),
    prisma.videoAsset.count({ where: { organizationId } }),
    prisma.videoTest.count({ where: { campaign: { organizationId } } }),
    prisma.testRun.count({
      where: { videoTest: { campaign: { organizationId } } },
    }),
    prisma.order.count({ where: { shopConnection: { organizationId } } }),
    prisma.attributionSnapshot.count({
      where: { shopConnection: { organizationId } },
    }),
    prisma.syncJob.findMany({
      where: { organizationId },
      select: {
        id: true,
        type: true,
        status: true,
        shopConnectionId: true,
        startedAt: true,
        completedAt: true,
        errorCode: true,
        errorMessage: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
    prisma.webhookEvent.count({
      where: { shopConnection: { organizationId }, status: 'FAILED' },
    }),
    prisma.testRun.findMany({
      where: { videoTest: { campaign: { organizationId } } },
      select: {
        id: true,
        resultStatus: true,
        executionStatus: true,
        dataWindowStart: true,
        dataWindowEnd: true,
        completedAt: true,
        createdAt: true,
        videoTest: { select: { name: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
  ]);

  return NextResponse.json({
    organizations: memberships.map((membership) => ({
      ...membership.organization,
      role: membership.role,
    })),
    selectedOrganizationId: organizationId,
    selectedOrganizationName: selected.organization.name,
    stats: {
      shops: shops.length,
      products,
      creators,
      campaigns,
      assets,
      tests,
      runs,
      orders,
      snapshots,
      failedWebhooks,
    },
    shops,
    jobs,
    recentRuns,
  });
}
