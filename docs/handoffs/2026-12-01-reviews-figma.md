# Handoff: Reviews as in the second Figma, pager menu, double scrollbar, page spacing

2026-12-01, after [the listing tables handoff](2026-12-01-listing-tables.md). Uncommitted on `main` (HEAD `bf4cecf`), on top of the work of that file and of [the sidebar handoff](2026-12-01-sidebar-redesign.md).

## Objective

All Reviews and My Reviews show the table and the filters of the new Figma; the sort icon of the designer; View Results as a primary button; one scrollbar; a rows per page menu that does not cover its box; the same page spacing and subtitle on every module.

## State

| Check                                                                                              | Result                                            |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `pnpm test`                                                                                        | shared-types 158, backend 944, web 1121: all pass |
| `pnpm typecheck`, `pnpm lint`                                                                      | exit 0                                            |
| `pnpm --filter @pms/backend exec tsc --noEmit -p tsconfig.json`                                    | exit 0                                            |
| Mutation check, 7 rules (evaluation type, filters with no control, My Reviews columns and filters) | all killed                                        |
| Security review of this change                                                                     | no finding, risk NONE                             |

Browser, local, signed in as the administrator, nothing saved: All Reviews and My Reviews, the rows per page menu (opens above, 44 px rows, no overlap), one scrollbar (document height equals the viewport) on Reviews, My Reviews at 320 px, the KPI template builder, the cycle wizard, and one cycle detail; the Dashboard and the behavioral template list looked at; light and dark.

Not verified: the manager and employee accounts; screen reader; widths other than 320 and 1440 in this pass; the Team Reviews tab; the result and goal detail pages after the spacing change.

## Decisions

| Decision                                                                                                                                                             | Reason                                                                                                                                            |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `evaluationType` (`goals`, `behavioral`, `both`) comes from `kpiVersionId` and `behavioralVersionId` of the participant; with neither, from the weights of the cycle | No rule per assignment exists: every assignment answers the behavioral template of the participant, and the KPI report belongs to the participant |
| All, Team, and Completed share the columns; My Reviews adds Review Type and drops the cycle filter                                                                   | The Figma shows All Reviews and My Reviews; the other two follow All Reviews                                                                      |
| The cycle state and review type filters are gone, and `scopeReviewParams` no longer reads them from the URL                                                          | A filter with no control cannot be cleared. The API still accepts both                                                                            |
| Names stay links; the sort stays on date columns; Completed stays                                                                                                    | The row must open; the user chose date columns; Completed is a working list                                                                       |
| Subtitle text unchanged; size and color unified                                                                                                                      | The Figma Reviews line is the Goals text                                                                                                          |
| `relative` on `#workspace-content`                                                                                                                                   | The hidden "Rows per page" label of the earlier slice stretched the document                                                                      |

The table no longer shows the position, the avatar, "Assigned to you", or the state of a cycle. Rows of one person differ by the reviewer on All Reviews.

## What the earlier handoffs got wrong

- The listing tables handoff recorded no double scrollbar: its browser pass measured the page width only. The hidden pager label that it added caused a second vertical scrollbar.
- Its list of Reviews columns and filters is replaced by this file.
- The rows per page menu opened over its box and was not checked there.

## For the owners to review

Senior developer: the new `evaluationType` field (`packages/shared-types/src/domain/evaluation-type.enum.ts`, `review-list.schema.ts`, so `reviewDetailSchema` holds it too), `evaluationTypeOf` in `reviews.service.ts`, its use in `review-assessment.service.ts`, together with `dueOrder` of the earlier handoff. Run `pnpm build:packages` after the pull; web and backend must deploy together, because the web refuses a row with no `evaluationType`. No database change and no access change.

## File inventory

New: `web/src/components/atoms/mask-icon.tsx`, `web/public/icons/sort.svg`, `packages/shared-types/src/domain/evaluation-type.enum.ts`, `web/tests/component/reviews-figma.test.tsx`, `page-spacing.test.tsx`.

Changed: `reviews-table.tsx`, `review-list.tsx`, `review-list-params.ts`, `reviews/page.tsx`, `listing-pagination.tsx`, `data-table.tsx`, `workspace-layout.tsx`, `workspace-sidebar.tsx`, `page-header.tsx`, the three page templates, the five detail and dashboard pages, `colors.css`, `domain-labels.ts`, `DESIGN.md`, the two review services and the shared schema, and the tests that asserted the old columns, filters, and row shape.

## Constraints

No branch, commit, push, or pull request until the user says. Never restart the dev servers of the user. The designer palette is unchanged.

## Open items

- Designer: the rows of the table in `web/DESIGN.md` under "Changes from Figma".
- Team Reviews has no Figma of its own.
- Everything open in the two earlier handoffs stays open.

## Opening prompt

> Read `docs/handoffs/2026-12-01-reviews-figma.md`, then `web/DESIGN.md` ("Listing pages and buttons"). The work is uncommitted on `main`. Run `pnpm build:packages`, `pnpm test`, `pnpm typecheck`, and `pnpm lint` before you change anything.
