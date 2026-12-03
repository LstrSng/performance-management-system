# Handoff: PIP module, Phases 1 to 6 and the security review

2026-12-03 · The Performance Improvement Plan module (PRD section 12) is built end to end from schema to screens on `feat/pip`, uncommitted; automatic referral (Phase 5) waits for the owner of review-cycles.

## 1. Objective

Build PIP per `docs/reviews/2026-12-03-pip-module-plan.md` (the plan, with its decisions Q1 to Q13 and the changes of each phase): manual enrollment, weekly planning, progress, assessment, closure, and the web pages. Phase 5 (automatic referral) is not built.

## 2. Current State

- Branch `feat/pip`, cut from `origin/main` at `538e0fb`. Nothing committed. `git status` lists the files of section 5.
- The 202 create-status fix lives only in `stash@{0}` ("On fix/202-files-create-status: handoff"); its branch is deleted. `git stash drop` or `clear` loses it.
- Local database (`localhost:5433`, database `pms`): migration `2026-12-03-pip-expand.sql` ran twice (second run changed nothing): 5 columns, 11 indexes.
- Tests, run 2026-12-03:
  - `pnpm --filter @pms/database test`: 24 pass.
  - `pnpm --filter @pms/shared-types test`: 177 pass.
  - `pnpm --filter @pms/backend test`: 53 files, 1060 pass (after the CWE-204 fix).
  - `pnpm --filter @pms/web test`: 116 files, 1385 pass.
  - Backend and web typecheck and lint: clean. Root `pnpm typecheck`: clean.
