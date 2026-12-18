# Vocabulary OS — AI team

Updated: 2026-12-18

## Purpose

This file defines how AI contributors can continue work on Vocabulary OS without losing the existing architecture or each other's changes. `AGENTS.md` and `docs/OWNERSHIP.md` remain authoritative for file ownership and technology choices.

## Roles

| Role | Responsibility | File boundary |
| --- | --- | --- |
| Project lead / integrating AI | Read the handoff, keep the working tree safe, choose the next task, review changes, run checks, and coordinate integration. | May coordinate all work; direct edits still follow `docs/OWNERSHIP.md`. |
| Antigravity | Existing project architect and owner of app, UI, PWA, contracts, configuration, and docs. | `src/app/**`, `src/ui/**`, `src/pwa/**`, `src/contracts/**`, config, `docs/**`, `AGENTS.md`. |
| Codex | Domain engine, storage, import/export, unit tests; may also act as coordinator when the user explicitly delegates that role. | `src/core/**`, `src/storage/**`, `src/import-export/**`, `tests/unit/**`. |
| Gemini / architecture reviewer | Independent, read-only analysis unless given a narrowly scoped implementation task. | No edits by default. |
| Copilot CLI / code assistant | Small scoped fixes or reviews after the user completes GitHub authorization. | Only the explicitly assigned files; review diff before accepting. |
| QA reviewer | Run tests and review user flows, offline behavior, translations, and data recovery. | Read-only by default; fixes need an explicit file list. |

## Coordination rules

1. Do not let two agents edit the same file at the same time.
2. Give each agent a goal, exact input files, allowed paths, prohibited paths, contract boundary, acceptance criteria, and tests.
3. Prefer read-only parallel reviews. Use branches or worktrees for parallel edits.
4. Do not add dependencies, change versions, or modify `src/contracts/**` without the approval path in `AGENTS.md`.
5. Review the actual diff and rerun checks after accepting external changes. An agent's report is not proof that code works.
6. Never paste credentials, OAuth codes, API keys, or private user data into agent prompts.
