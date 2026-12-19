# Phase 6 — Publishing and Video Metadata

Status: **IMPLEMENTED — MANUAL PUBLICATION MVP**

## Capability decision

AFF currently uses a TikTok Shop Seller in-house app. Its seller token is for TikTok Shop APIs and must not be used as a TikTok creator Content Posting token. The current Phase 6 therefore implements manual publication linking and state tracking.

TikTok Content Posting API is a separate TikTok for Developers product. Direct Post requires `video.publish`; Draft Upload requires `video.upload`; the app must add the Content Posting API product, the user must authorize the relevant scope, and Direct Post has audit/private-post restrictions before approval. The adapter is intentionally not enabled until those requirements are approved.

## Implemented

- `TikTokVideoReference` now stores optional `providerPublishId`, source payload hash, and failure reason.
- Manual publication linking with TikTok URL validation and video ID extraction.
- Publication states: `PENDING`, `PRIVATE`, `PUBLIC`, `FAILED`, `REMOVED`, `UNKNOWN`.
- Duplicate protection: one TikTok video ID cannot be linked to different AFF assets.
- Creator association is organization-scoped and optional.
- Re-linking the same video updates metadata idempotently.
- Audit events for link/update operations.
- Read and write endpoints protected by organization membership and admin/manager permission.

## Endpoints

```text
POST /api/video-assets/:id/publication
GET  /api/video-assets/:id/publication?organizationId=...
```

Example body:

```json
{
  "organizationId": "org_id",
  "providerUrl": "https://www.tiktok.com/@creator/video/1234567890",
  "creatorId": "creator_id",
  "publicationState": "PUBLIC",
  "publishedAt": "2026-12-19T10:00:00.000Z"
}
```

## Future Content Posting adapter

When approved, add a separate creator authorization/token model and adapter for `open.tiktokapis.com`. Store the returned `publish_id`, poll `POST /v2/post/publish/status/fetch/`, and map provider statuses to the existing internal enum. Never reuse `ShopCredential` for this flow.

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
