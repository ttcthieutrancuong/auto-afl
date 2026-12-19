# Phase 8 — Video Analytics and Attribution

Status: **IMPLEMENTED — VIDEO PERFORMANCE SNAPSHOT MVP**

## Provider contract

AFF uses TikTok Shop Analytics `Get Shop Videos Performance Details`:

```text
GET /analytics/202609/shop_videos/batch_performance
```

The request uses up to 500 `video_ids`, an inclusive `start_date_ge`, an exclusive `end_date_lt`, `granularity=1D`, and `currency=LOCAL`. The range is limited to 60 days by the API contract. The integration uses the batch API because TikTok is retiring the older single-video performance endpoint.

Required capability: `data.shop_analytics.public.read` / TikTok Shop Analytics.

References:

- [Get Shop Videos Performance Details 202609](https://partner.tiktokshop.com/docv2/page/get-shop-videos-performance-details-202609)
- [Analytics API update and migration notes](https://partner.tiktokshop.com/docv2/page/6az7iwe9)
- [Analytics endpoint retirement and query limits](https://partner.tiktokshop.com/docv2/page/8z0tllw9)

## Implemented

- Batch sync of up to 500 locally linked TikTok video IDs per provider request.
- Daily `AttributionSnapshot` rows for each returned video interval.
- Direct video GMV, attributed GMV, indirect GMV, attributed SKU orders, views, product clicks, product impressions, conversion rate, and currency mapping.
- Provider API version and snapshot type are stored on every row.
- Source payload hash and sync timestamp provide provenance and idempotent updates.
- Re-running the same shop/video/date window updates the existing snapshot instead of duplicating it.
- Per-video provider errors are returned without discarding successful videos in the same batch.
- Missing metrics remain `NULL`; they are never converted to numeric zero.
- This phase stores TikTok-provided attribution metrics. It does not infer an exact order-to-video relationship.

## Endpoints

```text
POST /api/integrations/tiktok-shop/analytics/video-sync
GET  /api/integrations/tiktok-shop/analytics/video-sync?organizationId=...
```

Example request:

```json
{
  "organizationId": "org_id",
  "shopConnectionId": "shop_id",
  "startDate": "2026-12-01",
  "endDate": "2026-12-08",
  "videoIds": ["1234567890123456789"]
}
```

If `videoIds` is omitted, all TikTok video references in the organization are synchronized. Dates are interpreted in the shop's registered timezone by TikTok; callers should send calendar dates for that shop rather than assuming the server timezone.

## Important metric rules

- Direct, indirect, and attributed GMV are separate definitions and must not be added together.
- `LOCAL` is requested because the response currency is the shop's local currency.
- Current-day analytics may omit offline-only metrics. A missing value is distinct from zero.
- Product-level performance is intentionally not fabricated from video-level data; it requires the separate Shop Video Product Performance API.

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
