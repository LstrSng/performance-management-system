# Split of the six large web files (2026-12-02)

Objective: follow `.claude/skills/split-file/SKILL.md` on the six `web/src` files that the user listed, one after another, with lean code and test-driven development. A pure split: no change of behavior, no new feature, no barrel, every consumer updated by hand. State: **built, tested, uncommitted on `main`**. The row-click change of the same day is also uncommitted on `main` (see "The row-click change" below).

## Verified (2026-12-02, run from `web`)

- Full web suite: **1341 tests pass** (baseline 1301 plus 40 new). `tsc --noEmit` exit 0. `pnpm --filter @pms/web lint` exit 0.
- Every file below 250 lines except the shells named in "Decisions".
- Security review (manual scan with the `security-auditor` checklist, read-only): no manifest, lockfile, environment, schema, or CI change; no new input, route, storage, network call, server action, or dynamic code; no `"use client"` in the new service files. Result: no finding, overall risk NONE.
- A differential check ran once and was then deleted: the new KPI and behavioral editors (with the new matrix editor) and their copies at `HEAD` rendered the same DOM at every step of a scripted session, in React StrictMode. The steps were add, remove, publish with errors, preview, matrix kind switch, add and remove rows and columns, duplicate and move. It was proved sensitive: a one-word change in a moved component failed it. It did not cover the multiple choice options of a behavioral question (the session never switched a question to that type): the component tests cover that path.
- Browser, local app, test admin, light theme, the browser pane (its width changed between pages), no Save or Submit, logged out after: KPI builder (add indicator, total weight), behavioral builder (duplicate question, preview), cycle wizard (Continue, Back appears on step 2, participants table), All Reviews rows open from any cell.

Not verified: `pnpm build` (the dev server was serving), dark theme, 320 and 768 px for these screens, a screen reader, the manager and employee accounts, and Save or Submit of a template or a cycle.

## What was split

| File                                                         | Lines before | Lines after | New files                                                                                                                                                                                                                                                                                             |
| ------------------------------------------------------------ | ------------ | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `review-templates/components/kpi-goal-template-editor.tsx`   | 849          | 247         | `services/kpi-goal-template-model.ts`, `services/kpi-template-errors.ts`; components `kpi-basic-information`, `kpi-field-messages`, `kpi-indicator-list`, `kpi-indicator-panel`, `kpi-number-field`, `kpi-scoring-rules`, and the shared `template-editor-actions`                                    |
| `review-templates/components/behavioral-template-editor.tsx` | 701          | 223         | `services/behavioral-template-errors.ts`; components `behavioral-move-buttons`, `behavioral-question-card`, `behavioral-scale-strip`, `behavioral-section-editor`, `behavioral-template-information`, `behavioral-template-preview`. The types moved into the existing `behavioral-template-state.ts` |
| `review-templates/components/indicator-matrix-editor.tsx`    | 515          | 102         | `matrix-boundary-preview`, `matrix-reference`, `matrix-scale-editor`, `matrix-table-editor`. `targetOf` moved into the KPI model                                                                                                                                                                      |
| `review-cycles/components/cycle-wizard.tsx`                  | 349          | 201         | `cycle-wizard-actions`, `cycle-wizard-notices`, `cycle-wizard-step-body`. `STEP_ORDER` and `REVIEW_STEP` moved into `services/cycle-draft.ts`                                                                                                                                                         |
| `evaluations/components/evaluator-scoring-form.tsx`          | 302          | 259         | `services/scoring-form-rules.ts`, `components/written-feedback.tsx`                                                                                                                                                                                                                                   |
| `components/organisms/data-table.tsx`                        | 368          | 279         | `data-table-layout.ts` (the class strings that the table and its skeleton share), `data-table-skeleton.tsx` (`SkeletonRows`, `DataTableSkeleton`)                                                                                                                                                     |

Consumers updated by hand: the type imports of the two editors (create and edit forms, `goal-template-editor-state`, `behavioral-template-editor-state`, `template-requests`, and tests), the `DataTableSkeleton` import (`listing-page-template`, `review-details-skeleton`, `review-list-skeleton`, two tests). A grep for the old import paths returns only the component imports.

