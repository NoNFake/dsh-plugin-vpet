---
name: git-workflow
description: Enforces strict Git branch isolation and atomic commits before and during any code, config, or documentation changes. Trigger FIRST on every task that modifies files, adds features, fixes bugs, or refactors code.
---

# Git Workflow

Enforce zero-exception branch isolation and atomic commits. Never allow direct edits on `main` or `master`.

## When to Use

- Before editing, creating, or deleting any file in the repository.
- At the start of any coding, refactoring, bugfix, or configuration task.

## Steps

### 1. Isolate Branch Immediately

Before touching any file, check the current branch (`git branch --show-current`):

- If on `main`, `master`, or an unrelated feature branch, immediately create and checkout a dedicated branch:
  `<type>/<short-kebab-description>` (e.g., `feat/sqlite-fts5`, `fix/timeout-guard`, `refactor/cut-bloat`).
- Ensure working tree is clean before branching (`git status --short`). If dirty with unrelated changes, stop and ask how to handle them.

### 2. Commit Atomically

- Break work into small, self-contained logical steps.
- Commit each step immediately upon completion using Conventional Commits (`feat:`, `fix:`, `refactor:`, `chore:`, `docs:`).
- Run `git diff --staged` before every commit to verify zero leftover debug prints, commented-out code, or unintended edits.

### 3. Hand Off to Skill Sync

- Never finish a task with uncommitted changes or unrecorded architectural decisions.
- Once code changes are committed, immediately trigger `skill-sync` inside the same branch.

## Workflow Chain

- **Next Skill (Mandatory):** `skill-sync` — run after code commits to document changes in the relevant domain skill.
