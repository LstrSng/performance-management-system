# Handoff: stage cards with tones and links, HR view

2026-12-02, after [the UI redesign pull request](2026-12-01-ui-redesign-pull-request.md). PR 12 is merged (`1db75ad`). This work is on `main`, uncommitted, in the working copy. It covers the HR view only.

## Objective

On Review Details, each stage card takes the color of its status and opens the review of that stage. The flow is viewing: self, manager, and HR each show their own questions, answers, and progress.

## State

| Check                                                 | Result                                                                                                    |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Baseline on `main` before the change                  | build, tests, typecheck, lint: all pass                                                                   |
| Tests after the change                                | shared-types 166, backend 993, web 1267: all pass                                                         |
| `pnpm typecheck`, `pnpm lint`, backend `tsc --noEmit` | exit 0                                                                                                    |
| Red runs first                                        | shared-types (2 tests), backend (3 tests), web (6 tests): each red for the expected reason                |
| Mutation checks (backend)                             | removing the anonymous, single-evaluator, or admin condition fails a test                                 |
| Browser, test admin, localhost, no Save or Submit     | 1440 px dark and light, 375 px light: tones, marks, links, a move to the Manager review; logged out after |

Not verified: manager and employee views (they get no card links yet); 768 and 1024 px; a screen reader; a Ctrl-click on a card; the dirty-form dialog in the browser (covered by a component test only).

## What changed

| Area        | File                                                                                                                 | Status       |
| ----------- | -------------------------------------------------------------------------------------------------------------------- | ------------ |
| Contract    | `packages/shared-types/src/dtos/review-detail.schema.ts`: `stages[].assignmentId`, nullable                          | new field    |
| API         | `backend/.../review-stage-cards.ts`, `review-assessment.service.ts`: `canOpenAll` is `viewer.isAdmin`                | changed      |
| Cards       | `web/.../review-assessment-header.tsx`: `STAGE_TONES`, `CARD_TONE_CLASS`, `MARK_TONE_CLASS`, link per card           | changed      |
| Leave guard | `web/src/components/molecules/guarded-link.tsx` (new), `evaluator-scoring-form.tsx`: the leave dialog takes a target | new, changed |
| Page        | `web/.../reviews/[assignment-id]/review-content.tsx`: the link keeps the list query                                  | changed      |
| Tests, docs | `review-assessment.test.mjs`, `review-assessment.service.spec.ts`, `review-page.test.tsx`, `web/DESIGN.md`           | changed      |

## Decisions and why

- **`assignmentId` only for an HR administrator.** `findVisible` makes an admin an insider of every review of the company, so one flag (`viewer.isAdmin`) reuses that rule and adds no query. Manager and employee get `null` until their view is built: they read earlier stages by `readsColleagueReview`, which needs the submitted versions of each sibling.
- **No id for a group or a stage with several evaluators.** An anonymous peer or upward stage never opens one review (Res-008).
- **A local tone map for the cards.** The design shows Submitted green and Not Started amber. The lists map Submitted to amber (the tones that the user gave on 2026-12-01). The cards use `STAGE_TONES`, and the lists are unchanged. Result: on the same page, the Status in the facts card of a submitted review is amber and its stage card is green. Align them in one place when the designer decides.
- **A wash of the accent, not the pastel surface.** The pastel at 40 percent turned gray under the light text of the dark theme. `web/tests/unit/listing-colors.test.ts` proves the subtitle text on every wash at 4.5 to 1 in both themes (measured 5.3 to 6.9, by reading the percent from the source).
- **A stage in progress is a plain card.** The pale badge of its tone (`#ebf6fa`) is the same as any wash of the accent, so the badge vanished. The card is `bg-card` with the border `--pms-review-active-border` (`#BFDBFECC`, the value that the user gave) and a blue mark. The other tones keep the wash.
- **Review Progress never hides.** The panel shows for every review that the caller may read (not for a restricted one), fixed in place, whoever the evaluator is. For a review that another person is still answering it reads 0 of N, and the note in it says "Only the evaluator can change this review. Answers show after it is submitted."
- **Slice B follows the lean path (Path 1).** The user chose the leanest. It builds nothing for the HR view: the actual result is entered by the employee in the existing goal report. When the employee view is built, show the existing `ActualField` on the review page where the report `canEdit`, with a second save path next to Save as Draft. Path 2 (HR types actuals) needs a product decision about verification.
- **The leave dialog is shared.** `useUnsavedChangesWarning` only covers a tab close, so a card link would drop a draft. `GuardedLink` asks the form first; Ctrl-click and middle click skip it.

## Dead ends

- Running `prettier --write` on the web files reformatted hundreds of lines: the project does not format `web/` with prettier (only json, md, yaml, and `packages/**/*.ts`). The files were restored from `HEAD` and the edits redone. Do not run it on `web/src`.
- A mark of white on the accent color fails 4.5 to 1 for the neutral tone. The mark is the ink on the pastel surface, which the existing contrast test proves.

## Later in the day: locked cards, Not Started, loading states

