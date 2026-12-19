# auto-afl

`auto-afl` is a production-oriented Dashboard/Admin Dashboard application built with Next.js App Router, React, TypeScript, Ant Design, Better Auth, Prisma ORM with PostgreSQL, TanStack Query, nuqs, native Fetch, and Zod. The UI is implemented with Ant Design components and tokens only. Its scope is limited to the dashboard and the authentication foundation required to protect it; it contains no business modules or fake business data.

## Prerequisites

- Node.js 22 LTS or newer (the current baseline is declared in `package.json`)
- pnpm 12+

## Getting Started

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open `http://localhost:3000`; unauthenticated users are redirected to `/login`, while authenticated users can access `/dashboard`.

## Commands

`pnpm dev`, `pnpm build`, `pnpm start`, `pnpm lint`, `pnpm lint:fix`, `pnpm typecheck`, `pnpm format`, `pnpm format:check`, `pnpm check`, `pnpm db:generate`, `pnpm db:validate`, `pnpm db:format`, `pnpm db:migrate:dev`, `pnpm db:migrate:deploy`, and `pnpm db:studio`.

## Architecture

Routes and boundaries live in `src/app`. Independent modules belong in `src/features`; shared UI and technical infrastructure live in `src/components`, `src/providers`, `src/lib`, `src/config`, and the other shared folders. See [docs/architecture.md](docs/architecture.md).

## Foundation

Ant Design is configured through `AntdRegistry`, `ConfigProvider`, and `App`. The dashboard shell provides responsive navigation and persisted light/dark theme switching. TanStack Query, nuqs, a typed native Fetch client, Zod environment validation, Better Auth, and Prisma PostgreSQL foundation are ready for real requirements.

## Metadata and Auth Navigation

Global metadata is centralized in `src/config/metadata.config.ts`. It defines AFF branding, Vietnamese locale, canonical URLs, private-route robots policy, Open Graph/Twitter metadata, and theme-aware viewport colors. Each auth/dashboard route adds its own Vietnamese page title and description. Login and email verification preserve only safe internal callback URLs, falling back to `/dashboard` for invalid values.

## PostgreSQL and Prisma

Copy `.env.example` to `.env.local`, set `DATABASE_URL` to the local `auto-afl-db` connection, generate a unique `BETTER_AUTH_SECRET`, then run `pnpm db:generate`, `pnpm db:validate`, and `pnpm db:migrate:dev --name add-auth`. For local development, `pnpm db:seed` creates the development account `admin@aff.com` with password `123456`; this command is blocked when `NODE_ENV=production` and must never be used for production credentials. Prisma generation is intentionally explicit rather than part of `postinstall`. Better Auth uses database sessions and the standard `user`, `session`, `account`, and `verification` tables. Local development logs verification/reset links when Resend is not configured; production must configure `RESEND_API_KEY` and `AUTH_EMAIL_FROM`. Never commit database credentials, auth secrets, or generated client output.

## Authentication

The implemented flow uses Better Auth with PostgreSQL and Prisma:

- Email/password registration and login
- Required email verification
- Forgot/reset password with session revocation
- Current-session logout and all-session logout
- Server-side protection for the dashboard layout
- No OAuth or RBAC until explicitly required

Routes are `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, and protected `/dashboard`. The Better Auth handler is mounted at `/api/auth/*`.

## AI Engineering

Read `AGENTS.md` before changing code. Repository-local skills are intended under `.agents/skills/`; the current managed workspace must permit writing that directory before those files can be installed. Skill routing and examples are documented in [docs/development-workflow.md](docs/development-workflow.md).

## Quality Gates

Run `pnpm check` and `pnpm build` for foundation or infrastructure changes. Do not report a blocked dependency install, runtime check, or browser check as passing.

## Future Features

For each dashboard view or dashboard capability, define scope, acceptance criteria, state ownership, validation, relevant edge/error cases, and a public feature API before implementation. Keep view-specific rules out of the dashboard shell and shared layer. Do not expand the project beyond dashboard responsibilities.

The planned TikTok video testing and TikTok Shop order attribution roadmap is documented in [docs/tiktok-video-testing-roadmap.md](docs/tiktok-video-testing-roadmap.md). Implement the roadmap incrementally and resolve TikTok API eligibility and attribution-contract questions before adding integration-dependent features.

Phase 0 feasibility findings and the external verification checklist are documented in [docs/tiktok-video-testing-phase-0.md](docs/tiktok-video-testing-phase-0.md).

Phase 1 product scope, domain objects, state ownership, data flows, invariants, cases, and MVP acceptance criteria are documented in [docs/tiktok-video-testing-phase-1-domain-design.md](docs/tiktok-video-testing-phase-1-domain-design.md).

Phase 2 Prisma domain schema and security/data-foundation decisions are documented in [docs/tiktok-video-testing-phase-2-data-foundation.md](docs/tiktok-video-testing-phase-2-data-foundation.md).

Phase 3 seller OAuth foundation, encrypted credential storage, and authorization routes are documented in [docs/tiktok-video-testing-phase-3-authorization.md](docs/tiktok-video-testing-phase-3-authorization.md).
