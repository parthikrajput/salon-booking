# CLAUDE.md

## What This Is

A salon website with appointment booking, WhatsApp reminders and an admin panel. Phase 1 is built; see `PROJECT.md` for progress.

## Stack

- npm workspaces. `FE/`: Next.js. `BE/`: Node.js with Express. Database: Supabase. All TypeScript.

## Commands

- `npm run dev:be`, `npm run dev:fe` - run each app.
- `npm test`, `npm run typecheck`, `npm run build` - run for both.
- `npm run db:generate -w BE` - create a migration after editing the schema.

## Folder Map

- `FE/` - customer website and admin panel.
- `BE/` - API, booking rules and reminders.
- `PROJECT.md` - project plan and progress tracker.
- `.claude/` - SDD rules and reusable slash commands.
- `specs/` - Approved development specifications and workflow documents.

## Rules

- Read `.claude/rules/` before making changes and follow `specs/WORKFLOW.md`.
- Update `PROJECT.md` in the same change whenever a feature is added, implemented or modified.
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
