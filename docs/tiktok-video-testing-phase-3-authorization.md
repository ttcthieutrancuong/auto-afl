# Phase 3 — TikTok Shop Seller Authorization

Status: **IMPLEMENTED — EXTERNAL OAUTH TEST NOT RUN**

## Scope

Phase 3 adds the server-side foundation for connecting an authorized TikTok Shop seller to an AFF organization. It does not implement product/order synchronization, creator authorization, dashboard screens, or automatic video publishing.

## Implemented Components

### OAuth state

- Generates 32-byte unpredictable state values server-side.
- Stores only a SHA-256 hash of the state in PostgreSQL.
- Binds state to the current user and organization.
- Stores a safe internal return path.
- Expires state after 10 minutes.
- Consumes state atomically and only once.
- Rejects expired, replayed, invalid, or provider-mismatched state.

### Seller OAuth routes

Start authorization:

```text
GET /api/integrations/tiktok-shop/connect?organizationId={id}&returnPath=/dashboard
```

Callback:

```text
GET /api/integrations/tiktok-shop/callback
```

The start route requires an authenticated AFF session and an active organization membership with `ADMIN` or `MANAGER` role. The callback uses the persisted state to identify the organization and does not trust an organization ID supplied by the browser.

### Token exchange

- Uses the configured TikTok Shop token endpoint.
- Sends `app_key`, `app_secret`, `auth_code`, and `grant_type=authorized_code` server-side.
- Requires a successful provider response.
- Requires `user_type = 0` for a seller token.
- Persists granted scopes.
- Rejects an authorization response that does not contain a seller identity.

### Authorized shop discovery

After token exchange, the server calls the versioned Get Authorized Shops endpoint and validates the provider response. Every returned shop is stored separately under the authorized organization.

The integration records:

- Provider shop ID.
- `shop_cipher`.
- Shop name.
- Market/region.
- Provider user ID and user type.
- Granted scopes.
- Access-token and refresh-token expiry metadata.

### Credential storage

Access and refresh tokens are encrypted with AES-256-GCM before being written to `ShopCredential`.

The encryption payload contains:

```text
base64url(iv).base64url(authTag).base64url(ciphertext)
```

The encryption key is supplied through `TOKEN_ENCRYPTION_KEY` as exactly 32 bytes encoded by 64 hexadecimal characters. The key is never generated, logged, or committed by the application.

### Refresh foundation

`refreshSellerToken(shopConnectionId, organizationId)`:

- Loads the connection only within the specified organization.
- Decrypts the refresh token server-side.
- Calls the configured refresh endpoint.
- Verifies that the refreshed identity remains a seller.
- Re-encrypts the new token pair.
- Updates expiry, scopes, and connection health.

## Environment Configuration

Copy the following variables into `.env.local` and replace the empty values with credentials from TikTok Shop Partner Center:

```env
TIKTOK_SHOP_APP_KEY=
TIKTOK_SHOP_APP_SECRET=
TIKTOK_SHOP_SERVICE_ID=
TIKTOK_SHOP_AUTHORIZATION_URL=
TIKTOK_SHOP_TOKEN_URL="https://auth.tiktok-shops.com/api/v2/token/get"
TIKTOK_SHOP_REFRESH_URL="https://auth.tiktok-shops.com/api/v2/token/refresh"
TIKTOK_SHOP_REDIRECT_URI="http://localhost:3000/api/integrations/tiktok-shop/callback"
TIKTOK_SHOP_API_BASE_URL="https://open-api.tiktokglobalshop.com"
TOKEN_ENCRYPTION_KEY=
```

Generate the encryption key locally with:

```bash
openssl rand -hex 32
```

`TIKTOK_SHOP_AUTHORIZATION_URL` is intentionally configured as a full URL because TikTok seller authorization URLs can be region/service-specific. Do not construct a region URL from user input.

## Security Rules Implemented

- No TikTok secret is sent to a Client Component.
- No access token is returned in a route response.
- OAuth state is not stored in plaintext.
- OAuth state is single-use and short-lived.
- Callback organization ownership comes from the verified state record.
- Redirect paths accept only internal paths beginning with one `/`.
- A shop already owned by another organization cannot be silently reassigned.
- Callback errors return generic user-facing codes and do not include provider secrets or authorization codes.
- Token exchange and refresh use `cache: no-store`.
- Provider payloads are validated with Zod before persistence.

## Deliberate Limitations

- Creator OAuth is not implemented. Seller and creator tokens must remain separate.
- Product, order, webhook, and analytics calls were intentionally deferred from Phase 3 and are implemented in later phase documents.
- The current callback stores all authorized shops returned by TikTok; later UI can let the operator choose which shop to activate if the provider returns multiple shops.
- The actual TikTok OAuth flow cannot be tested until a real Partner Center app, service ID, redirect URL, and development shop are available.
- Local database migration is not applied because PostgreSQL at `localhost:5432` is currently unreachable.
- No automatic migration or schema fallback is used.

## Verification

| Check                          | Status  | Details                                         |
| ------------------------------ | ------- | ----------------------------------------------- |
| Prisma schema validation       | PASS    | `pnpm db:validate`                              |
| Prisma Client generation       | PASS    | `pnpm db:generate`                              |
| ESLint                         | PASS    | `pnpm lint`                                     |
| TypeScript                     | PASS    | `pnpm typecheck`                                |
| Formatting                     | PASS    | `pnpm format:check`                             |
| Production build               | PASS    | `pnpm build`                                    |
| OAuth provider exchange        | NOT RUN | TikTok credentials are not configured           |
| Authorized shop discovery      | NOT RUN | Requires an authorized TikTok Shop              |
| Token refresh                  | NOT RUN | Requires a real encrypted credential            |
| Database migration application | BLOCKED | PostgreSQL is not reachable at `localhost:5432` |

## Required Local Verification

After PostgreSQL and Partner Center credentials are configured:

```bash
pnpm db:migrate:dev --name add_tiktok_shop_oauth_state
pnpm db:validate
pnpm db:generate
pnpm dev
```

Then open the connect route from an authenticated AFF session with an organization ID. Verify:

1. The browser redirects to TikTok Shop authorization.
2. Denial returns a generic error state.
3. A successful seller authorization returns to the safe internal path.
4. The response creates one `ShopConnection` per authorized shop.
5. `ShopCredential` contains encrypted values, not plaintext tokens.
6. Reusing the callback URL fails because state is consumed.
7. An expired state fails.
8. A shop owned by another organization is not reassigned.

## Phase 3 Exit Criteria

- [x] Seller OAuth start route exists.
- [x] Seller OAuth callback route exists.
- [x] Server-side state generation, binding, expiration, and single-use consumption exist.
- [x] Active organization and role authorization exists for starting connection.
- [x] Seller token response validation exists.
- [x] Authorized shop discovery foundation exists.
- [x] Encrypted credential persistence exists.
- [x] Refresh-token foundation exists.
- [x] Environment variables are documented.
- [x] Static quality gates pass.
- [ ] Real TikTok OAuth authorization tested.
- [ ] Local migration applied to PostgreSQL.

Phase 3 code is ready for external integration testing. The remaining items require real TikTok Partner Center access and a running local PostgreSQL service; they cannot be truthfully marked as passing from repository-only checks.
