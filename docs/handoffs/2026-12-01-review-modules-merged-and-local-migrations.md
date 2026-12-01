# Handoff: review modules merged, local database migrated

Date of this state: 2026-12-01. Branch `hersvin` at `bf4cecf`, the same commit as `main`. No code changed. Read first: this file, then `2026-11-27-final-checks.md`.

## Objective

Bring a database up to the code of PR #10 (`bf4cecf`, review modules) by running its scripts in the right order, and record where the handoff index no longer matches the repository.

## What older handoffs got wrong

| Handoff                         | Wrong now                                                                                                                                                                                                              |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `2026-11-27-final-checks.md`    | "`main` at `9f86101` holds the HIGH finding". PR #10 merged as `bf4cecf`: `main` has the fix (`kpi-goals.service.ts` reuses an indicator id only once and only from the replaced draft, `lockTemplate` on every write) |
| `2026-11-27-final-checks.md`    | Open item "Review and merge of the pull request": done                                                                                                                                                                 |
| 2026-11-25 to 2026-11-27 files  | "Nothing committed" and "Uncommitted": all of it is in PRs #8, #9, and #10                                                                                                                                             |
| 2026-11-26 and 2026-11-27 files | "The script ran locally": it did not run on the `pms` database of this machine (`localhost:5433`). That database had 14 tables and no review tables before today                                                       |

## Database script order

From `packages/database/migrations/`. The order of the file names is **not** the run order: a data script sorts before the schema scripts.

1. `2026-11-25-cycle-stage-evaluator.sql`
2. `2026-11-26-slice-5-cycle-and-accomplishment-fields.sql`
3. `2026-11-26-phase-7-peer-evaluators.sql`
4. `2026-11-27-result-visibility.sql`
5. `2026-11-27-earlier-answers-visibility.sql`
6. `2026-11-26-accomplishment-rows-for-active-cycles.sql` (data)
7. `2026-11-26-test-account-review-links.sql` (data, development databases with the test accounts only)

These scripts only change tables that exist. A database without the review tables needs `packages/database/schema.sql` first. It creates the missing tables and skips the existing ones. Do not run `seed.sql` on a database with real rows: its fixed ids can overlap.

## What ran on this machine (2026-12-01, with the approval of the user)

Target: the `pms` database from `backend/.env`, `localhost:5433`.

| Step                                                      | Result                                                                                                    |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Backup with `pg_dump -Fc`                                 | 32 KB, in the session scratchpad only, not in the repository                                              |
| `schema.sql` (no seed)                                    | Exit 0. 14 tables became 41                                                                               |
| `2026-11-24-behavioral-template-details.sql`              | Exit 0. The old template tables had the pre-11-24 shape; both template tables held 0 rows                 |
| `2026-11-24-kpi-company-position-text.sql`                | Exit 0. `company text` on 16 tables                                                                       |
| Scripts 1 to 7 above, in that order                       | Each exit 0. Scripts 6 and 7 changed no row: no active cycle, and the test employees 26 and 27 are absent |
| The two detection queries of `2026-11-27-final-checks.md` | 0 rows each. This proves nothing: the database holds no cycle and no answer                               |
| `pnpm --filter @pms/database test`                        | 22 pass, 0 fail                                                                                           |

Not run: `2026-11-24-auth-tables-to-pms.sql`. It needs real directory values in place of `REPLACE_ME`. `pms.users` holds 0 rows and `public.users` holds 5, so a login through the backend fails on this database until it runs.

## Unverified

- The backend and the web against this database: not started, no login, no screen.
- The backend TypeORM synchronization on its main connection (see `packages/database/README.md`) and what it does to these tables: not checked.
- The database of the other developer: the instruction to run the scripts went to them; the result is unknown. The detection queries matter there, because `main` held the HIGH finding before the merge.
- The test counts in `2026-11-27-final-checks.md` (backend 937, web 1005, shared-types 156): not run today.

## Open

| Item                                                                                 | Waits for           |
| ------------------------------------------------------------------------------------ | ------------------- |
| `auth-tables-to-pms.sql` with real directory values, on this machine                 | The user            |
| Scripts and detection queries on the database of the other developer                 | The other developer |
| Branch `hersvin` breaks the `feat/` and `fix/` naming rule                           | The user            |
| The script order lives in handoffs only; a note in `packages/database` would keep it | The module owner    |
| Open items of `2026-11-27-final-checks.md` other than the merge                      | As listed there     |

## Files

| File                                                                     | State                                                 |
| ------------------------------------------------------------------------ | ----------------------------------------------------- |
| `docs/handoffs/2026-12-01-review-modules-merged-and-local-migrations.md` | New                                                   |
| `docs/handoffs/README.md`                                                | New row; the "Start here" marks of older rows removed |

## Opening prompt for the next session

```text
Read AGENTS.md, CLAUDE.md, and docs/handoffs/2026-12-01-review-modules-merged-and-local-migrations.md.
The local pms database has the review tables and scripts 1 to 7. Auth data is still in public.
Ask me before any write to the database. Commit nothing until I ask.
```
