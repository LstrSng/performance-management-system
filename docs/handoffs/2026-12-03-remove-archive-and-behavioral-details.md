# Template Archive removed, Behavioral Assessment Template Details redesigned (2026-12-03)

Objective, from the user: remove "archived" everywhere (KPI and behavioral templates), and redesign the **details** page of a behavioral template from three reference images, headed "Behavioral Assessment Template Details". State: **built, tested, uncommitted on `main`**. Script 1 ran on the local database of the user (see below). Script 2 has not run, and the database of the senior developer has had neither.

## Read this first: two database scripts, in order, on every database

1. `packages/database/migrations/2026-12-03-restore-archived-templates.sql`: run it **with the new code**. It returns each archived template to `published` (when a version of it is frozen) or `draft`, and replaces the status check with `('draft','published')`. It keeps `archived_at`, so the old backend still runs. It prints the rows it changes first.
2. `packages/database/migrations/2026-12-03-drop-template-archived-at.sql`: run it **later**, only when every database that uses these tables runs the new code. It drops `archived_at`.

Script 1 ran on 2026-12-03 on the local database of the user (`postgres` on `localhost:5433`, with a one-time permission to use `backend/.env`). It changed three rows: the KPI templates "ZZ id check A" and "ZZ id check B" became `draft`, and the behavioral template "Browser Pass Test v2" became `published`. After it: behavioral 3 published; KPI 2 draft and 9 published; both tables carry the new status check. The database had **no** status check before the script: the check in `schema/` was not there. Before it ran, both template lists showed "Templates are unavailable"; after it, both load.

The database of the senior developer needs both scripts, in order. Until step 1 runs, a database that holds an archived row makes the new web reject the answer.

Product effect: a restored template is listed again and can be chosen for a cycle. There is no longer any way to retire a template. There is no rule of one published template per position; when two match, the cycle wizard asks HR to choose.

## Verified (2026-12-03)

- Tests: `@pms/database` 26, `@pms/shared-types` 167, `@pms/backend` 987, `@pms/web` 1347: pass. Root `pnpm typecheck` and `pnpm lint`: pass; after the pinned header, the web `typecheck`, `lint`, and tests ran again. Each step was red first.
- Browser, pinned header and version history: at 1632x915 the heading stays at the same place while the body scrolls; at 375 wide the whole page scrolls, with no sideways scroll; the KPI details page keeps its history width; dark theme at 1632. Logged out after.
- Browser, local app, test admin, read only: both template lists load; the details page of three behavioral templates, with rating (5 and 6 steps), multiple choice, short answer, and paragraph questions; widths 320, 375, 760, 1024, and 1440 without sideways scroll (6 rating tiles per row at 1024, 2 at 375); light and dark at 1440. Logged out after.
- Mutation proof of the new details page: required marker, Not Observed, chip numbering, draft badge.
- Security review (manual, `security-auditor` checklist, read only): two routes removed; both template controllers keep `JwtAuthGuard` and `AdminRoleGuard`; the scripts are static SQL; the new components render text through JSX; no new input, route, storage, or dependency. No finding, overall risk NONE.

Not verified: Script 2; the draft state of the details page in the browser (no behavioral draft exists), so the new place of the publish failure message is proven by its unit test only; a screen reader; the manager and employee accounts; `pnpm build`.

## Part A: Archive removed

- `shared-types`: the status is `draft` or `published`; rows regenerated (no `archivedAt`).
- `backend`: `POST :id/archived` and `archive()` removed from `kpi-goals` and `behavioral-assessment`, with the entity column; comments in `review-cycles` say "no longer published". The check for a template that is no longer published stays.
- `web`: the Archive button, its component, actions, requests, labels, saved notice, and the edit-page redirect for archived templates are gone.
- Docs: PRD (the Archived rows of 4.3 and the behavioral workflow, the "archive" verbs, and one legacy phrase of the reopen row), API contracts, database design and schema, system architecture, coding standards, legacy gap analysis, the behavioral integration note, `backend/README.md`, `web/DESIGN.md`.
- Left on purpose: `docs/handoffs/` and `docs/reviews/` (dated history), and the data retention line of `security-policies.md` ("retention, archival, deletion"), which is not this feature.

## Part B: Behavioral Assessment Template Details

- New: `behavioral-template-details-body.tsx`, `behavioral-template-details-question.tsx`, `behavioral-template-details-skeleton.tsx`, `components/molecules/question-chip.tsx`, `utils/question-count.ts`.
- `behavioral-template-details-view.tsx` no longer renders the editor in read-only mode. The `readOnly`, `headerActions`, and `statusLine` props of `BehavioralTemplateEditor` are gone (no other caller). The builder preview is unchanged.
- Frame, as in the design: the header (back link, title, subtitle, actions at the far end) takes the width of the page at the page gutter, and the cards stand in a centered column of `max-w-pms-detail` (60rem, a new layout token), about 74 percent of the content area at 1632 px. Card and section titles use `text-pms-section-title`. The version history stands in the same column (`widthClass`); the KPI details page keeps its own width, measured unchanged. The builder is still narrower (`max-w-pms-form`), so the width changes from details to edit.
- Differences from the images, by design: no help text under a question, no description of an option, and no checkbox question (the data has none); the status badge shows for a draft only; the review type is a small line in the name card; "1 question", not "1 questions". Colors are existing tokens only (the designer has not finalized the colors).
- The header stays in place and only the body scrolls (`PinnedBody`, region "Template details", the `pinned` variant as on the listing pages). Short or narrow screens scroll the whole page. The publish failure message stands between the header and the body, because the button that asks is in the header.
- `template-version-history.tsx` is redesigned to match the section cards (heading with a version count, rows parted by rules, the whole row is the link, "Current" on the current version). **The KPI details page uses the same component, so its history changes too.**
- `review-sections.tsx` (evaluations) now uses the shared `QuestionChip` and `countQuestions`.

## Ownership

Modules touched: `kpi-goals`, `behavioral-assessment`, `review-cycles` (comments and tests), `review-templates`, `evaluations` (the shared chip), `shared-types`, `database`, and the PRD. List for the senior developer to review.

## Open items

- Run script 2 later, when every database runs the new code. Check the draft state of the details page when a behavioral draft exists.
- The KPI Goal Template details page still renders its editor read only: a follow-up if it should match.
- Help text, option descriptions, and checkbox questions need new columns, builder inputs, and answering: not planned yet.
- Nothing is committed. Part A and Part B overlap in the behavioral details view and its test.

## Opening prompt

> Read `docs/handoffs/2026-12-03-remove-archive-and-behavioral-details.md` and `AGENTS.md`. Template Archive is removed and the behavioral details page is redesigned, uncommitted on `main`. Script 1 ran locally; commit only when the user says. Do not run SQL yourself, and do not change colors.
