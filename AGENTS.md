# PMS: HRDotNet Performance Management System

pnpm 12 monorepo on Node 24. `web`: Next.js 16.4 App Router, React 19, Tailwind CSS 4, shadcn (base-nova), Zod 4. `backend`: NestJS 12, TypeORM, PostgreSQL (schema `pms`). `packages/shared-types`: Zod contracts. `packages/database`: PostgreSQL schema.

## Commands

Run from the repository root.

- Install: `pnpm install` (the root `postinstall` also builds `packages/*`)
- Dev web: `pnpm dev:web` (port 3000; needs `web/.env.local` from `web/.env.example`)
- Dev backend: `pnpm dev:backend` with the backend port set to 4000.
- Build: `pnpm build`
- Test: `pnpm test` or run the test script for each affected workspace. Report actual results and any baseline failures.
- Lint: `pnpm lint`
- Typecheck: `pnpm typecheck`
- After you edit `packages/shared-types/src`: `pnpm build:packages` (web and backend read `dist/`)
- After you edit `packages/database/schema.sql`: `pnpm --filter @pms/shared-types generate`, then `pnpm build:packages`

## Lean code (always on)

Apply to every request that writes or changes code. No trigger is needed. `/lean-code off` ends it.

1. Split the task into requirements. Per requirement, stop at the first rung that satisfies it: (1) not needed now, (2) exists in this codebase, (3) standard library, (4) runtime or platform, (5) installed dependency, (6) one expression, (7) smallest implementation.
2. Read the target file, its neighbors, and the manifest before you write.
3. Add no dependency, option, parameter, or abstraction without a present caller. Ask before a new dependency.
4. Never cut validation, security, data safety, accessibility, or tests.
5. End each coding task with a Lean Report: a table of requirement, rung, evidence, and lines written; the deferred items with the trigger that makes each necessary; and the command you ran with its result.
6. `/lean-code review` reports over-engineering in a diff. `/lean-code audit <dir>` reports it in one folder. `/lean-code debt` lists deferred items. Both report only and change no file.
7. Load the `lean-code` skill. It reads its own reference files: the reuse ladder, TypeScript rules, function design, design principles, and design patterns.

## Test-driven development (always on)

Apply to every change to production code: a feature, a bug fix, or a refactor. Documentation-only changes are excluded.

1. Write the failing test first. Run it and confirm that it fails for the expected reason, not for a typo or a missing import. A test that passes at once proves nothing: fix the test.
2. Write the minimum production code that makes the test pass. Add nothing the test does not require.
3. Refactor with the full suite green. Run the affected suite after each edit.
4. For a fix that is already written, revert the fix, watch the new test fail for the reported reason, then reapply the fix. A test that has only ever passed is unproven.
5. Report the red run and the green run in the closing message, each with its command and result.
6. Load the `test-driven-development` skill when available.

## Split a large file

Apply when a file passes 300 lines or holds more than one domain, and a split is asked for. A split changes no behavior: it never mixes with a feature or a fix. Where this section differs from the `split-file` skill, this section wins.

1. Load the `split-file` skill. It reads its own reference files: module organization and naming conventions.
2. Map the responsibilities first. Stop when the file is one cohesive domain under 250 lines.
3. Move the code exactly, with no barrel and no `export *`. Delete the original file when nothing is left in it, or keep it as the shell. Update every consumer import by hand. A type or a constant that a component and a service share lives in `services/` or `constants/`.
4. Aim for each new file under 250 lines. A shell that stays above it because it is one cohesive component is allowed when the report says why.
5. Run the full suite green before and after. A split has no red run: write a unit test for each new exported pure function and prove it by mutation (break a rule, see the test fail, restore it). Say in the report that the split ran under a green suite.
6. Commit one file per commit, apart from any feature change.

## Security

- Apply `security-best-practices` during every module or feature implementation when the skill is available. Validate external input at the server boundary, enforce authorization where data is accessed or changed, parameterize database queries, and keep secrets out of code, logs, and client responses. Check cookie flags and token handling when the change affects authentication.
- Before reporting a module complete, use `security-auditor` to review all affected layers. If the skill is unavailable, perform the review manually. Check authentication, authorization, input handling, sensitive data, and changed dependencies as applicable. Report verified findings with severity and file references, and state which checks remain unverified.
- Use named skills when available. Apply the rules in these tracked instructions even when a skill is missing from the local install.

