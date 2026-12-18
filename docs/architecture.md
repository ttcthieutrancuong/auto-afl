# Architecture

## Principles

Server-first, feature-based, explicit boundaries, minimal abstractions, and a single source of truth. The project is intentionally limited to Dashboard/Admin Dashboard responsibilities; it has no unrelated product domains.

## Responsibilities

`src/app` composes dashboard routes and boundaries. `src/features` owns dashboard-specific slices. `src/components` contains reusable presentation. `src/lib` contains technical infrastructure. `src/config` contains safe application configuration. `src/providers` contains client infrastructure providers.

## Database Foundation

PostgreSQL is configured through Prisma ORM 7. The connection URL belongs in `DATABASE_URL` and is read by `prisma.config.ts`; schema and migrations belong in `prisma/`. The generated client is written to `src/generated/prisma` and accessed through the development-safe singleton at `src/lib/db/prisma.ts`. No business models are included until dashboard data requirements are defined.

## Data Flow

Server Components fetch server-owned data directly when possible. Interactive client data uses TanStack Query and the Fetch foundation. URL filters use nuqs; forms use Ant Design Form. Validate untrusted data at external boundaries with Zod.

## Boundaries

Keep `use client` at the lowest useful leaf. Server-only environment values and modules must never enter client bundles. Shared code cannot import app or feature code.
