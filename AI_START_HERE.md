# Vocabulary OS — start here for the next AI

This repository contains the existing app, domain engine, IndexedDB storage, import/export, study screens, PWA shell, and integration work. Continue this project; do not create a second app.

## Read first

1. `AGENTS.md` — project and ownership rules.
2. `docs/AI_HANDOFF.md` — current state, verified work, known limits, and next steps.
3. `docs/OWNERSHIP.md` and `docs/CONTRACTS.md` — edit boundaries and stable interfaces.
4. `AI_TASKS.md` — remaining QA and release tasks.
5. `AI_TEAM.md`, `AI_TOOLS.md`, `AI_DECISIONS.md`, and `docs/AI_WORKFLOW.md` — coordination setup.

## First commands

From `C:\Users\dan12\Downloads\english app`:

```powershell
git status --short --branch
npm run typecheck
npm test
npm run build
```

The implementation is on `codex/domain-engine`. The app work and reports are committed. The untracked `gemini-cli/` directory is an unrelated source checkout; preserve it and do not stage or transmit it as part of Vocabulary OS. Do not use `git reset --hard`, `git clean -fd`, or broad staging.

## Product in one paragraph

Vocabulary OS is a local-first, three-language (Russian/Ukrainian/English) PWA for learning English vocabulary and preparing for Ukraine's NMT English exam. It uses React 19, TypeScript, Vite/PWA, Dexie/IndexedDB, Zod, and local backup import/export. The target is Windows 11 and iPhone Safari, with real study progress and no fabricated statistics.

The local build and browser routes were checked. Physical iPhone installation, HTTPS publication, and offline-first-load behavior remain to be verified. See [`docs/AI_HANDOFF.md`](docs/AI_HANDOFF.md).

## Latest handoff — 2026-12-19

The primary navigation now has five sections. The Course screen includes a 12-question approximate level check and a goal-focused path through A1–C2; the Textbook contains 49 grammar topics and interactive answer checks. Study reminder copy rotates through 50 localized messages. The preview is open at `http://localhost:4173/`.

Real sign-in, account-backed AI chat, persistent course profiles, independent morning/evening schedules, and background push are still pending. They need approved contract/storage work plus provider or server configuration. Read the Iteration D section in [`docs/HANDOFF.md`](docs/HANDOFF.md) and [`docs/AI_HANDOFF.md`](docs/AI_HANDOFF.md) before continuing. Current verified checks: `npm run typecheck`, `npm test` (31 tests), and `npm run build`; Vite still reports the main chunk above 500 KB.
