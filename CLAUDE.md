@AGENTS.md

## Claude Code

- Replies follow the Reply style section of `AGENTS.md`: tier `full`, inside the action-first shape. The `Caveman` output style, `caveman`, and `adhd-communication-adapter` serve that section: where one of them differs, the section wins.
- Follow the imported lean-code, security, and package rules. Use the named skills when available and follow the written checks on every checkout.
- Outline the blast radius before a change that touches more than one workspace (`web`, `backend`, `packages/*`).
- When a file passes 300 lines or holds more than one domain and a split is asked for, use the `split-file` skill and follow the Split a large file section of `AGENTS.md`. The skill loads its own reference files.
- Ask before a destructive command: `git reset --hard`, `git push --force`, `rm -rf`, dropping a table.
- Read the `AGENTS.md` and `CLAUDE.md` inside `web/` or `backend/` when you work in that folder.
- The reviewer in the `Second review` section is the `advisor` tool. It takes no input and reads the conversation, so first write the plan, the change, or the conflict into the conversation or the plan file. In plan mode, call it after you write the plan file and before `ExitPlanMode`. If a call fails or is interrupted, call it once more before you treat the review as not possible.
- Finish every module or feature with a new handoff file in `docs/handoffs/`, as `AGENTS.md` describes, so another developer can take over from it. Never edit an existing handoff: its file name carries a date. Use the `handoff` skill when available.
