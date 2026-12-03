# Plan: PIP module (PRD section 12)

2026-12-03 · Plan only. No code, schema, or database change is made by this file.

## 1. Objective

Build the Performance Improvement Plan module end to end: database expand migration, shared contracts, backend module `backend/src/modules/pip/`, and the web pages under `web/src/app/(workspace)/pip/`. It covers Pip-001 to Pip-013. Pip-014 (reminder policy, retention) stays a production gate.

## 2. Sources read

- PRD section 12 (Pip-001 to Pip-014), section 12.3 status table, section 12.6 business rules.
- `docs/api-contracts.md` (line 100 routes, 6.8 assessment body, lines 255 and 256 permissions).
- `docs/engineering-rules.md` section 10 and lines 62 to 75; `docs/database-design.md` section 10 and line 643 to 648; `docs/database-schema.md` section 11; `docs/error-handling.md` lines 20, 88, 116, 117; `docs/security-policies.md` lines 28, 89, 103; `docs/legacy-gap-analysis.md` line 83; `docs/coding-standards.md` line 29.
- Code: `packages/database/schema/pip.sql`, `seeds/pip.sql`, `packages/shared-types/src/dtos/pip.schema.ts`, the five `pip-*.enum.ts`, `backend/src/modules/202-files/services/file-scope.ts`, `backend/src/modules/review-cycles/services/results.service.ts` (release at line 130), `result-snapshots.ts` (`goalsOf`, line 120).

## 3. Facts the plan builds on

- The five PIP tables exist in `pip.sql`. The seed holds one manual active plan with one source, one week, one update, one assessment.
- The shared contract `pip.schema.ts` has request schemas for manual plan, plan week, exclusion, submit, assess, close, and cancel. No backend or web code reads it yet.
- `evaluation_snapshots.evidence_json.goals.indicators[]` already freezes, per indicator: `indicatorId`, `name`, `unit`, `target`, `direction`, `weight`, `actualValue`, the score fields, and `remarks`. Automatic referral can read the source evidence from there, so it needs no read of live KPI tables.
- Finalization requires a `verified` accomplishment per participant when goals weigh more than 0 (`result-snapshots.ts:111`). Verification is per participant, not per indicator.
- `ResultsService.release` (`results.service.ts:130`) sets `releasedAt` on every snapshot of a cycle inside one transaction and writes an audit row.
- The 202 Files module gives the scope pattern to reuse: `scopeOf` (HR sees the company, a manager sees the current team), `hrActorOf`, and `writeAudit` with a reason.

## 4. Decisions needed before Phase 1

Answered by the user on 2026-12-03: Q1 yes (the senior developer gave the go-ahead); Q2 and Q3 as recommended (the server derives the outcome); Q4, Q5, Q6, and Q8 as recommended (one expand-only migration); Q9 as recommended (Phase 5 last, after the owner agrees). Q7, Q10 to Q13 follow the recommended answers unless the user changes them.

