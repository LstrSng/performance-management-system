# Behavioral builder and preview redesigned, new question fields, saved toasts (2026-12-03)

Objective, from the user, with reference images: redesign the behavioral template builder (form scrolls, a menu at the side that adds by click, only section and question cards drag) and its preview; a toast for every publish, save as draft, update, and creation; the new "Leave without saving" dialog; no underline on back links; fix the key error on Review Cycles. Then, as the user chose: give a question a description and add the types Multi Select, Dropdown, and Title and Description.

State: **built, tested, uncommitted on `main`**, on top of the still uncommitted work of `2026-12-03-remove-archive-and-behavioral-details.md`.

## Read this first: database scripts, in order, on every database

1. `packages/database/migrations/2026-12-03-restore-archived-templates.sql`
2. `packages/database/migrations/2026-12-03-behavioral-question-fields.sql` (new): adds `pms.behavioral_questions.description` and replaces the `question_type` check with seven types. It only adds and can run again. **Run it before the new backend starts:** the entity maps the column.
3. Later, when every database runs the new code: `2026-12-03-drop-template-archived-at.sql`.

On the local database of the user (`localhost:5433`), scripts 1 and 2 ran on 2026-12-03, each with a one-time permission to use `backend/.env`. The database of the senior developer has had none of the three.

## Verified (2026-12-03)

- Tests: `@pms/web` 1430, `@pms/backend` 998, `@pms/shared-types` 172, `@pms/database` 28: pass. `pnpm typecheck` and `pnpm lint`: pass. Each change was red first.
- Browser, local app, test admin, no Save or Publish, logged out after: builder at 375, 1024, 1280, 1440, and 1632; menu click; real pointer drag (question onto question, section onto section with its questions, question into another section); keyboard drag; auto-scroll during a drag; Escape cancels; preview; leave dialog; the key error reproduced, then gone; saved toasts through `?saved=` in the address; field messages after Save as Draft on a blank form (nothing is sent); the active section marks in light and dark; an existing template details page loads with the new backend.
- Security review (manual, `security-auditor` checklist, read only): see below.

Not verified: any write from the new screens (no template with a new type is saved or published yet); answering and reading a review with a new type in the browser (needs a cycle: unit tests only); toasts after a real save; a touch device; a screen reader; manager and employee accounts; `pnpm build`; `pnpm audit`.

The second review of the earlier steps was cut off several times; a later review covered the whole of this work, and its findings are applied.

## Decisions

- **Menu:** a field goes after the card that had focus last. When the focus was on a section title, it goes first in that section. With no focus it goes at the end.
- **Drag:** `@dnd-kit/core`, `sortable`, `utilities` (new dependencies, approved by the user). The first version used native HTML drag and drop; the user reported that it did not work and was not smooth. Do not return to it. A drag starts on the grip only, so text boxes keep their selection. A question moves to another section on drop, with a ring on the target; there is no live preview across sections.
- **Title block** is a row of `behavioral_questions` with type `title_description`: never required, no answer, not counted, not numbered. A published section needs at least one real question.
- **Answers:** `answers_json` keeps a list of option ids for a multi select, so it needs no schema change. The web form keeps them as one text joined by commas.
- **Multiple choice in a review is now a radio group** (it was a select), so that it differs from a dropdown.
- Multi select, dropdown, and multiple choice have no score. Only ratings score, as before.
- **Preview** numbers questions straight through, as in the design. The details page and the review page start again in each section. The "HR review" line is gone from the details page and the preview.
- **Colors:** unchanged by choice of the user, so the draft toast is not yellow as in the image. Two later requests changed this: required stars and "Discard Changes" are red.
- **Validation** of the builder stands under each field (red label and box, focus on the first), not in a list on top. The box on top is for a server message only. A message goes away when its field is fixed; a card added after a save shows none until the next save. The KPI builder was not changed.
- **Required star** is `components/atoms/required-mark.tsx` everywhere, in red (`text-destructive`), on the user's request. The section title has one now.
- **Active section:** a 1px primary border on the chosen card only. A badge and an "Adds to section N" line were both removed on the user's request. A click or focus chooses; with none, the last section.
- The root `<body>` has `suppressHydrationWarning`: a browser extension of the user adds `cz-shortcut-listen` to it before React loads.
- **Confirmations** share one layout (confirmation, leave, and reason dialogs), as in the user's image. Their words are plain now. `extend-deadlines-dialog.tsx` is a form dialog and keeps its own layout. Discard Changes is red since the user asked for it later: solid `--destructive`, not `--base-error`, for contrast. Other confirmations that cancel something are not red.
- **Outline link buttons** (Edit Draft, and so forth) had no visible border: `buttonVariants()` did not merge its classes, so the transparent border of the base won. It merges now (`components/ui/button.tsx`), which also changes any other outline link.
- **Delete** buttons of the builder are red on light red, from the user's image, with the existing `alert` tokens.
- **Review Type** stays in the builder (not in the image): the API requires it. The button keeps "Save as Draft".
- **Toasts:** covered are publish, save as draft, update, create, launch, scheduled, and cancelled, the draft saves of reviews, scoring, accomplishments, and notices, and a new journal entry. On those draft saves the toast replaces the inline "Draft saved." line.

