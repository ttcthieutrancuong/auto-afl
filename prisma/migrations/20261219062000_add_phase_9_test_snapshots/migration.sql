-- Phase 9 immutable rule snapshots and explicit result overrides.
ALTER TABLE "test_run"
ADD COLUMN "ruleSnapshot" JSONB;

ALTER TABLE "test_result"
ADD COLUMN "ruleKey" TEXT NOT NULL DEFAULT 'legacy',
ADD COLUMN "ruleVersion" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN "manualOverrideStatus" "TestResultStatus",
ADD COLUMN "manualOverrideReason" TEXT,
ADD COLUMN "manualOverriddenById" TEXT,
ADD COLUMN "manualOverriddenAt" TIMESTAMP(3);

CREATE INDEX "test_result_manualOverriddenById_idx"
ON "test_result"("manualOverriddenById");
