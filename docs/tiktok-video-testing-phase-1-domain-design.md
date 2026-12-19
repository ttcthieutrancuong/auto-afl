# Phase 1 — TikTok Video Testing Domain Design

Status: **COMPLETE AS A PROVISIONAL DOMAIN SPECIFICATION**

Assessment basis: [Phase 0 Feasibility Assessment](tiktok-video-testing-phase-0.md)

## 1. Purpose

This document defines the product boundary, business vocabulary, ownership rules, state models, data flow, acceptance criteria, and non-goals for the first AFF TikTok video testing module.

Phase 1 is a specification phase. It does not add Prisma models, TikTok API clients, routes, or business UI. Those changes belong to later phases after the domain decisions in this document are accepted.

## 2. Product Decision

AFF will be designed as a dashboard for an e-commerce system integrator or agency that manages authorized TikTok Shops and video-testing campaigns.

The first supported business flow is:

```text
Authorized Shop
    → Product and creator references
    → Campaign
    → Video asset and TikTok video reference
    → Video test rules and test run
    → TikTok Shop orders and analytics snapshots
    → Attribution-based report
```

### 2.1 Product assumptions

These assumptions are intentionally explicit and must be confirmed before Phase 2:

| Assumption        | Decision                                 | Reason                                                   |
| ----------------- | ---------------------------------------- | -------------------------------------------------------- |
| Initial market    | Vietnam local TikTok Shop                | Phase 0 confirmed Vietnam development-shop support       |
| Product model     | Multi-tenant integrator/agency dashboard | Supports authorized shops rather than one hardcoded shop |
| Attribution model | TikTok-provided attribution first        | Exact order-to-video mapping is not confirmed            |
| Publishing model  | Manual publication in MVP                | Content Posting eligibility is not confirmed             |
| Authentication    | Existing AFF authentication foundation   | Better Auth already protects the dashboard               |
| Authorization     | Organization and shop ownership boundary | Required before storing seller data                      |
| Business data     | Real external data only                  | No fake orders, metrics, or TikTok responses             |

### 2.2 Product non-goals for the first release

- Public TikTok content scraping.
- Research API integration.
- Automatic mass publishing.
- Automatic content generation.
- Ad campaign management.
- Payment and settlement management.
- Fulfillment management.
- Customer support or messaging.
- Guaranteed exact `order_id` to `video_id` mapping.
- Cross-border and multi-market replication.
- Complex experimentation statistics before reliable source data exists.

## 3. Business Objective

An authorized operator must be able to manage a campaign containing a product and one or more video variants, validate video readiness, track a TikTok video reference, synchronize TikTok Shop orders and performance data, and understand whether the video meets defined test criteria.

The system must clearly distinguish:

```text
Technical video validation
TikTok publication state
Order synchronization state
TikTok attribution metrics
Test evaluation result
```

These are different states and must not be represented by one overloaded status field.

## 4. Actors and Responsibilities

### 4.1 Platform administrator

Responsible for platform-level operational access, organization support, and system diagnostics. This actor is not automatically allowed to view seller data without an organization/shop permission.

### 4.2 Organization administrator

Responsible for organization membership, shop connections, access assignment, and campaign ownership.

### 4.3 Campaign manager

Responsible for campaigns, products, creators, video assets, test rules, and test runs within permitted shops.

### 4.4 Analyst

Responsible for reading video performance, attribution reports, test results, synchronization health, and audit information. An analyst cannot connect or disconnect a shop by default.

### 4.5 Operator

Responsible for operational actions such as starting synchronization, retrying failed jobs, importing a TikTok video reference, and reviewing failed tests. Operator access is narrower than organization administration.

### 4.6 TikTok Shop seller

An external party that authorizes AFF to access its Shop data. A seller is represented by an authorized Shop connection, not by a local AFF user account unless the product later requires an invitation flow.

### 4.7 Creator

A creator associated with a TikTok video or campaign. Creator identity and video access must only be stored when provided through an approved API flow or explicitly entered by an authorized operator.

## 5. Tenant and Ownership Boundaries

The first data model must be tenant-safe even if the first deployment has one organization.

```text
Organization
  ├── OrganizationMember
  ├── ShopConnection
  │     ├── Product
  │     ├── CreatorReference
  │     ├── Order
  │     └── AttributionSnapshot
  └── Campaign
        ├── CampaignProduct
        ├── CampaignCreator
        ├── VideoAsset
        └── VideoTest
```

