# Handoff: listing pages, tables, pagination, colors, date sort, logo

2026-12-01. Uncommitted on `main` (HEAD `bf4cecf`), on top of the uncommitted work of [the sidebar handoff](2026-12-01-sidebar-redesign.md).

## Objective

Bring the listing pages to the Figma file "PMS" with design-engineering adjustments: one component per job, a numbered pager, the Figma colors, sorting on date columns, and a sharp sidebar logo. The same UI primitives, no new dependency.

## State

Built and tested. Verified on 2026-12-01:

| Check                                                                                                           | Result                                            |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `pnpm test`                                                                                                     | shared-types 157, backend 943, web 1098: all pass |
| `pnpm typecheck`, `pnpm lint`                                                                                   | exit 0                                            |
| `pnpm --filter @pms/backend exec tsc --noEmit -p tsconfig.json` (the root typecheck does not cover the backend) | exit 0                                            |
| Mutation check, 9 guard rules (empty states, date order, phone headings, pager gap, table card)                 | all killed                                        |
| Test password scan of the diff and the new files                                                                | 0 hits                                            |
| Security audit of this change (`security-auditor`)                                                              | no finding, risk NONE                             |

Browser, local, test administrator, nothing saved: Reviews (sort through the API, Clear Filters), Review Cycles, the Participants, Progress, and Results tabs of one cycle, Goals, Results, both template lists, the participants step of the cycle wizard. No sideways page scroll where measured (320, 375, 425, 768, 1024, 1920). Dark theme on Reviews. The browser pass preceded the skeleton heading change.

Not verified: screen reader; real 200% zoom and real reduced motion (only a 720 px viewport and the presence of a CSS rule); manager and employee roles in this pass; dark theme on other pages; the logo under real Windows display scaling; the loading skeleton in the browser; `employee-lookup.tsx` and `review-summary.tsx` after the `PersonCell` change.

## Decisions

| Decision                                                                                                          | Reason                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Filters, tabs, and the header stay outside the table. `TableCard` holds only the table and the pager              | One job per component                                                                                                   |
| `ListingTabs` is not part of `PageHeader`, and no hide flag exists                                                | Tabs hold client state. A list without tabs passes none                                                                 |
| Badge surfaces as the user gave them; a darker ink per tone                                                       | Contrast                                                                                                                |
| `queued` is the Pending tone (amber). Accomplishment `submitted` moves to it, accomplishment `draft` to `neutral` | The user listed Pending                                                                                                 |
| Light primary buttons are `#559CDA` through new `--pms-button*` tokens; `--pms-action` keeps `#205B99`            | The user chose the Figma blue for buttons. Links, checkboxes, and toasts stay readable. The light theme holds two blues |
| Search and filter labels are off screen                                                                           | The user chose Figma                                                                                                    |
| Sort only on Due Date, Deadline, and Last Updated                                                                 | The user chose date columns                                                                                             |
| `dueOrder` has no default; left out means earliest first                                                          | The URL stays clean, and the parsed query keeps its shape                                                               |
| Reviews start sorted ascending on screen; the other lists start in the API order                                  | The API already orders reviews by deadline                                                                              |
| "Clear Filters" in an empty state only while a search or a select is active; a tab is never reset                 | A button that does nothing is worse than none                                                                           |
| Below 640 px each row stacks into a block, with a real hidden label per cell and explicit table roles             | CSS generated text would be read twice                                                                                  |
| PNG logos cut from the pixels inside the SVG files                                                                | The SVG files wrap a raster image, which the browser scaled roughly                                                     |

## Beyond the first approved plan (the user approved them in the closing plan)

- The cycle wizard participant filters also hide their labels and show "Department: ...".
- `PersonCell` and its link are semibold everywhere, with a 160 px minimum width from 640 px.
- `DataTable` adds a hidden column name to every cell. `web/tests/e2e` is empty.

## Found in the browser and fixed

Clipped badges and a squeezed column in the KPI template list; an empty search box there (the label is now the fallback placeholder); a sort heading over its neighbour; a wrapping "Due Date"; an empty heading strip on a phone; names cut to two letters in the wizard.

## Dead ends

- The Figma MCP server reached its call limit on the Starter plan, and figma.com refused the browser (403). The colors come from the screenshot of the user.
- Letting every sort button wrap broke short headings. Only the two fixed-column template tables wrap them.

## For the owners to review

- Senior developer: `dueOrder` in `packages/shared-types/src/dtos/review-list.schema.ts`, `reviews.service.ts` (`byDeadlineThenSubject`), and the `@ApiQuery` entry. Run `pnpm build:packages` after the pull. No database change, and no access rule change: the sort runs on rows that the caller already sees.
- Shared components reach `review-cycles`, `review-templates`, and `position-goals`: `ListingPageTemplate` (no card, no `toolbar` or `footer` prop), `DataTable`, `ListingPagination`, `FilterBar`, `ListingToolbar`, `SearchField`, `ListingTabs`, `PageHeader`, `PersonCell`, `StatusBadge`, `ui/button.tsx` (default variant), `ui/skeleton.tsx`.

## Corrections to the sidebar handoff

- The sidebar logo is now `public/logo/hrdotnet-logo.png` and `hrdotnet-icon.png`, not the SVG files. The SVG files remain.
- The open `cn` bug (a `text-pms-*` size next to a text color drops one of them) is worked around in `StatusBadge`, `ListingTabs`, and the sort heading, by an inner element. It is still open elsewhere.

## File inventory

New: `web/src/components/molecules/table-card.tsx`, `no-matches.tsx`, `web/src/utils/sort-by-date.ts`, `web/public/logo/*.png`, `web/tests/component/{listing-structure,table-pagination,date-sort,empty-and-phone}.test.tsx`, `web/tests/unit/listing-colors.test.ts`, `web/tests/helpers/cell-text.ts`.

Changed: the shared components above, `filtered-table.tsx`, `review-list.tsx`, `reviews-table.tsx`, `review-cycles-table.tsx`, the cycle detail tabs, `participant-selection.tsx`, `accomplishments-table.tsx`, both template lists, `goal-template-listing.tsx`, `goal-template-selection.ts`, `review-list-params.ts`, `review-tones.ts`, `domain-labels.ts`, `colors.css`, `workspace-sidebar.tsx`, `DESIGN.md`, the reviews and KPI template pages (loading card), the two backend files and the shared contract above, and the tests that asserted the old labels, cell text, and layout.

## Constraints

- No branch, commit, push, or pull request until the user says.
- The designer palette (`--base-*`, `--status-*`) is unchanged. Components read `--pms-*` roles.
- Never restart the dev servers of the user, and run no `next build` or `nest build` beside them.

## Open items

- A vector logo from the designer. The Figma symbol `Name=Header-Logo` (`171:15084`) is unchecked.
- Not chosen by the user: a sticky table header, and URL state for the lists and tabs that keep it in memory.
- The `StatusBadge` example under "Code style" in `AGENTS.md` no longer matches the component.
- `--pms-ink-on-tint` is read only by the indicator matrix editor.
- The designer confirms the changes from Figma in `web/DESIGN.md`.
- Everything of the sidebar handoff that this file does not correct stays open.

## Opening prompt

> Read `docs/handoffs/2026-12-01-listing-tables.md`, then `web/DESIGN.md` ("Listing pages and buttons", sections 2.5 and 8). The work is uncommitted on `main`. Run `pnpm build:packages`, `pnpm test`, `pnpm typecheck`, and `pnpm lint` before you change anything.