## Second review

A second reviewer finds what the author misses, most of all while the approach can still change.

Ask for a review:

1. On every plan, before you show it for approval, and again after a change to its approach, scope, or risks.
2. Before you edit code that no reviewed plan covers, for: work across workspaces, authentication or an access rule, a database schema or migration script, a new shared contract, or a step that is hard to undo.
3. When you are stuck: a bug that resists a first fix, an error that returns, or evidence that does not fit.
4. Before you leave an approach that a review accepted.
5. Before you report the work complete. Save the work first.

Ask also when a second view can make the implementation stronger, for example a choice between two designs, an edge case you cannot settle, or a test that may prove less than it claims. A question, a read, or a small dictated edit with no plan needs no review.

The reviewer is a reviewer agent, a senior developer, or a stronger model. Give it the plan or the change, the constraints, and the evidence. Apply each finding, or write why you do not. When your evidence contradicts a finding, show the reviewer the conflict before you choose. A review never replaces the approval of the user.

If no review is possible, say so in the plan or the closing message and call the work unreviewed.

## Reply style (always on)

Applies to replies in chat, not to code, commit messages, documentation, or handoffs.

The shape comes first. For a task (fix, build, run, write), the first line is the result or the next action, multi-step work is numbered, and one `Next:` line ends the reply only when something is left to do. For a question or a conversation, answer in plain prose with no step list and no `Next:` line. When the reader asks to explain or walk through, explain in full with headings. Keep a list to five items: group a longer one, and drop nothing from it. Say where the work stands, so the reply makes sense without earlier messages. Give a time estimate only when evidence supports it.

Inside that shape, the words follow the Caveman tier `full` by default: short sentences or fragments, no filler. `/caveman lite`, `/caveman full`, `/caveman ultra`, and `/caveman off` change the tier for the session. A conversation or an explanation uses complete sentences.

Brevity never removes code, commands, paths, error text, negations, units, failed or unverified checks, security warnings, or the confirmation of an irreversible action: write warnings and confirmations in normal prose. The reports that these rules require (Lean Report, red and green runs, security findings) stay, after the answer and before the `Next:` line. When two rules conflict, safety and accuracy win, then shape, then brevity.

These rules are complete on their own. When available, the `caveman` and `adhd-communication-adapter` skills hold examples (the second also in its `references/` folder): open them for an example, not in every session.

## Project rules

- Write in present tense and active voice, in English.
- No emojis in code, comments, or commit messages. No em dashes: use a colon, parentheses, or a new sentence. No Latin abbreviations: write "for example", "that is", "and so forth".
- Follow the Test-driven development rules above: the failing test comes first.
- Validate external input at the boundary. Use shared Zod schemas where applicable and the existing Nest DTO validators for DTO-backed API routes. Hardcode no secret, connection string, or token. Log no secret.
- Replies follow the Reply style section above.

## Code style

Web component: a typed props interface, a named function, design tokens in the class (no raw colors).

```tsx
interface StatusBadgeProps {
  label: string;
  tone: ReviewTone;
}

export function StatusBadge({ label, tone }: StatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={`h-auto max-w-full shrink rounded-pms-tag border-transparent text-pms-label whitespace-normal text-(color:--pms-ink-on-tint) ${REVIEW_TONE_SURFACE_CLASS[tone]}`}
    >
      {label}
    </Badge>
  );
}
```

Shared enum: a database code list as `as const`, a Zod schema from it, and the type from the schema.

```ts
export const CYCLE_STATUSES = [
  "draft",
  "scheduled",
  "active",
  "completed",
  "cancelled",
] as const;

export const cycleStatusSchema = z.enum(CYCLE_STATUSES);
export type CycleStatus = z.infer<typeof cycleStatusSchema>;
```

## Naming

