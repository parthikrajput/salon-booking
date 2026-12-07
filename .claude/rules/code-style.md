# Code Style

The workspace does not yet contain a language, framework, or source tree.

## Always

- Follow the naming and formatting patterns that already exist in the codebase.
- Use the repository's existing package manager and build commands.
- Keep changes focused and make one step at a time.
- Read relevant specs before implementation and keep spec and implementation aligned.
- Add or update tests for behavior this change introduces or fixes.
- Remove exposed secrets, tokens, and credentials from code and documentation.
- Validate input that crosses a trust boundary.
- Preserve existing behavior unless an approved spec changes it.

## Never

- Do not invent names or terminology that conflicts with existing product or code terminology.
- Do not rename existing public names merely to match product wording.
- Do not add comments that restate obvious code.
- Do not add a dependency for work the standard library or existing dependencies already cover.
- Do not alter unrelated files or fix unrelated pre-existing issues.

## AI Prompts

- Store prompt text and versioned prompt changes in the relevant spec.
- Update prompt sections only for requirements represented in an approved spec.