- A locked stage card is no link. The open card keeps the amber of Not Started; only a stage in progress on the open card is outlined.
- Loading states for All Reviews, My Reviews (the same route, the tab is `?view=mine`), and Review Details: `ReviewListSkeleton`, `ReviewDetailsSkeleton`, `SkeletonRegion`, the `skeleton-reveal` delay of 200 ms (see the loading states of `web/DESIGN.md`), `useWorkspaceRole` (given by the workspace layout), and `loading.tsx` for both routes. The list page moved into the route group `reviews/(list)/` so that its `loading.tsx` does not cover Results and Templates; three tests import it from there.
- Measured in the browser at 1440 px against the real pages: the heading, tabs, filters, header (45 px), and rows (50 px) of All Reviews match; Review Details matches within 4 to 8 px. The skeleton of the list reads `?view=mine` (one filter fewer, the Review Type column). At 375 px it matches the real list: the header at 41 px and a row card at 329 px against 332, and the same top for the table on both tabs. With fewer rows than a page the real list is shorter; that cannot be known before the data.
- A skeleton shows only on a slow load. In dev the page renders at once, so a slow API is needed to see one: a scratch route was used and removed.
- The full web run once timed out two unrelated tests at 5 s under load (publish a template, save a draft); they pass alone and in the next run.
- Not done: the same loading states for the other listings and detail pages (they keep the generic `ListingPageSkeleton`, now with the delay). Trigger: the next module that gets a new design.

## Rows per page leaves the address (the senior developer asked)

- The rows per page is no longer a `pageSize` in the address of All Reviews and KPI Goal Templates. It is a preference of the person: the cookie `pms-page-size` (lax, a year; not httpOnly, because the loading state reads it), set by the server action `savePageSize` (`web/src/services/save-page-size.ts`, which keeps only 10, 20, or 50) and read by `getPageSize` (`web/src/services/page-size-preference.ts`, which takes only a size that the list offers). The sizes are in `web/src/constants/page-size.ts`.
- The address holds the filters and the page. `toReviewSearch` and `buildGoalTemplateHref` never write the size; `toReviewApiSearch` adds it for the API, which still takes `pageSize`. A `pageSize` left in an old address is not read. The shared contracts and the API are unchanged.
- The list skeleton draws as many rows as the chosen size (`useStoredPageSize` reads the cookie in the browser; the server answers with 10 and the browser corrects it inside the 200 ms before the skeleton shows). An old address with a `pageSize` redirects to the same address without it on All Reviews; the KPI Goal Templates list ignores the value and keeps it in the address bar until a control is used (not done). One cookie serves both lists: choosing 50 on one sets 50 on the other. A first version took the size out of the API query as well: the list stayed at 10 rows. The browser showed it, and a reader test now keeps it.
- Checked in the browser (test admin): 20 rows with the address `/reviews`, kept after a reload, and back to 10 with no reload. Not checked in the browser: the KPI Goal Templates list (component and unit tests only), because the pager there needs more rows than the local data has. The lists built on `FilteredTable` keep their size in memory (`useListMemory`) and never had it in the address; the participant picker of the cycle wizard keeps its size in component state.

## The active stage follows the work, not the open review

- The API `isCurrent` names the review that is open. It no longer draws the card. The active card is `activeIndexOf`: the first stage that is not submitted, or the last one when every stage is. It has the blue mark and `aria-current="step"`. A reader whose own review is a locked one (HR, here) no longer sees that card as active. The outline of the old open card is gone: the pill has a hairline.
- The peer card has no link on purpose. A peer stage is a group with no single review, and its answers are for the evaluator only (Res-008): the API sends `assignmentId: null`, and even an HR administrator would open a review with no answers. The pooled peer result is in the Results page after the release. A link from the card to that page needs the participant id in the review detail and a decision on when it opens: not done.
- Checked in the browser (test admin): a cycle with Self in progress and Manager and HR locked shows Self active and the two others gray; a cycle with every stage completed shows the last card active while the Self review is open.

## Colors are on hold

The designer told the user on 2026-12-02 that the colors of the Figma are not final. Make no more color changes (tokens, tone maps, color classes) until the user says they are. The stage card tones, the border `#BFDBFECC` of the card in progress, and the badge hairline of this handoff are the state to change later, in one place each: `STAGE_TONES`, `CARD_TONE_CLASS`, and `MARK_TONE_CLASS` in `review-assessment-header.tsx`, and `--pms-review-active-border` in `colors.css`.

## Open items

- **Input of the actual result by HR (image 2 of the request).** Not built, and not buildable as the rules stand: only the employee writes actuals (`canEdit = isOwn`), the manager submit waits for verified goals, and a verified report cannot change. Two ways: show the existing `ActualField` on the review page when the report `canEdit` (employee, draft or returned; needs a second save path next to Save as Draft), or widen `canEdit` for HR (a rule change for the product owner).
- **Cap of an actual by unit** (Percentage 0 to 100): not built. Reuse `targetExceedsUnit`; the server check goes in the accomplishments service. One test for percent in `inUnit` (`%`, `percent`, `percentage`) and the cap must agree, because units are free text.
- **Manager and employee views:** extend `canOpenAll` to the reading rule (`readsColleagueReview` and the submitted versions of the siblings).
- **A cycle with a peer stage** (`ZZ live peer`) shows four cards on purpose: the PRD names the peer stage and the user confirmed it stays.
- The earlier open items of [the pull request handoff](2026-12-01-ui-redesign-pull-request.md) stand. That handoff says the pull request is proposed: it is merged.

## Opening prompt

> Read `docs/handoffs/2026-12-02-stage-cards-hr-view.md` and run `git status`. Run `pnpm build:packages`, `pnpm test`, `pnpm typecheck`, and `pnpm lint` before you change anything. The work is uncommitted on `main`: ask before you branch or commit.
