import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth-server';
import { hasShopConnectionPermission } from '@/lib/tiktok-shop/access';
import { prisma } from '@/lib/db/prisma';
import { syncOrders } from '@/lib/tiktok-shop/orders';

const requestSchema = z.object({
  organizationId: z.string().min(1),
  shopConnectionId: z.string().min(1),
  windowStart: z.coerce.date().optional(),
  windowEnd: z.coerce.date().optional(),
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
  const end = parsed.data.windowEnd || new Date();
  const start =
    parsed.data.windowStart || new Date(end.getTime() - 24 * 60 * 60 * 1000);
  if (start >= end)
    return NextResponse.json({ error: 'INVALID_WINDOW' }, { status: 400 });
  try {
    return NextResponse.json(
      await syncOrders(parsed.data.organizationId, shop.id, start, end),
    );
  } catch (error) {
    return NextResponse.json(
      {
        error: 'ORDER_SYNC_FAILED',
        message:
          error instanceof Error
            ? error.message
            : 'Order synchronization failed.',
      },
      { status: 502 },
    );
  }
}
