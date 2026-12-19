-- Phase 8 analytics provenance for idempotent, auditable snapshots.
ALTER TABLE "attribution_snapshot"
ADD COLUMN "sourcePayloadHash" TEXT;
