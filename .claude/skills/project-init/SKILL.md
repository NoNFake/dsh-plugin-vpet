---
name: project-init
description: Bootstraps a new or existing repository with a complete skill-driven development workflow (git-workflow, yagni-audit, skill-sync), creates isolated skill directories, configures AGENTS.md/CLAUDE.md routing, and activates /ponytail ultra. Use when initializing a project, setting up repo rules, or bootstrapping agent skills.
---

# Project Init

Bootstrap the target repository with an isolated Git workflow, modular skill directories, strict YAGNI guardrails, and `/ponytail ultra` execution mode.

## When to Use

- The user asks to initialize a new project, set up repository skills, or bootstrap the standard workflow.
- Trigger phrases: "init project", "bootstrap skills", "setup repo workflow", "инит проекта", "разверни скилы".

## Steps

### 1. Activate `/ponytail ultra`

- Immediately set the execution level to `/ponytail ultra` (or ensure the ponytail plugin/mode is active at `ultra` level before scaffolding).

### 2. Verify Git & Create Setup Branch

- Check if the current directory is a Git repository (`git rev-parse --is-inside-work-tree`). If not, run `git init -b main`.
- Check current branch (`git branch --show-current`).
  - If the repo has zero commits, create an initial commit on `main` first (`git commit --allow-empty -m "chore: initial commit"`), then branch `chore/init-skills-workflow`.
  - If on `main` or `master` (and commits exist), create and checkout `chore/init-skills-workflow`.

### 3. Detect Skill Directory Convention

Check which agent harness directories exist in the repo:

- If `.opencode/` exists (or OpenCode is active), target `.opencode/skills/`.
- If `.claude/` exists (or Claude Code is active), target `.claude/skills/`.
- If neither exists in the repo, default to `.claude/skills/` and symlink `.opencode/skills -> ../.claude/skills` so both tools read the exact same files without duplication.

### 4. Scaffold Core Skill Directories

Create separate subdirectories inside the target skills folder, each containing its own `SKILL.md`:

1. **`git-workflow/SKILL.md`** — Enforces branch isolation (`<type>/<short-kebab-desc>`), forbids direct edits on `main`/`master`, requires atomic Conventional Commits, and hands off to `skill-sync`.
2. **`yagni-audit/SKILL.md`** — Brutal zero-fluff architecture and code audit focused on cutting overengineering, dead code, and heavy dependencies relative to project scale.
3. **`skill-sync/SKILL.md`** — Mandatory post-task gate that routes architectural decisions, invariants, and removed abstractions into dedicated subsystem skills (`<subsystem>/SKILL.md`) and commits them inside the active branch.

*(Populate each `SKILL.md` with concise, imperative instructions and a `## Workflow Chain` section linking them together.)*

### 5. Scaffold Initial Domain Skill (If Code Exists)

- Scan the repository root for existing stack manifests (`pyproject.toml`, `package.json`, `Cargo.toml`, `CMakeLists.txt`, `go.mod`).
- If source code already exists, create a baseline domain skill (e.g., `core-architecture/SKILL.md`) summarizing current entry points, stack, and constraints.

### 6. Configure Root Router (`AGENTS.md` & `CLAUDE.md`)

- Create or update `AGENTS.md` in the repository root with:
  - Default mode instruction: `/ponytail ultra`
  - Mandatory Skill Pipeline order: `1. git-workflow` -> `2. yagni-audit` -> `3. <domain-skill>` -> `4. skill-sync`
  - Strict rule: one subsystem = one skill folder; never dump everything into one file.
- If `CLAUDE.md` does not exist, create a symlink `CLAUDE.md -> AGENTS.md` so both harnesses obey identical rules.

### 7. Commit & Verify

- Stage all created skill folders and root router files (`git add .`).
- Commit atomically: `chore(skills): bootstrap git-workflow, yagni-audit, skill-sync and AGENTS.md`.
- Verify `git status` is clean and print the directory tree of created skills.

## Gotchas

- **No duplicate skill files:** Never maintain two separate copies of the same `SKILL.md` for Claude Code and OpenCode; use a single directory and symlink if needed.
- **Empty repo edge case:** `git checkout -b` on a brand-new `git init` repo with zero commits creates an orphan branch without `main`. Always ensure `main` exists with an initial commit before branching `chore/init-skills-workflow`.

## Workflow Chain

- **On completion:** All subsequent tasks enter through `git-workflow`, pass through `yagni-audit` and the relevant `<domain-skill>`, and finish with `skill-sync`.