### Ownership rules

- Every business record belongs to one organization, directly or through a shop.
- A user can only access records through an active organization membership.
- Shop data can only be accessed through the organization that authorized the shop.
- A campaign cannot combine products from shops in different organizations.
- An order cannot be manually reassigned to another shop.
- External IDs are unique within their provider and shop scope, not necessarily globally.
- TikTok access tokens belong to a shop or creator connection and are never part of a browser-facing DTO.

## 6. Domain Objects

### 6.1 Organization

Represents the tenant that owns AFF data.

Required concepts:

- Stable internal ID.
- Display name.
- Status.
- Created and updated timestamps.

### 6.2 OrganizationMember

Connects an AFF user to an organization and grants an application role.

Required concepts:

- Organization ID.
- User ID.
- Role.
- Membership status.
- Created and updated timestamps.

The role is an application permission input, not a substitute for server-side authorization checks.

### 6.3 ShopConnection

Represents an authorized TikTok Shop connection.

Required concepts:

- Organization ID.
- Provider name.
- TikTok seller/shop external ID.
- `shop_cipher` reference.
- Market/country code.
- Connection status.
- Granted scopes.
- Token expiry metadata.
- Last successful synchronization time.
- Last synchronization error summary.

Sensitive token material must be stored separately and encrypted. The domain object exposed to the UI must contain only safe connection health information.

### 6.4 CreatorReference

Represents a creator relevant to a campaign or TikTok video.

Required concepts:

- Organization ID.
- Optional ShopConnection ID.
- Provider.
- TikTok creator/open ID when available.
- Display name.
- Authorization status.
- Last known synchronization time.

Creator records must not claim authorization when the creator has only been entered manually.

### 6.5 Product

Represents a synchronized TikTok Shop product.

Required concepts:

- ShopConnection ID.
- Provider product ID.
- Product title.
- Listing status.
- Product URL when available.
- Currency when provided.
- Last provider update time.
- Last synchronization time.

SKU details should be modeled only when the first Order API and product requirements demonstrate that SKU-level testing is needed. The MVP must preserve external SKU identifiers in order line items.

### 6.6 Campaign

Represents a bounded video-testing initiative.

Required concepts:

- Organization ID.
- ShopConnection ID.
- Name.
- Objective.
- Status.
- Start and end dates.
- Owner.
- Description.
- Created and updated timestamps.

Campaign status:

```text
DRAFT
ACTIVE
PAUSED
COMPLETED
ARCHIVED
```

Rules:

- A draft campaign can be edited freely.
- An active campaign can receive new video tests but should not silently change historical test definitions.
- A completed campaign is read-only except for notes or corrective metadata.
- Archived campaigns remain queryable for audit and reporting.

### 6.7 CampaignProduct

Associates a campaign with one or more products from the same shop.

Rules:

- The product must belong to the campaign shop.
- A product can be associated once per campaign.
- Removing a product must not delete historical test or order data.

### 6.8 VideoAsset

Represents a video file stored by AFF before or alongside TikTok publication.

Required concepts:

- Organization ID.
- Campaign ID.
- Product association when required by the campaign.
- Creator association when known.
- File storage key.
- File checksum.
- MIME type.
- File size.
- Width and height.
- Frame rate.
- Duration.
- Thumbnail reference.
- Asset version.
- Validation status.

Video asset status:

```text
UPLOADING
READY
VALIDATION_FAILED
ARCHIVED
```

An asset is immutable for a started test run. A new file creates a new asset version rather than changing the bytes used by a historical test.

### 6.9 TikTokVideoReference

Represents the TikTok-side video identity associated with an AFF video asset.

Required concepts:

- Video asset ID.
- TikTok video ID.
- Creator/open ID when available.
- Publication state.
- TikTok URL or embed reference when permitted.
- Published-at timestamp when available.
- Last metadata synchronization time.
- Source method: manual, Display API, or Content Posting API.

Publication state:

```text
NOT_LINKED
PENDING
PRIVATE
PUBLIC
FAILED
REMOVED
UNKNOWN
```

`PUBLIC` must only be set from a trusted provider response or an explicitly verified operator action. It must not be inferred from the presence of a URL.

### 6.10 VideoTest

Represents the test definition for one video variant in a campaign.

Required concepts:

- Campaign ID.
- Video asset ID.
- Optional TikTok video reference ID.
- Product ID.
- Test name or variant key.
- Test definition version.
- Status.
- Test window.
- Rule set reference.

