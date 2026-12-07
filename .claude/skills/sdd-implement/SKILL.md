---
name: sdd-implement
description: SDD workflow. Implement an approved spec or change request.
argument-hint: [feature-name]
user-invocable: true
disable-model-invocation: true
---
Read CLAUDE.md and specs/INDEX.md first.
Use INDEX.md to find and read the spec for: $ARGUMENTS

Confirm status is Approved before changing anything. If not, stop.
If Approved, implement exactly what the spec says.
Flag any deviation before making it and wait for confirmation.
Make changes incrementally.

After implementation:

1. Security check the changed files for secrets, missing validation, unsafe database or system access, authentication gaps, and unsafe patterns.
2. Set spec status to Implemented and fill Implementation Notes briefly.
3. Update only rules or CLAUDE.md that are genuinely affected and keep them concise.
4. Update INDEX.md without adding change history to the description.
5. Report one short paragraph naming only files actually changed.
