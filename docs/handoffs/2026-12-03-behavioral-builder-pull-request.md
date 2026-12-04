# Handoff: behavioral builder, question types, and archive removal, proposed to main

2026-12-03 · The work of the two earlier 2026-12-03 handoffs is combined with PR 15 (PIP, `bcbc345`) and proposed to `main` from `feat/behavioral-builder-and-question-types`.

## 1. Objective

Ship two pieces of work in one pull request:

- Template archiving is removed, and the behavioral details page is redesigned: [2026-12-03-remove-archive-and-behavioral-details.md](2026-12-03-remove-archive-and-behavioral-details.md).
- The behavioral builder and preview are redesigned, four question features are added, and saved notices are toasts: [2026-12-03-behavioral-builder-and-question-fields.md](2026-12-03-behavioral-builder-and-question-fields.md).

## 2. Current State

Added after the two handoffs above were written, or different from what they say:

- Both say the work is uncommitted. It is committed on the branch above.
- "Discard Changes" in the unsaved changes dialog is solid red, and the delete buttons of the builder are red on a light red surface. The red uses the existing `--destructive` and alert tokens.
- The builder menu has no "Adds to section" line. A chosen card shows a 1px primary border. With no chosen card, a new field goes to the last section.
- `main` was pulled to `bcbc345` over the uncommitted work. Three files conflicted, and both sides were kept: `docs/api-contracts.md` (the new route table, without the two archive routes), `docs/handoffs/README.md`, and `packages/database/schema.test.mjs`.
- The user's local database (`localhost:5433`) has three scripts applied: restore-archived-templates, behavioral-question-fields, and pip-expand (5 columns and 11 indexes confirmed).

Verified on the combined tree, 2026-12-03:

- `@pms/database`: 29 pass. `@pms/shared-types`: 183 pass. `@pms/backend`: 54 files, 1065 pass. `@pms/web`: 127 files, 1474 pass.
- `pnpm build:packages`, `pnpm typecheck`, and `pnpm lint`: exit 0.

## 3. Key Decisions and Rationale

- One pull request with commits by layer (database, shared-types, backend, web, docs): the two pieces of work change the same files, so a split by feature is not clean.
- `@dnd-kit/core`, `@dnd-kit/sortable`, and `@dnd-kit/utilities` are new in `web`: native drag and drop was not smooth, and the user approved the dependency.
- Colors stay as they are until the designer finalizes them. The red buttons and red asterisks are explicit requests of the user.

## 4. Dead Ends (Do Not Retry)

- HTML5 drag and drop for the builder: see the builder handoff.
- `git merge --ff-only` over local changes to the same files fails: stash only those files, merge, and pop.

## 5. Artifacts and File Changes

The file lists are in the two handoffs above. This file and its README row are the only new files since.

## 6. Constraints

- The repository is public. Keep passwords, tokens, and personal data out of tracked files.
- The user runs all SQL, and allows the agent to run one named script at a time.
- Never edit an existing handoff.

## 7. Open Items and Next Steps

- **Before the backend of this branch runs on another database**, apply in this order: `packages/database/migrations/2026-12-03-restore-archived-templates.sql`, then `2026-12-03-behavioral-question-fields.sql`. The entity reads `behavioral_questions.description`, so a database without it fails.
- Later, after every database runs this code: `2026-12-03-drop-template-archived-at.sql`.
- Security review of the builder work (manual): one LOW item. A NUL character in a question description or prompt can cause a generic 500. The PIP schemas use `storableTextSchema` for this; the behavioral schemas can use it too.
- Not verified: a real save or publish of the new question types, answering a review with them, toasts from a real save, a touch device, a screen reader, the dark theme of the red buttons, the removal of the "Adds to section" line in a browser, PIP pages in a browser on this machine, `pnpm build`, `pnpm audit`, and each commit alone.
- No second review of the pull step, the commits, or the pull request: the reviewer call was interrupted.
- Open question from the user's side: whether "Cancel Cycle" and "Cancel Notice" in their dialogs are red too.

## 8. Suggested Opening Prompt

```text
Read AGENTS.md, CLAUDE.md, and docs/handoffs/2026-12-03-behavioral-builder-pull-request.md.
Check git status and the pull request from feat/behavioral-builder-and-question-types.
Ask before any database write, commit, or push.
```
