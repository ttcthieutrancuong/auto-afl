# Development Workflow

Understand the requirement, inspect current code, select the smallest relevant skill, define scope and acceptance criteria, implement minimally, verify, review the diff, and report limitations.

Skill routing: new dashboard slice → `feature-development`; dashboard UI → `antd-ui-development`; dashboard data/API → `api-integration`; state → `state-management`; defect → `debugging`; review → `code-review`; measured bottleneck → `performance-optimization`; audit → `security-review`; tests → `testing`.

Conventional Commits are validated by commitlint. Husky runs lint-staged on staged files. Do not commit or push automatically.

Examples: `$feature-development Implement a new dashboard feature.` `$code-review Review the current changes.` `$debugging Investigate the root cause of this issue.`

## Authentication Setup

Before running the application locally:

1. Copy `.env.example` to `.env.local`.
2. Set `DATABASE_URL` to the local PostgreSQL database `auto-afl-db`.
3. Generate and set a secret with `pnpm dlx auth@latest secret`.
4. Run `pnpm db:generate` and `pnpm db:migrate:dev --name add-auth`.
5. Run `pnpm db:seed` for the local development account, then start the app with `pnpm dev`.

For local development without an email provider, inspect the server log for verification and reset links. Configure Resend before deploying to production.
