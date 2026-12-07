---
name: sdd-cleanup
description: SDD workflow. Repo-wide housekeeping pass over CLAUDE.md, rules, INDEX.md, and specs.
argument-hint: (no argument, always runs across the whole repo)
user-invocable: true
disable-model-invocation: true
---
Run a repo-wide maintenance pass.

Read CLAUDE.md, specs/WORKFLOW.md, specs/TEMPLATE.md, and specs/INDEX.md first.
Read every file in `.claude/rules/` and skim every spec under `specs/**`.

Checks:
1. Remove bloat or stale cross-cutting content from CLAUDE.md.
2. Remove contradictions, duplicate rules, stale patterns, and broken references from rules files.
3. Confirm every spec has exactly one INDEX.md row and descriptions remain one line.
4. Only during this pass, trim genuinely superseded spec history or contradictions.
5. Keep TEMPLATE.md status guidance synchronized with WORKFLOW.md.
6. Confirm skill files still match the real specs folder layout and current workflow.

Report changed files and why, questionable items left unchanged, and any broken references found.
