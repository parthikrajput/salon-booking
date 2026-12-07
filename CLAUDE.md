# CLAUDE.md

## What This Is

This workspace is an empty starting point for a product. The product overview must be updated before implementation-specific work begins.

## Stack

- Stack not yet established; no dependency or build manifest exists.

## Folder Map

- `.claude/` - SDD rules and reusable slash commands.
- `specs/` - Approved development specifications and workflow documents.

## Rules

- Read `.claude/rules/` before making changes and follow `specs/WORKFLOW.md`.
- Read only the specific spec relevant to the task, as identified in `specs/INDEX.md`.

## Session Startup

At the start of every session:

1. Read `CLAUDE.md`.
2. Read `specs/WORKFLOW.md`.
3. Read `specs/INDEX.md` for spec names, paths, and short descriptions.
4. Wait for a task. Only read a specific spec when the task requires it.

Available commands:

- `/sdd-audit`: read and report on a module, touching no files.
- `/sdd-spec`: create a new spec for a new feature.
- `/sdd-change`: update an existing spec when requirements change.
- `/sdd-implement`: implement an approved spec.
- `/sdd-cleanup`: run the repo-wide housekeeping pass; use it occasionally, not daily.

## Communication

Always respond in plain, simple English. Keep responses short and clear unless the task genuinely needs detail.
