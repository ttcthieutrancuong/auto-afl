-- Phase 4 synchronization metadata and SKU projection.
ALTER TABLE "shop_connection" ADD COLUMN "sourcePayloadHash" TEXT;
ALTER TABLE "product" ADD COLUMN "sourcePayloadHash" TEXT;

CREATE TABLE "product_sku" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "providerSkuId" TEXT NOT NULL,
    "sellerSku" TEXT,
    "title" TEXT,
    "currency" TEXT,
    "price" DECIMAL(20,4),
    "inventoryQuantity" BIGINT,
    "providerUpdatedAt" TIMESTAMP(3),
    "sourcePayloadHash" TEXT,
    "lastSyncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_sku_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "product_sku_productId_providerSkuId_key"
ON "product_sku"("productId", "providerSkuId");

CREATE INDEX "product_sku_productId_sellerSku_idx"
ON "product_sku"("productId", "sellerSku");

ALTER TABLE "product_sku"
ADD CONSTRAINT "product_sku_productId_fkey"
FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
