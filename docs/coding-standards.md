# Coding Standards

Use English in source and technical documentation. Use kebab-case files, PascalCase components/types, camelCase functions/variables, `useX` hooks, and `handleX` event handlers. Prefer inferred types with explicit public boundaries and `unknown` for untrusted values.

Prefer composition, early returns, pure functions, and readable data flow. Avoid unsafe casts, non-null assertions without proof, `any`, unnecessary effects/memoization, unstable keys, magic business values, and commented-out code.

Ant Design owns component visuals, layout primitives, responsive behavior, and tokens. Do not introduce Tailwind, custom CSS, CSS modules, or ad hoc style systems for dashboard UI. Every interactive screen should consider loading, empty, error, disabled, responsive, keyboard and theme states. Do not use color alone for important status.

Use native Fetch via `src/lib/http`, controlled retries, cancellation, and runtime validation at boundaries. Do not retry non-idempotent mutations by default. Do not log secrets or expose technical errors to users.

PostgreSQL access goes through Prisma Client. Keep `DATABASE_URL` server-only, never commit `.env`, and review every migration before applying it. Do not add placeholder business models or query the database directly from presentation components.
