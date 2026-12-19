-- CreateEnum
CREATE TYPE "OrganizationStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "OrganizationMemberRole" AS ENUM ('ADMIN', 'MANAGER', 'ANALYST', 'OPERATOR');

-- CreateEnum
CREATE TYPE "OrganizationMemberStatus" AS ENUM ('INVITED', 'ACTIVE', 'SUSPENDED', 'REMOVED');

-- CreateEnum
CREATE TYPE "ShopConnectionStatus" AS ENUM ('PENDING', 'ACTIVE', 'REAUTH_REQUIRED', 'SUSPENDED', 'DISCONNECTED');

-- CreateEnum
CREATE TYPE "CreatorAuthorizationStatus" AS ENUM ('MANUAL', 'AUTHORIZED', 'REAUTH_REQUIRED', 'DISCONNECTED');

-- CreateEnum
CREATE TYPE "CampaignStatus" AS ENUM ('DRAFT', 'ACTIVE', 'PAUSED', 'COMPLETED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "VideoAssetStatus" AS ENUM ('UPLOADING', 'READY', 'VALIDATION_FAILED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "TikTokPublicationState" AS ENUM ('NOT_LINKED', 'PENDING', 'PRIVATE', 'PUBLIC', 'FAILED', 'REMOVED', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "VideoTestStatus" AS ENUM ('DRAFT', 'READY', 'RUNNING', 'PASSED', 'FAILED', 'BLOCKED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "TestRuleCategory" AS ENUM ('VIDEO_FILE', 'VIDEO_METADATA', 'PRODUCT_ASSOCIATION', 'CREATOR_AUTHORIZATION', 'PUBLICATION_STATE', 'PERFORMANCE_THRESHOLD', 'ATTRIBUTION_THRESHOLD');

-- CreateEnum
CREATE TYPE "TestRuleOperator" AS ENUM ('EQUALS', 'NOT_EQUALS', 'GREATER_THAN', 'GREATER_THAN_OR_EQUAL', 'LESS_THAN', 'LESS_THAN_OR_EQUAL', 'IN', 'EXISTS');

-- CreateEnum
CREATE TYPE "TestExecutionStatus" AS ENUM ('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "TestResultStatus" AS ENUM ('PASSED', 'FAILED', 'WARNING', 'BLOCKED', 'NOT_APPLICABLE');

-- CreateEnum
CREATE TYPE "VideoReferenceSource" AS ENUM ('MANUAL', 'DISPLAY_API', 'CONTENT_POSTING_API');

-- CreateEnum
CREATE TYPE "WebhookProcessingStatus" AS ENUM ('RECEIVED', 'PROCESSING', 'PROCESSED', 'FAILED', 'IGNORED');

-- CreateEnum
CREATE TYPE "SyncJobType" AS ENUM ('SHOP', 'PRODUCT', 'ORDER', 'VIDEO_METADATA', 'ATTRIBUTION', 'RECONCILIATION');

-- CreateEnum
CREATE TYPE "SyncJobStatus" AS ENUM ('QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED');

-- CreateTable
CREATE TABLE "organization" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "OrganizationStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_member" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "OrganizationMemberRole" NOT NULL DEFAULT 'ANALYST',
    "status" "OrganizationMemberStatus" NOT NULL DEFAULT 'INVITED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organization_member_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shop_connection" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'TIKTOK_SHOP',
    "providerShopId" TEXT NOT NULL,
    "shopCipher" TEXT,
    "marketCode" TEXT NOT NULL,
    "displayName" TEXT,
    "status" "ShopConnectionStatus" NOT NULL DEFAULT 'PENDING',
    "grantedScopes" TEXT[],
    "tokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "lastSyncedAt" TIMESTAMP(3),
    "lastSyncErrorCode" TEXT,
    "lastSyncErrorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shop_connection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shop_credential" (
    "id" TEXT NOT NULL,
    "shopConnectionId" TEXT NOT NULL,
    "encryptedAccessToken" TEXT NOT NULL,
    "encryptedRefreshToken" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shop_credential_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_reference" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "shopConnectionId" TEXT,
    "provider" TEXT NOT NULL DEFAULT 'TIKTOK',
    "providerCreatorId" TEXT,
    "displayName" TEXT NOT NULL,
    "authorizationStatus" "CreatorAuthorizationStatus" NOT NULL DEFAULT 'MANUAL',
    "lastSyncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "creator_reference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product" (
    "id" TEXT NOT NULL,
    "shopConnectionId" TEXT NOT NULL,
    "providerProductId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "listingStatus" TEXT,
    "productUrl" TEXT,
    "currency" TEXT,
    "providerUpdatedAt" TIMESTAMP(3),
    "lastSyncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campaign" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "shopConnectionId" TEXT NOT NULL,
    "ownerId" TEXT,
    "name" TEXT NOT NULL,
    "objective" TEXT,
    "status" "CampaignStatus" NOT NULL DEFAULT 'DRAFT',
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "campaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campaign_product" (
    "campaignId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "campaign_product_pkey" PRIMARY KEY ("campaignId","productId")
);

-- CreateTable
CREATE TABLE "campaign_creator" (
    "campaignId" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "campaign_creator_pkey" PRIMARY KEY ("campaignId","creatorId")
);

-- CreateTable
CREATE TABLE "video_asset" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "productId" TEXT,
    "creatorId" TEXT,
    "uploadedById" TEXT,
    "storageKey" TEXT NOT NULL,
    "checksum" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSizeBytes" BIGINT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "frameRate" DECIMAL(6,3),
    "durationSeconds" DECIMAL(10,3),
    "thumbnailKey" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "status" "VideoAssetStatus" NOT NULL DEFAULT 'UPLOADING',
    "validationErrors" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "video_asset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tiktok_video_reference" (
    "id" TEXT NOT NULL,
    "videoAssetId" TEXT NOT NULL,
    "creatorId" TEXT,
    "providerVideoId" TEXT NOT NULL,
    "publicationState" "TikTokPublicationState" NOT NULL DEFAULT 'NOT_LINKED',
    "providerUrl" TEXT,
    "embedUrl" TEXT,
    "publishedAt" TIMESTAMP(3),
    "lastSyncedAt" TIMESTAMP(3),
    "source" "VideoReferenceSource" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tiktok_video_reference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "video_test" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "videoAssetId" TEXT NOT NULL,
    "tiktokVideoReferenceId" TEXT,
    "productId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "variantKey" TEXT,
    "status" "VideoTestStatus" NOT NULL DEFAULT 'DRAFT',
    "testWindowStart" TIMESTAMP(3),
    "testWindowEnd" TIMESTAMP(3),
    "definitionVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "video_test_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_rule" (
    "id" TEXT NOT NULL,
    "videoTestId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "category" "TestRuleCategory" NOT NULL,
    "operator" "TestRuleOperator" NOT NULL,
    "expectedValue" JSONB NOT NULL,
    "unit" TEXT,
    "severity" TEXT NOT NULL DEFAULT 'BLOCKING',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "test_rule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_run" (
    "id" TEXT NOT NULL,
    "videoTestId" TEXT NOT NULL,
    "startedById" TEXT,
    "executionStatus" "TestExecutionStatus" NOT NULL DEFAULT 'QUEUED',
    "resultStatus" "TestResultStatus",
    "dataWindowStart" TIMESTAMP(3),
    "dataWindowEnd" TIMESTAMP(3),
    "ruleVersion" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "test_run_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_result" (
    "id" TEXT NOT NULL,
    "testRunId" TEXT NOT NULL,
    "testRuleId" TEXT NOT NULL,
    "status" "TestResultStatus" NOT NULL,
    "expectedValue" JSONB,
    "actualValue" JSONB,
    "unit" TEXT,
    "evidence" JSONB,
    "errorCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "test_result_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order" (
    "id" TEXT NOT NULL,
    "shopConnectionId" TEXT NOT NULL,
    "providerOrderId" TEXT NOT NULL,
    "providerStatus" TEXT NOT NULL,
    "providerPaymentStatus" TEXT,
    "currency" TEXT,
    "totalAmount" DECIMAL(20,4),
    "providerCreatedAt" TIMESTAMP(3),
    "providerUpdatedAt" TIMESTAMP(3),
    "lastSyncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_line_item" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "providerLineItemId" TEXT NOT NULL,
    "productId" TEXT,
    "providerProductId" TEXT,
    "providerSkuId" TEXT,
    "quantity" INTEGER NOT NULL,
    "currency" TEXT,
    "lineAmount" DECIMAL(20,4),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "order_line_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attribution_snapshot" (
    "id" TEXT NOT NULL,
    "shopConnectionId" TEXT NOT NULL,
    "tiktokVideoReferenceId" TEXT,
    "creatorId" TEXT,
    "productId" TEXT,
    "intervalStart" TIMESTAMP(3) NOT NULL,
    "intervalEnd" TIMESTAMP(3) NOT NULL,
    "providerApiVersion" TEXT NOT NULL,
    "snapshotType" TEXT NOT NULL,
    "currency" TEXT,
    "directVideoGmv" DECIMAL(20,4),
    "videoAttributedGmv" DECIMAL(20,4),
    "indirectVideoGmv" DECIMAL(20,4),
    "attributedSkuOrders" INTEGER,
    "videoViews" BIGINT,
    "productClicks" BIGINT,
    "productImpressions" BIGINT,
    "conversionRate" DECIMAL(12,8),
    "sourceSyncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attribution_snapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_event" (
    "id" TEXT NOT NULL,
    "shopConnectionId" TEXT NOT NULL,
    "providerEventId" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "signatureVerified" BOOLEAN NOT NULL,
    "status" "WebhookProcessingStatus" NOT NULL DEFAULT 'RECEIVED',
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "payloadHash" TEXT,
    "payloadStorageKey" TEXT,
    "errorCode" TEXT,
    "errorMessage" TEXT,

    CONSTRAINT "webhook_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sync_job" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "shopConnectionId" TEXT,
    "type" "SyncJobType" NOT NULL,
    "status" "SyncJobStatus" NOT NULL DEFAULT 'QUEUED',
    "cursor" TEXT,
    "windowStart" TIMESTAMP(3),
    "windowEnd" TIMESTAMP(3),
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "providerRequestId" TEXT,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sync_job_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_log" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "organization_status_idx" ON "organization"("status");

-- CreateIndex
CREATE INDEX "organization_member_userId_status_idx" ON "organization_member"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "organization_member_organizationId_userId_key" ON "organization_member"("organizationId", "userId");

-- CreateIndex
CREATE INDEX "shop_connection_organizationId_status_idx" ON "shop_connection"("organizationId", "status");

-- CreateIndex
CREATE INDEX "shop_connection_marketCode_idx" ON "shop_connection"("marketCode");

-- CreateIndex
CREATE UNIQUE INDEX "shop_connection_provider_providerShopId_key" ON "shop_connection"("provider", "providerShopId");

-- CreateIndex
CREATE UNIQUE INDEX "shop_credential_shopConnectionId_key" ON "shop_credential"("shopConnectionId");

-- CreateIndex
CREATE INDEX "creator_reference_organizationId_authorizationStatus_idx" ON "creator_reference"("organizationId", "authorizationStatus");

-- CreateIndex
CREATE INDEX "creator_reference_shopConnectionId_idx" ON "creator_reference"("shopConnectionId");

-- CreateIndex
CREATE UNIQUE INDEX "creator_reference_provider_providerCreatorId_key" ON "creator_reference"("provider", "providerCreatorId");

-- CreateIndex
CREATE INDEX "product_shopConnectionId_listingStatus_idx" ON "product"("shopConnectionId", "listingStatus");

-- CreateIndex
CREATE UNIQUE INDEX "product_shopConnectionId_providerProductId_key" ON "product"("shopConnectionId", "providerProductId");

-- CreateIndex
CREATE INDEX "campaign_organizationId_status_idx" ON "campaign"("organizationId", "status");

-- CreateIndex
CREATE INDEX "campaign_shopConnectionId_status_idx" ON "campaign"("shopConnectionId", "status");

-- CreateIndex
CREATE INDEX "campaign_product_productId_idx" ON "campaign_product"("productId");

-- CreateIndex
CREATE INDEX "campaign_creator_creatorId_idx" ON "campaign_creator"("creatorId");

-- CreateIndex
CREATE INDEX "video_asset_organizationId_status_idx" ON "video_asset"("organizationId", "status");

-- CreateIndex
CREATE INDEX "video_asset_campaignId_status_idx" ON "video_asset"("campaignId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "video_asset_campaignId_checksum_version_key" ON "video_asset"("campaignId", "checksum", "version");

-- CreateIndex
CREATE INDEX "tiktok_video_reference_videoAssetId_publicationState_idx" ON "tiktok_video_reference"("videoAssetId", "publicationState");

-- CreateIndex
CREATE INDEX "tiktok_video_reference_creatorId_idx" ON "tiktok_video_reference"("creatorId");

-- CreateIndex
CREATE UNIQUE INDEX "tiktok_video_reference_providerVideoId_key" ON "tiktok_video_reference"("providerVideoId");

-- CreateIndex
CREATE INDEX "video_test_campaignId_status_idx" ON "video_test"("campaignId", "status");

-- CreateIndex
CREATE INDEX "video_test_productId_idx" ON "video_test"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "video_test_campaignId_variantKey_key" ON "video_test"("campaignId", "variantKey");

-- CreateIndex
CREATE INDEX "test_rule_videoTestId_isActive_idx" ON "test_rule"("videoTestId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "test_rule_videoTestId_key_version_key" ON "test_rule"("videoTestId", "key", "version");

-- CreateIndex
CREATE INDEX "test_run_videoTestId_createdAt_idx" ON "test_run"("videoTestId", "createdAt");

-- CreateIndex
CREATE INDEX "test_run_executionStatus_idx" ON "test_run"("executionStatus");

-- CreateIndex
CREATE INDEX "test_result_testRuleId_idx" ON "test_result"("testRuleId");

-- CreateIndex
CREATE UNIQUE INDEX "test_result_testRunId_testRuleId_key" ON "test_result"("testRunId", "testRuleId");

-- CreateIndex
CREATE INDEX "order_shopConnectionId_providerStatus_idx" ON "order"("shopConnectionId", "providerStatus");

-- CreateIndex
CREATE INDEX "order_providerUpdatedAt_idx" ON "order"("providerUpdatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "order_shopConnectionId_providerOrderId_key" ON "order"("shopConnectionId", "providerOrderId");

-- CreateIndex
CREATE INDEX "order_line_item_productId_idx" ON "order_line_item"("productId");

-- CreateIndex
CREATE INDEX "order_line_item_providerProductId_idx" ON "order_line_item"("providerProductId");

-- CreateIndex
CREATE UNIQUE INDEX "order_line_item_orderId_providerLineItemId_key" ON "order_line_item"("orderId", "providerLineItemId");

-- CreateIndex
CREATE INDEX "attribution_snapshot_shopConnectionId_intervalStart_interva_idx" ON "attribution_snapshot"("shopConnectionId", "intervalStart", "intervalEnd");

-- CreateIndex
CREATE INDEX "attribution_snapshot_tiktokVideoReferenceId_intervalStart_idx" ON "attribution_snapshot"("tiktokVideoReferenceId", "intervalStart");

-- CreateIndex
CREATE UNIQUE INDEX "attribution_snapshot_shopConnectionId_tiktokVideoReferenceI_key" ON "attribution_snapshot"("shopConnectionId", "tiktokVideoReferenceId", "productId", "intervalStart", "intervalEnd", "providerApiVersion", "snapshotType");

-- CreateIndex
CREATE INDEX "webhook_event_shopConnectionId_status_idx" ON "webhook_event"("shopConnectionId", "status");

-- CreateIndex
CREATE INDEX "webhook_event_eventType_receivedAt_idx" ON "webhook_event"("eventType", "receivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "webhook_event_shopConnectionId_idempotencyKey_key" ON "webhook_event"("shopConnectionId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "sync_job_organizationId_status_idx" ON "sync_job"("organizationId", "status");

-- CreateIndex
CREATE INDEX "sync_job_shopConnectionId_type_createdAt_idx" ON "sync_job"("shopConnectionId", "type", "createdAt");

-- CreateIndex
CREATE INDEX "audit_log_organizationId_createdAt_idx" ON "audit_log"("organizationId", "createdAt");

-- CreateIndex
CREATE INDEX "audit_log_entityType_entityId_idx" ON "audit_log"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "audit_log_actorId_createdAt_idx" ON "audit_log"("actorId", "createdAt");

-- AddForeignKey
ALTER TABLE "organization_member" ADD CONSTRAINT "organization_member_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_member" ADD CONSTRAINT "organization_member_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shop_connection" ADD CONSTRAINT "shop_connection_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shop_credential" ADD CONSTRAINT "shop_credential_shopConnectionId_fkey" FOREIGN KEY ("shopConnectionId") REFERENCES "shop_connection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_reference" ADD CONSTRAINT "creator_reference_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_reference" ADD CONSTRAINT "creator_reference_shopConnectionId_fkey" FOREIGN KEY ("shopConnectionId") REFERENCES "shop_connection"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product" ADD CONSTRAINT "product_shopConnectionId_fkey" FOREIGN KEY ("shopConnectionId") REFERENCES "shop_connection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign" ADD CONSTRAINT "campaign_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign" ADD CONSTRAINT "campaign_shopConnectionId_fkey" FOREIGN KEY ("shopConnectionId") REFERENCES "shop_connection"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign" ADD CONSTRAINT "campaign_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_product" ADD CONSTRAINT "campaign_product_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_product" ADD CONSTRAINT "campaign_product_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_creator" ADD CONSTRAINT "campaign_creator_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_creator" ADD CONSTRAINT "campaign_creator_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "creator_reference"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "video_asset" ADD CONSTRAINT "video_asset_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "video_asset" ADD CONSTRAINT "video_asset_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "campaign"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "video_asset" ADD CONSTRAINT "video_asset_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "video_asset" ADD CONSTRAINT "video_asset_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "creator_reference"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "video_asset" ADD CONSTRAINT "video_asset_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tiktok_video_reference" ADD CONSTRAINT "tiktok_video_reference_videoAssetId_fkey" FOREIGN KEY ("videoAssetId") REFERENCES "video_asset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tiktok_video_reference" ADD CONSTRAINT "tiktok_video_reference_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "creator_reference"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "video_test" ADD CONSTRAINT "video_test_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "campaign"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "video_test" ADD CONSTRAINT "video_test_videoAssetId_fkey" FOREIGN KEY ("videoAssetId") REFERENCES "video_asset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "video_test" ADD CONSTRAINT "video_test_tiktokVideoReferenceId_fkey" FOREIGN KEY ("tiktokVideoReferenceId") REFERENCES "tiktok_video_reference"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "video_test" ADD CONSTRAINT "video_test_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_rule" ADD CONSTRAINT "test_rule_videoTestId_fkey" FOREIGN KEY ("videoTestId") REFERENCES "video_test"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_run" ADD CONSTRAINT "test_run_videoTestId_fkey" FOREIGN KEY ("videoTestId") REFERENCES "video_test"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_run" ADD CONSTRAINT "test_run_startedById_fkey" FOREIGN KEY ("startedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_result" ADD CONSTRAINT "test_result_testRunId_fkey" FOREIGN KEY ("testRunId") REFERENCES "test_run"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_result" ADD CONSTRAINT "test_result_testRuleId_fkey" FOREIGN KEY ("testRuleId") REFERENCES "test_rule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order" ADD CONSTRAINT "order_shopConnectionId_fkey" FOREIGN KEY ("shopConnectionId") REFERENCES "shop_connection"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_line_item" ADD CONSTRAINT "order_line_item_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_line_item" ADD CONSTRAINT "order_line_item_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attribution_snapshot" ADD CONSTRAINT "attribution_snapshot_shopConnectionId_fkey" FOREIGN KEY ("shopConnectionId") REFERENCES "shop_connection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attribution_snapshot" ADD CONSTRAINT "attribution_snapshot_tiktokVideoReferenceId_fkey" FOREIGN KEY ("tiktokVideoReferenceId") REFERENCES "tiktok_video_reference"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attribution_snapshot" ADD CONSTRAINT "attribution_snapshot_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "creator_reference"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attribution_snapshot" ADD CONSTRAINT "attribution_snapshot_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webhook_event" ADD CONSTRAINT "webhook_event_shopConnectionId_fkey" FOREIGN KEY ("shopConnectionId") REFERENCES "shop_connection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sync_job" ADD CONSTRAINT "sync_job_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sync_job" ADD CONSTRAINT "sync_job_shopConnectionId_fkey" FOREIGN KEY ("shopConnectionId") REFERENCES "shop_connection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
