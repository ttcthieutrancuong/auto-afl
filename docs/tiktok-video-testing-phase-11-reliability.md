# Phase 11 — Reliability, Security, and Observability

Status: **IMPLEMENTED — OPERATIONAL SAFETY MVP**

## Implemented

- Structured JSON logs through `src/lib/observability/logger.ts`.
- Sensitive-key filtering for tokens, secrets, authorization headers, cookies, passwords, raw payloads, and customer contact fields.
- Request IDs added to API requests and responses by `src/middleware.ts`.
- TikTok provider request logs include path, method, duration, attempt count, HTTP status, and provider `request_id`, but never signed URLs or credentials.
- TikTok API calls have a 15-second timeout.
- Bounded retry policy: at most three attempts for read-style GET/POST calls, exponential backoff capped at two seconds, and bounded `Retry-After` handling for HTTP 429/5xx responses.
- Webhook configuration `PUT` calls are not retried automatically because they are external mutations.
- Token refresh failures mark the shop `REAUTH_REQUIRED` and store a bounded operational error message.
- OAuth success is audit logged with actor, shop count, and scope count; tokens are excluded.
- `/api/operations/health?organizationId=...` reports failed jobs, failed webhooks, stale running jobs, shop token health, and retention cutoffs.
- Retention policy is explicit and configurable through environment variables.

## Operational health endpoint

```text
GET /api/operations/health?organizationId=...
```

The endpoint is organization-scoped and returns only operational metadata. It does not return tokens, credentials, raw webhook payloads, or customer-sensitive order fields.

## Retry and idempotency boundary

Read synchronization requests can retry within a bounded budget. Mutating provider operations are not automatically retried. Order/webhook writes continue to rely on database uniqueness and idempotency keys from Phases 7–8, so a retry does not create duplicate order, event, or snapshot records.

## Retention defaults

```dotenv
VIDEO_ASSET_RETENTION_DAYS=365
WEBHOOK_EVENT_RETENTION_DAYS=180
AUDIT_LOG_RETENTION_DAYS=730
```

Retention policy is reporting-only in this phase; deletion jobs must be reviewed and scheduled separately. Generic retention must never delete synchronized orders or attribution history, and video files may only be deleted after checking active test-run references.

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