Video test status:

```text
DRAFT
READY
RUNNING
PASSED
FAILED
BLOCKED
ARCHIVED
```

Rules:

- A test cannot run without a valid video asset.
- A performance test cannot run until its required data window is available.
- A test definition is versioned when rules change.
- A historical test run keeps the rule snapshot used at execution time.

### 6.11 TestRule

Represents one explicit evaluation rule.

Supported initial rule categories:

```text
VIDEO_FILE
VIDEO_METADATA
PRODUCT_ASSOCIATION
CREATOR_AUTHORIZATION
PUBLICATION_STATE
PERFORMANCE_THRESHOLD
ATTRIBUTION_THRESHOLD
```

Each rule must define:

- Stable rule key.
- Human-readable Vietnamese label.
- Input metric or property.
- Operator.
- Expected value.
- Unit where relevant.
- Severity.
- Active state.

Initial operators:

```text
EQUALS
NOT_EQUALS
GREATER_THAN
GREATER_THAN_OR_EQUAL
LESS_THAN
LESS_THAN_OR_EQUAL
IN
EXISTS
```

The first release should avoid a general expression language. Rules should be represented by a typed discriminated union and validated by Zod.

### 6.12 TestRun

Represents one execution of a video test against a fixed data window and rule snapshot.

Required concepts:

- Video test ID.
- Started-by user or system job.
- Execution status.
- Started and completed timestamps.
- Data window start and end.
- Result summary.
- Rule-set version.
- Failure summary when applicable.

Execution status:

```text
QUEUED
RUNNING
COMPLETED
FAILED
CANCELLED
```

Result status:

```text
PASSED
FAILED
WARNING
BLOCKED
NOT_APPLICABLE
```

### 6.13 TestResult

Represents the observable result of one rule during a test run.

Required concepts:

- Test run ID.
- Rule key and rule version.
- Result status.
- Expected value.
- Actual value.
- Unit.
- Evidence/source reference.
- Error code when evaluation could not complete.

Missing provider data must produce `BLOCKED` or `NOT_APPLICABLE` according to the rule policy. It must not be converted to zero.

### 6.14 Order

Represents a TikTok Shop order synchronized from an authorized shop.

Required concepts:

- ShopConnection ID.
- Provider order ID.
- Order status.
- Payment status when provided.
- Currency.
- Monetary amounts as provider-defined values.
- Provider created and updated timestamps.
- Last synchronization time.
- Raw event/reference identifiers for audit.

An order is provider-owned. AFF cannot invent, merge, or manually move an order between shops.

### 6.15 OrderLineItem

Represents a product/SKU item within an order.

Required concepts:

- Order ID.
- Provider order line item ID.
- Provider product ID.
- Provider SKU ID when available.
- Quantity.
- Line amounts and currency.

### 6.16 AttributionSnapshot

Represents a point-in-time snapshot of TikTok-provided video attribution metrics.

Required concepts:

- ShopConnection ID.
- Optional TikTok video ID.
- Optional creator/open ID.
- Optional product ID.
- Data interval start and end.
- Provider API version.
- Snapshot type.
- Currency.
- Direct video GMV.
- Video-attributed GMV.
- Indirect video GMV.
- Attributed SKU orders.
- Views.
- Product clicks.
- Product impressions.
- Conversion rate.
- Source synchronization timestamp.

Attribution snapshots are metrics, not individual orders. A separate optional mapping is allowed only if a future official API contract explicitly provides order-level attribution.

### 6.17 WebhookEvent

Represents a received TikTok Shop event.

Required concepts:

- ShopConnection ID.
- Provider event ID or deterministic idempotency key.
- Event type.
- Received timestamp.
- Signature verification result.
- Processing status.
- Retry count.
- Redacted payload or secure payload reference.
- Processing error code.

### 6.18 SyncJob

Represents a synchronization or reconciliation operation.

Required concepts:

- Organization and shop scope.
- Job type.
- Status.
- Cursor or time window.
- Started and completed timestamps.
- Attempt count.
- Provider request ID where available.
- Error category.

### 6.19 AuditLog

Represents a security or business action that must be traceable.

Initial audited actions:

- Shop connected or disconnected.
- Permission scope changed.
- Video imported or linked.
- Test rule changed.
- Test run manually overridden.
- Synchronization started, retried, or cancelled.
- Sensitive report exported.

## 7. State Ownership

