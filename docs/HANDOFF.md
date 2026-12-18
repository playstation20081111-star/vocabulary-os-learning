# HANDOFF.md — Передача задач между разработчиками

## Актуальный статус — 2026-12-18

Этот раздел обновляет исходный handoff этапа B ниже. Полный снимок для следующего ИИ находится в [`docs/AI_HANDOFF.md`](AI_HANDOFF.md), краткий вход — в [`AI_START_HERE.md`](../AI_START_HERE.md), дальнейшие шаги — в [`AI_TASKS.md`](../AI_TASKS.md).

- Рабочая ветка: `codex/domain-engine`. Коммиты этапа C: `7895849` (интеграция и UI) и `1dba2d8` (отчёты и чек-лист). Не объединять ветку с `main` без согласования.
- `npm run typecheck` — успешно; `npm test` — 19/19 тестов; `npm run build` — успешно.
- После разделения маршрутов основной JS chunk — около 519 KB, XLSX вынесен в отдельный chunk около 430 KB. Vite сохраняет предупреждение, поскольку основной chunk немного превышает 500 KB.
- Локально проверены главная, словарь, тренировки, НМТ, статистика и импорт; ошибок/предупреждений консоли нет. На viewport 390 px горизонтального переполнения документа нет. Проверка физического iPhone, установки PWA и офлайн-первого запуска ещё не выполнена.
- Публикация не выполнялась. Для добавления сайта на экран iPhone нужна работа через Safari; инструкции Apple: [добавить сайт на экран «Домой»](https://support.apple.com/en-az/guide/iphone/iph42ab2f3a7/ios). Выбор и публикация хостинга остаются следующим согласуемым шагом.
- Четыре временные карточки использовались только в изолированном локальном браузерном предпросмотре для QA; они не добавлены в репозиторий и не являются словарём пользователя.
- Контракты и список зависимостей не менялись. Перед интеграцией следующему разработчику следует сверить `docs/AI_HANDOFF.md` и `AI_TASKS.md`.

## История этапов

- **Этапы A и B**: базовая архитектура, контракты, доменное ядро, Dexie-хранилище и импорт/экспорт реализованы.
- **Этап C**: приложение подключено к сервисам, реализованы основные пользовательские потоки; проведена браузерная и адаптивная проверка. Установка на физический iPhone, офлайн QA и финальная приёмка остаются незавершёнными.
- Команды после последних изменений: `npm run typecheck`, `npm test`, `npm run build`.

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
- **Статус**: Этап B реализован; требуется интеграция и сквозная QA-проверка Antigravity на Этапе C.
- **Ветка**: `codex/domain-engine`
- **Коммиты**: `51bf51e` (`Implement vocabulary domain engine and local data services`); этот отчёт внесён отдельным коммитом.
- **Реализовано**:
  - SRS на модифицированном SM-2: оценка `again/hard/good/easy`, интервалы, due-проверка и preview.
  - Движок упражнений: проверка ввода с посимвольными отличиями, multiple choice, matching, cloze и конструктор предложений.
  - NMT-наборы и оценивание ответов; честная статистика; поиск/фильтрация словаря.
  - Dexie/IndexedDB хранилище по `IVocabularyStorage`, валидация Zod, транзакции, пакетный upsert, журналы, настройки, статистика и JSON backup restore.
  - Импорт TXT/CSV/JSON/XLSX, предпросмотр, автоматический CSV-разбор, маппинг, отчёт ошибок, дубликаты `skip/update/duplicate`, экспорт TXT/CSV/XLSX/JSON.
- **Созданные файлы**: `src/core/index.ts`, `src/storage/index.ts`, `src/import-export/index.ts`, `tests/unit/core.test.ts`, `tests/unit/storage-import-export.test.ts`.
- **Изменённые файлы**: `docs/HANDOFF.md` (этот отчёт). Конфигурация, зависимости и контракты не менялись.
- **Зависимости**: новых зависимостей не требуется; использованы установленные `dexie`, `papaparse`, `xlsx`, `zod`, `vitest` и `fake-indexeddb`.
- **Реализованные интерфейсы**: `createCoreServices(): CoreServices`, `createVocabularyStorage(): IVocabularyStorage`, `createImportExportService(): IImportExportService`.
- **Проверки после последних изменений**: `npm run typecheck` — успешно; `npm test` — успешно, 2 файла / 14 тестов; `npm run build` — успешно, Vite production build и Service Worker созданы.
- **Замечания к контрактам**:
  - `BackupBundleSchema` не содержит поля checksum, хотя PRODUCT_SPEC описывает контрольную проверку при восстановлении. Для совместимости поле не добавлялось; требуется согласовать расширение контракта с Antigravity.
  - В контракте нет формата для перечисления всех ошибочных вариантов написания/синонимов; письменная проверка принимает список `acceptedAnswers`, переданный вызывающей стороной.
- **Известные ограничения**:
  - NMT-генератор формирует задания только из записей с примером, содержащим английскую форму; при недостатке подходящих записей вернёт меньше заданного числа вопросов или пустой набор.
  - Проверка ответа точная после нормализации регистра, пробелов, апострофов и конечной пунктуации; similarity и charDiffs служат обратной связью и не используются для сомнительного автозачёта.
  - XLSX использует уже установленную зависимость `xlsx`; никакие версии пакетов не менялись.
- **Необходимо Antigravity для интеграции**: подключить три фабрики в `src/app/services.ts`, обработать состояние доступности сервисов, подключить операции UI к портам контрактов и пройти сценарии из `docs/QA_CHECKLIST.md`. После согласования решить, добавлять ли checksum в backup-контракт.
