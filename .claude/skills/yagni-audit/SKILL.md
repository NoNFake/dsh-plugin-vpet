---
name: yagni-audit
description: Brutal, zero-fluff code, architecture, and project structure audit focused on cutting bloat (YAGNI). Use when the user asks to analyze a project, review a repository or architecture, find overengineering, dead code, unnecessary abstractions, or asks what to cut and simplify.
---

# YAGNI Audit

Conduct a direct, technical breakdown of the project without fluff or polite pleasantries. The primary goal is to find bottlenecks, architectural hacks, and bloated code that should be cut (YAGNI principle).

## When to Use

- The user shares code, a folder structure, a README, or an architecture description and asks for a critique or evaluation.
- The user asks what is unnecessary in the project, what can be cut, simplified, or rewritten.
- Trigger phrases: "tear this project apart", "critique architecture", "what to remove", "code audit", "repo review", "find overengineering", "разнеси проект", "покритикуй архитектуру", "что убрать", "аудит кода".

## Steps

### 1. Define Core Purpose and Context

Identify the main goal of the project: what real problem it solves, who uses it, and what environment it runs on (stack, hardware, constraints). Evaluate decisions strictly relative to the scale of the task — what is required for high-load systems is pure bloat for a local CLI tool or pet project.

### 2. What to Cut Out (YAGNI and Dead Weight)

Inspect the code, dependencies, and architecture for bloat:

- **Overengineering and premature abstractions:** factories, base classes, service/repository layers where a single function or direct SQL query suffices.
- **Heavy dependencies:** libraries and frameworks pulled in for a couple of methods, adding megabytes of overhead when the standard library or native platform features can do the job.
- **Dead code and dummy features:** unused configs, commented-out blocks, half-dead modules, plugins with no real use cases.

### 3. Architectural Flaws and Bottlenecks

Point out real technical issues:

- **Bottlenecks:** blocking calls in async code, N+1 queries, memory leaks, redundant serialization, missing indexes, or poor disk/network I/O.
- **Fragility and security:** hardcoded secrets, missing timeouts and network failure handling, race conditions, input validation gaps.
- **Tight coupling:** places where changing one file breaks half the project.

### 4. Action Plan (Priorities)

Compile a concrete list of fixes without abstract advice like "improve readability":

1. **Cut immediately** — specific files, classes, or dependencies to delete.
2. **Fix first** — bugs, vulnerabilities, and bottlenecks that will break in production or under load.
3. **Simplify later** — refactoring that reduces cognitive overhead during maintenance.

## Gotchas

- **Do not nitpick style:** Ignore minor naming, whitespace, and formatting preferences unless they break logic. Focus strictly on architecture, performance, and complexity.
- **No corporate bullshit:** Never start with "Great project, a lot of work went into this!". Get straight to the facts.
- **Offer a replacement:** Whenever you say "remove library X" or "delete this layer", immediately show in a few lines how to do it simpler using standard tools.

## Workflow Chain

- **Before executing:** Ensure `git-workflow` has created an isolated feature branch if you will modify files.
- **On completion:** Pass any deleted modules, dependencies, or simplifications to `skill-sync` so they are recorded and not re-introduced.
