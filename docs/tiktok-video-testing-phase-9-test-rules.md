# Phase 9 — Video Test Rules and Test Runs

Status: **IMPLEMENTED — RULE EVALUATION MVP**

## Implemented

- Organization-scoped video test creation with campaign, product, and READY asset ownership checks.
- Typed rule categories and operators; no arbitrary expression language is accepted.
- Versioned rule replacement. The previous active rules are deactivated and a new definition version is created.
- Immutable `TestRun.ruleSnapshot` containing the exact rules used for execution.
- Technical checks for file, metadata, product, creator, and publication state.
- Performance and attribution checks backed by Phase 8 snapshots within a fixed data window.
- Per-rule `TestResult` rows containing expected value, actual value, unit, evidence, rule key, rule version, and error code.
- Overall statuses: `PASSED`, `FAILED`, `WARNING`, `BLOCKED`, and `NOT_APPLICABLE`.
- Missing provider metrics remain unavailable. They produce `BLOCKED` for required performance/attribution rules or `NOT_APPLICABLE` for optional rules; they are never changed to zero.
- Manual result overrides require a reason, store the operator identity and timestamp, update the run summary, and create an audit log.

## Rule key contract

Rule keys are explicit stable paths. Initial keys include:

```text
video_file.status
video_file.mime_type
video_file.width
video_file.height
video_metadata.frame_rate
video_metadata.duration_seconds
product.exists
product.id
product.provider_product_id
creator.exists
creator.authorization_status
publication.state
performance.video_views
performance.product_clicks
performance.product_impressions
attribution.direct_video_gmv
attribution.video_attributed_gmv
attribution.indirect_video_gmv
attribution.attributed_sku_orders
```

## Endpoints

```text
POST /api/video-tests
GET  /api/video-tests?organizationId=...
POST /api/video-tests/:id/rules
POST /api/video-tests/:id/runs
GET  /api/video-tests/:id/runs?organizationId=...
POST /api/test-runs/:id/override
```

## Example: create a test

```json
{
  "organizationId": "org_id",
  "campaignId": "campaign_id",
  "videoAssetId": "asset_id",
  "productId": "product_id",
  "name": "Video A - 7 day test",
  "variantKey": "A",
  "rules": [
    {
      "key": "video_file.status",
      "label": "Video phải hợp lệ",
      "category": "VIDEO_FILE",
      "operator": "EQUALS",
      "expectedValue": "READY"
    },
    {
      "key": "performance.video_views",
      "label": "Đạt tối thiểu 1.000 lượt xem",
      "category": "PERFORMANCE_THRESHOLD",
      "operator": "GREATER_THAN_OR_EQUAL",
      "expectedValue": 1000,
      "unit": "views"
    }
  ]
}
```

## Example: run a test

```json
{
  "organizationId": "org_id",
  "windowStart": "2026-12-01T00:00:00.000Z",
  "windowEnd": "2026-12-08T00:00:00.000Z"
}
```

Performance and attribution rules require an explicit fixed data window. Historical runs remain reproducible after the current rule definition is edited because the run stores its own rule snapshot and result evidence.

## Verification

```bash
pnpm db:format
pnpm db:validate
pnpm db:generate
pnpm lint
pnpm typecheck
pnpm format:check
pnpm build
```

The migration is present in the repository and must be applied with `pnpm db:migrate:deploy` against a reachable PostgreSQL instance.
