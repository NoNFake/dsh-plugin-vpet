---
name: skill-sync
description: Records architectural decisions, bug fixes, deleted abstractions, and new conventions into the corresponding domain skill file after code changes. Trigger immediately after any code modification, refactoring, or bugfix before finishing the task.
---

# Skill Sync

Keep repository knowledge synchronized with code by recording every meaningful change into a dedicated domain skill inside the active Git branch.

## When to Use

- Immediately after completing and committing code, config, or architecture changes (handed off from `git-workflow` or `yagni-audit`).
- Whenever a new subsystem, convention, non-obvious bugfix, or architectural simplification is introduced.

## Steps

### 1. Identify the Target Domain Skill

Inspect the skills directory (`.claude/skills/` or `.opencode/skills/`) and map the changed files to the specific subsystem skill (e.g., `db-layer`, `cli-ui`, `api-client`, `yagni-audit`).

- **One subsystem = one skill.** Never dump everything into a single monolithic skill file.
- If no skill exists for a newly created subsystem, create a new directory `<subsystem-name>/SKILL.md` with proper YAML frontmatter (`name` and `description`).

### 2. Update the Skill Concisely

Record only high-signal facts in imperative form:

- What architectural decision or invariant was added/changed and **why**.
- What abstractions, dependencies, or dead code were removed (so the agent does not re-introduce them later).
- Specific gotchas, edge cases, or constraints discovered during implementation.

### 3. Commit Inside the Same Branch

- Stage and commit the updated or newly created `SKILL.md` file within the current feature branch:
  `git add <path-to-skill>/SKILL.md && git commit -m "docs(skills): sync <skill-name> with <short-change>"`
- Verify `git status` is completely clean before reporting task completion.

## Gotchas

- **No changelog noise:** Do not log typo fixes or trivial formatting changes. Log architecture, invariants, constraints, and deleted bloat.
- **No duplication:** If a rule belongs to another skill, reference that skill by name instead of copying its text.

## Workflow Chain

- **Prerequisite:** `git-workflow` (must already be on an isolated feature branch).
- **Related:** `yagni-audit` (if changes involved cutting bloat or simplifying architecture).
