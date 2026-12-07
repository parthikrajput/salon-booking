---
name: sdd-change
description: SDD workflow. Update an existing spec due to a change in requirements.
argument-hint: [feature-name]
user-invocable: true
disable-model-invocation: true
---
Read CLAUDE.md, specs/WORKFLOW.md, and specs/INDEX.md first.
Use INDEX.md to find the spec for: $ARGUMENTS
If no spec exists, stop and tell the developer to run `/sdd-audit` first.

Ask for the new requirement, the behaviour that changes, and anything that should no longer work.
Then update the spec:
- Update Goal.
- Update Proposed Change.
- Update Affected Files.
- Add a short Change Request History entry with date, change, reason, and requester.
- Set status back to Draft.

Update INDEX.md status while keeping the description to one line.
Do not touch code. Wait for review and approval.
