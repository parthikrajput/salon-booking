# Development Workflow

This applies to all work in this repo, both new features and improvements to existing functionality. No exceptions.

## Status Convention

A spec's Status field must always be exactly one of these three words: Draft, Approved, or Implemented.

## Choose the Lane Before You Start

Use the FAST LANE only if every one of these is true:

- The change touches at most two files.
- It does not touch any shared module, model, service, or helper used elsewhere.
- No database schema change, no API change, and no AI prompt change.
- No new dependency is added.
- A mistake is easy to spot and easy to undo.

If even one item is false, use the FULL LANE. When unsure, use the FULL LANE.

## Fast Lane: Small Change

1. Run `/sdd-audit [module]` to confirm the change is small and isolated.
2. If the audit finds shared code or risk, stop and switch to the Full Lane.
3. Run `/sdd-implement [module]`.
4. Append one or two lines to the existing spec under Change Request History. If no spec exists, use the git commit message only when the change is truly this small.

## New Feature

1. Share requirements or notes.
2. Ask clarifying questions and scan relevant existing code.
3. Run `/sdd-spec [feature-name]`.
4. Review the draft and set status to Approved.
5. If the feature touches existing modules, run `/sdd-audit [module]` first.
6. Run `/sdd-implement [feature-name]`.

## Existing Feature: Improvement or Bug Fix

1. Run `/sdd-audit [module]`.
2. If no spec exists, run `/sdd-spec [module]` to backfill current state, then set the proposed change to Approved.
3. If a spec exists, review it and set status to Approved.
4. Run `/sdd-implement [module]`.

## Existing Feature: Requirements Change

1. Run `/sdd-audit [module]`.
2. Run `/sdd-change [module]` and describe the new requirement.
3. Review the spec after it is set back to Draft.
4. Set status to Approved.
5. Run `/sdd-implement [module]`.

## After Every Implementation

- Run a security check on changed files before marking done.
- Set spec status to Implemented and fill Implementation Notes briefly.
- Update `specs/INDEX.md`, keeping each description to one line.
- Update `PROJECT.md` (status, checklist, change log). This applies to both lanes and does not count toward the fast lane file limit.
- Update rules or CLAUDE.md only for genuine cross-cutting changes.
- Report one short paragraph of what changed.
