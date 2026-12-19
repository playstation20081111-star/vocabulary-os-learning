# Vocabulary OS — full project handoff

Updated: 2026-12-20 (Europe/Kyiv)

> Note: This document summarizes the project snapshot; see [`docs/HANDOFF.md`](HANDOFF.md) and [`AI_TASKS.md`](../AI_TASKS.md) for the latest 2026-12-20 changes on `codex/overnight-qa` (Firebase Auth/Firestore sync, unified backup with course progress, course sync reactivity fixes, `auth/unauthorized-domain` handling, and `vite.config.ts` dev-server/allowedHosts hardening).

## 1. Project purpose

Vocabulary OS is an existing local-first PWA for learning English vocabulary and preparing for Ukraine's NMT English exam. It supports Russian (`ru`), Ukrainian (`uk`), and English (`en`) interface languages; words, expressions, phrases, examples and translations; spaced repetition; exercises; NMT practice; real learning statistics; and local backup import/export. It is intended for Windows 11 and iPhone Safari/PWA.

The repository is the product. Do not create a second app, replace the architecture, fabricate vocabulary/progress, or claim cloud sync. Read `AGENTS.md`, `docs/OWNERSHIP.md`, `docs/PRODUCT_SPEC.md`, `docs/ARCHITECTURE.md`, `docs/CONTRACTS.md`, `docs/QA_CHECKLIST.md`, `docs/ROADMAP.md`, and `docs/HANDOFF.md` before substantial work.

## 2. Current repository snapshot

- Checkout: `codex/domain-engine`; Stage B and Stage C changes are committed on this branch. Do not merge into `main` without approval.
- Prior milestones: `fc5e44b` Stage A baseline; `51bf51e` domain engine; `76b5ab4` domain handoff; `6a81e53` Stage B merge; `7895849` app integration and UI; `1dba2d8` handoff and release checklist; `0b7550d` simplified navigation, course, textbook, reminders, and Iteration D handoff.
- App source, tests, transfer docs, and deployment notes are committed. The only remaining untracked directory is `gemini-cli/`, an unrelated source checkout that was already present in the workspace. Preserve it, do not stage it, and do not send it wholesale to another AI.
- No package manifests, lockfiles, toolchain configs, or `src/contracts/**` files were changed. No new runtime dependency was added.
- The current browser preview is a fresh, empty `localhost:4173` origin and is left open for the user to review. Earlier QA-only records from another local origin are not repository seed data and are not the user's vocabulary.
- Iteration D adds a five-item primary navigation, an A1–C2 course screen with 12-question approximate placement, a textbook with 49 grammar topics, and 50 rotating localized reminder messages. The user was shown the updated course and textbook in the browser preview.
- Inspect `git status --short --branch` and focused diffs before making further changes. Avoid `git reset --hard`, `git clean`, or broad staging.

## 3. Architecture and entry points

| Area | Purpose / entry point |
| --- | --- |
| `src/contracts/**` | Zod schemas and TypeScript interfaces; source of truth. |
| `src/core/index.ts` | `createCoreServices()`; SRS, exercise generation/checking, NMT, stats, filters. |
| `src/storage/index.ts` | `createVocabularyStorage()`; Dexie IndexedDB repositories, transactions, backup restore. |
| `src/import-export/index.ts` | `createImportExportService()`; TXT/CSV/JSON/XLSX parsing and export. |
| `src/app/services.ts` | Composition of core, storage, and import/export into `AppServices`. |
| `src/app/ServicesContext.tsx` | React context, startup, settings, app session state. |
| `src/ui/**` | Responsive React screens, three dictionaries, interaction layer. |
| `src/pwa/**` | Service worker registration, reminder helpers, PWA utilities. |
| `tests/unit/**` | Vitest domain, persistence, import/export, integration, reminder tests. |

Stack: React 19, strict TypeScript, Vite, `vite-plugin-pwa`, Dexie, Zod, PapaParse, XLSX, Vitest, fake-indexeddb, jsdom. Package manager: npm. No dependencies were added for the recent integration work.

## 4. What is implemented

