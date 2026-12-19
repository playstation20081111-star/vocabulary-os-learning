# Vocabulary OS — continuation task list

Updated: 2026-12-20. Branch: `codex/overnight-qa`. Keep the unrelated untracked `gemini-cli/` directory untouched and out of commits.

## Verified in the latest pass

- [x] Domain core (`src/core/**`), Dexie storage (`src/storage/**`), and TXT/CSV/JSON/XLSX import-export (`src/import-export/**`) integrated.
- [x] Simplified A1–C2 course, 49 grammar topics + workbook, official NMT exam practice, and streak/notification engine integrated.
- [x] Firebase Auth (Google, Apple, Email/Password) + Cloud Firestore sync (`cloud-sync.ts`, `cloud-merge.ts`, `firestore.rules`) integrated.
- [x] Unified backup (`BackupBundle.course`): full JSON backup/restore and local clear now cover both `vocabulary-os` and `vocabulary-os-course` IndexedDB stores.
- [x] Fixed reactive UI and Firestore auto-sync triggers for course plan, checkpoints, official exam attempts, and local profile edits.
- [x] Hardened Vite dev server (`localhost:3000`, removed `allowedHosts: true`, separated `npm run dev:lan` + explicit `VITE_ALLOWED_HOSTS`) and improved `auth/unauthorized-domain` UX (`127.0.0.1` → `localhost` prompt).
- [x] Updated `docs/HANDOFF.md`, `docs/ROADMAP.md`, `docs/DEPLOYMENT.md`, `docs/AI_HANDOFF.md`, and `AI_START_HERE.md`.

## Remaining tasks (external setup / physical device QA)

- [ ] In Firebase Console (`gen-lang-client-0170671741`), add the deployed HTTPS domain (and `127.0.0.1` if needed) to **Authentication → Settings → Authorized domains**, verify Email/Password & Apple providers, and deploy `firestore.rules`.
- [ ] Run end-to-end live sign-in, merge preview, and Firestore round-trip verification against the deployed Firebase project.
- [ ] Deploy `dist/` to an HTTPS host (Cloudflare Pages or Vercel) and verify Service Worker offline launch and Safari "Add to Home Screen" on physical iPhone 17 Pro.
- [ ] Complete remaining `docs/QA_CHECKLIST.md` manual device checks (iPhone PDF viewer, real-device voices, offline reload).
- [ ] Future scope: server Web Push for closed-browser notifications and safe AI chat integration.