| #   | Question                                          | Conflict                                                                                                                                                                                                                                                               | Recommended answer                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Q1  | Is PIP in scope now?                              | `docs/reviews/2026-11-27-review-modules-prd-check-and-plan.md:9` keeps PIP out of scope "until the senior developer says otherwise".                                                                                                                                   | The user confirms the go-ahead of the senior developer.                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Q2  | Who sets a week outcome, and what `missed` means. | Pip-010 says the outcome is derived against the target. `api-contracts.md` 6.8 and `assessPlanWeekRequestSchema` take `outcome` from the client. The `outcome` CHECK (`met`, `not_met`, `missed`) mixes two facts: the update was missing, and the target was not met. | The server derives everything. Missed: no submitted update exists when the week is assessed. Then `met` or `not_met` from `verifiedActual`, `target_value`, and `direction`. A missed week whose verified actual reaches the target is stored as `missed` and counts as met at closure; a missed week below target counts as unmet. The client sends `verifiedActual`, `remarks`, and `missedReason`; the reason is required only when no submitted update exists. The contract drops `outcome`. |
| Q3  | Missing is never zero.                            | 6.8 example sends `"verifiedActual": 0` with `missed`.                                                                                                                                                                                                                 | `verifiedActual` is required on every assessment (Pip-010 says a missed update needs an actual too). A real 0 is accepted. The server never writes 0 for an absent value.                                                                                                                                                                                                                                                                                                                        |
| Q4  | Manual enrollment fields and start state.         | Pip-003 needs a title and a reason; `pip_plans` and `createManualPlanRequestSchema` have neither. PRD 12.3 ties Awaiting Planning to a referral.                                                                                                                       | Add `title` and `enrollment_reason` (nullable, required by the service for `manual`). A manual plan starts in `draft`. An automatic plan moves from `awaiting_planning` to `draft` when staff plan its first week or exclusion.                                                                                                                                                                                                                                                                  |
| Q5  | Week content.                                     | Pip-006 names actions/deliverables and support; `pip_weeks` has neither.                                                                                                                                                                                               | Add `actions` and `support` text columns, nullable.                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Q6  | Acknowledge.                                      | Pip-001 "acknowledge" and PRD 12.4 step 5 "if configured"; no column, no route, no setting.                                                                                                                                                                            | Add `acknowledged_at` on `pip_plans`. Acknowledge is always offered and never blocks progress (no configuration table until a caller needs one).                                                                                                                                                                                                                                                                                                                                                 |
| Q7  | "Completed with Exclusions".                      | Pip-012 names it; `state` has no such value.                                                                                                                                                                                                                           | Keep `completed`; the API returns `hasExclusions` computed from `pip_sources.exclusion_reason`. No new state.                                                                                                                                                                                                                                                                                                                                                                                    |
| Q8  | Idempotency.                                      | `database-design.md:643` says every PIP week operation carries an idempotency key; `pip.sql` has none.                                                                                                                                                                 | Use unique constraints instead of a key column: one assessment per week (`UNIQUE (week_id)` on `pip_week_assessments`), one current update per week (`UNIQUE (week_id)` on `pip_week_updates`), and the existing `UNIQUE (plan_id, cycle_id, indicator_id)` on sources. A retried write hits the constraint and answers `409`.                                                                                                                                                                   |
| Q9  | Automatic referral trigger.                       | It runs on release in review-cycles, owned by the other developer. Handoffs of 11-26 and 11-27 list it as not built.                                                                                                                                                   | Phase 5, last: a `PipReferralService.referFromRelease(manager, cycleId)` that `ResultsService.release` calls inside its transaction. The change to `results.service.ts` is one call; it needs the owner's agreement and is listed in the handoff.                                                                                                                                                                                                                                                |
| Q10 | "Individually verified" indicator.                | Pip-002 says each indicator is individually verified; the schema verifies the whole accomplishment.                                                                                                                                                                    | Treat an indicator as verified when its participant's accomplishment is `verified` and its `actualValue` is not null. A null actual or a null target never refers.                                                                                                                                                                                                                                                                                                                               |
| Q12 | Week status with no worker.                       | `pip_weeks.status` holds `pending` and `active`, but no scheduler moves them; the seed has a past week still `active`.                                                                                                                                                 | Derive pending, current, and past from the company date (`dayOf`) on read. Write the column only on assessment (`completed` or `not_met`).                                                                                                                                                                                                                                                                                                                                                       |
| Q13 | Shared create helper.                             | PIP is the third feature that creates records: the trigger the 2026-12-02 handoff set for a shared `postCreateAuthorized` in `web/src/api/authorized-requests.ts`, a file of the other developer.                                                                      | Ask the owner in Phase 6. Until agreed, PIP keeps a feature-local `postCreate` like 202 Files.                                                                                                                                                                                                                                                                                                                                                                                                   |
| Q11 | Who may plan and assess as manager.               | Pip-001 says "permitted Managers"; no permission table exists.                                                                                                                                                                                                         | A manager acts on plans of their current team (the `scopeOf` rule of 202 Files). HR acts on the company. Nobody acts on their own plan as staff (the HR self block of 202 Files).                                                                                                                                                                                                                                                                                                                |

## 5. Endpoints

Base routes of `api-contracts.md:100`, plus the routes the PRD needs and the doc does not list (marked new). Plural kebab-case nouns, no verbs in the resource; actions follow the existing 202 Files style (`POST /nte-notices/:id/issue`).

