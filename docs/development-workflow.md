# Development Workflow

Understand the requirement, inspect current code, select the smallest relevant skill, define scope and acceptance criteria, implement minimally, verify, review the diff, and report limitations.

Skill routing: new dashboard slice → `feature-development`; dashboard UI → `antd-ui-development`; dashboard data/API → `api-integration`; state → `state-management`; defect → `debugging`; review → `code-review`; measured bottleneck → `performance-optimization`; audit → `security-review`; tests → `testing`.

Conventional Commits are validated by commitlint. Husky runs lint-staged on staged files. Do not commit or push automatically.

Examples: `$feature-development Implement a new dashboard feature.` `$code-review Review the current changes.` `$debugging Investigate the root cause of this issue.`
