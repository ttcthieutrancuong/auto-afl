# TikTok Video Testing and Order Attribution Roadmap

## Purpose

This document defines the implementation roadmap for a future AFF module that manages TikTok video testing and measures TikTok Shop order and revenue attribution.

The roadmap is intentionally incremental. Each phase must be completed and verified before the next phase begins. TikTok API approval, scope availability, market availability, and attribution behavior must be confirmed before the implementation depends on them.

## Product Objective

AFF should eventually provide a controlled workflow to:

- Manage TikTok Shop connections.
- Manage creators, products, campaigns, and video assets.
- Validate video files and publishing requirements.
- Track video publishing and synchronization status.
- Synchronize TikTok Shop orders and order status changes.
- Read TikTok Shop video performance and attribution metrics.
- Evaluate videos against configurable test rules.
- Report attributed GMV, attributed SKU orders, clicks, views, and conversion metrics.
- Preserve a reliable audit trail for synchronization and test results.

## Important Platform Constraints

### TikTok Developer APIs

- Display API can read profile and video metadata for users who authorize the app. It is not a general-purpose public TikTok crawler.
- Content Posting API supports direct posting and draft uploads, but requires approved scopes, user authorization, rate limits, and audit requirements.
- TikTok Content Sharing Guidelines restrict API clients that are only internal utilities for accounts managed by the same team. AFF must confirm eligibility before depending on direct posting.
- Research API is not suitable for a commercial product. It is intended for approved academic, independent, or non-profit research.

References:

- [Display API Overview](https://developers.tiktok.com/docs/en/display-api-overview?enter_method=left_navigation)
- [Content Posting API Overview](https://developers.tiktok.com/docs/en/content-posting-api-overview)
- [Content Sharing Guidelines](https://developers.tiktok.com/docs/en/content-sharing-guidelines?enter_method=left_navigation)
- [Research API FAQ](https://developers.tiktok.com/docs/en/research-api-faq)

### TikTok Shop APIs

- Order API provides order list, order details, and order status webhook capabilities.
- Shop Analytics provides video-attributed GMV, attributed SKU orders, video performance, product traffic, and creator information.
- Webhooks must not be the only source of truth. Critical order state requires scheduled reconciliation.
- TikTok-attributed metrics must be distinguished from an exact `order_id` to `video_id` relationship. Do not assume that every order has a directly returned video ID.
- Direct, indirect, and attributed GMV have different definitions and must not be added together without an explicit business rule.

References:

- [TikTok Shop Order API Overview](https://partner.tiktokshop.com/docv2/page/order-api-overview)
- [TikTok Shop Order Webhooks](https://partner.tiktokshop.com/docv2/page/64f1997e93f5dc028e357341)
- [TikTok Shop Analytics API Changelog](https://partner.tiktokshop.com/docv2/page/6az7iwe9)

## Scope Definition

### In scope

- AFF dashboard module for TikTok video testing.
- TikTok Shop and creator authorization foundations.
- Product and campaign management required by video tests.
- Video asset metadata and technical validation.
- Order synchronization and reconciliation.
- Video performance and attribution snapshots.
- Configurable test rules and test run history.
- Operational dashboards, audit logs, and synchronization error handling.

### Explicitly out of scope until approved

- Arbitrary scraping of TikTok public content.
- Fake TikTok integration responses in production code.
- Guaranteed exact order-to-video mapping without an official API contract.
- Automatic bulk publishing before TikTok eligibility is confirmed.
- Research API usage for commercial data collection.
- Authentication or authorization bypasses.
- Payment, fulfillment, or seller operations unrelated to video testing.

## Implementation Phases

## Phase 0 — Product and API Feasibility

The detailed assessment and verification checklist are maintained in [docs/tiktok-video-testing-phase-0.md](tiktok-video-testing-phase-0.md).

### Goals

Confirm that the business model and target market are compatible with TikTok APIs before adding business modules.

### Tasks

- Define whether AFF is an internal tool, a multi-creator platform, or a seller/agency SaaS.
- Define the initial TikTok Shop market, starting with Vietnam if supported by the selected APIs.
- Create or verify TikTok Developer and TikTok Shop Partner applications.
- Identify required products, scopes, quotas, audit requirements, and approval status.
- Confirm whether Content Posting is permitted for the intended product model.
- Confirm whether Analytics API access is available for the target shop and account type.
- Confirm whether attribution is aggregate only or includes order-level video identifiers.
- Record all confirmed API contracts and limitations.

### Exit criteria

- Target market is documented.
- Required TikTok applications exist.
- Required scopes and approval requirements are documented.
- Unsupported assumptions are explicitly listed.
- A decision is made on whether direct posting is included in MVP.

## Phase 1 — Requirement and Domain Design

The domain specification is maintained in [docs/tiktok-video-testing-phase-1-domain-design.md](tiktok-video-testing-phase-1-domain-design.md).

### Goals

Define the business vocabulary and boundaries before changing the database or UI.

### Core actors

- Platform administrator.
- Organization administrator.
- Campaign manager.
- Analyst.
- Creator.
- TikTok Shop seller.

### Core objects

- Organization.
- Shop.
- Creator.
- Product.
- Campaign.
- Video asset.
- TikTok video.
- Video test.
- Test rule.
- Test run.
- Order.
- Order line item.
- Attribution snapshot.
- Webhook event.
- Synchronization job.
- Audit log.

### Exit criteria

- Scope and non-goals are approved.
- Object ownership and relationships are defined.
- State ownership is defined.
- Acceptance criteria exist for the MVP.

## Phase 2 — Database and Security Foundation

The current schema implementation and verification status are documented in [docs/tiktok-video-testing-phase-2-data-foundation.md](tiktok-video-testing-phase-2-data-foundation.md).

### Goals

Create the minimum production-safe data model without adding unnecessary abstractions.

### Tasks

- Add models for shops, creators, products, campaigns, video assets, tests, orders, snapshots, jobs, and audit events.
- Store external IDs with unique constraints and provider names.
- Store token metadata separately from business records.
- Encrypt TikTok access and refresh tokens at rest.
- Add organization/shop ownership boundaries.
- Add timestamps, synchronization cursors, and soft failure information where needed.
- Add idempotency keys for external events.
- Add migration and rollback documentation.

### Exit criteria

- Prisma schema validates.
- Migration applies to a clean local PostgreSQL database.
- Sensitive token values are never returned to client components.
- Unique and foreign-key constraints protect external relationships.
- Seed data does not contain production credentials.

## Phase 3 — TikTok Authorization

The current seller authorization implementation and verification status are documented in [docs/tiktok-video-testing-phase-3-authorization.md](tiktok-video-testing-phase-3-authorization.md).

### Goals

Connect a seller or creator without exposing credentials or mixing token types.

### Tasks

- Implement seller OAuth flow.
- Implement creator OAuth flow only if required by the approved scope.
- Validate OAuth `state` and callback parameters.
- Persist granted scopes and token expiry.
- Encrypt tokens before database persistence.
- Implement refresh and disconnect behavior.
- Separate seller tokens from creator tokens.
- Display connection health and missing permissions in the dashboard.

### Exit criteria

- Authorization works with an approved test application.
- Invalid callbacks are rejected.
- Expired connections are detected safely.
- No access token is logged or exposed to the browser.
- Scope mismatch produces a clear Vietnamese error message.

## Phase 4 — Shop, Product, and Creator Synchronization

Implementation details: [Phase 4 synchronization](./tiktok-video-testing-phase-4-synchronization.md)

### Goals

Build the reference data required to define a video test.

### Tasks

- Synchronize authorized shops and shop identifiers.
- Synchronize products and SKU information.
- Synchronize creator identity only when the approved API exposes it.
- Store provider timestamps and source payload hashes.
- Make synchronization repeatable and idempotent.
- Add manual synchronization and last-synced indicators.

### Exit criteria

- A connected shop can be selected in AFF.
- Products can be searched and attached to a campaign.
- Re-running synchronization does not duplicate data.
- API and validation failures are visible and recoverable.

## Phase 5 — Video Asset Management

Implementation details: [Phase 5 video assets](./tiktok-video-testing-phase-5-video-assets.md)

### Goals

Manage video files and metadata before publishing or testing.

### Tasks

- Upload and store the original video outside the database.
- Save checksum, MIME type, file size, dimensions, frame rate, duration, and storage key.
- Validate supported video requirements.
- Generate or store a thumbnail safely.
- Track asset versions without overwriting test history.
- Associate a video asset with campaign, product, creator, and test variant.

### Exit criteria

- Invalid files are rejected with actionable messages.
- Video versions remain immutable after a test run starts.
- Large files do not block the application request thread.
- Private media URLs are time-limited and access-controlled.

## Phase 6 — Publishing and Video Metadata

Implementation details: [Phase 6 publishing](./tiktok-video-testing-phase-6-publishing.md)

### Goals

Track TikTok publication state only if the approved API access supports the intended product.

### Tasks

- Decide between manual posting, draft upload, or direct posting.
- Store `publish_id`, TikTok `video_id`, creator ID, and publication timestamps.
- Track pending, published, failed, private, and removed states.
- Poll or process status webhooks according to TikTok limits.
- Prevent duplicate publication requests.
- Show the TikTok account identity before a user confirms posting.

### Exit criteria

- Publication behavior matches approved TikTok capabilities.
- Failed publication can be retried safely.
- A single video cannot accidentally create duplicate test records.
- Unaudited/private-post restrictions are represented in the UI.

## Phase 7 — Order API and Webhook Synchronization

Implementation details: [Phase 7 orders](./tiktok-video-testing-phase-7-orders.md)

### Goals

Build a reliable local order mirror for authorized shops.

### Tasks

- Subscribe to the required order-status webhook.
- Verify webhook signatures and request authenticity.
- Store raw event metadata for audit without exposing sensitive data.
- Process events idempotently.
- Update order and order-line-item state transitions.
- Add scheduled reconciliation by time window and cursor.
- Handle cancellation, refund, return, payment, and fulfillment changes.
- Add dead-letter handling for events that cannot be processed.

### Exit criteria

- Duplicate events do not duplicate orders.
- Out-of-order events do not corrupt the final state.
- Polling can repair a missed webhook.
- Order state transitions are tested.
- Customer-sensitive data is minimized and protected.

## Phase 8 — Video Analytics and Attribution

Implementation details: [Phase 8 analytics](./tiktok-video-testing-phase-8-analytics.md)

### Goals

Measure video performance using TikTok-defined attribution metrics.

### Tasks

- Implement the current supported video performance endpoints.
- Prefer the current batch video performance API where applicable.
- Store daily or interval snapshots with source version and currency.
- Store views, clicks, conversion, attributed GMV, indirect GMV, and attributed SKU orders separately.
- Store creator and product dimensions returned by the API.
- Distinguish unavailable values from zero.
- Record the data window and synchronization time.
- Do not combine metrics with different attribution definitions.

### Exit criteria

- Analytics data can be refreshed without duplicate snapshots.
- Currency and amount are stored together.
- Current-day and offline data limitations are visible.
- Reports clearly label platform-attributed values.
- API version changes can be migrated without losing historical data.

## Phase 9 — Video Test Rules and Test Runs

Implementation details: [Phase 9 test rules](./tiktok-video-testing-phase-9-test-rules.md)

### Goals

Evaluate videos consistently and preserve reproducible results.

### Rule categories

- File validation.
- Caption and hashtag validation.
- Product association validation.
- Creator authorization validation.
- Publication state validation.
- Performance threshold validation.
- Attribution threshold validation.

### Test run behavior

- Create an immutable test-run snapshot.
- Evaluate rules against a known data window.
- Store every rule result and observed value.
- Return `PASSED`, `FAILED`, `WARNING`, `BLOCKED`, or `NOT_APPLICABLE`.
- Make manual overrides explicit and auditable.
- Never silently convert missing data to zero.

### Exit criteria

- Test results are reproducible.
- A failed rule explains the expected and actual values.
- Test history remains available after a video or rule changes.
- Rule execution is covered by unit tests.

## Phase 10 — Dashboard and UX

Implementation details: [Phase 10 dashboard](./tiktok-video-testing-phase-10-dashboard.md)

### Required views

- TikTok connections.
- Shops.
- Products.
- Creators.
- Campaigns.
- Video assets.
- Video tests.
- Test-run detail.
- Orders.
- Attribution reports.
- Synchronization health.
- Audit logs.

### UX requirements

- Vietnamese user-facing text.
- Clear connection and permission states.
- Explicit loading, empty, error, success, and unavailable-data states.
- Clear distinction between TikTok attribution and exact internal mapping.
- Stable table row keys and server-side pagination.
- Accessible keyboard navigation and focus states.
- Responsive Ant Design layout.
- No fake metrics or fabricated orders.

### Exit criteria

- A user can understand why a video passed or failed.
- A user can identify stale or unavailable data.
- Destructive or external actions require confirmation.
- Dashboard permissions are enforced on the server.

## Phase 11 — Reliability, Security, and Observability

Implementation details: [Phase 11 reliability](./tiktok-video-testing-phase-11-reliability.md)

### Tasks

- Add structured logs without secrets or sensitive customer data.
- Add request IDs and provider response IDs.
- Add job metrics and failure alerts.
- Add rate-limit handling and bounded retries.
- Add circuit-breaking behavior only if evidence justifies it.
- Add token health monitoring.
- Add audit logging for authorization, publishing, test overrides, and data exports.
- Add retention and deletion rules for video files and personal data.
- Run dependency and security reviews.

### Exit criteria

- Failed integrations are diagnosable.
- Retry behavior does not duplicate mutations.
- Sensitive data is excluded from normal logs.
- Operational owners can identify and replay failed synchronization jobs safely.

## Phase 12 — Testing and Production Readiness

### Required tests

- Unit tests for validation, attribution mapping, state transitions, and rule evaluation.
- Integration tests for OAuth, webhook verification, synchronization, and API parsing.
- Component tests for important dashboard states.
- End-to-end tests for the main operator workflow.
- Regression tests for every production bug with lasting value.

### Production checklist

- [ ] TikTok app approval and required scopes confirmed.
- [ ] Target market availability confirmed.
- [ ] Database migrations reviewed and applied safely.
- [ ] Secrets configured outside source control.
- [ ] OAuth redirect URLs use HTTPS in production.
- [ ] Webhook endpoint is authenticated and idempotent.
- [ ] Reconciliation jobs are enabled.
- [ ] Rate limits and retries are bounded.
- [ ] Logs exclude secrets and unnecessary personal data.
- [ ] Backup and recovery procedures exist.
- [ ] `pnpm lint` passes.
- [ ] `pnpm typecheck` passes.
- [ ] `pnpm format:check` passes.
- [ ] `pnpm check` passes.
- [ ] `pnpm build` passes.
- [ ] Relevant automated tests pass.
- [ ] Manual browser verification passes.

## Recommended MVP Order

The first implementation should be deliberately small:

1. Confirm TikTok Shop API access and target-market eligibility.
2. Design and migrate Shop, Product, Campaign, Video, Order, and Attribution models.
3. Implement seller OAuth and secure token storage.
4. Implement Shop and Product synchronization.
5. Implement Order API synchronization and webhook reconciliation.
6. Implement video asset upload and technical validation.
7. Implement manual video-to-campaign/product association.
8. Implement TikTok video analytics synchronization.
9. Implement basic video test rules and test-run history.
10. Implement dashboard reporting and synchronization health.
11. Evaluate Content Posting API eligibility separately before adding automatic publishing.

## Definition of Success

The first production-ready version is successful when an authorized operator can:

1. Connect an eligible TikTok Shop securely.
2. Select a product and create a campaign.
3. Add a video asset and run technical validation.
4. Associate the video with the campaign and creator.
5. Synchronize orders reliably.
6. Synchronize TikTok video performance.
7. View TikTok-attributed GMV and attributed SKU orders.
8. Understand which data is exact, attributed, delayed, unavailable, or failed.
9. Reconcile synchronization failures without corrupting data.
10. Review a complete audit trail.

## Working Rule for Future Implementation

Each future task must identify its phase, scope, acceptance criteria, affected models and routes, relevant API contract, security risks, and verification commands before implementation. Do not proceed to a later phase while an earlier phase has an unresolved correctness or authorization blocker.
