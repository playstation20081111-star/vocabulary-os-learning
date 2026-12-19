# Vocabulary OS — continuation task list

Updated: 2026-12-19. Work is on `codex/domain-engine`; inspect `git status --short --branch` before editing. Keep the unrelated untracked `gemini-cli/` source checkout untouched and out of Vocabulary OS commits.

## Verified in the current pass

- [x] Read the project ownership and architecture materials before implementation.
- [x] Wire the domain, storage, and import/export services into the existing app.
- [x] Implement the main library, study, NMT, statistics, settings, and import/export flows.
- [x] Add responsive visual styling with system fonts, light/dark themes, and restrained translucent navigation surfaces.
- [x] Run `npm run typecheck`, `npm test` (31 tests across 6 files), and `npm run build` successfully.
- [x] Simplify navigation to Home, Course, Library, Study, and Stats; retain paths to import, NMT, and settings.
- [x] Add the approximate CEFR placement flow, a 24-unit A1–C2 course path, 49 grammar topics with answer checking, and 50 reminder variants per UI language.
- [x] Open the Home, Course, and Textbook views in the production preview; inspect the current mobile layout.
- [ ] Recheck all library/import/NMT/settings flows after the navigation changes and run the entire `docs/QA_CHECKLIST.md`.

## P1 — Finish functional and platform QA

- [ ] Complete `docs/QA_CHECKLIST.md` end-to-end, especially backup/restore, language changes, storage failure/retry, and reminder behavior.
- [ ] Verify service-worker update behavior and offline launch after the first online load.
- [ ] Test the PWA install on the physical iPhone using Safari and “Add to Home Screen”.
- [ ] Recheck the primary JS chunk on a real mobile device; Vite still warns at about 527.5 KB, with XLSX in a separate ~429.5 KB chunk.
- [ ] Validate audio/voice behavior on target devices; available voices depend on browser and OS.
- [ ] Add persistence for placement results, course level/focus, lesson completion, and writing only after the profile/progress storage contract is agreed.
- [ ] Confirm the single local reminder time meets product expectations; morning/evening reminders need a contract extension and background Web Push service.

## P2 — Release and integration decisions

- [ ] Choose an HTTPS host with the project owner, then publish the built `dist/` only after the destination and upload are approved.
- [ ] Confirm the published app URL, PWA manifest, icons, service worker scope, and offline behavior on iPhone.
- [ ] Resolve true NMT matching and the backup checksum requirement through the `src/contracts/**` owner before changing contracts.
- [ ] Select a real auth backend and configure Apple/Google OAuth and server token validation before exposing sign-in controls.
- [ ] Determine which eligible AI provider flow can use a user's own plan. Standard OAuth is not equivalent to access to a consumer AI quota; keep provider secrets out of the client.
- [ ] Keep `docs/HANDOFF.md`, `docs/ROADMAP.md`, and `docs/AI_HANDOFF.md` aligned after further QA.

## Product constraints

- Do not add dependencies or modify package/tooling configuration or `src/contracts/**` without agreement from Antigravity.
- Do not claim cloud synchronization or verified offline behavior until they have been tested.
- Keep the user's dictionary local. Use disposable preview/test profiles for QA, and do not place credentials in the repository.
