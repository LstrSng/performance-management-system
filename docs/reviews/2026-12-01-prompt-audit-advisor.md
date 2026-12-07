# Prompt audit: when the agent asks for a second review

2026-12-01. The user accepted the proposed diff the same day: `AGENTS.md` and `CLAUDE.md` now hold it, uncommitted. The first `advisor` calls of this audit did not complete. The advisor reviewed the change after it was applied: the applied text stands. Its one optional wording change (in `CLAUDE.md`, name the tool only "when the session has it") is not applied, because the user accepted the exact text.

## Assumptions

- Scope: `AGENTS.md`, `CLAUDE.md`, `web/AGENTS.md`, `web/CLAUDE.md`, `backend/AGENTS.md`, `backend/CLAUDE.md`. The request is about the advisor, so the findings concern that point only. Skills, commands, and agent files were searched for the topic, not audited.
- Target model: the model of this session (Claude Sonnet 5.5). `AGENTS.md` stays agent-neutral.

## Summary

The two review rules start at "before you commit to an approach on a complex task" and "before you report the work complete". Neither names a plan. On 2026-12-01 the first sidebar plan was reviewed before approval, but its later revisions (after the design skill request, the gradient, and the logo changes) went to approval with no review until the user asked for one. That review found a dark theme contrast gap and a faulty logo method. A later review of the login lock design added the account enumeration constraint before the code was written.

The proposal moves the rule into one section of `AGENTS.md`, lists when to ask (plans first), and leaves only the tool mechanics in `CLAUDE.md`.

## Findings

| #   | Location          | Evidence                                                                          | Pattern                                  | Why                                                                                                                                               | Confidence | Action                      |
| --- | ----------------- | --------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------- |
| 1   | `AGENTS.md:47`    | "before you commit to an approach on a complex change"                            | Under-specified rule; requested addition | A plan, a stuck bug after the first fix, a change of approach, and a step that is hard to undo are not named. The agent decides what is "complex" | Medium     | `rewrite` as a section      |
| 2   | `CLAUDE.md:9`     | "Skip it for small, dictated edits." with the same trigger list as `AGENTS.md:47` | Two copies of one rule                   | A new trigger list in one file only makes the two disagree. The tool takes no input, and a call can fail: neither is said                         | Medium     | `rewrite` to mechanics only |
| 3   | `AGENTS.md:42-47` | The review rule sits under "Security"                                             | Misplaced                                | It applies to all work                                                                                                                            | Low        | In the same hunk            |

## Flags, no edit proposed

- `.claude/commands/plan.md` and `.claude/agents/planner.md` plan without a review. They are untracked local files outside the request. `AGENTS.md` loads with them, so the new section covers them.
- The `StatusBadge` example under "Code style" in `AGENTS.md` writes `text-pms-label` before `text-(color:--pms-ink-on-tint)`. The class merger drops the size in that order (seen on 2026-12-01: badges render 12 px). It is open in `docs/handoffs/2026-12-01-sidebar-redesign.md`.
- A review on every plan costs time and tokens. If that is too much, limit rule 1 to plans of more than one step.

## Proposed diff

```diff
--- AGENTS.md
+++ AGENTS.md
@@ Security
 - Use named skills when available. Apply the rules in these tracked instructions even when a skill is missing from the local install.
-- Get a second review (a reviewer agent, a senior developer, or a stronger model) before you commit to an approach on a complex change: work across workspaces, an access rule or schema decision, a new shared contract, or a bug that resists a first fix. Get it again before you report the work complete.
+
+## Second review
+
+A second reviewer finds what the author misses, most of all while the approach can still change.
+
+Ask for a review:
+
+1. On every plan, before you show it for approval, and again after a change to its approach, scope, or risks.
+2. Before you edit code that no reviewed plan covers, for: work across workspaces, authentication or an access rule, a database schema or migration script, a new shared contract, or a step that is hard to undo.
+3. When you are stuck: a bug that resists a first fix, an error that returns, or evidence that does not fit.
+4. Before you leave an approach that a review accepted.
+5. Before you report the work complete. Save the work first.
+
+Ask also when a second view can make the implementation stronger, for example a choice between two designs, an edge case you cannot settle, or a test that may prove less than it claims. A question, a read, or a small dictated edit with no plan needs no review.
+
+The reviewer is a reviewer agent, a senior developer, or a stronger model. Give it the plan or the change, the constraints, and the evidence. Apply each finding, or write why you do not. When your evidence contradicts a finding, show the reviewer the conflict before you choose. A review never replaces the approval of the user.
+
+If no review is possible, say so in the plan or the closing message and call the work unreviewed.

 ## Project rules
--- CLAUDE.md
+++ CLAUDE.md
@@ Claude Code
-- Call the `advisor` tool before you commit to an approach on a complex task: a change across workspaces, an access rule or schema decision, a new shared contract, or a bug that resists a first fix. Call it again before you report the work complete. Skip it for small, dictated edits.
+- The reviewer in the `Second review` section is the `advisor` tool. It takes no input and reads the conversation, so first write the plan, the change, or the conflict into the conversation or the plan file. In plan mode, call it after you write the plan file and before `ExitPlanMode`. If a call fails or is interrupted, call it once more before you treat the review as not possible.
```

## Not verified

No probe ran to show that the new text changes behavior. The two reviews named in the summary come from one session.