- Vocabulary entries include multiple translations/meanings, IPA, parts of speech, examples, synonyms, antonyms, collocations, tags, notes, CEFR/NMT metadata, and SRS state.
- Dexie local persistence covers decks, entries, review history, sessions, mistakes, NMT attempts, daily progress, and settings.
- SRS uses a modified SM-2 algorithm. Exercise logic covers written answers, multiple choice, matching pairs, cloze, and sentence building.
- NMT set generation/grading and statistics use persisted data. Some NMT format semantics remain limited (see below).
- Import/export handles TXT, CSV/TSV, JSON, XLSX, full JSON backups, large batches, duplicate strategies, validation issues, and dictionary exports.
- Stage C app wiring and screens are committed for library/decks, import/export, study sessions, NMT, stats, settings, reminders, and PWA information.
- Iteration D introduces a course path for A1–C2 and textbook coverage for the twelve tense/aspect forms, passive, conditionals, reported speech, and advanced structures. Course paths contain 24 units and lesson exercises are checked against the core answer key. The short placement quiz is explicitly an estimate, not an official CEFR test.
- Course level, learning focus, placement result, writing draft, and lesson selection are currently in memory for the open app session; course profile/progress persistence requires a contract and Dexie migration. The speaking prompt is a self-check and is not automatically graded.
- Study reminders now rotate through 50 distinct messages per UI language. The existing reminder contract supports one local time and one notification date; the current application checks after opening and cannot send guaranteed notifications while closed.
- Current visual direction follows the user's AURA ENGLISH reference: Midnight Obsidian base, amethyst/cyan/violet accents, an aurora empty-state card (real entries are shown when available), revised wordmark, SVG favicon, and PNG PWA/Apple touch icons. Fresh settings default to English and dark theme. The desktop dashboard and a 393×852 mobile viewport were viewed in the browser.
- App name, home-screen title, PWA manifest colors, and browser title were updated. Authentication/account and AI features are deliberately not implemented yet; do not add cosmetic sign-in buttons without a working identity provider.
- The previous iPhone URL error is explained by opening the PC's `127.0.0.1` address on the phone; loopback on iPhone refers to the iPhone itself. A same-Wi-Fi preview can bind to `0.0.0.0`, but it is only for visual review; PWA service workers require a secure context.
- The latest verified pass (2026-12-19) ran `git diff --check`, `npm run typecheck`, `npm test` (31 tests / 6 files), and `npm run build`; all passed. The build generated the PWA Service Worker. Main JavaScript chunk is 527.48 kB and XLSX chunk is 429.52 kB; Vite warns because the main chunk exceeds 500 kB. Repeat checks after further edits.

## 5. Recent integration fixes in this handoff turn

These are included in the Stage C integration commit:

- `StudyHubScreen` assigns a new session generation key so restarting remounts `StudySessionRunner` and resets session state.
- Multiple-choice/matching candidate selection respects the user's chosen translation language and filters insufficient distinct answers.
- Written answer validation passes stored synonyms as accepted alternatives.
- Storage startup errors no longer become unhandled rejections; the app exposes a retry action and translated warning in RU/UK/EN.
- Reminder comparisons now use the device's local calendar date consistently. Added reminder tests.
- The 5,000-row import test's timeout is 20 seconds because a concurrent build/low available RAM caused the previous default 5-second timeout to fail; the import itself passes.

## 6. Verification recorded

After the integration and design pass:

- `npm run typecheck` — passed.
- `npm test` — latest pass: 6 files, 31 tests (including the 5,000-row import case).
- `npm run build` — passed and generated `dist/sw.js`.
- The current main JS chunk is about 527.5 KB; XLSX is loaded as a separate chunk about 429.5 KB. Vite still prints its advisory for the main chunk exceeding 500 KB.
- Earlier browser preview loaded the dashboard, library, study, NMT, statistics, and import routes. At 390 px viewport width, document width matched the viewport; no horizontal overflow was observed. The new AURA dashboard pass must also be visually checked after its latest build.
- Study flow and answer checking were exercised in the local preview during the preceding QA pass. These checks do not substitute for real-device or offline PWA testing.
- Physical iPhone Safari installation, service-worker offline behavior, and deployment were **not completed**. The repository contains deployment instructions only; no site or data was uploaded.

## 7. Known issues and limits

