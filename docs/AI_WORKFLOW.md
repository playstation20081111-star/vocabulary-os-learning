# AI workflow for Vocabulary OS

## Before taking a task

1. Read `AI_START_HERE.md` and the required `AGENTS.md` documents.
2. Run `git status --short --branch`. Treat every pre-existing edit and untracked path as user work.
3. Read the contracts and only the relevant parts of the current diff.
4. State the concrete goal, allowed files, prohibited files, interfaces, and acceptance checks in the task record.

## During work

- Work only in the assigned ownership area. `docs/OWNERSHIP.md` lists the owners.
- Do not change `package.json`, `package-lock.json`, or contracts without owner approval.
- Do not edit another agent's files concurrently. Use an isolated branch/worktree for parallel implementation when the tree is clean enough to do so safely.
- Use independent agents for bounded read-only reviews; give implementation work exact path boundaries.
- Do not pass the whole repository to an external provider when a small file set is enough. Never pass secrets or private user data.
- Keep UI strings in all three dictionaries (`ru`, `uk`, `en`). Avoid fake sample data and cloud-sync claims.

## Before handing work off

1. Inspect `git diff --check`, `git status`, and the exact diff. Never stage broad changes from a dirty shared tree.
2. Run the relevant tests and typecheck/build after the final code edits; report failures as failures.
3. Add a short entry to `AI_TASKS.md` and `docs/HANDOFF.md` with actual file paths, checks, results, and remaining limits.
4. Commit only files authorized for that task, with an explanatory message, if the user asked for a commit and unrelated work can be excluded safely.
5. The integrating AI reviews every contribution before accepting or deploying it.