## Security review

Authentication and roles: no controller or guard changed. Input: `description` is limited to 2000 characters by the shared schema and the DTO; `optionIds` is limited to 100 distinct ids, and each must be an option of its question; a title block takes no answer. Output: descriptions render as JSX text. The `?saved=` flag is read through `Object.hasOwn`, and the address is rebuilt from the current path.

- LOW: a description (like the prompt before it) may hold a NUL character, which PostgreSQL refuses with a generic 500. `packages/shared-types/src/dtos/behavioral-template.schema.ts` and `backend/src/modules/behavioral-assessment/dtos/behavioral-section.dto.ts`. Not changed.
- Supply chain: `@dnd-kit/core`, `@dnd-kit/sortable`, and `@dnd-kit/utilities` are MIT, with `^` ranges. The lockfile changed. No install script is involved (`allowBuilds` is untouched). The peer warning of the install is the TypeScript of `backend`, which was there before. `pnpm audit` was not run.
- Review answers are checked by the shared schema at the boundary (`reviews.controller.ts`), so `optionIds` needs no DTO.

Overall risk: LOW.

## File inventory (this round)

- `packages/database`: schema, the new migration, tests.
- `packages/shared-types`: question type enum, save, tree, review detail, and answer contracts, rows.
- `backend`: `behavioral-assessment` (entity, DTO, service), `review-cycles` (`review-answers.ts`, scoring types, entity type, review detail).
- `web`: `review-templates` (builder, palette, sortable, cards, preview, details, services), `evaluations` (answering controls), saved notices and `saved-toast.tsx`, `unsaved-changes-dialog.tsx`, back links, `review-cycles/page.tsx`, `employee-files` and `position-goals` draft toasts, `package.json`.
- Docs: PRD, API contracts, database design and schema, the integration note, `web/DESIGN.md`.

Modules the senior developer should review: `review-cycles`, `evaluations`, `position-goals`, `employee-files`, `shared-types`, `database`.

## Open items

- Save and publish one template with every type, put it in a test cycle, and answer it. These are writes: ask the user first.
- Toasts for submit, verify or return, issue and close of a notice, extend, reopen, finalize, release, and unschedule were not named: not added.
- The KPI builder shares the header actions, so its Preview button now has an eye icon too.
- The saved patch of the archive removal in the scratchpad is stale: the same files changed again. Split the commits by reading the diff.

## Opening prompt

> Read `docs/handoffs/2026-12-03-behavioral-builder-and-question-fields.md` and `AGENTS.md`. The builder, preview, toasts, and new question types are built and uncommitted on `main`. Commit only when the user says. Do not run SQL without a fresh permission, and do not change colors.
