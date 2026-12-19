# Phase 0 — TikTok Video Testing Feasibility Assessment

Status: **PARTIALLY COMPLETE — external TikTok account approval is required to close the remaining checks**

Assessment date: 2026-12-19

## 1. Objective

Determine whether AFF can legally and technically support a TikTok video testing and TikTok Shop order attribution workflow before adding business database models or integration code.

## 2. Recommended Product Classification

Based on the planned functionality, AFF should be treated as an **e-commerce system integrator / SaaS application** if it will be used by multiple sellers or creator organizations.

This classification is more appropriate than a seller-only custom integration because the planned system manages seller connections, product promotion, video testing, order synchronization, and reporting for an operator through a dashboard.

TikTok Shop documentation distinguishes between:

- A seller developer building only for its own shop.
- An e-commerce system integrator/SaaS developer acting for authorized sellers.
- A public plugin or connector.

Reference: [TikTok Shop developer types](https://partner.tiktokshop.com/docv2/page/tts-developer-types)

### Product-model decision

The final product model must be confirmed before production integration:

| Decision                                              | Current result | Meaning                                                                            |
| ----------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------- |
| AFF is only for one internal shop                     | NOT CONFIRMED  | Could require a seller custom app and does not justify a multi-seller OAuth design |
| AFF is a platform for multiple sellers                | RECOMMENDED    | Use the integrator/SaaS model and seller authorization per shop                    |
| AFF is an agency tool for external clients            | POSSIBLE       | Requires explicit client authorization and tenant isolation                        |
| AFF automatically posts to only team-managed accounts | HIGH RISK      | Content Posting eligibility may not be compatible with this model                  |

## 3. Target Market Feasibility

### Vietnam

TikTok Shop Partner Center documentation lists Vietnam (`VN`, `704`) as supported for Seller Development Shops and local development-shop testing. It also states that market-specific UI, shipping, tax, payment behavior, and test assets can still differ by country.

References:

- [Seller Center Development Shops](https://partner.tiktokshop.com/docv2/page/64f199a2dc7f3e028d383538)
- [Full Function Development Shop support](https://partner.tiktokshop.com/docv2/page/ar5ppjvv)

### Market decision

| Check                                 | Result       | Notes                                                                  |
| ------------------------------------- | ------------ | ---------------------------------------------------------------------- |
| Vietnam development shop availability | PASS         | Official documentation lists Vietnam as supported                      |
| Vietnam production API access         | NOT VERIFIED | Requires a real Partner Center app, account, shop, and approved scopes |
| Vietnam video attribution behavior    | NOT VERIFIED | Must be tested using a Vietnamese development/Shop account             |
| Cross-border shop behavior            | NOT IN MVP   | Do not design for it before local Vietnam flow is verified             |

The first technical validation must use a Vietnam development shop, a Vietnam test buyer account, a Vietnam test product, and the same-country test links/accounts. Do not use personal or production accounts for the initial integration test.

## 4. API Capability Assessment

### 4.1 TikTok Shop Order API

**Decision: INCLUDE in MVP.**

The Order API supports retrieving order lists/details and subscribing to order-status webhooks. It requires seller authorization and the appropriate order scope.

Reference: [Order API Overview](https://partner.tiktokshop.com/docv2/page/order-api-overview)

Required integration behavior:

- Store the seller access token securely.
- Obtain and store the required `shop_cipher`.
- Sign requests with the current API signing rules.
- Use `x-tts-access-token` for API versions `202309` and later.
- Process order webhooks idempotently.
- Reconcile critical order state through scheduled API polling.

References:

- [Common API parameters](https://partner.tiktokshop.com/docv2/page/common-parameters)
- [Order status webhooks](https://partner.tiktokshop.com/docv2/page/64f199a2dc7f3e028d383538)

### 4.2 TikTok Shop Analytics API

**Decision: INCLUDE in MVP, subject to account/scope verification.**

The current Analytics API documentation describes video-level sales and performance metrics, including attributed GMV, attributed SKU orders, engagement, product traffic, creator information, and batch video performance.

Reference: [Analytics API Changelog](https://partner.tiktokshop.com/docv2/page/6az7iwe9)

The implementation must preserve separate fields for:

- Direct video GMV.
- Video-attributed GMV.
- Indirect video GMV.
- Video-attributed SKU orders.
- Product clicks.
- Product impressions.
- Video views.
- Conversion rate.

These metrics must not be silently added together because TikTok defines them differently. The integration must also distinguish missing/offline data from a numeric value of zero.

### 4.3 Exact order-to-video mapping

**Decision: NOT CONFIRMED and must not be promised in the product.**

The reviewed Order API documentation exposes order and order-line-item concepts. The reviewed Analytics documentation exposes video attribution metrics and video identifiers. The documents do not establish that every order response contains a direct `video_id` relationship.

Therefore, AFF must initially report:

```text
TikTok-attributed order metrics
```

instead of claiming:

```text
Every order_id is exactly linked to one video_id
```

If the target account exposes an order-level attribution field, it must be confirmed through an actual API response and added as a versioned optional capability. It must not be inferred from timestamps, product IDs, creator IDs, or campaign IDs.

### 4.4 Display API

**Decision: OPTIONAL supporting integration.**

Display API can read the profile and video metadata of a TikTok user who authorizes the app. It is suitable for importing creator-selected videos and storing TikTok video metadata.

It is not a general public-content crawler and must not be used to collect arbitrary TikTok content.

References:

- [Display API Overview](https://developers.tiktok.com/docs/en/display-api-overview?enter_method=left_navigation)
- [Display API Get Started](https://developers.tiktok.com/docs/en/display-api-get-started?enter_method=left_navigation)

### 4.5 Content Posting API

**Decision: EXCLUDE from the initial MVP until eligibility is confirmed.**

The API can post directly or upload a draft, but it requires approved scopes, user authorization, rate limits, and audit. Until the app passes audit, direct posts are restricted to private viewing.

More importantly, TikTok Content Sharing Guidelines state that an API client intended only as an internal utility for accounts managed by the same team is not an acceptable intended use. This is a material risk for a private internal video-testing tool.

References:

- [Content Posting API Overview](https://developers.tiktok.com/docs/en/content-posting-api-overview)
- [Content Sharing Guidelines](https://developers.tiktok.com/docs/en/content-sharing-guidelines?enter_method=left_navigation)

Initial MVP alternatives:

1. Upload the video to AFF and ask the operator to post it manually on TikTok.
2. Import the resulting TikTok `video_id` through an authorized creator flow.
3. Add Content Posting only after TikTok approves the intended application model.

### 4.6 Research API

**Decision: EXCLUDE.**

Research Tools are for eligible academic, independent, and non-profit research. TikTok explicitly states that creators, advertisers, and commercial users are not eligible for Research Tools.

Reference: [Research API FAQ](https://developers.tiktok.com/docs/en/research-api-faq)

## 5. API Cost Assessment

**Result: No public per-request price was found in the official documentation reviewed.**

This does not mean that AFF has unconditional free access. The actual constraints are:

- App and product approval.
- Scope approval.
- Seller or creator authorization.
- Rate limits and quotas.
- Audit requirements.
- Market and account eligibility.
- AFF infrastructure costs for database, object storage, queues, logs, and video processing.

Do not include a TikTok API request-cost assumption in the business model until TikTok Partner Center confirms the commercial terms for the selected developer type and account.

## 6. Approved MVP Boundary After Phase 0

The technically safest MVP is:

```text
Vietnam TikTok Shop development shop
        ↓
Seller OAuth
        ↓
Shop and product synchronization
        ↓
Order API + order webhook
        ↓
Video upload to AFF
        ↓
Manual TikTok publication for MVP
        ↓
Save authorized TikTok video_id
        ↓
Video Analytics synchronization
        ↓
Attributed GMV and attributed SKU order reporting
        ↓
Video test rules and audit history
```

## 7. Required External Verification Before Phase 1

The following items cannot be verified from public documentation alone and require access to TikTok Developer Portal or Partner Center:

- [ ] AFF developer account has been created.
- [ ] TikTok Shop Partner app has been created.
- [ ] Vietnam development shop has been created.
- [ ] Required Order API scopes are visible for the app.
- [ ] Required Analytics API scopes are visible for the app.
- [ ] Seller OAuth works with the development shop.
- [ ] `shop_cipher` can be obtained.
- [ ] A test order can be created in the Vietnam development shop.
- [ ] Order list/detail API returns the expected order data.
- [ ] Order status webhook can be configured and verified.
- [ ] Video Analytics API is available for the test shop.
- [ ] A test video can be associated with a product/creator according to the target TikTok Shop flow.
- [ ] Analytics response contains the expected video attribution fields.
- [ ] Exact order-level video attribution is either confirmed or formally marked unsupported.
- [ ] Content Posting eligibility is confirmed or excluded from the product scope.

## 8. Phase 0 Acceptance Result

| Acceptance criterion                            | Status  | Evidence or blocker                                                      |
| ----------------------------------------------- | ------- | ------------------------------------------------------------------------ |
| Product classification documented               | PASS    | Recommended model is e-commerce system integrator/SaaS                   |
| Vietnam target market documented                | PASS    | Vietnam development shops are listed as supported                        |
| Required API groups identified                  | PASS    | Order, Webhook, Analytics, optional Display, conditional Content Posting |
| Content Posting policy risk identified          | PASS    | Internal-only utility restriction documented                             |
| Research API excluded                           | PASS    | Commercial use is not eligible                                           |
| Order synchronization design direction          | PASS    | Webhook plus scheduled reconciliation                                    |
| Video attribution design direction              | PASS    | Platform-attributed metrics first                                        |
| Exact `order_id` → `video_id` mapping confirmed | BLOCKED | Requires a real authorized API response                                  |
| App scopes and account access verified          | BLOCKED | Requires user-owned TikTok Developer/Partner Center access               |
| Production approval confirmed                   | BLOCKED | TikTok review cannot be completed from repository code                   |

## 9. Phase 0 Decision

**Proceed to Phase 1 only with the following boundary:**

- Build AFF as an authorized seller/integrator dashboard.
- Target Vietnam local TikTok Shop first.
- Include Order API, webhook, and video analytics in the planned architecture.
- Treat video-to-order data as TikTok attribution unless an official order-level field is verified.
- Exclude automatic Content Posting from MVP until TikTok eligibility is confirmed.
- Do not use Research API or public scraping.

The remaining Phase 0 blockers are external account and approval checks, not code defects. Once the TikTok Partner Center test account is available, the next action is to execute the verification checklist above with a Vietnam development shop before designing Phase 1 business models.
