# Vocabulary OS — continuation task list

Updated: 2026-12-18. Work is on `codex/domain-engine`; inspect `git status --short --branch` before editing. Keep the unrelated untracked `gemini-cli/` source checkout untouched and out of Vocabulary OS commits.

## Verified in the current pass

- [x] Read the project ownership and architecture materials before implementation.
- [x] Wire the domain, storage, and import/export services into the existing app.
- [x] Implement the main library, study, NMT, statistics, settings, and import/export flows.
- [x] Add responsive visual styling with system fonts, light/dark themes, and restrained translucent navigation surfaces.
- [x] Run `npm run typecheck`, `npm test` (19 tests across 4 files), and `npm run build` successfully.
- [x] Open dashboard, library, study, NMT, statistics, and import routes in production preview; console has no warnings/errors.
- [x] Check a 390 px viewport; document width matches viewport.

## P1 — Finish functional and platform QA

- [ ] Complete `docs/QA_CHECKLIST.md` end-to-end, especially backup/restore, language changes, storage failure/retry, and reminder behavior.
- [ ] Verify service-worker update behavior and offline launch after the first online load.
- [ ] Test the PWA install on the physical iPhone using Safari and “Add to Home Screen”.
- [ ] Recheck the primary JS chunk on a real mobile device; Vite still warns at about 519 KB, with XLSX in a separate ~430 KB chunk.
- [ ] Validate audio/voice behavior on target devices; available voices depend on browser and OS.

## P2 — Release and integration decisions

- [ ] Choose an HTTPS host with the project owner, then publish the built `dist/` only after the destination and upload are approved.
- [ ] Confirm the published app URL, PWA manifest, icons, service worker scope, and offline behavior on iPhone.
- [ ] Resolve true NMT matching and the backup checksum requirement through the `src/contracts/**` owner before changing contracts.
- [ ] Keep `docs/HANDOFF.md`, `docs/ROADMAP.md`, and `docs/AI_HANDOFF.md` aligned after further QA.

## Product constraints

- Do not add dependencies or modify package/tooling configuration or `src/contracts/**` without agreement from Antigravity.
- Do not claim cloud synchronization or verified offline behavior until they have been tested.
- Keep the user's dictionary local. Use disposable preview/test profiles for QA, and do not place credentials in the repository.
