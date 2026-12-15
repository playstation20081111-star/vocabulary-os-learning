# ROADMAP.md — Этапы разработки Vocabulary OS

## Этап A — Подготовка проекта, архитектура, контракты и UI-основа (Antigravity)
- [x] Проверена рабочая директория, инициализирован Git (`main`).
- [x] Созданы все базовые документы команды (`AGENTS.md`, `docs/*`).
- [x] Зафиксированы зависимости (`package.json`, `package-lock.json`), конфигурации Vite, TypeScript, Vitest, PWA.
- [x] Спроектированы и зафиксированы контракты `src/contracts/**` (TypeScript + Zod).
- [x] Создана адаптивная UI-система и приложение (`src/app/**`, `src/ui/**`, `src/pwa/**`) на 3 языках (`ru`, `uk`, `en`) с реальными экранами и честными пустыми состояниями.
- [x] Пройдена начальная проверка (`npm run typecheck`, `npm run build`) и сделан коммит в `main`.
- [x] Подготовлен детальный `docs/HANDOFF.md` для передачи Codex.

## Этап B — Разработка ядра, хранилища, импорта/экспорта и юнит-тестов (Codex)
- [ ] Реализация IndexedDB/Dexie-хранилища в `src/storage/**` по контракту `IVocabularyStorage`.
- [ ] Реализация SRS-движка, упражнений, НМТ-тренажёра, фильтрации и честной статистики в `src/core/**`.
- [ ] Реализация импорта/экспорта (`TXT`, `CSV`, `JSON`, `XLSX`, большие списки, полный бэкап) в `src/import-export/**`.
- [ ] Покрытие модульными тестами в `tests/unit/**` (Vitest + fake-indexeddb).
- [ ] Фиксация ветки, коммитов и отчёта в `docs/HANDOFF.md`.

## Этап C — Финальная интеграция, QA и подготовка PWA (Antigravity + Gemini + ChatGPT)
- [ ] Аудит ветки и коммитов Codex, проверка соответствия `docs/CONTRACTS.md` и `docs/OWNERSHIP.md`.
- [ ] Подключение `src/core/**`, `src/storage/**` и `src/import-export/**` к `src/app/services.ts` и UI-экранам.
- [ ] Устранение ошибок интеграции, сквозная проверка всех режимов (SRS, письмо, RU/UK→EN, аудирование, тесты, ошибки, НМТ, импорт/экспорт, цели, напоминания).
- [ ] Прогон `npm run typecheck`, `npm test`, `npm run build` и проверка в браузере (Windows 11 + мобильный viewport iPhone 17 Pro).
- [ ] Проверка PWA офлайн-работы, manifest, иконок и инструкции установки на iPhone 17 Pro / бесплатного HTTPS-деплоя.
- [ ] Финальная приёмка по `docs/QA_CHECKLIST.md`.
