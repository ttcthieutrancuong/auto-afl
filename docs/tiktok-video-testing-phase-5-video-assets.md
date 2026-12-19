# Phase 5 — Video Asset Management

Status: **IMPLEMENTED — LOCAL STORAGE ADAPTER**

## Implemented

- Multipart upload endpoint for MP4 video assets.
- Streaming write to a temporary file with SHA-256 checksum and a configurable size limit.
- MP4 container validation and extraction of width, height, duration, and frame rate where available.
- Actionable validation errors for unsupported type, empty files, oversized files, invalid MP4 data, and dimensions/duration outside the initial policy.
- Optional JPEG/PNG/WebP thumbnail upload stored outside PostgreSQL.
- Immutable asset rows with version increments and duplicate checksum rejection per campaign.
- Organization, campaign, shop/product, creator, and uploader ownership checks.
- Time-limited signed media URLs protected by the authenticated organization membership.
- Metadata/list endpoint that never exposes the internal storage key.

## Endpoints

```text
POST /api/video-assets                 multipart: file, organizationId, campaignId, productId?, creatorId?, thumbnail?
GET  /api/video-assets?organizationId=...&campaignId=...
GET  /api/video-assets/:id/download?expires=...&signature=...
```

The upload returns `READY` when technical validation passes and `VALIDATION_FAILED` with `validationErrors` when the file is structurally valid but violates the initial dimension/duration policy.

## Storage

Development uses `VIDEO_STORAGE_PATH` (default `.data/video-assets`). PostgreSQL stores only metadata and storage keys. Production should replace this local adapter with private object storage and a background media worker. The current runtime has no `ffmpeg`/`ffprobe`; therefore thumbnails are safely stored when supplied as an upload. Automatic frame extraction is intentionally a worker/storage-adapter extension, not a fake synchronous implementation.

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
