---
name: architecture-review
description: Review auto-afl changes for feature boundaries, dependency direction, server/client separation, coupling, and unnecessary abstraction.
---

# architecture-review

Inspect changed imports and context. Report only evidence-based findings with severity, file/line, root cause, impact, and suggested fix. Do not refactor unrelated code.

## Validation

Read AGENTS.md first, inspect the existing implementation, and run relevant lint, typecheck, format, test, or build commands. Report PASS, FAIL, NOT RUN, or NOT APPLICABLE with evidence.