| State                       | Source of truth                      | Storage                                         |
| --------------------------- | ------------------------------------ | ----------------------------------------------- |
| Authentication session      | Better Auth                          | PostgreSQL session tables                       |
| Organization membership     | AFF                                  | PostgreSQL                                      |
| TikTok shop authorization   | TikTok OAuth + AFF connection record | Encrypted server storage + metadata             |
| Product identity/status     | TikTok Shop                          | AFF synchronized projection                     |
| Order state                 | TikTok Shop Order API                | AFF synchronized projection with reconciliation |
| Webhook delivery state      | AFF                                  | PostgreSQL event record                         |
| Video file bytes            | AFF object storage                   | Object storage                                  |
| TikTok video identity       | TikTok / authorized operator         | AFF external reference                          |
| Attribution metrics         | TikTok Shop Analytics                | Immutable AFF snapshots                         |
| Test definition             | AFF                                  | PostgreSQL                                      |
| Test result                 | AFF execution                        | PostgreSQL                                      |
| Filters and reporting range | URL state                            | URL via nuqs                                    |
| Form draft values           | Ant Design Form                      | Local component state                           |

API data must not be duplicated into Zustand or unrelated client state.

## 8. Main Data Flows

### 8.1 Connect a shop

```text
User starts connection
    → AFF creates OAuth state
    → TikTok authorization
    → AFF validates callback state
    → AFF exchanges authorization code server-side
    → AFF stores encrypted token and granted scopes
    → AFF obtains authorized shop metadata
    → AFF shows connection health
```

### 8.2 Create a video test

```text
User selects shop
    → Selects product
    → Creates campaign or selects existing campaign
    → Uploads video asset
    → AFF validates technical metadata
    → User links/imports TikTok video when available
    → User selects test rules
    → AFF creates immutable test definition version
```

### 8.3 Synchronize orders

```text
TikTok webhook arrives
    → Verify signature
    → Check idempotency
    → Persist event receipt
    → Update order projection
    → Mark event processed

Scheduled reconciliation
    → Request provider order window
    → Upsert orders and line items
    → Record cursor/window
    → Mark stale or failed records
```

### 8.4 Synchronize analytics

```text
Select eligible TikTok videos
    → Request supported Analytics endpoint
    → Validate response with Zod
    → Store a versioned attribution snapshot
    → Preserve amount/currency and interval
    → Recalculate reports from snapshots
```

### 8.5 Run a test

```text
User starts test
    → Validate ownership and prerequisites
    → Freeze rule and data-window snapshot
    → Evaluate technical rules
    → Evaluate provider metrics
    → Store each TestResult
    → Calculate overall result
    → Write audit record
```

## 9. Business Invariants

These rules must be enforced at the application boundary and, where practical, by database constraints:

1. A campaign belongs to exactly one organization and one shop.
2. A campaign product belongs to the same shop as the campaign.
3. A video asset cannot reference a product from another shop.
4. A test run cannot be started for an archived test.
5. A test run cannot use mutable rule definitions after it starts.
6. A test cannot be marked passed when a blocking rule is unresolved.
7. Missing analytics data cannot be interpreted as zero.
8. Provider amounts must always retain their currency.
9. Direct, indirect, and attributed GMV must remain separate.
10. Webhook processing must be idempotent.
11. A synchronized order cannot be assigned manually to another shop.
12. A client request cannot select an organization or shop outside the current session's permissions.
13. Access tokens and refresh tokens never cross a server/client boundary.
14. Historical test results cannot change when a current rule is edited.
15. A manually entered TikTok video is marked as manually linked until provider verification succeeds.

## 10. Relevant Cases

### Happy cases

- A seller authorizes an eligible Vietnam development shop.
- Products synchronize successfully.
- A valid video asset passes technical validation.
- A TikTok video ID is linked and verified.
- Orders and analytics synchronize successfully.
- All required rules pass.

### Alternative cases

- The operator uploads a video and publishes manually outside AFF.
- The creator authorizes Display API but not Content Posting.
- Analytics arrives later than order data.
- A campaign has multiple video variants for one product.
- A shop reconnects with an expanded scope set.

### Edge cases

- Same provider order is delivered by webhook more than once.
- Webhook events arrive out of order.
- A video cover URL expires.
- A video is deleted or changed to private.
- A product is no longer listed.
- The same external ID appears in different shops.
- A metric is unavailable for the current day.
- A ratio is returned as a decimal and displayed as a percentage.
- A monetary value has a currency different from the report default.
- A video has no analytics data for the selected interval.

