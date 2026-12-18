# auto-afl

`auto-afl` is a production-oriented Dashboard/Admin Dashboard application built with Next.js App Router, React, TypeScript, Ant Design, TanStack Query, nuqs, native Fetch, and Zod. The UI is implemented with Ant Design components and tokens only. Its scope is limited to dashboard shell, dashboard views, dashboard interactions, and dashboard-related data infrastructure. It intentionally contains no authentication, database, unrelated product modules, or fake business data.

## Prerequisites

- Node.js 22 LTS or newer (the current baseline is declared in `package.json`)
- pnpm 12+

## Getting Started

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open `http://localhost:3000`; the root route redirects to `/dashboard`.

## Commands

`pnpm dev`, `pnpm build`, `pnpm start`, `pnpm lint`, `pnpm lint:fix`, `pnpm typecheck`, `pnpm format`, `pnpm format:check`, and `pnpm check`.

## Architecture

Routes and boundaries live in `src/app`. Independent modules belong in `src/features`; shared UI and technical infrastructure live in `src/components`, `src/providers`, `src/lib`, `src/config`, and the other shared folders. See [docs/architecture.md](docs/architecture.md).

## Foundation

Ant Design is configured through `AntdRegistry`, `ConfigProvider`, and `App`. The dashboard shell provides responsive navigation and persisted light/dark theme switching. TanStack Query, nuqs, a typed native Fetch client, and Zod environment validation are ready for real requirements.

## AI Engineering

Read `AGENTS.md` before changing code. Repository-local skills are intended under `.agents/skills/`; the current managed workspace must permit writing that directory before those files can be installed. Skill routing and examples are documented in [docs/development-workflow.md](docs/development-workflow.md).

## Quality Gates

Run `pnpm check` and `pnpm build` for foundation or infrastructure changes. Do not report a blocked dependency install, runtime check, or browser check as passing.

## Future Features

For each dashboard view or dashboard capability, define scope, acceptance criteria, state ownership, validation, relevant edge/error cases, and a public feature API before implementation. Keep view-specific rules out of the dashboard shell and shared layer. Do not expand the project beyond dashboard responsibilities.
