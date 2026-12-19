import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth-server';
import { hasShopConnectionPermission } from '@/lib/tiktok-shop/access';
import { prisma } from '@/lib/db/prisma';
import { syncProducts, syncShop } from '@/lib/tiktok-shop/sync';

const requestSchema = z.object({
  organizationId: z.string().min(1),
  shopConnectionId: z.string().min(1),
  type: z.enum(['SHOP', 'PRODUCT']).default('PRODUCT'),
});

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });

  const parsed = requestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json({ error: 'INVALID_REQUEST' }, { status: 400 });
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
    const result =
      parsed.data.type === 'SHOP'
        ? await syncShop(parsed.data.organizationId, shop.id)
        : await syncProducts(parsed.data.organizationId, shop.id);
    return NextResponse.json(result, { status: 200 });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        error: 'SYNC_FAILED',
        message:
          error instanceof Error ? error.message : 'Synchronization failed.',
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
  if (!(await hasShopConnectionPermission(session.user.id, organizationId))) {
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  }

  const [shops, jobs] = await Promise.all([
    prisma.shopConnection.findMany({
      where: { organizationId },
      select: {
        id: true,
        providerShopId: true,
        displayName: true,
        marketCode: true,
        status: true,
        grantedScopes: true,
        tokenExpiresAt: true,
        lastSyncedAt: true,
        lastSyncErrorCode: true,
        lastSyncErrorMessage: true,
        _count: { select: { products: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.syncJob.findMany({
      where: { organizationId },
      select: {
        id: true,
        shopConnectionId: true,
        type: true,
        status: true,
        attemptCount: true,
        startedAt: true,
        completedAt: true,
        errorCode: true,
        errorMessage: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
  ]);
  return NextResponse.json({ shops, jobs });
}
