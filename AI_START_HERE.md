# Vocabulary OS — start here for the next AI

This repository contains the Vocabulary OS (AURA ENGLISH) React 19 / TypeScript PWA, domain engine, IndexedDB storage, import/export, A1–C2 course & grammar textbook, NMT/official exam practice, and Firebase Auth/Firestore sync. Continue this project; do not create a second app.

## Read first

1. `AGENTS.md` — project and ownership rules.
2. `docs/HANDOFF.md` — current branch state, verified work, known limits, and next steps.
3. `docs/OWNERSHIP.md` and `docs/CONTRACTS.md` — edit boundaries and stable interfaces.
4. `AI_TASKS.md` — remaining external setup and device QA tasks.
5. `docs/ROADMAP.md` and `docs/DEPLOYMENT.md` — milestones and HTTPS deployment/setup.

## First commands

From `C:\Users\dan12\Downloads\english app`:

```powershell
git status --short --branch
npm run typecheck
npm test
npm run build
npx eslint firestore.rules
```

The current QA/integration work is on `codex/overnight-qa`. The untracked `gemini-cli/` directory is an unrelated source checkout; preserve it and do not stage or transmit it as part of Vocabulary OS. Do not use `git reset --hard`, `git clean -fd`, or broad staging.

## Current architecture highlights (2026-12-20)

- **Local-first storage & unified backup**: `BackupBundleSchema` (`schemaVersion: 1`) in `src/contracts/models.ts` includes optional `course` data (`completed`, `checkpoints`, `examAttempts`, `plan`, `profile`), so `exportBackupBundle`, `restoreBackupBundle`, and `clearAllData` cover both `vocabulary-os` and `vocabulary-os-course`.
- **Firebase Auth & Cloud Sync**: Implemented in `src/app/firebase.ts`, `src/app/AuthContext.tsx`, `src/app/cloud-sync.ts`, `src/app/cloud-merge.ts`, and `firestore.rules`. Course plan/checkpoint/completion, official exam attempts, and local profile updates propagate through `refreshData()` and sync to Firestore when signed in and email-verified.
- **Dev server security**: `npm run dev` binds to `localhost:3000` (without `allowedHosts: true`) so Firebase default `localhost` OAuth works out of the box without exposing LAN interfaces. Use `npm run dev:lan` (and optional `VITE_ALLOWED_HOSTS`) only for intentional local-network UI preview.
