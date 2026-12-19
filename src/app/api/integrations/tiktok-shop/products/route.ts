import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth-server';
import { hasShopConnectionPermission } from '@/lib/tiktok-shop/access';
import { prisma } from '@/lib/db/prisma';

const querySchema = z.object({
  organizationId: z.string().min(1),
  shopConnectionId: z.string().min(1),
  q: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const url = new URL(request.url);
  const parsed = querySchema.safeParse(Object.fromEntries(url.searchParams));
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

  const where = {
    shopConnectionId: parsed.data.shopConnectionId,
    shopConnection: { organizationId: parsed.data.organizationId },
    ...(parsed.data.q
      ? { title: { contains: parsed.data.q, mode: 'insensitive' as const } }
      : {}),
  };
  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: {
        id: true,
        providerProductId: true,
        title: true,
        listingStatus: true,
        productUrl: true,
        currency: true,
        lastSyncedAt: true,
        skus: {
          select: {
            id: true,
            providerSkuId: true,
            sellerSku: true,
            title: true,
            currency: true,
            price: true,
            inventoryQuantity: true,
          },
        },
      },
      orderBy: { title: 'asc' },
      skip: (parsed.data.page - 1) * parsed.data.pageSize,
      take: parsed.data.pageSize,
    }),
    prisma.product.count({ where }),
  ]);
  return NextResponse.json({
    items,
    page: parsed.data.page,
    pageSize: parsed.data.pageSize,
    total,
  });
}
