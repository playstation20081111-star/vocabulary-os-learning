# ARCHITECTURE.md — Архитектура Vocabulary OS

## 1. Архитектурный стиль

**Vocabulary OS** строится как модульное клиентское приложение (local-first PWA) по принципу **Clean Modular Architecture** с односторонним потоком зависимостей:

```text
  src/ui/*  ──▶  src/app/*  ──▶  src/contracts/*
                     │
                     ▼
        ┌────────────┼────────────┐
        ▼            ▼            ▼
  src/core/*   src/storage/*  src/import-export/*
        │            │            │
        └─────┬──────┴────────────┘
              ▼
        src/contracts/*
```

- `src/contracts/**` не зависит ни от UI, ни от Dexie, ни от React — только TypeScript и `zod`.
- `src/core/**` — чистая доменная логика (детерминированные алгоритмы SRS, генерация тестов, НМТ-движок, статистика), максимально независимая от DOM/React для быстрого тестирования в Vitest.
- `src/storage/**` — инкапсулирует Dexie (IndexedDB), миграции схемы и репозитории, реализуя контрактные интерфейсы хранения.
- `src/import-export/**` — парсеры (`TXT`, `CSV`, `JSON`, `XLSX`) и сериализаторы бэкапов/экспорта, реализующие контрактный интерфейс импорта-экспорта.
- `src/pwa/**` — жизненный цикл Service Worker, определение платформы (iOS Safari / Windows / standalone), локальные напоминания и `.ics`-генерация.
- `src/app/**` — композиционный корень (Composition Root), контекст сервисов (`AppServicesContext`), управление маршрутами/вкладками и оркестрация состояния.
- `src/ui/**` — презентационный слой на React: экраны, компоненты, CSS-токены дизайна и триязычная система локализации (`ru`, `uk`, `en`).

## 2. Поток данных и отсутствие выдуманных состояний

1. На **этапе A** `src/app/**` предоставляет реестр сервисов `AppServices` с честным статусом готовности доменных провайдеров (`core`, `storage`, `importExport`). UI отображает реальные экраны, полную навигацию, переключение языков, настройки темы/произношения, проверку PWA и честные пустые состояния без синтетических слов или фальшивой статистики.
2. На **этапе C** в `src/app/services.ts` подключаются реальные реализации из `src/storage/**`, `src/core/**` и `src/import-export/**`. Ни один компонент `src/ui/**` не обращается напрямую к `Dexie` или `xlsx` — только через `AppServices`.

## 3. Схема IndexedDB (проектируется в `src/contracts/**`, реализуется в `src/storage/**`)

Таблицы Dexie (`VocabularyOSDatabase`):
- `decks` — тематические наборы/колоды (`id`, `title`, `createdAt`, `updatedAt`, `isNmt`, `nmtTopic`)
- `entries` — лексические единицы (`id`, `deckId`, `kind`, `english`, `englishNormalized`, `cefr`, `srsStatus`, `srsDueAt`, `createdAt`, `updatedAt`, мультииндекс `*tags`)
- `reviewLogs` — журнал каждого ответа SRS/тренировки (`id`, `entryId`, `mode`, `rating`, `isCorrect`, `reviewedAt`, `durationMs`, `userAnswer`)
- `studySessions` — завершённые/активные учебные сессии (`id`, `mode`, `deckId`, `startedAt`, `endedAt`, `totalItems`, `correctItems`)
- `mistakeRecords` — агрегированные ошибки по словам (`id`, `entryId`, `mode`, `errorCount`, `lastMistakeAt`, `resolved`, `lastWrongAnswer`)
- `nmtAttempts` — попытки и разборы заданий НМТ (`id`, `mode`, `topic`, `startedAt`, `completedAt`, `score`, `maxScore`, `answers`)
- `dailyProgress` — агрегат активности по датам `YYYY-MM-DD` (`date`, `reviewedCount`, `newLearnedCount`, `correctCount`, `studySeconds`)
- `settings` — единственная запись настроек пользователя (`id = "default"`)

## 4. Произношение и аудио-движок (UI + PWA слой)

Движок произношения (`src/app/speech.ts` или сервис в `src/ui` / `src/app`):
- Приоритет 1: пользовательский/загруженный аудиоисточник (`entry.audio.ukUrl` / `entry.audio.usUrl`) при наличии.
- Приоритет 2: Web Speech API (`window.speechSynthesis`) с выбором лучшего голоса `en-GB` для UK и `en-US` для US.
- Если в системе нет нужного голоса, пользователю явно показывается статус (например, «Голос en-GB не найден в системе, используется доступный английский голос» или «Озвучка недоступна в этом браузере»).

## 5. PWA и iPhone 17 Pro / Windows 11 совместимость

- **Vite + `vite-plugin-pwa`**: генерирует `manifest.webmanifest` и Workbox Service Worker (`registerType: 'prompt'` с уведомлением об обновлении в UI).
- **Offline cache**: precache всех JS/CSS/HTML/SVG/PNG ассетов приложения, fallback навигации на `index.html`.
- **iPhone 17 Pro (iOS Safari)**:
  - Мета-теги `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style="black-translucent"`, `viewport-fit=cover`.
  - `apple-touch-icon` (180×180 PNG) и стандартные PWA иконки 192×192, 512×512 (regular + maskable).
  - Учёт `env(safe-area-inset-top)` и `env(safe-area-inset-bottom)` в нижней навигации и шапке.
  - Интерактивный помощник установки на экране настроек/PWA-баннере с пошаговой инструкцией для Safari («Поделиться → На экран Домой») и для Windows 11 (Chrome/Edge Install Prompt `beforeinstallprompt`).
- **Защита данных на iOS**: iOS может очищать хранилище веб-приложений при длительном неиспользовании в браузере без установки на экран Домой, поэтому приложение:
  1. Запрашивает `navigator.storage.persist()` где доступно.
  2. Показывает статус постоянного хранилища и дату последнего экспорта резервной копии.
  3. Напоминает делать JSON-бэкап при накоплении прогресса.
