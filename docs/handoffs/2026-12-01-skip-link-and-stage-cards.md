# Handoff: no skip link, one cycle status, equal stage cards

2026-12-01, after [the Review Details handoff](2026-12-01-review-details-design.md). Uncommitted on `main` (HEAD `bf4cecf`), on top of the work of the six earlier handoffs of the day.

## Objective

Three corrections that the user asked for after the Review Details work: no "Skip to content" link, no cycle badge in the facts card, and no stage card alone on a second row.

## State

| Check                                    | Result                                           |
| ---------------------------------------- | ------------------------------------------------ |
| `pnpm --filter @pms/web exec vitest run` | 1209 pass                                        |
| `pnpm typecheck`, `pnpm lint`            | exit 0                                           |
| Backend and shared-types                 | not changed since the earlier handoff (946, 159) |

Browser, local, administrator, nothing saved: four stages in one row of equal cards at 1440 and 1920, in two columns at 1024 and 768, in one column at 320; three stages in a row at 1440 and 710; the facts card of a completed cycle with one badge and its note; the first Tab of a page goes to the menu search, with no skip link and with the `main` and navigation landmarks present.

Not verified: screen reader; the manager account; five stages (a peer and an upward stage).

No security audit for this round: it changes layout, words, and one removed link. No input, access rule, endpoint, or dependency changed.

## Decisions

| Decision                                     | Reason                                                                                                                                                                |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The skip link is removed                     | The user asked. It is recorded in `web/DESIGN.md` under the accessibility deviations. `#workspace-content` keeps its id: a scroll rule of `globals.css` reads it      |
| The facts card names the cycle with no badge | Two "Completed" badges read as one shown twice. The note of Review Progress says that the cycle is completed or cancelled, also for an anonymous or restricted review |
| Stage cards are a grid of equal columns      | Wrapping left the fourth card alone on a row                                                                                                                          |

## What earlier handoffs got wrong now

- The sidebar handoff names a skip link, and a component test that covers it. Both are gone; the test now asserts that there is none.
- The Review Details handoff and the ones before it: the facts card shows no state of the cycle.

## For the owners to review

`web/src/layouts/workspace-layout.tsx` (the skip link and the `tabIndex` of the content box are removed).

## File inventory

Changed: `workspace-layout.tsx`, `review-summary.tsx`, `review-assessment-header.tsx`, `DESIGN.md`, `workspace-sidebar.test.tsx`, `review-page.test.tsx`.

## Constraints

No branch, commit, push, or pull request until the user says. Never restart the dev servers of the user.

## Open items

Everything open in the earlier handoffs stays open.

## Opening prompt

> Read `docs/handoffs/2026-12-01-skip-link-and-stage-cards.md`, then `docs/handoffs/2026-12-01-review-details-design.md`. The work is uncommitted on `main`. Run `pnpm build:packages`, `pnpm test`, `pnpm typecheck`, and `pnpm lint` before you change anything.
