# Handoff: Assessment Details, pinned headers, compact rows

2026-12-01, after [the template lists handoff](2026-12-01-template-lists.md). Uncommitted on `main` (HEAD `bf4cecf`), on top of the work of the four earlier handoffs of the day.

## Objective

One review reads as the new Figma: its header and its progress stay in place while the review scrolls, and the sections of the questions are an accordion. The listing pages keep their header and tabs in place, their rows are shorter, and the Completed tab of Reviews is gone. The sidebar keeps All Reviews active on the pages under it.

## State

| Check                                                           | Result                                                                                                                                                                                                                                                                                                                  |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm test`                                                     | shared-types 158, backend 944, web 1180: all pass                                                                                                                                                                                                                                                                       |
| `pnpm typecheck`, `pnpm lint`                                   | exit 0                                                                                                                                                                                                                                                                                                                  |
| `pnpm --filter @pms/backend exec tsc --noEmit -p tsconfig.json` | exit 0                                                                                                                                                                                                                                                                                                                  |
| Mutation check, 13 rules of this round                          | 12 killed on the first run. The survivor (a clamp of the achievement bar) was code that the progress primitive makes redundant; it is removed                                                                                                                                                                           |
| Security review of this change                                  | no finding, risk NONE: no new endpoint, input, dependency, or HTML sink. The one new read, the goal report of a review, goes through `GET /accomplishments/:id`, which answers 404 to a caller who may not see the record and hides the values of a draft from everyone but its employee (`accomplishments.service.ts`) |

No backend, contract, or database change in this round.

Browser, local, nothing saved or submitted:

| Account       | Checked                                                                                                                                                                                                                                                                                  |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Administrator | Reviews, Review Cycles, both template lists at 1440 (one scrollbar); page 2 of Reviews shows from the top with the tabs in place; a completed review at 1440, 1280 by 720 (light), 1280 by 600, 1024, 768, and 320, no sideways page scroll where measured                               |
| Employee      | Two editable self assessments: the progress, the buttons, a Submit with unanswered questions (the first section with a problem opens and takes the focus, both sections count their problems, no confirmation and no write), a rating chosen with the arrow keys, and the discard dialog |

Not verified: the manager account; screen reader; 200% zoom in a real browser (the same media rules as the small sizes); Save as Draft and Submit against the running API (unit and component tests only); the cycle detail tabs, which share `FilteredTable` and the pager.

## Decisions

| Decision                                                                                                           | Reason                                                                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A pinned page is as tall as the screen and one box scrolls, with no `position: sticky` and no measured height      | Nothing covers a focused control, and there is one scrollbar                                                                                                                                                       |
| `pinned` from 768 by 640, `split` from 1280 by 640                                                                 | Phones, short windows, and 200% zoom scroll the whole page                                                                                                                                                         |
| Between the two sizes the header of Assessment Details sticks, with a 10rem scroll padding on `#workspace-content` | One column has no second box to scroll                                                                                                                                                                             |
| `PinnedBody` and the review region are `relative`                                                                  | A hidden label of the pager stretched the page and made a second scrollbar                                                                                                                                         |
| Achievement percent, no score                                                                                      | The user chose it. Actual over target; where less is better, 2 minus the ratio, not below 0; nothing over a target of 0. The rule is inferred from the design, not from the PRD, and finalization does not read it |
| Review Progress counts the required questions only                                                                 | An optional question must not look like a block                                                                                                                                                                    |
| A reader with no answer to count gets no progress panel                                                            | "0 answered" would be false for a hidden response                                                                                                                                                                  |
| One section is open; a problem opens the first section that holds one                                              | A closed panel holds no control to take the focus. The answers live in the state of the form, so a closed section loses nothing                                                                                    |
| The review type and the reviewer show only without stage cards                                                     | The cards name them                                                                                                                                                                                                |
| The Reviews web page no longer reads `view=completed`; the API still takes it                                      | The tab is gone                                                                                                                                                                                                    |
| The Review Cycles progress is two lines, not one                                                                   | One line pushed Deadline and Status further off the screen                                                                                                                                                         |
| The "Needs attention" card of Review Cycles sits under the tabs, in the part that scrolls                          | It must not take the height of the table. While the register loads, the card waits for it                                                                                                                          |

## What earlier handoffs got wrong now

- Reviews have three tabs at most: All, My, and Team. Completed is gone.
- One review is titled "Assessment Details", and its stages read "Self-Assessment", "Manager Assessment", and so forth.

## Dead ends

- `grid` on the review form stopped the sticky header: a sticky grid item holds only inside its row. The form is a flex column.
- A one-row facts card at 40rem overlapped its labels. It is one row from 56rem; below that the employee sits over the other four facts.

## For the owners to review

Shared parts changed: `listing-page-template.tsx` (`hasTabs`, `PinnedBody`), `filtered-table.tsx`, `listing-pagination.tsx`, `data-table.tsx` (cell padding), `globals.css` (two variants and one scroll rule), and files of `evaluations`, `review-cycles`, and `position-goals`. The open review of `dueOrder`, `evaluationType`, and the login lock stays.

## File inventory

New: `web/src/components/molecules/pinned-body.tsx`, `web/src/constants/pinned-layout.ts`, `web/src/features/evaluations/components/review-sections.tsx`, `web/src/features/position-goals/components/goal-achievement-table.tsx`, `web/src/features/position-goals/services/{achievement,reported-values}.ts`, `web/tests/component/{goal-achievement-table,pinned-layout}.test.tsx`, `web/tests/unit/achievement.test.ts`.

Changed: `globals.css`, `workspace-sidebar.tsx`, `listing-page-template.tsx`, `filtered-table.tsx`, `data-table.tsx`, `listing-pagination.tsx`, `person-cell.tsx`, `table-name-link.ts`, `domain-labels.ts`, the pages `reviews`, `reviews/[assignment-id]` (page and content), and `review-cycles`, `review-list.tsx`, `review-list-params.ts`, `review-cycles-table.tsx`, `review-cycles-content.tsx`, `review-summary.tsx`, `review-assessment-header.tsx`, `review-template-card.tsx`, `cycle-progress-tab.tsx`, `results-table.tsx`, `accomplishments-table.tsx`, `accomplishment-values.tsx`, `indicator-table.tsx`, `evaluator-scoring-form.tsx`, `review-completion.tsx`, `review-question-field.tsx`, `rating-field.tsx`, `DESIGN.md`, and the tests of these parts.

## Constraints

No branch, commit, push, or pull request until the user says. Never restart the dev servers of the user.

## Open items

- Designer: the rows under "Assessment Details" in `web/DESIGN.md`; a Score column after finalization.
- Product owner: confirm the achievement rule.
- The Review Cycles register scrolls sideways at 1440 with the sidebar open. This round widened it to keep the rows short: the name column is at least 10rem, and the counts sit on one line. Its width before this round was not measured.
- An administrator who opens a review from Cycle progress sees All Reviews active in the sidebar, which reads the address only.
- The cycle detail tabs are not pinned.
- Everything open in the earlier handoffs stays open.

## Opening prompt

> Read `docs/handoffs/2026-12-01-assessment-details.md`, then `web/DESIGN.md` ("Rows and pinned pages", "Assessment Details"). The work is uncommitted on `main`. Run `pnpm build:packages`, `pnpm test`, `pnpm typecheck`, and `pnpm lint` before you change anything.
