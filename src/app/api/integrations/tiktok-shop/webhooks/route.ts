import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentSession } from '@/lib/auth-server';
import { hasShopConnectionPermission } from '@/lib/tiktok-shop/access';
import { prisma } from '@/lib/db/prisma';
import { callTikTokShopApi } from '@/lib/tiktok-shop/api';
import { getTikTokShopOAuthConfig } from '@/lib/tiktok-shop/config';

const schema = z.object({
  organizationId: z.string().min(1),
  shopConnectionId: z.string().min(1),
  eventType: z.literal('ORDER_STATUS_CHANGE').default('ORDER_STATUS_CHANGE'),
});

export async function PUT(request: Request) {
  const session = await getCurrentSession();
  if (!session)
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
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
  const config = getTikTokShopOAuthConfig();
  if (!config.webhookUrl)
    return NextResponse.json(
      { error: 'TIKTOK_SHOP_WEBHOOK_URL_NOT_CONFIGURED' },
      { status: 503 },
    );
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
    const data = await callTikTokShopApi({
      organizationId: parsed.data.organizationId,
      shopConnectionId: shop.id,
      path: '/event/202309/webhooks',
      method: 'PUT',
      body: { address: config.webhookUrl, event_type: parsed.data.eventType },
    });
    return NextResponse.json({ configured: true, data });
  } catch (error) {
    return NextResponse.json(
      {
        error: 'WEBHOOK_CONFIGURATION_FAILED',
        message:
          error instanceof Error
            ? error.message
            : 'Webhook configuration failed.',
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
  const events = await prisma.webhookEvent.findMany({
    where: { shopConnection: { organizationId } },
    select: {
      id: true,
      shopConnectionId: true,
      providerEventId: true,
      eventType: true,
      signatureVerified: true,
      status: true,
      receivedAt: true,
      processedAt: true,
      retryCount: true,
      payloadHash: true,
      errorCode: true,
      errorMessage: true,
    },
    orderBy: { receivedAt: 'desc' },
    take: 100,
  });
  return NextResponse.json({ events });
}
