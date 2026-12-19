-- Phase 6 publication metadata for manual links and future Content Posting API jobs.
ALTER TABLE "tiktok_video_reference"
ADD COLUMN "providerPublishId" TEXT,
ADD COLUMN "sourcePayloadHash" TEXT,
ADD COLUMN "failureReason" TEXT;

CREATE UNIQUE INDEX "tiktok_video_reference_source_providerPublishId_key"
ON "tiktok_video_reference"("source", "providerPublishId");
