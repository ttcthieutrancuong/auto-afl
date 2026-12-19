# Phase 2 — Database and Security Foundation

Status: **SCHEMA COMPLETE — LOCAL MIGRATION BLOCKED BY UNAVAILABLE POSTGRESQL**

## Implemented

The Prisma schema now contains the minimum domain foundation defined by Phase 1:

- `Organization` and `OrganizationMember` for tenant ownership.
- `ShopConnection` and `ShopCredential` for TikTok Shop connection metadata and encrypted credential storage.
- `CreatorReference` for authorized or manually linked creators.
- `Product` for shop-scoped synchronized products.
- `Campaign`, `CampaignProduct`, and `CampaignCreator` for campaign ownership.
- `VideoAsset` and `TikTokVideoReference` for immutable video assets and external video identity.
- `VideoTest`, `TestRule`, `TestRun`, and `TestResult` for versioned test execution.
- `Order` and `OrderLineItem` for shop-scoped order projections.
- `AttributionSnapshot` for versioned TikTok-provided video metrics.
- `WebhookEvent` for idempotent event processing and operational audit.
- `SyncJob` for synchronization and reconciliation operations.
- `AuditLog` for security-sensitive and business-critical actions.

The existing Better Auth models remain unchanged except for explicit relations from `User` to organization membership, campaign ownership, asset uploads, test-run starts, and audit events.

## Security Decisions

- Shop access tokens are isolated in `ShopCredential`, separate from normal shop metadata.
- Credential fields are named as encrypted values and must only be written/read by server-side integration code.
- No client-facing DTO may select or serialize credential fields.
- Shop and organization ownership are represented by required foreign keys.
- External provider identifiers are unique within their provider/shop scope where appropriate.
- Webhook events have a shop-scoped idempotency key.
- Test runs store execution and result state separately.
- Historical test results retain the rule version used during execution.
- Delete behavior protects provider-owned order history and campaign history with `Restrict` where silent deletion would be unsafe.
- Sensitive webhook payloads are represented by a hash or secure storage key rather than an unrestricted JSON column.

Encryption key management, token encryption implementation, authorization checks, webhook signature verification, and OAuth are intentionally deferred to the relevant implementation phases.

## Data Integrity Decisions

- Campaigns are tied to one organization and one shop.
- Products, assets, and tests retain explicit shop/campaign relationships; application services must validate that cross-entity shop IDs match.
- A video asset is immutable for a started test. A replacement file must create a new asset version.
- Provider statuses remain strings because TikTok can add or version provider status values; internal workflow states use Prisma enums.
- Attribution metrics are snapshots, not order records.
- Amounts retain their currency.
- Direct, attributed, and indirect GMV are separate columns.
- Missing analytics values are nullable and must not be converted to zero.
- `BigInt` is used for provider counters that may exceed JavaScript safe integer ranges.
- Decimal database types are used for monetary and ratio values.

## Migration Status

### Static validation

| Check                       | Status  | Result                                           |
| --------------------------- | ------- | ------------------------------------------------ |
| Prisma formatting           | PASS    | `pnpm db:format`                                 |
| Prisma schema validation    | PASS    | `pnpm db:validate`                               |
| Prisma Client generation    | PASS    | `pnpm db:generate`                               |
| TypeScript validation       | PASS    | `pnpm typecheck`                                 |
| Local migration application | BLOCKED | PostgreSQL was not reachable at `localhost:5432` |

The migration was not marked as applied and no fake migration result was recorded. Once PostgreSQL is running, execute:

```bash
pnpm db:migrate:dev --name add_video_testing_domain
pnpm db:validate
pnpm db:generate
pnpm typecheck
```

## Deliberate Deferrals

The following are not part of Phase 2:

- TikTok OAuth.
- TikTok API clients.
- API routes.
- Organization selection UI.
- RBAC middleware.
- Token encryption library and key rotation.
- Webhook endpoint.
- Queue implementation.
- Object storage integration.
- Business seed data.
- Exact order-to-video mapping.

These deferrals prevent the schema foundation from depending on unverified TikTok contracts or prematurely implemented workflows.

## Phase 2 Exit Criteria

- [x] Domain schema is represented in Prisma.
- [x] Tenant and shop ownership fields are explicit.
- [x] Credential storage is separated from shop metadata.
- [x] External identifiers and important lookup indexes are defined.
- [x] Test definitions and test runs are separated.
- [x] Attribution snapshots are separated from orders.
- [x] Webhook idempotency is represented.
- [x] Synchronization jobs are represented.
- [x] Audit logging is represented.
- [x] Prisma validation passes.
- [x] Prisma Client generation passes.
- [x] TypeScript validation passes.
- [ ] Local migration applied — blocked until PostgreSQL is available.
- [ ] Database migration reviewed against the real local database.

Phase 2 implementation is structurally complete. The remaining database checks are environmental and must be rerun after the local PostgreSQL service is started.
