# Architecture

## Principles

Server-first, feature-based, explicit boundaries, minimal abstractions, and a single source of truth. The base project deliberately has no business domain.

## Responsibilities

`src/app` composes routes and boundaries. `src/features` owns domain modules. `src/components` contains reusable presentation. `src/lib` contains technical infrastructure. `src/config` contains safe application configuration. `src/providers` contains client infrastructure providers.

## Data Flow

Server Components fetch server-owned data directly when possible. Interactive client data uses TanStack Query and the Fetch foundation. URL filters use nuqs; forms use Ant Design Form. Validate untrusted data at external boundaries with Zod.

## Boundaries

Keep `use client` at the lowest useful leaf. Server-only environment values and modules must never enter client bundles. Shared code cannot import app or feature code.
