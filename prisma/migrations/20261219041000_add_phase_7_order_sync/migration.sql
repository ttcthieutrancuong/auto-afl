-- Phase 7 order mirror, ordering metadata, and webhook status history.
ALTER TABLE "order"
ADD COLUMN "sourcePayloadHash" TEXT,
ADD COLUMN "lastStatusEventAt" TIMESTAMP(3),
ADD COLUMN "lastWebhookAt" TIMESTAMP(3);

ALTER TABLE "order_line_item"
ADD COLUMN "sourcePayloadHash" TEXT;

CREATE TABLE "order_status_event" (
    "id" TEXT NOT NULL,
    "shopConnectionId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "providerEventId" TEXT,
    "providerStatus" TEXT NOT NULL,
    "eventAt" TIMESTAMP(3),
    "payloadHash" TEXT,
    "accepted" BOOLEAN NOT NULL DEFAULT false,
    "ignoredReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_status_event_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "order_status_event_shopConnectionId_idempotencyKey_key"
ON "order_status_event"("shopConnectionId", "idempotencyKey");

CREATE INDEX "order_status_event_orderId_eventAt_idx"
ON "order_status_event"("orderId", "eventAt");

CREATE INDEX "order_status_event_shopConnectionId_createdAt_idx"
ON "order_status_event"("shopConnectionId", "createdAt");

ALTER TABLE "order_status_event"
ADD CONSTRAINT "order_status_event_shopConnectionId_fkey"
FOREIGN KEY ("shopConnectionId") REFERENCES "shop_connection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "order_status_event"
ADD CONSTRAINT "order_status_event_orderId_fkey"
FOREIGN KEY ("orderId") REFERENCES "order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