| Method and path                         | Who                | PRD              | Notes                                                                                                                                                                                                                                                                     |
| --------------------------------------- | ------------------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /pip-plans`                        | All, by scope      | 12.2             | Employee: own plans; manager: team; HR: company. Filters: `state`, `employeeId`.                                                                                                                                                                                          |
| `POST /pip-plans`                       | HR, team manager   | Pip-003          | Manual enrollment: `employeeId`, `title`, `enrollmentReason`, optional `linkedEvaluationSnapshotId`. Starts in `draft` (Q4).                                                                                                                                              |
| `GET /pip-plans/:id`                    | All, by scope      | 12.9             | Plan with sources, weeks, updates, assessments, `hasExclusions`, and `closeBlockers`. Employee view hides `created_by` and assessor ids.                                                                                                                                  |
| `GET /pip-plans/:id/history`            | HR, team manager   | 12.7             | Audit rows of the plan. New.                                                                                                                                                                                                                                              |
| `POST /pip-plans/:id/weeks`             | HR, team manager   | Pip-006, Pip-011 | Plan a week or a follow-up week (`followUpOfWeekId` with reason). Draft or active plan.                                                                                                                                                                                   |
| `PUT /pip-weeks/:id`                    | HR, team manager   | Pip-006          | Edit a planned week while the plan is a draft. New.                                                                                                                                                                                                                       |
| `POST /pip-sources/:id/exclusion`       | HR, team manager   | Pip-007          | Exclude with reason. Refused when a week covers the source. New.                                                                                                                                                                                                          |
| `DELETE /pip-sources/:id/exclusion`     | HR, team manager   | Pip-008          | Restore an excluded source, with reason in the audit. New.                                                                                                                                                                                                                |
| `POST /pip-sources/:id/referral-review` | HR, team manager   | Pip-004, Pip-008 | Mark a joined source reviewed; clears `referral_review_required` when none remain. New.                                                                                                                                                                                   |
| `POST /pip-plans/:id/activation`        | HR, team manager   | Pip-006          | Draft to active. Refused with no week, on a coverage gap, an overlap, or an unreviewed referral. New.                                                                                                                                                                     |
| `POST /pip-plans/:id/acknowledgement`   | Employee, own plan | Pip-001          | Sets `acknowledged_at` once. New.                                                                                                                                                                                                                                         |
| `PUT /pip-weeks/:id/progress`           | Employee, own plan | Pip-009          | One resource for the week's update. Body `{ progressActual, remarks, isFinal }`: `isFinal: false` saves a draft during the week; `isFinal: true` submits on or after the week end. Future week refused. Replaces `POST /pip-weeks/:id/updates` of `api-contracts.md:100`. |
| `POST /pip-weeks/:id/return`            | HR, team manager   | Pip-009          | Return a submitted update with reason. New.                                                                                                                                                                                                                               |
| `POST /pip-weeks/:id/assess`            | HR, team manager   | Pip-010          | Body per Q2 and Q3. On or after the week end. Kept as `api-contracts.md:100` names it.                                                                                                                                                                                    |

Naming rule for the new routes: an action on one record follows the existing style of `api-contracts.md` (`POST /nte-notices/:id/issue`, `POST /pip-plans/:id/close`) because the AGENTS rule keeps existing route styles until the module owner changes them; a state that is a thing of its own (exclusion, acknowledgement, activation, referral review, progress) is a noun. `return` and `assess` stay verbs to match `close`, `cancel`, and `issue`.
| `POST /pip-plans/:id/close` | HR, team manager | Pip-012 | Note required; outcome derived from the latest leaf of each chain (Pip-011). Lists every blocker in a `422`. |
| `POST /pip-plans/:id/cancel` | HR, team manager | Pip-012 | Reason required. Any open state. |

`PATCH /pip-plans/:id` from `api-contracts.md` is not built: no PRD requirement edits a plan header after enrollment. Trigger to add it: a request to edit title or reason.

## 6. Phases

Each phase: failing test first (TDD rule), then code, then the affected suites, lint, and typecheck. Each phase ends with a stop for the user.

### Phase 1: schema expand and contracts

- Migration `packages/database/migrations/2026-12-03-pip-expand.sql` and the same change in `schema/pip.sql`: `title`, `enrollment_reason`, `acknowledged_at` on `pip_plans`; `actions`, `support` on `pip_weeks`; `UNIQUE (week_id)` on `pip_week_updates` and `pip_week_assessments`; indexes on every PIP foreign key (`employee_id`, `plan_id`, `source_id`, `week_id`, `follow_up_of_week_id`, `update_id`). Expand only: every new column is nullable, nothing is dropped.
- Before the unique constraints: a check query for duplicate `week_id` rows; the migration stops if any exist.
- `pnpm --filter @pms/shared-types generate`, `pnpm build:packages`.
- `pip.schema.ts`: manual plan gets `title` and `enrollmentReason`; week gets `actions` and `support`; assess drops `outcome` (Q2); close drops `outcome` (Phase 4 derives it); progress takes `isFinal` (renamed `planWeekProgressRequestSchema`); every PIP request text refuses the NUL character and has a length cap. The return and restore reason schemas and the response DTOs move to the phase whose route first reads them (Phases 2 to 4): no contract without a caller.
- Tests: `packages/database/schema.test.mjs` for the new columns and constraints; `packages/shared-types/test/pip.test.mjs` for each request rule (7-day week, title and reason, no client outcome, required verified actual, progress `isFinal`, close note only).
- Database write: the migration runs on the local database only after the user approves it.

### Phase 2: backend reads and manual enrollment

- `backend/src/modules/pip/`: entities for the five tables, `PipModule`, controllers, `PipPlansService`, `pip-scope.ts` (reuses `scopeOf` and the HR self block).
- Routes: list, detail, history, manual enrollment.
- Reads accept a null `title` and `enrollment_reason`: rows written before the expand migration keep them null (the seed uses `ON CONFLICT DO NOTHING`, so a seeded database keeps its old plan row).
- Tests: scope per role (employee own only, manager team only, HR company, other company denied as not found), manual enrollment validation, HR self block, field hiding for the employee view.

Changes made while building Phase 2 (2026-12-03):

- Enrollment takes no `weeks`: weeks are planned one request each in Phase 3. Enrollment takes an optional `linkedEvaluationSnapshotId`: a released result of the same employee in the same company (Pip-003).
- The detail contract: one nullable `update` and one nullable `assessment` per week (the unique keys of Phase 1), `sources` and `weeks` required. New `improvementPlanSummaryForSubjectSchema` and `improvementPlanForSubjectSchema` for the employee view (no `company`, `createdBy`, `assessorId`).
- A manager who is also the employee of a plan reads it as its employee. HR reads their own plan the same way. Nobody reads their own draft.
- Deferred, each with its trigger:
  - The `state` list filter: the list reuses the strict `fileListQuerySchema`, so `?state=` answers 400. Trigger: the state tabs of Phase 6.
  - `hasExclusions`: the client derives it from `sources[].exclusionReason`. Trigger: a list that shows it without the detail.
  - `closeBlockers`: trigger: the close route of Phase 4.
  - `GET /pip-plans/:id/history` and the other new routes are not yet in `docs/api-contracts.md`. Trigger: the end of Phase 4, one update for all routes.
- New question for Phase 5: nothing stops two open manual plans for one employee, so "join the open plan" (Pip-004) has no single target. Decide before Phase 5: refuse a second open plan at enrollment, or join the newest.

### Phase 3: planning and activation

- Routes: plan week, edit week, follow-up week, exclusion, restore, referral review, activation.
- Rules in the service, each with a test: 7 inclusive days, no overlap with sibling weeks of the plan, a source covered by one week or one exclusion (not both), follow-up on the same source and starting after the parent week, a reason on a follow-up, activation blocked on a gap, an overlap, or an unreviewed referral.
- Every write in one transaction with its audit row (`engineering-rules.md:63`). Every planning, assessment, and close transaction first locks the plan row with `pessimistic_write` (as `result-snapshots.ts` does), so two concurrent week plans or an exclusion and a week at once cannot both pass the overlap and coverage checks. Test: two overlapping weeks sent at once, one is refused.
- Activation needs at least one week.

Changes made while building Phase 3 (2026-12-03):

- New weeks in `awaiting_planning` or `draft`, with or without a source. In `active`, a new week must name a source of the plan that is neither covered nor excluded: a source that joined later or was restored (Pip-008); otherwise a restored source could never be covered and would block closure. A week with no source in `active` answers `409`.
- A follow-up week only in `active` (PRD 12.3 lists follow-up under Active). It keeps its parent's source, starts after the parent's end date, and leaves the source covered by the parent. A chain never branches: only the latest week of a chain takes a follow-up, so each chain has one latest leaf for Pip-011.
- Editing a week (`PUT /pip-weeks/:id`) works only before the plan starts and never makes a follow-up.
- Restore (`DELETE /pip-sources/:id/exclusion`) takes no body: the PRD asks for no restore reason, and the audit row keeps the old reason, who, and when.
- Exclusion, restore, and referral review work in `awaiting_planning`, `draft`, and `active` (Pip-008 reopens coverage of an active plan); a closed plan answers `409`.
- A referral review needs the source covered or excluded first. The plan flag `referral_review_required` clears when no source of the plan waits for review.
- The activation notification moved here from Phase 4, because activation is built here. Its text names no plan content (`security-policies.md:90`).
- `excludeIndicatorRequestSchema` lost `sourceId` (it is in the path). `planWeekRequestSchema` requires a reason with `followUpOfWeekId`.
- Decision for Phase 5: the sources of a first referral are inserted with `referral_reviewed = true` (staff cover them by planning); only a source that joins an open plan later is inserted `false` and sets the plan flag.
- Audit rows of weeks and sources use `entity_type = 'pip_plan'` with the plan id, so `GET /pip-plans/:id/history` shows every planning change.

### Phase 4: progress, assessment, closure

- Routes: acknowledge, save draft, submit, return, assess, close, cancel.
- Rules with tests: future week locked; draft during the week; submit on or after the end date, also late while active; submitted is read-only unless returned; assessment on or after the end date; outcome derived (Q2); missed needs a reason, an actual, and remarks (Q3); closure lists every blocker (Pip-012 test: each gate missing alone); latest leaf decides a chain (Pip-011); closed plan read-only; PIP never writes a KPI or snapshot table (Pip-013 test).
- Concurrency test: two assessments of one week, one wins, the other gets `409` (Q8).
- Notification row `source_type = pip` on activation and on a returned update, with no sensitive text (`security-policies.md:90`).

Changes made while building Phase 4 (2026-12-03):

- `targetValue` is required on a plan week: the server derives the outcome from it, and Pip-006 calls each week measurable. Weeks written before keep their stored target.
- New `returnPlanWeekRequestSchema` (`returnedReason`). The routes keep the names of `api-contracts.md`: `POST /pip-plans/:id/close`, `/cancel`, `POST /pip-weeks/:id/assess`, `/return`. Every action answers 200.
- Acknowledge: the employee, once, in `awaiting_planning` or `active`. A draft is hidden from the employee, so acknowledging it answers 404.
- Progress: one row per week. A draft from the start date; the final submit on or after the end date, late too while active. A submitted update answers 409 until staff return it; a returned update stays `returned` on a draft save and becomes `submitted` on the final submit. An assessed week answers 409.
- Assessment: a returned or draft update counts as no submitted update, so the week is `missed` and needs a reason. The week `status` becomes `completed` when the verified actual reaches the target, else `not_met`, also for a missed week.
- Closure: blockers `NO_WEEK`, `WEEK_NOT_ASSESSED` (one per week), `NOT_COVERED`, `REFERRAL_NOT_REVIEWED`. Each assessed week passed its end date, so "every end date reached" holds. The latest week of each chain decides; a missed week that reached its target counts as met.
- Cancel: any open state (`awaiting_planning`, `draft`, `active`), with a reason.
- Q12 applied in `GET /pip-plans/:id`: an unassessed week reads `pending` before its start date and `active` from it, by the company date; an assessed week keeps `completed` or `not_met`.
- Pip-013 has its own spec: closing and cancelling never save an `evaluation_snapshots` row (proven by a cut write that turned it red).
- Shared helpers: `pip-plan-change.ts` (lock and role for every write), `pip-coverage.ts` (blockers of activation and closure), `pip-outcome.ts` (target rule).
- Not built: `closeBlockers` on the detail. The `422` of the close route lists every blocker (Pip-012 "report blockers"). Trigger: a screen that must show them before the user tries.
- Open: a follow-up week is accepted before its parent week is assessed; the PRD sets no order. Trigger to restrict: a request from the user or the PRD owner.
- `docs/api-contracts.md` lists every PIP route and the new assessment body (6.8).

### Phase 5: automatic referral

- `PipReferralService.referFromRelease(manager, cycleId)`: for each released snapshot, every indicator with a non-null `actualValue` below target by direction (Q10) becomes a frozen `pip_sources` row. A new employee gets an `automatic` plan in `awaiting_planning`. An open plan of the employee gets the source and `referral_review_required = true`. The unique key stops a duplicate on retry (Pip-004).
- One call added in `ResultsService.release`, inside its transaction. Needs the owner's agreement (Q9).
- No circular import: `PipReferralService` depends only on the `EntityManager` it receives and the PIP entities, never on a review-cycles service. The rest of the PIP module reads review-cycles (`scopeOf`), so review-cycles must import only this one class file.
- `matrix_criteria_json`: the snapshot evidence does not store the scale rows (`goalsOf` scores with them but returns only the score fields). The referral reads `kpi_indicator_scales` by `indicatorId` in the same transaction; a KPI template version is immutable (Tpl-G-007), so these rows are the ones the score used.
- Tests: Pip-002 matrix (below target refers; pending sibling does not suppress; null, behavior only, unreleased do not refer); Pip-004 retry; Pip-005 same indicator id from two cycles stays two sources.

### Phase 6: web

- Pages: `/pip` list (tabs by state, scope by role), `/pip/[plan-id]` detail, enrollment form, plan builder (weeks, coverage, exclusions), weekly update form, assessment form, return, close, and cancel dialogs.
- Reuse: `ListingPageTemplate`, `DataTable`, the 202 Files form and reason dialog patterns, and a `201`-aware create request (Q13; the bug of 2026-12-02). The 202 fix on `fix/202-files-create-status` is not yet committed, so a PIP branch cut from `origin/main` does not have it until it merges.
- Tests: component tests per form, an integration test per server action, including the `201` path.
- Browser check at 375 px and desktop, both themes, all three seed accounts.

Changes made while building Phase 6 (2026-12-03):

- `web/src/features/pip/`: `api/pip-requests.ts` (a feature-local `postCreate` that takes 201, as Q13 keeps until the owner of `authorized-requests.ts` agrees), `services/pip-reader.ts`, `services/pip-actions.ts`, `services/plan-forms.ts`, `services/plan-title.ts`, and the components. Pages `app/(workspace)/pip/page.tsx` and `pip/[plan-id]/page.tsx`.
- The list reads every row in the employee shape (a list mixes staff rows and the caller's own plan). The detail picks its view from the body (`company` means staff) and never falls back to the employee view when a staff body fails its contract.
- Names and the enrollment choice come from `GET /nte-employees` (202 Files), which the API scopes like PIP: HR the company, a manager the team. PIP depends on a 202 route named for NTE; a 403 means no names. Its owner is told in the handoff.
- State tabs (Open, Closed) filter in the browser: the list is unpaged and the API takes no state filter. This resolves the deferred `?state=` item.
- Activation and closure list every blocker (their detail fields are weeks and sources, not inputs). The close blocker names its week (`Assess the week of <start> to <end>.`).
- The planning panel remounts when the plan changes, so an old blocker alert does not stay; it is left out of an active plan with no indicator.
- Labels: `PIP_ORIGIN_LABELS`, `PIP_WEEK_STATUS_LABELS`/`TONES`, `PIP_WEEK_UPDATE_STATUS_LABELS`, `PIP_WEEK_RESULT_LABELS`, `PIP_HISTORY_LABELS` in `constants/domain-labels.ts`.
- Not built: indicator names (the API sends none; the screen says "Indicator 1"), a loading skeleton for the PIP routes, the notification menu reading PIP rows.

### Phase 7: security review and handoff

- `security-auditor` over all layers: scope on every read and write, the HR self block, field hiding, input validation, transactions, audit rows.
- Handoff `docs/handoffs/<date>-pip-module.md` and its README row.

## 7. Risks

- Phase 5 changes a module of the other developer. Without agreement, the referral stays unbuilt and only manual plans exist.
- The unique constraints of Phase 1 fail on a database that already holds two updates or assessments for one week. The check query runs first.
- Dates use the company date (`dayOf`), not the server clock in UTC, for "on or after the week end".

## 8. Out of scope

Reminder and escalation policy, retention (Pip-014); an acknowledgement configuration; export; `PATCH /pip-plans/:id`.