1. NMT `matching` currently fits the options-based `NmtQuestion` contract and screen; it is not yet a genuine multi-pair matching task. Design a compatible contract proposal with the owner before changing contracts.
2. `BackupBundleSchema` has no checksum field although the product spec describes checksum verification. Do not silently add a contract field.
3. The main chunk remains slightly over Vite's 500 KB advisory threshold. Screen and XLSX splitting are in place; evaluate remaining chunk costs on a real phone.
4. Startup storage failure has a user-visible retry now, but browser UX should be tested using a controlled IndexedDB failure.
5. Offline PWA behavior, update prompts, and iPhone Safari installation have not been exercised end to end.
6. Audio voices and pronunciation support vary by device/browser; report actual availability.
7. Authentication and AI chat are still not implemented. The repository has no OAuth configuration/backend, Apple or Google client registration, token verifier, model access settings, or AI secrets store. Do not expose pretend sign-in/chat controls.
8. One notification time is supported. Separate morning/evening schedules and background push require approved contract/storage changes, HTTPS, permission, Service Worker subscription, and a server push sender.

## 8. AI tools and authentication

- Available in the current environment: Codex CLI `0.174.0`, Claude Code `2.1.181`, and GitHub Copilot CLI `1.0.127`; Node `24.16.0`, npm `11.13.0`, Git `2.56.1.windows.2`, Python `3.12.10`.
- `gh`, `gemini`, `opencode`, and `ollama` were not found as CLI commands during the audit.
- Copilot CLI was installed globally, but GitHub authentication was not confirmed. Do not assume an account is connected. Never put credentials/codes in this repo.
- Machine has about 6 GB RAM; do not download local model weights without checking GPU/VRAM and free disk. No local model was installed.
- See `AI_TOOLS.md` for the current snapshot and official vendor links.
- Provider constraints checked for the requested account-backed AI integration: [Gemini API setup](https://ai.google.dev/gemini-api/docs/get-started) requires a Google AI Studio API key/project for API access; ordinary Google OAuth does not grant a third-party app the consumer Gemini plan allowance. [ChatGPT plan usage in other apps](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites) uses a distinct supported/eligible flow; ordinary API billing is separate ([API billing FAQ](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform)). Verify current provider eligibility before integration.
- iOS background browser notifications require the web app to be installed to Home Screen, explicit user permission, and a push service/endpoint; see [Web Push for Web Apps on iOS and iPadOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/).

## 9. Immediate next steps for the receiving AI

1. Read `AI_START_HERE.md`, `AGENTS.md`, `docs/OWNERSHIP.md`, and `docs/CONTRACTS.md`; verify the branch and remaining untracked `gemini-cli/` directory.
2. Continue the full QA checklist for settings, backup/restore, reminder permission and delivery, language switching, and browser reload/offline behavior.
3. Extend contracts/storage/backup for course profile, placement, goals, and course progress, then migrate IndexedDB with tests.
4. Choose an auth backend and configure real Apple and Google OAuth, redirects, and server token verification; treat Gmail as Google sign-in.
5. Decide how each AI provider is authorized and how its account allowance works before adding chat. Ordinary Google OAuth does not grant Gemini consumer-plan API quota; ChatGPT allowance requires its dedicated eligible integration.
6. If background morning/evening reminders are required, extend the schedule contract and implement HTTPS Web Push with user permission, Service Worker subscription, and server delivery.
7. Test PWA installation and offline launch on the physical iPhone. Apple documents adding a Safari site to Home Screen [here](https://support.apple.com/en-az/guide/iphone/iph42ab2f3a7/ios).
8. Choose an HTTPS host with the owner and publish `dist/` only after the destination and upload are approved. No site has been deployed.
9. Keep the user's data local; use disposable preview/test profiles for QA. Do not claim cloud sync or verified offline support until exercised end-to-end.

## 10. Scope of the latest user direction

The user asked to simplify the interface, add a personalized A1–C2 course/textbook, account sign-in through major providers, user-authorized AI chat, and configurable morning/evening reminders. The navigation, curriculum, textbook, and rotating reminder text are implemented in this iteration. Real provider auth, account-backed AI allowance, persistent course profiles, and reliable background push are not implemented because their contracts, backend/configuration, and provider registrations are absent. The app preview is open at `http://localhost:4173/`; it is not a public or HTTPS deployment, and iPhone installation is not completed.
