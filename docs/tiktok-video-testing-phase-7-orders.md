# Phase 7 — Order API and Webhook Synchronization

Status: **IMPLEMENTED — ORDER MIRROR MVP**

## Provider contract

AFF uses TikTok Shop Order API version `202309` with the `seller.order.info` capability. The polling endpoint is:

```text
POST https://open-api.tiktokglobalshop.com/order/202309/orders/search
```

The provider recommends combining order-status webhooks with periodic polling because webhook delivery can be delayed or missed. AFF therefore treats polling as reconciliation, not as an optional fallback.

Webhook signature verification follows the Partner Center contract:

```text
signature = HMAC-SHA256(app_key + raw_request_body, app_secret)
```

The `Authorization` header contains the lowercase hexadecimal digest. The raw body is hashed and verified before JSON parsing; comparison is constant-time.

References:

- [TikTok Shop Order API overview](https://partner.tiktokshop.com/docv2/page/order-api-overview)
- [TikTok Shop webhook and event configuration](https://partner.tiktokshop.com/docv2/page/64f1997e93f5dc028e357341)
- [TikTok Shop common API parameters](https://partner.tiktokshop.com/docv2/page/common-parameters)

## Implemented

- `Order` and `OrderLineItem` mirror provider order and line-item state without storing buyer-sensitive fields.
- `POST /api/integrations/tiktok-shop/orders/sync` performs an update-window reconciliation using the `202309` order search API.
- `PUT /api/integrations/tiktok-shop/webhooks` subscribes one shop to `ORDER_STATUS_CHANGE` using the configured public callback URL.
- `POST /api/webhooks/tiktok-shop` verifies the request signature, resolves the shop, and processes order-status events.
- Webhook events store hashes and processing metadata only; raw payloads are not persisted.
- `WebhookEvent` provides an auditable processing/dead-letter record with retry count and error information.
- `OrderStatusEvent` gives each shop an idempotency key and records whether a transition was accepted or ignored as out-of-order.
- Duplicate webhook deliveries do not create duplicate orders or line items.
- Older event timestamps cannot overwrite a newer order status.
- Product links are resolved from the already-synced local product mirror when a provider product ID is present.
- `GET /api/integrations/tiktok-shop/webhooks?organizationId=...` exposes safe event metadata for operations review.

## Environment

```dotenv
TIKTOK_SHOP_WEBHOOK_URL="https://your-public-domain.example/api/webhooks/tiktok-shop"
```

The callback must be an HTTPS URL reachable by TikTok Shop. Localhost is suitable for local polling, but it cannot receive production webhooks without a secure tunnel or deployed endpoint.

## Operational flow

1. Authorize a seller shop with the existing Phase 3 flow.
2. Ensure the app has the order-information scope.
3. Set `TIKTOK_SHOP_WEBHOOK_URL` and call the webhook configuration endpoint.
4. Run the order sync endpoint on a schedule, normally with an overlap window.
5. Review failed webhook records through the webhook events endpoint and repair them with a reconciliation sync.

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

The migration is committed to the repository but must be applied against a reachable PostgreSQL instance with `pnpm db:migrate:deploy`.
