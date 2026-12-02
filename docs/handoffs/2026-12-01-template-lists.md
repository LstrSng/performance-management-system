# Handoff: template lists as in Figma, status filters, one sort icon

2026-12-01, after [the Reviews handoff](2026-12-01-reviews-figma.md). Uncommitted on `main` (HEAD `bf4cecf`), on top of the work of the three earlier handoffs of the day.

## Objective

The KPI Goal Templates and Behavioral Assessment Templates lists show the table and the filters of the new Figma; the Reviews filters follow it; the sort icon of the designer is the only sort icon; only date columns sort.

## State

| Check                                                                                         | Result                                                                                              |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `pnpm test`                                                                                   | shared-types 158, backend 944, web 1137: all pass                                                   |
| `pnpm typecheck`, `pnpm lint`                                                                 | exit 0                                                                                              |
| `pnpm --filter @pms/backend exec tsc --noEmit -p tsconfig.json`                               | exit 0                                                                                              |
| Mutation check, 4 rules (status filter, department in the URL, empty state button, name link) | all killed                                                                                          |
| Security review of this change                                                                | no finding, risk NONE: no new input, endpoint, dependency, or HTML sink; the new SVG holds one path |

Browser, local, signed in as the administrator, nothing saved: both template lists at 1440, 1024, and 320; All Reviews at 1440 in light; My Reviews and Review Cycles at 1440 in dark. One scrollbar and no sideways page scroll where measured; at 1024 no template column leaves the screen.

Not verified: the manager and employee accounts; screen reader; the cycle progress, participants, and goal report filters in the browser (unit tests only); the Team Reviews tab.

No backend, contract, or database change in this round.

## Decisions

| Decision                                                   | Reason                                                                                                                                                               |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reviews keep the cycle and the status filters only         | The new Figma has no department filter. It reverses the request of the round before; the web no longer reads `department` from the URL, and the API still accepts it |
| The template lists have no tabs                            | As in the Figma. The status filter reaches Archived. An old `?tab=` link is ignored                                                                                  |
| Names that open a row are dark and semibold                | As in the Figma. `PERSON_LINK_CLASS` stays blue for the Goals list                                                                                                   |
| One sort icon in every state                               | The user asked for this file only. `aria-sort` stays                                                                                                                 |
| Sort on Due Date, Last Updated, and Deadline only          | The user chose date columns                                                                                                                                          |
| Published green on both lists                              | The two mocks differ; the user gave this surface                                                                                                                     |
| No fixed column widths; the name column asks for a quarter | The old `nth-child` widths pointed at the wrong columns after the new order                                                                                          |

## What the Reviews handoff got wrong now

- Reviews no longer have the All Departments filter, and "All Goal Statuses" reads "All Statuses".
- A sorted column no longer shows an arrow.
- The employee names are dark, not blue.

## For the owners to review

Shared and feature files of `review-templates`, `review-cycles`, and `position-goals` (one label) changed. The open review of `dueOrder` and `evaluationType` stays.

## File inventory

New: `web/src/constants/table-name-link.ts`, `web/tests/component/templates-figma.test.tsx`.

Changed: `data-table.tsx`, `public/icons/sort.svg`, `reviews-table.tsx`, `review-list.tsx`, `review-list-params.ts`, `goal-template-listing.tsx`, `goal-template-list.tsx`, `goal-template-selection.ts`, `behavioral-template-list.tsx`, both create actions, the status label of `review-cycles-table.tsx`, `cycle-progress-tab.tsx`, `cycle-participants-tab.tsx`, and `accomplishments-table.tsx`, `DESIGN.md`, and the tests that asserted the old tabs, filters, columns, and arrows.

## Constraints

No branch, commit, push, or pull request until the user says. Never restart the dev servers of the user.

## Open items

- Designer: the rows in `web/DESIGN.md` under "Changes from Figma" and the deviations of the template lists; whether a sort direction should show.
- The Reviews page has no department filter although the API supports one.
- Everything open in the earlier handoffs stays open.

## Opening prompt

> Read `docs/handoffs/2026-12-01-template-lists.md`, then `web/DESIGN.md` ("Listing pages and buttons"). The work is uncommitted on `main`. Run `pnpm build:packages`, `pnpm test`, `pnpm typecheck`, and `pnpm lint` before you change anything.
