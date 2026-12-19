# Architecture

## Principles

Server-first, feature-based, explicit boundaries, minimal abstractions, and a single source of truth. The project is intentionally limited to Dashboard/Admin Dashboard responsibilities; it has no unrelated product domains.

## Responsibilities

`src/app` composes dashboard routes and boundaries. `src/features` owns dashboard-specific slices. `src/components` contains reusable presentation. `src/lib` contains technical infrastructure. `src/config` contains safe application configuration. `src/providers` contains client infrastructure providers.

## Authentication and Database Foundation

PostgreSQL is configured through Prisma ORM 7. The connection URL belongs in `DATABASE_URL` and is read by `prisma.config.ts`; schema and migrations belong in `prisma/`. The generated client is written to `src/generated/prisma` and accessed through the development-safe singleton at `src/lib/db/prisma.ts`. Better Auth uses the Prisma adapter, database-backed sessions, and its four core tables: `User`, `Session`, `Account`, and `Verification`. `src/lib/auth.ts` is server-only; `src/lib/auth-client.ts` is client-only. The dashboard layout calls `requireSession()` so protection is enforced at the server boundary rather than by hiding UI.

Email verification and password reset callbacks use native `fetch` to call Resend when configured. Local development can omit Resend and receives links in the server log; production fails safely when email delivery is not configured. TikTok Shop seller OAuth is implemented as a server-side integration foundation; creator OAuth and application RBAC remain scoped to later phases.

## Data Flow

Server Components fetch server-owned data directly when possible. Interactive client data uses TanStack Query and the Fetch foundation. URL filters use nuqs; forms use Ant Design Form. Validate untrusted data at external boundaries with Zod.

## Metadata and Navigation Flow

Metadata is defined only in Server Components. `src/config/metadata.config.ts` is the single source for the AFF brand, Vietnamese locale, canonical URL, robots policy, Open Graph, Twitter card, and light/dark viewport colors. The root layout owns global metadata and child route segments provide page-specific titles and descriptions. Admin and authentication routes are marked `noindex` because they are private application surfaces.

Authentication pages preserve a safe internal `callbackUrl`. `src/lib/auth-redirect.ts` rejects absolute URLs and protocol-relative URLs to prevent open redirects; successful login and email verification return the user to the validated route or `/dashboard`.

## Boundaries

Keep `use client` at the lowest useful leaf. Server-only environment values and modules must never enter client bundles. Shared code cannot import app or feature code.
