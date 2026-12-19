# Phase 10 — Dashboard and UX

Status: **IMPLEMENTED — OPERATIONS DASHBOARD MVP**

## Implemented views

The dashboard now provides one responsive operator workspace with anchored sections for:

- TikTok connections and shops.
- Products, creators, campaigns, and video assets.
- Video tests and recent test runs.
- Orders and attribution snapshot counts.
- Synchronization jobs and failed webhook health.

The navigation stays in one dashboard surface so operators can move between sections without losing organization context. The organization selector is shown when the signed-in user belongs to multiple active organizations.

## UX behavior

- Vietnamese user-facing labels.
- Ant Design responsive grid and tables.
- Loading skeleton while the dashboard query is pending.
- Empty states for missing shops, jobs, and test runs.
- Error state with retry action.
- Refresh action without a full page navigation.
- Token health, shop status, sync status, webhook failures, and test results use explicit status tags.
- Attribution is explicitly labeled as TikTok-provided data, not exact order-to-video mapping.
- No secrets, access tokens, raw webhook payloads, or customer-sensitive fields are returned to the dashboard.
- The dashboard API verifies active organization membership server-side and only queries records inside the selected organization.

## API

```text
GET /api/dashboard/overview
GET /api/dashboard/overview?organizationId=...
```

The API returns safe aggregate counts, shop health metadata, recent sync jobs, and recent test runs. It intentionally does not return full order payloads or attribution monetary details in the overview response.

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

Phase 10 is a dashboard/reporting slice. Database migrations from earlier phases remain separate and must be deployed with `pnpm db:migrate:deploy` when PostgreSQL is available.
