# CONTRACTS.md — Интерфейсы и контракты между модулями

> **Источник истины в коде**: `src/contracts/**`
> Все контракты типизированы через TypeScript и снабжены `zod`-схемами для валидации на границах (импорт, хранилище, бэкапы, настройки).

## 1. Модули в `src/contracts/`

| Файл | Назначение |
| --- | --- |
| `src/contracts/models.ts` | Основные модели данных (`Deck`, `VocabEntry`, `SrsState`, `ReviewLog`, `StudySession`, `MistakeRecord`, `NmtAttempt`, `DailyProgress`, `UserSettings`) и их Zod-схемы |
| `src/contracts/core.ts` | Контракты доменных сервисов (`ISrsEngine`, `IExerciseEngine`, `INmtEngine`, `IStatsService`, `IVocabFilterService`) |
| `src/contracts/storage.ts` | Контракт локального хранилища (`IVocabularyStorage`) — репозитории колод, слов, повторений, ошибок, НМТ, статистики и настроек |
| `src/contracts/import-export.ts` | Контракт импорта/экспорта (`IImportExportService`) — парсинг TXT/CSV/JSON/XLSX, пакетный импорт, экспорт колод и полных JSON-бэкапов |
| `src/contracts/services.ts` | Единый контейнер зависимостей `AppServices`, передаваемый из `src/app/**` в `src/ui/**` |
| `src/contracts/index.ts` | Публичный реэкспорт всех контрактов |

## 2. Ключевые правила контрактов

1. **Единый формат дат**: все временные метки хранятся как ISO-8601 строки (`string`, например `2026-12-15T18:00:00.000Z`), а календарные дни — как `YYYY-MM-DD`.
2. **Неизменяемость `src/contracts/**` без согласования**: Codex реализует интерфейсы из `src/contracts/**` строго по их сигнатурам.
3. **Строгая валидация на границах**:
   - `VocabEntrySchema`, `DeckSchema`, `UserSettingsSchema`, `BackupBundleSchema` обязаны использоваться при импорте и восстановлении бэкапа.
   - При наличии некорректных строк при импорте TXT/CSV/XLSX/JSON валидные строки импортируются, а ошибочные попадают в структурированный `ImportIssue[]` с номером строки, полем и кодом причины (локализованным на UI).
4. **Честная статистика**:
   - `StatsSummary` всегда вычисляется исключительно из записей `entries`, `reviewLogs`, `studySessions`, `dailyProgress` и `mistakeRecords`.
   - При пустой БД все счётчики равны `0`, серия (`streakDays`) равна `0`, точность (`accuracyPercent`) равна `null` (или `0` с флагом отсутствия попыток).

## 3. Ожидаемые точки входа реализации Codex

На этапе C `src/app/services.ts` будет импортировать:
- Из `src/storage`: фабрику `createVocabularyStorage(): IVocabularyStorage`
- Из `src/core`: `createSrsEngine(): ISrsEngine`, `createExerciseEngine(): IExerciseEngine`, `createNmtEngine(): INmtEngine`, `createStatsService(): IStatsService`, `createVocabFilterService(): IVocabFilterService` (или единую фабрику `createCoreServices()`)
- Из `src/import-export`: `createImportExportService(): IImportExportService`

Точные сигнатуры перечислены в `src/contracts/core.ts`, `src/contracts/storage.ts` и `src/contracts/import-export.ts`.