New tests (all pass at once, because a split has no honest red; each was mutation-proved): `tests/unit/kpi-template-errors.test.ts`, `kpi-goal-template-model.test.ts`, `behavioral-template-errors.test.ts`, `scoring-form-rules.test.ts`, `tests/component/data-table-skeleton.test.tsx`, `cycle-wizard-step-body.test.tsx`, and one test each added to `indicator-matrix-editor.test.tsx` and `cycle-wizard.test.tsx`.

## Decisions

- **The order of the problems is behavior.** `kpiTemplateErrors` returns keys in page order and the editor focuses the first; `findErrors` returns an ordered list for the error summary. Both tests assert the whole order.
- **Types moved to services.** The KPI and behavioral types lived in the editor components, and the services imported them back (a wrong direction, and a cycle between the KPI editor and the matrix editor). They now live in `services/`, and nothing in `services/` imports a component but a type.
- **`fieldMessages` and `template-editor-actions` are the only dedupes.** Four components read the same two message helpers, and both template editors render the same header buttons. Each has more than one real caller. The shared frame (back link, leave guard, Unsaved dialog) that the two editors and the cycle wizard repeat stays deferred: it is a design change, not a split. Trigger: the next change to the back link or the leave dialog.
- **Shells above 250 lines on purpose.** `evaluator-scoring-form.tsx` (259) and `data-table.tsx` (279) are each one cohesive component. Cutting more would leave slivers and many props. The 250 bar applies to new files.
- **Client boundary.** The service files carry no `"use client"`; the components under a shell inherit its boundary. `data-table-layout.ts` is plain constants.
- **No constants test.** `REVIEW_STEP === STEP_ORDER.length + 1` restates the code.

## Gaps the work found in the old suite

A mutation survived in four places, so a test was added for each: the last column and the last row of a reference table cannot be removed; Back does not show on step 1 of the wizard; a deselected participant loses their template choice; the defaults and the select or sort header of `DataTableSkeleton`.

## Dead ends and observations

- A unit test that fails only because the new module does not exist is not a red (`AGENTS.md`). The new tests pass at once, and the mutation runs are the proof.
- In the dev server, the first indicator added in the KPI builder gets the id `indicator-3`, not `indicator-2`. It is the same at `HEAD` (the differential check showed identical DOM), so it is old and harmless: the ids only have to be unique.
- Prettier is not run on `web/src` or `web/tests` (hand-formatted). Many of these files are CRLF; edits used a CRLF-aware script. New files are LF.

## The row-click change (uncommitted, separate)

Earlier the same day the whole row of a table with a link became the click area. Its files: `web/DESIGN.md`, `data-table.tsx` (the `relative` on a body row, now in `data-table-layout.ts` as `BODY_ROW_CLASS`), `constants/table-name-link.ts`, `cycle-progress-tab.tsx`, and the tests `cycle-details`, `review-cycles-table`, `sample-wording`, `templates-figma`. The user chose not to commit it yet. It overlaps the split in `data-table.tsx`, so the two cannot be told apart in a diff. Land the row-click change first as its own commit, or read the `relative` and the `table-name-link.ts` change as row-click work and not as split work.

## Ownership

`.github/CODEOWNERS` gives `/web/` to both developers, so no folder belongs to one of them alone. The work touched the folders `review-templates`, `review-cycles`, `evaluations`, and `components/organisms`: list them for the senior developer. The change is one workspace (`web`): no API, database, shared-types, manifest, or environment change.

## Open items

- Nothing is committed. Suggested: one commit per file for an easy revert, on `refactor/split-large-files`, and two pull requests (the three template editors, then the rest). Ask the reviewer to read it with `git diff --color-moved`, so the moves show as moves.
- `review-cycles/components` holds 31 files in one folder, and `services/cycle-draft.ts` holds 283 lines (under the 300 trigger). Sub-folders are a separate task.
- The Figma colors are on hold: no color was touched.
- Verify in the browser: dark theme, 320 and 768 px, a real save of a template and of a cycle.

## Opening prompt

> Read `docs/handoffs/2026-12-02-split-large-files.md` and `AGENTS.md`. The six large web files are split and tested but uncommitted on `main`, together with a separate row-click change. First decide how to land the row-click change (its own commit), then commit the six splits one file per commit, and open the pull requests as the handoff says. Do not change behavior, and do not touch colors (on hold).
