---
name: sdd-spec
description: SDD workflow. Create a draft spec for a brand new feature.
argument-hint: [feature-name]
user-invocable: true
disable-model-invocation: true
---
Read CLAUDE.md, specs/WORKFLOW.md, specs/TEMPLATE.md, and specs/INDEX.md.
Check INDEX.md for a spec for: $ARGUMENTS
If a spec already exists, stop and tell the developer. Use `/sdd-change` for existing features.

If no spec exists, scan relevant modules, models, services, and helpers before writing.
Choose a short group name based on the feature's purpose. Create the spec at `specs/[group]/$ARGUMENTS.md`.
Use only sections in the template that apply to this feature.
Mark status as Draft. Do not implement anything or request implementation work yet.
Do not add Change Request History while status is Draft.

After saving the spec, update specs/INDEX.md with the group, path, one-line description, and current status.
