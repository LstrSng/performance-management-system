# Handoff: local database seeded

Date of this state: 2026-12-01. Branch `hersvin` at `bf4cecf`, the same commit as `main`. No code changed. Read first: this file, then `2026-12-01-review-modules-merged-and-local-migrations.md`.

## Objective

Load the development fixtures of `packages/database/seed.sql` into the local `pms` database (`localhost:5433`, from `backend/.env`), after the schema and scripts of the earlier handoff.

## What the earlier handoff got wrong

`2026-12-01-review-modules-merged-and-local-migrations.md` says a login fails until `2026-11-24-auth-tables-to-pms.sql` runs. The seed now fills `pms.users`, so a login works with the seeded accounts. That script now stops at its guard ("pms.users has rows") and is not needed on this machine.

## What ran (each approved by the user)

| Step                                                                           | Result                                                                                                                                  |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Backup with `pg_dump -Fc`                                                      | 100 KB, in the session scratchpad only                                                                                                  |
| First `seed.sql`                                                               | Failed at `seeds/users.sql:38`: `pms.users` had the old uuid shape with `password`. The transaction rolled back                         |
| Drop of the empty `pms.users`, create from `schema/users.sql`, one transaction | Exit 0. A guard stopped the drop if the table had rows. No foreign key pointed to it                                                    |
| Second `seed.sql`                                                              | Failed at `seeds/manager-assignments.sql:27`: local employee 21 was a fixture of an older seed (`EMP-001`, guid `...0021`). Rolled back |
| `DELETE` of that employee 21, matched on id, guid, and code                    | 1 row. No seed file and no table row referred to it                                                                                     |
| Third `seed.sql`                                                               | Exit 0                                                                                                                                  |
| Scripts 6 and 7 of the earlier handoff again, now that a cycle exists          | Exit 0. Cycle `CY2026-Q4`: 1 participant, 1 record. Employee 27 linked to manager 26                                                    |
| The two detection queries of `2026-11-27-final-checks.md`                      | 0 rows each, now over 1 cycle and 1 response                                                                                            |

## State of the database

Accounts, all with the development password from `seeds/users.sql` (never outside a local database):

| User id | Username         | Role    | Employee |
| ------- | ---------------- | ------- | -------- |
| 1       | `admin`          | ADMIN   | 25       |
| 4       | `admin001`       | ADMIN   | 21       |
| 8       | `manager`        | MANAGER | 26       |
| 9       | `user`           | USER    | 27       |
| 10      | `lebronjames023` | ADMIN   | 24       |

Rows: 7 employees, 3 roles, 5 users, 1 KPI and 1 behavioral template, 1 cycle with 3 stages, 2 assignments, and fixtures of every other module (202 files, PIP, goals, notifications, audit).

## Unverified

- A login through the backend, and the screens against this data: not run.
- The backend TypeORM synchronization against these tables: not checked.
- The database of the other developer: unknown.

## Open

| Item                                                                         | Waits for        |
| ---------------------------------------------------------------------------- | ---------------- |
| Start backend and web, sign in as `admin`, `manager`, and `user`             | The next session |
| The `public.users` logins: copy them only if they are needed beside the seed | The user         |
| Open items of `2026-12-01-review-modules-merged-and-local-migrations.md`     | As listed there  |

## Files

| File                                                | State                             |
| --------------------------------------------------- | --------------------------------- |
| `docs/handoffs/2026-12-01-local-database-seeded.md` | New                               |
| `docs/handoffs/README.md`                           | New row; "Start here" moved to it |

## Opening prompt for the next session

```text
Read AGENTS.md, CLAUDE.md, and docs/handoffs/2026-12-01-local-database-seeded.md.
The local pms database holds the schema, the review scripts, and the seed.
Start backend and web, and sign in with the seeded accounts. Ask me before any write to the database.
```
