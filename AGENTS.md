# DEFAULT EXECUTION MODE

`/ponytail ultra`

# MANDATORY SKILL PIPELINE

For EVERY task that touches code, configs, or architecture, execute these skills in strict order:

1. **`git-workflow`** (FIRST) — Verify branch, create `<type>/<short-kebab-description>` from `main`, enforce atomic commits.
2. **`yagni-audit`** (BEFORE CODING) — Audit proposed changes or target files to cut bloat before writing code.
3. **Domain Skill** (DURING CODING) — Load the skill matching the subsystem you are editing (e.g., `core-architecture`, `sqlite-engine`).
4. **`skill-sync`** (LAST) — Document architectural decisions, invariants, and removed bloat into the corresponding domain skill and commit it in the same branch.

Strict rule: **one subsystem = one skill folder.** Never dump everything into a single file.
Never finish a task without running `skill-sync` and leaving a clean `git status`.
