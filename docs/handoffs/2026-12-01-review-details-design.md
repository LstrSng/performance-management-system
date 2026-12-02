# Handoff: Review Details as the second Figma set, goal scores, thin scrollbar

2026-12-01, after [the Assessment Details handoff](2026-12-01-assessment-details.md). Uncommitted on `main` (HEAD `bf4cecf`), on top of the work of the five earlier handoffs of the day.

## Objective

The page of one review matches the second set of screenshots (facts card, Evaluation Overview, Review Progress, Behavioral Performance, Goals Performance), with the type and spacing rules of `design-engineering`, and every scrollbar of the app is thin.

## State

| Check                                                           | Result                                                                                                                                                           |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm test`                                                     | shared-types 159, backend 946, web 1203: all pass                                                                                                                |
| `pnpm typecheck`, `pnpm lint`                                   | exit 0                                                                                                                                                           |
| `pnpm --filter @pms/backend exec tsc --noEmit -p tsconfig.json` | exit 0                                                                                                                                                           |
| Mutation check, 8 rules of this round                           | 6 killed on the first run. One test is stronger now (a missing score is not drawn as a score); one condition was redundant and is removed. All killed after that |
| Security review (`security-auditor`)                            | no finding, risk NONE. See below                                                                                                                                 |

Security: `GET /accomplishments/:id` now also answers `kpiTemplateDescription`, behind the same guard and the same visibility rule. The review page reads `GET /results/:participantId` for the scores: `JwtAuthGuard`, `ParseGuidPipe`, and `canRead` of `results.service.ts` decide (an administrator after finalization, never their own; others after release, by the visibility of the cycle). Only the goal scores reach the rendered page. No manifest, environment, database, or CI change.

Browser, local, nothing saved or submitted:

| Account       | Checked                                                                                                                                                                                                                                                                                                                                                  |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Administrator | Facts card at 1440 with the sidebar open: one row with icon tiles, the same space (11 to 12 px) beside each divider and at both ends; 39 to 40 px at 1920. Goals table with description and scores at 1440 with no sideways scroll; Behavioral Performance; no sideways page scroll at 320, 375, 425, 768, 1024, and 1920 by measure; dark theme at 1920 |
| Employee      | An editable self assessment at 1440: ratings in one row of equal tiles, progress panel with buttons, Submit with unanswered questions (errors, no confirmation, no write), a rating by arrow keys, the discard dialog, "Pending" scores                                                                                                                  |

Not verified: the manager account; screen reader; Save and Submit against the running API; the scrollbar in Firefox, Safari, and high contrast (rules read by a unit test only); a score of an unfinalized cycle seen by an administrator.

## Decisions

| Decision                                                                                              | Reason                                                                            |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| The title is "Review Details", with the assessment and the employee under it                          | The module is Reviews. The header stays in place when the facts card scrolls away |
| Facts in a flex row, each fact its content plus an equal share, the row cancels the card side padding | The user asked for even spacing; fixed columns gave uneven space                  |
| Review Progress is 18rem wide                                                                         | At 20rem the five facts did not fit one row at 1440                               |
| Scores come from the result read, with "Pending", "Not rated", and "Unavailable"                      | The API decides who reads a score; the web computes none                          |
| `kpiTemplateDescription` is on the detail contract only                                               | The list shows no description                                                     |
| What holds the caller back shows in the progress note, or under the facts when there is no panel      | The facts card of the design holds no sentence                                    |
| The scrollbar uses `::-webkit-scrollbar`, with the standard properties only where it is missing       | Chrome drops the custom thumb of an element with a standard scrollbar property    |

## What the Assessment Details handoff got wrong now

- The title is "Review Details", not "Assessment Details".
- The stage cards name no evaluator. Review Progress has no note about Not Observed. The behavioral card shows no template name, version, or description. The goals card shows no report status.
- The goals table has a Score column and units beside its values, with no unit line under the name.
- `review-template-card.tsx` is deleted.

## Dead ends

- A grid with fixed and flexible columns for the facts looked uneven at every width.
- `--pms-review-complete-ink` for the achievement percent disappears on a dark card: it reads on its own pale surface only. The percent uses `--pms-feedback-success`.

## For the owners to review

`packages/shared-types/src/dtos/accomplishment.schema.ts` and `backend/src/modules/review-cycles/services/accomplishments.service.ts` (`kpiTemplateDescription`). The earlier open reviews stay: `dueOrder`, `evaluationType`, and the login lock.

## File inventory

New: `web/src/components/molecules/section-card.tsx`, `web/tests/component/section-card.test.tsx`, `web/tests/unit/scrollbar.test.ts`.

Changed: `surfaces.css`, `typography.css` (`--text-pms-card-title`), `review-content.tsx`, `review-summary.tsx`, `review-assessment-header.tsx`, `review-completion.tsx`, `review-sections.tsx`, `rating-field.tsx`, `review-question-field.tsx`, `evaluator-scoring-form.tsx`, `goal-achievement-table.tsx`, `person-cell.tsx` (`initialsOf` is exported), the two files above, `DESIGN.md`, and the tests of these parts.

Deleted: `web/src/features/review-cycles/components/review-template-card.tsx`.

## Constraints

No branch, commit, push, or pull request until the user says. Never restart the dev servers of the user.

## Open items

- Designer: the rows under "Review Details" in `web/DESIGN.md`.
- Product owner: confirm the achievement rule.
- The Review Cycles register scrolls sideways at 1440 with the sidebar open.
- Everything open in the earlier handoffs stays open.

## Opening prompt

> Read `docs/handoffs/2026-12-01-review-details-design.md`, then `web/DESIGN.md` ("Review Details", "Scrollbars"). The work is uncommitted on `main`. Run `pnpm build:packages`, `pnpm test`, `pnpm typecheck`, and `pnpm lint` before you change anything.
