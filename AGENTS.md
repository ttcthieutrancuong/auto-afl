# auto-afl Agent Instructions

## Purpose

`auto-afl` is a production-oriented Dashboard/Admin Dashboard application. Its scope is limited to the dashboard and the authentication foundation required to protect it. PostgreSQL/Prisma is configured for Better Auth and future dashboard data; no business models exist yet.

## Architecture

- Use App Router and Server Components by default; keep client boundaries small and intentional.
- `src/app` owns routing, metadata, layouts, loading and error boundaries.
- `src/features` may contain dashboard-specific feature slices only. Do not create unrelated product modules. Cross-feature imports use public APIs only.
- `src/components`, `src/hooks`, `src/lib`, `src/config`, `src/constants`, `src/types`, and `src/utils` are shared infrastructure and must not depend on features.
- Dependency direction: app → features → shared infrastructure → utilities/configuration.
- Do not introduce domain/repository/service layers without a concrete need.

## Technical Rules

- Ant Design is the only UI component system. Do not use Tailwind, custom CSS, CSS modules, or ad hoc style systems for dashboard UI.
- Use TanStack Query for client server state, nuqs for shareable URL state, Ant Design Form for forms, and local state for local UI. Do not duplicate state or put API data in a global store.
- Use native Fetch through `src/lib/http`; validate external payloads with Zod at boundaries.
- PostgreSQL access uses Prisma ORM through `src/lib/db/prisma.ts`. Keep schema and migrations under `prisma/`; do not add business models until requirements exist.
- Better Auth server configuration lives in `src/lib/auth.ts`; browser calls use `src/lib/auth-client.ts`; the route handler is `src/app/api/auth/[...all]/route.ts`.
- Authentication uses email/password, database sessions, required email verification, password reset, current/all-session logout, and server-side route protection. TikTok Shop seller OAuth is isolated under `src/lib/tiktok-shop`; application RBAC remains limited until explicitly implemented.
- Protect server routes with `requireSession()`; never rely on hiding navigation items as authorization.
- Email links use Resend in production. Local development may log links only when Resend is absent; never log secrets or tokens in production.
- Never expose server-only environment variables, hardcode secrets, use unsafe casts, or suppress TypeScript/lint errors.
- Preserve accessibility, loading/empty/error states, responsive behavior, theme compatibility, and keyboard focus.

## Workflow

1. Read this file and inspect existing code before editing.
2. Select only the relevant skill from `.agents/skills/`.
3. Make the smallest correct change within scope; reuse existing solutions.
4. Verify relevant checks, review the diff, and report assumptions and limitations honestly.

## Skills

Use `feature-development` for new dashboard slices, `antd-ui-development` for UI, `nextjs-development` for App Router behavior, `api-integration` for dashboard data, `state-management` for state ownership, `debugging` for defects, `testing` for tests, `code-review` for review, `architecture-review` for boundaries, `performance-optimization` for measured bottlenecks, and `security-review` for security audits. For auth changes, combine `nextjs-development`, `security-review`, and `testing` as relevant.

Read architecture and workflow details in `docs/architecture.md`, `docs/coding-standards.md`, and `docs/development-workflow.md` only as relevant.

## Required Verification

Run `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm check`, and `pnpm build` for foundation or infrastructure changes. Do not claim PASS when a dependency install or runtime check was not actually completed.

## Definition of Done

Requirements and acceptance criteria are verified, boundaries remain valid, code is type-safe and formatted, relevant quality gates pass, the diff is reviewed, documentation is updated when needed, and known limitations are reported. See `docs/definition-of-done.md`.

## Prohibited Patterns

No fake business data, fake tests, secrets, circular dependencies, unrelated refactors, premature abstractions/optimization, duplicated server state, silent error handling, unstable keys, or automatic commits/pushes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
