# HANDOFF.md — Передача задач между разработчиками

## Текущий статус проекта

- **Текущий этап**: Завершение **Этапа A** (Antigravity) → Передача **Этапа B** разработчику **Codex**.
- **Основная ветка**: `main`
- **Проверенные команды на Этапе A**: `npm run typecheck` (0 ошибок), `npm run build` (успешная сборка + PWA Service Worker `dist/sw.js`).

---

## Задание для Codex (Этап B)

### 1. Обязательное чтение перед началом работы
1. `AGENTS.md`
2. `docs/OWNERSHIP.md`
3. `docs/PRODUCT_SPEC.md`
4. `docs/ARCHITECTURE.md`
5. `docs/CONTRACTS.md`
6. `src/contracts/index.ts` и все файлы в `src/contracts/**`

### 2. Зона владения Codex (строго)
Codex разрабатывает **исключительно** в следующих директориях:
- `src/core/**`
- `src/storage/**`
- `src/import-export/**`
- `tests/unit/**`

**Запрещено изменять**:
- `package.json`, `package-lock.json`, конфиги Vite/TypeScript/Vitest
- `src/contracts/**` (если не хватает поля или метода — опишите предложение в разделе «Отчёт Codex» ниже, но не меняйте контракты самовольно)
- `src/app/**`, `src/ui/**`, `src/pwa/**`, `index.html`, `public/**`

Работу рекомендуется вести в отдельной ветке, например `feat/codex-stage-b`, созданной от `main`.

### 3. Ожидаемые точки входа (для интеграции в Этапе C)

1. **`src/storage/index.ts`**
   - `export function createVocabularyStorage(): IVocabularyStorage`
   - Реализация на `dexie` (IndexedDB).
   - Поддержка таблиц: `decks`, `entries`, `reviewLogs`, `studySessions`, `mistakeRecords`, `nmtAttempts`, `dailyProgress`, `settings`.
   - `bulkUpsertEntries` должен обрабатывать большие списки пакетами (chunks, например по 200–500 записей) в транзакциях и вызывать `onProgress(processed, total)`.
   - `exportBackupBundle` и `restoreBackupBundle` должны проходить валидацию `BackupBundleSchema` (`zod`).

2. **`src/core/index.ts`**
   - `export function createCoreServices(): CoreServices`
   - Реализует:
     - `srs: ISrsEngine` (модифицированный SM-2 с корректным `previewIntervals` и `isDue`)
     - `exercises: IExerciseEngine` (проверка написания с `charDiffs`, multiple choice `en_to_native` / `native_to_en` с учётом `ru` / `uk` / `both`, matching, cloze, sentence builder)
     - `nmt: INmtEngine` (`buildUseOfEnglishSet`, `buildVocabularyContextSet`, `buildMatchingSet`, `buildMockExam`, `gradeAttempt`)
     - `stats: IStatsService` (честный расчёт: при пустых массивах нули и `accuracyPercent: null`, расчёт `streakDays` и `last7Days`)
     - `filter: IVocabFilterService` (`normalizeEnglish`, `filterEntries` с поиском по EN/RU/UK/тегам)

3. **`src/import-export/index.ts`**
   - `export function createImportExportService(): IImportExportService`
   - Импорт `TXT` (строки `word - перевод`, разделители `-`, `—`, `;`, `|`, `\t` или список слов), `CSV`/`TSV` (`papaparse`), `JSON` (массив карточек или `BackupBundle`), `XLSX` (`xlsx` с выбором листа).
   - Поддержка больших файлов (5 000+ записей) с `onProgress`, стратегиями дубликатов (`skip`, `update`, `duplicate`) и подробным массивом `ImportIssue[]` с номером строки.
   - Экспорт: `json_backup`, `csv`, `xlsx`, `txt`.

4. **`tests/unit/**`**
   - Тесты `vitest` (с использованием `fake-indexeddb/auto` для тестов `src/storage/**`):
     - SRS и интервалы
     - проверка правописания, упражнения, НМТ-движок и оценивание
     - честная статистика (включая пустую базу и серию дней)
     - импорт/экспорт TXT, CSV, JSON, XLSX + большой импорт (например, 5 000 записей) + восстановление бэкапа
     - CRUD и транзакции `IVocabularyStorage`

### 4. Команды проверки перед сдачей этапа B
- `npm run typecheck` — 0 ошибок
- `npm test` — все тесты в `tests/unit/**` зелёные

---

## Отчёт Codex (заполняется после завершения Этапа B)
- Ветка: `_ожидается_`
- Коммиты: `_ожидается_`
- Результаты `npm run typecheck` и `npm test`: `_ожидается_`
- Замечания / предложения по контрактам (если есть): `_ожидается_`