- Files and folders: `kebab-case`. Types, interfaces, classes, components: `PascalCase`. Variables and functions: `camelCase`. Constants: `UPPER_SNAKE_CASE`. SQL: `snake_case`.
- The JSON field is the `camelCase` of its column, with no rename (`cycle_id` becomes `cycleId`). A boolean has a verb: `isActive`, `hasPermission`, `canSubmit`. Never a negative name.
- One verb per operation: `fetch` for a remote call, `get` for an in-memory read, `delete` for destroying a resource, `remove` for taking an item out of a collection.
- Enum values are the database codes (`in_progress`). Words for people live in `web/src/constants/domain-labels.ts`.

## TypeScript, functions, errors

- `strict` stays on. No `any`, no `enum` keyword (use a union or an `as const` list), no cast to hide a type error. Use `import type` for types. Switches over a union are exhaustive.
- A function stays at cognitive complexity 15 or lower. Validate first and return early. Do not mutate a parameter. Three or more parameters become one options object. A function either changes state or returns a value, not both.
- Wrap a third-party exception in a domain error and keep the cause. No empty `catch`. Log once, at the boundary that handles the error. Never send a raw database error in a response.
- Single responsibility outranks DRY. Two real callers justify an abstraction. One does not.

## Architecture

- `web/` is the Next.js app. Folder rules are in `web/llm.txt`. Design tokens are in `web/DESIGN.md`.
- `backend/` is the NestJS API. A controller parses and maps status only. A service holds the rules. A repository or TypeORM entity owns storage. Avoid N+1 queries and wrap multi-step writes in a transaction.
- New endpoints use plural `kebab-case` nouns with no verbs, correct HTTP methods, and `400` or `422` for bad input. Existing routes with `/create` and `/update` stay until the module owner changes them.
- Dependency direction: `web` imports `@pms/shared-types` only. `backend` imports `@pms/shared-types` and never `@pms/web`. `shared-types` imports no `@pms/*`. Import a package by its root name, never by path. Lint enforces this.
- Auth: the web server action posts to the backend and stores the access token in the httpOnly cookie `pms-session`. `web/src/proxy.ts` gates pages. The backend verifies the token on every call.

## Shared contracts and database changes

- For `@pms/shared-types`, apply `typescript-standards` when available. Keep Zod contracts and inferred types compatible with web and backend. Use database codes for shared enums and export contracts from the package entry point.
- For `@pms/database`, apply `database-principles` to schema work and `database-migration` to changes that affect existing databases when available. Treat `schema.sql` as the schema source of truth. Use expand-and-contract for schema changes, preserve existing data, and index foreign keys.
- Regenerate shared row types after schema changes. Run the affected package checks and rebuild shared contracts before checking consumers.

## Boundaries

- Do not edit `packages/shared-types/src/rows/`. Run `generate`.
- Do not edit the designer palette (`--base-*`, `--status-*`, `--attendance-*`, `--calendar-*`) in `web/src/styles/colors.css`.
- Keep local agent tooling separate from tracked project rules.
- Do not commit `.env*` except `.env.example`, or any secret.
- Edit the files the user names, the tests for them, and the handoff that this file requires. Ownership is by module, not by workspace: both developers work across `web`, `backend`, and `packages/*`, and each owns the modules they build. Change a module that the other developer owns only when the task names it, and list the change in the handoff so its owner can review it.
- Use `docs/workspace-blueprint.md` for ownership, builds, and releases.

## Git workflow

- Branch names: `feat/<name>`, `fix/<name>`. Do not push to `main`.
- One logical change per commit. Present tense, active voice, no emojis.
- Commit and push only when the user asks.
- Reviewers: the owners in `.github/CODEOWNERS`.

## Handoff

- When a module or feature is complete, write a new handoff in `docs/handoffs/` before you report the work complete. Name it `<date>-<topic>.md`: the date is the date of its state. Never edit an existing handoff file, not even your own from an earlier session: write a new file, and say in it what an older handoff got wrong. Add a row to `docs/handoffs/README.md` for every new file.
- Write it for the next developer or agent who takes over: the objective, the current state with verified test results, each decision with its reason, the dead ends, the file inventory with status, the exact constraints and corrections, the open items and gaps, and a ready-to-paste opening prompt. Mark anything you did not run or verify as unverified. Invent no state.
- The handoff follows the `handoff` skill when it is available. It states the state of the work and never narrates the session.
