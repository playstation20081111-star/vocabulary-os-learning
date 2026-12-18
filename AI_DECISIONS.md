# Vocabulary OS — recorded decisions

Updated: 2026-12-18

1. **Preserve the existing product.** This is the React/TypeScript Vocabulary OS in this repository. Do not create a parallel app or replace the existing UI/architecture.
2. **Contracts define integration.** Use the current `src/contracts/**` interfaces. Contract gaps are proposals for the owner, not unilateral edits.
3. **No new dependencies without owner approval.** The current stack already includes Dexie, Zod, PapaParse, XLSX, Vitest, and fake-indexeddb.
4. **No fake content or metrics.** Empty data must remain visibly empty; statistics must come from persisted learning history.
5. **Local-first persistence.** Vocabulary and progress are stored in IndexedDB. Cross-device transfer is through backups; no cloud sync is implemented.
6. **Keep user changes intact.** The current `main` worktree has numerous modifications and untracked files. Do not reset, clean, or stage everything as one change.
7. **Large-list test timeout is workload-sensitive.** On the 6 GB machine, a 5,000-row import test exceeded Vitest's default 5-second timeout during a concurrent build. Its test-specific timeout was raised to 20 seconds; the rerun passed in about 3.9 seconds for that case.
8. **Process and memory hygiene.** Do not terminate Windows/system/security processes to reclaim RAM. The user later narrowed the current request to preparing the project handoff; no process cleanup should be inferred from that request.
9. **AI tools are optional.** Prefer built-in subagents for scoped read-only review. Copilot CLI is installed, but account authentication has not been confirmed. Never put secrets in the repository.
