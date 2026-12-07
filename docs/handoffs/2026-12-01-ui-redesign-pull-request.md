# Handoff: the UI redesign goes to a pull request

2026-12-01, after [the PR 11 pull handoff](2026-12-01-pulled-202-files.md). The UI work of the eight earlier handoffs of the day is committed on `feat/review-ui-redesign`, from `main` at `5e521fa`, pushed to the fork, and proposed to `iti-vin/performance-management-system` `main`.

## Objective

Ship the sidebar, list pages, Review Details, and login lock work of 2026-12-01 for review.

## State

| Check, before the commits                                            | Result                                                                                                                                    |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Tests per workspace                                                  | shared-types 165, database 23, backend 991, web 1241: all pass                                                                            |
| `pnpm typecheck`, `pnpm lint`                                        | exit 0                                                                                                                                    |
| `pnpm --filter @pms/backend exec tsc --noEmit -p tsconfig.json`      | exit 0                                                                                                                                    |
| Scan of the added lines and new files for secrets and personal paths | nothing found                                                                                                                             |
| `packages/database/migrations/2026-12-01-202-files-indexes.sql`      | run once on the local database of this machine (`localhost:5433`): 5 indexes, the check query answered 5 rows. The user asked for the run |

Not verified: the database of the other developer; screen reader; a live Save or Submit of a review; the manager account in the browser for the Review Details work.

## What earlier handoffs got wrong now

- The pull handoff says the index script was not run. It ran on this machine.
- The earlier handoffs of the day say the work is uncommitted. It is committed on the branch above.

## For the reviewer

| Change outside the web                                                                            | Where                                                    |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| A locked login answers 429 with `Retry-After`; names with no account lock the same way, in memory | `backend/src/modules/auth`                               |
| `GET auth/me` answers `company`                                                                   | the same, `auth.schema.ts`                               |
| The review list answers `evaluationType` and takes `dueOrder`                                     | `reviews.service.ts`, `review-list.schema.ts`            |
| The report detail answers `kpiTemplateDescription`                                                | `accomplishments.service.ts`, `accomplishment.schema.ts` |

Shared web parts that every module uses changed too: the data table, the listing page template, the filtered table, the pager, the workspace layout, and the scrollbar styles. Two page files of 202 Files changed one class each.

No database change is part of this work.

## Open items

- 202 Files does not follow the newer list pages yet (see the pull handoff).
- The Review Cycles register scrolls sideways at 1440 with the sidebar open.
- The designer and product owner items of the earlier handoffs.
- The pull request is far above the ceiling of about 15 files and 500 lines: it holds a day of work. The commits split it by workspace.

## Opening prompt

> Read `docs/handoffs/2026-12-01-ui-redesign-pull-request.md` and the state of the pull request. Run `pnpm build:packages`, `pnpm test`, `pnpm typecheck`, and `pnpm lint` before you change anything.