### Negative and error cases

- OAuth callback state is invalid.
- Required scope is missing.
- Shop token is expired or revoked.
- Webhook signature is invalid.
- Provider returns a rate-limit response.
- Provider returns malformed or unexpected data.
- Product does not belong to the selected shop.
- Video file fails codec or dimension validation.
- User attempts to access another organization.
- Test is started before required provider data exists.

### Concurrency cases

- Two operators start the same synchronization job.
- A webhook and scheduled reconciliation update the same order concurrently.
- Two operators edit the same campaign.
- A test is started while its rule definition is being edited.

Required solution direction:

- Idempotency keys.
- Database unique constraints.
- Server-side authorization on every mutation.
- Explicit optimistic-concurrency or last-write policy for editable resources.
- Immutable test-run snapshots.

## 11. MVP Acceptance Criteria

### Product

- [ ] Product is defined as an authorized Vietnam TikTok Shop dashboard workflow.
- [ ] Attribution reporting is clearly described as TikTok-provided attribution.
- [ ] Exact order-to-video mapping is not promised without official evidence.
- [ ] Content Posting is excluded until eligibility is confirmed.

### Domain

- [ ] Organizations and shop ownership are explicit.
- [ ] Shop, product, campaign, video, test, order, analytics, webhook, job, and audit concepts are separated.
- [ ] External identifiers are scoped by provider and shop where required.
- [ ] Status fields are separated by concern.
- [ ] Historical test runs are immutable.

### Data flow

- [ ] Order synchronization uses webhook plus reconciliation.
- [ ] Analytics is stored as versioned snapshots.
- [ ] Missing metrics are not converted to zero.
- [ ] Amount and currency are stored together.
- [ ] TikTok tokens remain server-only and encrypted.

### Quality

- [ ] Relevant happy, edge, error, and concurrency cases are documented.
- [ ] Phase 2 can create a minimal schema without inventing business rules.
- [ ] No database model, API route, UI, or dependency has been added in Phase 1.

## 12. Phase 2 Input and Open Decisions

The following decisions must be confirmed before implementing Prisma models:

1. Is AFF a multi-seller SaaS, an agency tool, or a single-shop internal tool?
2. Will an organization be the top-level tenant in the first release?
3. Are multiple shops allowed per organization?
4. Is creator OAuth required in the first MVP, or will creators be manually linked?
5. Is manual TikTok publication acceptable for the MVP?
6. Which exact TikTok Shop Analytics endpoints and scopes are available to the real app?
7. Is the first report based on daily attribution snapshots or shorter intervals?
8. Which order statuses and monetary fields are required for the first dashboard?
9. Which user roles must be enforced in the first release?
10. What retention period is required for video files, webhook payloads, and analytics snapshots?

Until these decisions are answered, Phase 2 should use the documented defaults: multi-tenant organization boundary, one or more shops per organization, manual publication, seller authorization first, daily attribution snapshots, and server-side roles.

## 13. Phase 1 Completion Result

| Criterion                        | Status        | Details                                                                     |
| -------------------------------- | ------------- | --------------------------------------------------------------------------- |
| Business objective               | PASS          | Defined around video testing and TikTok-attributed commerce metrics         |
| Scope and non-goals              | PASS          | Explicitly documented                                                       |
| Actors                           | PASS          | Platform, organization, campaign, analyst, operator, seller, creator        |
| Domain objects                   | PASS          | Defined with responsibilities and required concepts                         |
| Ownership boundaries             | PASS          | Organization and shop isolation specified                                   |
| State ownership                  | PASS          | Provider, AFF, URL, form, and server boundaries specified                   |
| Data flows                       | PASS          | Authorization, test, order, analytics, and execution flows specified        |
| Relevant cases                   | PASS          | Happy, alternative, edge, negative, error, and concurrency cases documented |
| Acceptance criteria              | PASS          | MVP checklist provided                                                      |
| Exact attribution contract       | NOT CONFIRMED | Intentionally not assumed; requires Phase 0 external verification           |
| TikTok scopes and account access | NOT RUN       | Requires user-owned Partner Center access                                   |

Phase 1 is ready for Phase 2 once the open product decisions are confirmed. The next implementation phase should create only the minimum Prisma schema required by this document and should not add OAuth, API clients, or UI flows beyond the approved scope.
