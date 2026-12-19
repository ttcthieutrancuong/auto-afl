import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getTikTokShopOAuthConfig } from '@/lib/tiktok-shop/config';
import { prisma } from '@/lib/db/prisma';
import { upsertOrder } from '@/lib/tiktok-shop/orders';

type RecordValue = Record<string, unknown>;

function record(value: unknown): RecordValue {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as RecordValue)
    : {};
}

function stringValue(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function constantTimeEqual(left: string, right: string) {
  const a = Buffer.from(left, 'utf8');
  const b = Buffer.from(right, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

function payloadHash(rawBody: string) {
  return createHash('sha256').update(rawBody).digest('hex');
}

function findPayloadValue(payload: RecordValue, keys: string[]) {
  const data = record(payload.data);
  for (const key of keys) {
    const value = stringValue(payload[key]) || stringValue(data[key]);
    if (value) return value;
  }
  return undefined;
}

function verifySignature(rawBody: string, authorization: string | null) {
  if (!authorization) return false;
  const config = getTikTokShopOAuthConfig();
  const expected = createHmac('sha256', config.appSecret)
    .update(`${config.appKey}${rawBody}`)
    .digest('hex');
  return constantTimeEqual(expected, authorization.trim().toLowerCase());
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const hash = payloadHash(rawBody);
  let verified = false;
  try {
    verified = verifySignature(rawBody, request.headers.get('authorization'));
  } catch {
    return NextResponse.json(
      { error: 'WEBHOOK_NOT_CONFIGURED' },
      { status: 503 },
    );
  }
  if (!verified)
    return NextResponse.json({ error: 'INVALID_SIGNATURE' }, { status: 401 });

  let payload: RecordValue;
  try {
    payload = record(JSON.parse(rawBody));
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const providerShopId = findPayloadValue(payload, ['shop_id', 'shopId']);
  const shopCipher = findPayloadValue(payload, ['shop_cipher', 'shopCipher']);
  const connection = await prisma.shopConnection.findFirst({
    where: {
      provider: 'TIKTOK_SHOP',
      ...(providerShopId
        ? { providerShopId }
        : shopCipher
          ? { shopCipher }
          : {}),
    },
    select: { id: true, organizationId: true },
  });
  if (!connection)
    return NextResponse.json({ error: 'SHOP_NOT_FOUND' }, { status: 404 });

  const eventType =
    findPayloadValue(payload, ['event_type', 'eventType']) || 'UNKNOWN';
  const providerEventId = findPayloadValue(payload, [
    'event_id',
    'eventId',
    'id',
  ]);
  const idempotencyKey = providerEventId || `${eventType}:${hash}`;
  const existing = await prisma.webhookEvent.findUnique({
    where: {
      shopConnectionId_idempotencyKey: {
        shopConnectionId: connection.id,
        idempotencyKey,
      },
    },
    select: { id: true, status: true },
  });
  if (existing)
    return NextResponse.json({
      accepted: true,
      duplicate: true,
      status: existing.status,
    });

  const event = await prisma.webhookEvent.create({
    data: {
      shopConnectionId: connection.id,
      providerEventId,
      idempotencyKey,
      eventType,
      signatureVerified: true,
      payloadHash: hash,
      status: 'PROCESSING',
    },
  });

  try {
    const isOrderEvent =
      eventType === 'ORDER_STATUS_CHANGE' ||
      payload.type === 1 ||
      payload.type === '1';
    if (!isOrderEvent) {
      await prisma.webhookEvent.update({
        where: { id: event.id },
        data: {
          status: 'IGNORED',
          processedAt: new Date(),
          errorCode: 'UNSUPPORTED_EVENT_TYPE',
        },
      });
      return NextResponse.json({ accepted: true, ignored: true });
    }
    const eventAt = Number(
      findPayloadValue(payload, ['event_time', 'timestamp', 'update_time']),
    );
    const result = await upsertOrder(
      connection.organizationId,
      connection.id,
      payload,
      {
        eventIdempotencyKey: idempotencyKey,
        providerEventId,
        eventAt:
          Number.isFinite(eventAt) && eventAt > 0
            ? new Date(eventAt < 10_000_000_000 ? eventAt * 1000 : eventAt)
            : new Date(),
        payloadHash: hash,
      },
    );
    await prisma.webhookEvent.update({
      where: { id: event.id },
      data: { status: 'PROCESSED', processedAt: new Date() },
    });
    return NextResponse.json({ accepted: true, result });
  } catch (error) {
    await prisma.webhookEvent.update({
      where: { id: event.id },
      data: {
        status: 'FAILED',
        processedAt: new Date(),
        retryCount: { increment: 1 },
        errorCode: 'PROCESSING_FAILED',
        errorMessage:
          error instanceof Error
            ? error.message.slice(0, 500)
            : 'Webhook processing failed.',
      },
    });
    return NextResponse.json({ error: 'PROCESSING_FAILED' }, { status: 500 });
  }
}