- Red runs: each phase wrote its tests first. Guards proven by a deliberate cut that turned them red: the 201 create, the staff body fallback, the blocker list, the zero target, Pip-013 (no snapshot write), the migration columns and indexes. Passed on their first run with no cut: the absence tests of the pages (no planning tool for the employee, no enrollment form for an employee, no action on a closed plan), the enrollment form tests, the exclude/restore/review panel test, and "names a missing target".
- Live API checks (backend on `localhost:3000`, the user's `nest start --watch` from this folder): Phase 2: 20 checks; Phase 3: 22; Phase 4: 21; all pass. Scripts in the session scratchpad, not in the repository.
- Browser check (web on `localhost:3001`, the user's dev server): list and detail with `admin`, `admin001`, `user`, `manager`, at 375 px and desktop, dark and light. The full flow (enroll, plan 2 weeks, start, acknowledge, submit, draft, return, assess, close blocked, cancel) as `manager` and `user`, desktop and dark only.
- Security review (`security-auditor`): overall LOW; two LOW findings (section 8): CWE-204 fixed, CWE-837 open.

## 3. Key Decisions & Rationale

- The server derives each week outcome: Pip-010; the user chose it (Q2). The client sends no `outcome` on assess or close.
- Missed: no submitted update at assessment (draft or returned counts as missed); a reason is required; a missed week whose verified actual reaches the target counts as met at closure: Q2 answer.
- `verifiedActual` always required, 0 is a value, blank is never 0: Pip-010, Q3.
- Expand-only migration (title, enrollment reason, acknowledged at, actions, support, unique update and assessment per week, FK indexes): the user chose "Add all".
- `targetValue` required on a week: the server cannot derive an outcome without it.
- Manual plan starts in `draft`; an automatic plan leaves `awaiting_planning` on its first week or exclusion: PRD 12.3, Q4.
- Week `pending` and `active` are read from the company date; the column is written only on assessment: no worker exists (Q12).
- An active plan takes a new week only for a source that is neither covered nor excluded; a week with no source answers 409: Pip-008, else a restored source blocks closure forever.
- A follow-up chain never branches: Pip-011 needs one latest leaf per chain.
- Every write locks the plan row (`changePlan` in `pip-plan-change.ts`): concurrent writes cannot both pass overlap or coverage checks. Proven live.
- Staff never act on their own plan; they read it as its employee: the HR self block of 202 Files.
- Audit rows of weeks and sources use `entity_type = 'pip_plan'`: one history per plan.
- Web: the detail view is chosen by the body (`company` means staff) with no fallback: a broken staff body must not hide staff actions.
- Web: names and the enrollment choice come from `GET /nte-employees` (202 Files): it is scoped like PIP; no backend change.
- Web: a feature-local `postCreate` accepts 201: the shared `isWrite` takes 200 only; the shared file belongs to the other developer (Q13).
- Web: gate results (start, close) list every blocker: their detail fields are weeks and sources, not inputs.

## 4. Dead Ends (Do Not Retry)

- `manager.save(plainObject)` in TypeORM: it cannot tell the entity; save through `manager.getRepository(PipPlan)`.
- Calling a function exported from a `"use client"` file in a server component: move pure helpers to `services/` (`plan-title.ts`).
- A test fixture that breaks both schemas does not prove the staff-view guard: break a staff-only field (`createdBy`).
- `vi.mock` factories that read top-level helpers: wrap them in `vi.hoisted`.
- The in-memory test table has no `count`: use `find` (the helper belongs to the other developer).
- Prettier on `web/`: it is in `.prettierignore`; web formatting is checked by lint only.
- `backend/.env` `DB_*` points at a SQL Server on `VIN:1433`; the backend uses `POSTGRES_*`.
- Port 3000 runs the user's `nest start --watch`; killing its child only restarts it. Use it; do not start a second backend.

## 5. Artifacts and File Changes

- `docs/reviews/2026-12-03-pip-module-plan.md`: the plan with Q1 to Q13 and per-phase changes. Completed through Phase 6.
- `packages/database/migrations/2026-12-03-pip-expand.sql`, `schema/pip.sql`, `seeds/pip.sql`, `schema.test.mjs`: completed.
- `packages/shared-types/src/dtos/pip.schema.ts`, `rows/pip-plans.row.ts`, `rows/pip-weeks.row.ts` (generated), `test/pip.test.mjs`: completed.
- `backend/src/modules/pip/` (entities, `pip.module.ts`, 3 controllers, services `pip-plans`, `pip-planning`, `pip-progress`, `pip-outcomes`, helpers `pip-access`, `pip-plan-change`, `pip-coverage`, `pip-outcome`, test bed `pip-testing-spec.ts`), `backend/src/app.module.ts`: completed.
- `web/src/features/pip/` (api, services, components), `web/src/app/(workspace)/pip/` (`page.tsx`, `pip-content.tsx`, `[plan-id]/page.tsx`, `[plan-id]/plan-content.tsx`), `web/src/constants/domain-labels.ts`: completed.
- `web/tests/unit/pip-plan-view.test.ts`, `web/tests/component/pip-pages.test.tsx`, `pip-planning.test.tsx`, `pip-outcomes.test.tsx`, `web/tests/integration/pip-actions.test.ts`: completed.
- `docs/api-contracts.md`: every PIP route and the assessment body (6.8). Completed.
- `docs/handoffs/2026-12-03-pip-module.md`, `docs/handoffs/README.md`: this file and its row.

## 6. Verbatim Essentials & Constraints

- Routes: `GET/POST /pip-plans`, `GET /pip-plans/:id`, `GET /pip-plans/:id/history`, `POST /pip-plans/:id/weeks` (201), `/activation`, `/acknowledgement`, `/close`, `/cancel`; `PUT /pip-weeks/:id`, `PUT /pip-weeks/:id/progress`, `POST /pip-weeks/:id/return`, `/assess`; `POST/DELETE /pip-sources/:id/exclusion`, `POST /pip-sources/:id/referral-review`. Every action answers 200; the two creates answer 201.
- Blocker codes: `NO_WEEK`, `WEEK_NOT_ASSESSED` ("Assess the week of <start> to <end>."), `NOT_COVERED`, `REFERRAL_NOT_REVIEWED`.
- Phase 5 rule already decided: first-referral sources are inserted `referral_reviewed = true`; only a source that joins an open plan later is `false` and sets the plan flag.
- Seed accounts on localhost only: `admin` (HR, employee 25), `admin001` (HR, employee 21, the employee of seeded plan 251), `manager` (26, manages `user`), `user` (27). The password is in `packages/database/seeds/users.sql`; keep it out of reports.

## 7. Working Preferences & Writing Rules

- Replies in Caveman `ultra`; present tense, active voice; no emojis, em dashes, or Latin abbreviations.
- Ask before any database write and before a commit or push. Test first. Never edit an existing handoff.

## 8. Open Items & Immediate Next Steps

- Next action: the user decides when to commit `feat/pip` (suggested: one commit per layer) and when to restore the 202 fix from `stash@{0}` to its own branch.
- Blocked: Phase 5 (automatic referral) needs the review-cycles owner's agreement to one call in `ResultsService.release`, and a decision on two open manual plans for one employee (refuse a second, or join the newest).
- Security finding, LOW (CWE-837): a retried `POST /pip-plans` creates a second open plan for one employee. Fix after the Phase 5 decision.
- Security finding, LOW (CWE-204): routes by week or source id answer 404 with "Plan week not found." or "Failed indicator not found." for an id that does not exist, but "Improvement plan not found." for one outside the caller's scope, so a caller tells them apart. Paths: `updateWeek`, `changeSource` (exclusion, restore, referral review), `saveProgress`, `changeOpenWeek` (return, assess). Fixed on 2026-12-03 with the user's approval: `changePlan` takes the route's not-found message (`notFound` option), so a week route always answers "Plan week not found." and a source route "Failed indicator not found.". Red first: 3 new specs failed on the two messages; green: 67 PIP specs. Live, as `manager`: assess, return, and exclusion answer the same 404 for an id of another team and for an unknown id.
- For the other developer, files outside the PIP module changed here: `backend/src/app.module.ts` (+2 lines, `PipModule`), `web/src/constants/domain-labels.ts` (PIP labels), `docs/api-contracts.md` (route table reflowed by Prettier, 6.8 rewritten), their 2026-12-02 README row (now "Merged as PR 14 (538e0fb)").
- PIP imports their code, so a refactor there breaks PIP: from 202 Files `scopeOf`, `ScopeReaders`, `Notification`; from review-cycles `dayOf`, `parsed`, the entities `Cycle`, `CycleParticipant`, `EvaluationSnapshot`, `ManagerAssignment`, and the spec helper `memory-table-spec.ts`.
- Decision for the user and the other developer (Q13): a shared create helper in `web/src/api/authorized-requests.ts` (third feature that creates).
- For the owner of 202 Files: PIP now reads `GET /nte-employees` for names and the enrollment choice.
- Not checked in the browser: the week, progress, and assessment forms and the dialogs at 375 px and in the light theme; HR (`admin`) writes through the screens (covered by the live API checks only); the resubmit after a return through the screens (covered by the Phase 4 API check).
- Not built: indicator names (the API sends none; the screen says "Indicator 1"), a loading skeleton for PIP, the notification menu reading PIP rows.
- Open, recorded: a follow-up week is accepted before its parent is assessed (the PRD sets no order).
- Seed data quirk: week 271 of plan 251 has an assessment but stored status `active`, so it reads "In Progress".
- Local test rows (cannot be deleted in the app): "Live check plan" `62095d71-9ccb-4d57-84af-9dc2f331d15b` (cancelled), plan 251 (completed), "Browser check plan" `da6b1452-181e-4a02-8aac-098523d57466` (cancelled), with their weeks, updates, assessments, notifications, and audit rows.
- Unverified: the access check of `GET /nte-employees`; `GET /employees` without an admin or company check (earlier handoffs), not called by PIP.

## 9. Suggested Opening Prompt for Next Session

```text
Read AGENTS.md, CLAUDE.md, docs/handoffs/2026-12-03-pip-module.md, and docs/reviews/2026-12-03-pip-module-plan.md.
Branch feat/pip holds PIP Phases 1 to 6, uncommitted. Check git status first. The 202 fix is in stash@{0}: do not drop it.
Ask me before any write to the database. Commit nothing until I ask.
```
