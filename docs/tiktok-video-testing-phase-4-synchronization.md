# Phase 4 — Shop, Product, and Creator Synchronization

Status: **IMPLEMENTED — RUNTIME VERIFICATION REQUIRES POSTGRESQL AND TIKTOK CREDENTIALS**

## Implemented

- Seller-scoped TikTok Shop API client with request signing and encrypted-token reads.
- Access-token refresh before an API call when the token is expired or near expiry.
- Idempotent shop synchronization using the provider shop ID.
- Idempotent product and SKU synchronization using `(shopConnectionId, providerProductId)` and `(productId, providerSkuId)`.
- SHA-256 source payload hashes for shop, product, and SKU records.
- Provider update timestamps and last-sync indicators.
- Persisted `SyncJob` success/failure state and the last shop synchronization error.
- Manual synchronization endpoint:
  - `POST /api/integrations/tiktok-shop/sync` with `{ organizationId, shopConnectionId, type: "SHOP" | "PRODUCT" }`
  - `GET /api/integrations/tiktok-shop/sync?organizationId=...`
- Product search endpoint:
  - `GET /api/integrations/tiktok-shop/products?organizationId=...&shopConnectionId=...&q=...`
- Organization membership and admin/manager authorization on every synchronization/read endpoint.

## TikTok API scope

Enable `Shop Authorized Information (seller.authorization.info)` for shop synchronization and `Product Basic (seller.product.basic)` for product synchronization in Partner Center → App & Service → Manage scope. Product search is `POST /product/202309/products/search`; it is shop-scoped and requires `shop_cipher` plus the seller access token.

Creator synchronization remains intentionally deferred. The current Seller inhouse app is authorized as `user_type=0`; creator identity requires a separately approved creator/API authorization flow and must not be inferred from seller data.

## Operational behavior

- Repeating a sync updates existing rows and does not create duplicates.
- Provider tokens and secrets never appear in API responses.
- Provider error messages are bounded before persistence.
- A failed sync remains visible in `SyncJob` and `ShopConnection.lastSyncError*` for recovery.
- The product endpoint returns only organization-scoped product and SKU projections.

## Verification

Run:

```bash
pnpm db:format
pnpm db:validate
pnpm db:generate
pnpm lint
pnpm typecheck
pnpm format:check
pnpm build
```

Apply the generated Prisma migration only after the configured PostgreSQL instance is available. Then authorize the test shop, enable the two scopes above, call the manual sync endpoint, and confirm that a second call updates the same rows rather than inserting duplicates.
