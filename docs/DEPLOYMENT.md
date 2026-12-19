# DEPLOYMENT.md — Запуск, публикация и установка Vocabulary OS (AURA ENGLISH)

## 1. Локальный запуск на Windows 11

Требуется **Node.js 20+** и `npm`.

### Режим разработки (рекомендуется для входа через Google OAuth)
```powershell
npm install
npm run dev
```
Откройте `http://localhost:3000/`.
- Dev-сервер слушает `localhost:3000` (без `allowedHosts: true` для защиты от DNS-rebinding).
- Используйте именно `localhost`, а не `127.0.0.1`: Firebase Authentication по умолчанию разрешает OAuth-вход с `localhost`, тогда как на `127.0.0.1` без добавления в Firebase Console возникает `auth/unauthorized-domain`.

### Production preview и проверка PWA
```powershell
npm run build
npm run preview
```
Откройте `http://localhost:4173/`.

### Временный просмотр в одной Wi-Fi сети (только UI, без OAuth и PWA-установки)
```powershell
npm run dev:lan
# или для preview:
npm run preview -- --host 0.0.0.0
```
При необходимости прокси/туннеля передайте разрешённые хосты явно:
```powershell
$env:VITE_ALLOWED_HOSTS="example.trycloudflare.com"
npm run dev:lan
```

---

## 2. Настройка Firebase (для облачной синхронизации и входа)

Конфигурация клиента находится в `firebase-applet-config.json`, правила безопасности — в `firestore.rules`.
Перед использованием входа на опубликованном домене владелец проекта Firebase (`gen-lang-client-0170671741`) должен в Firebase Console:
1. В **Authentication → Settings → Authorized domains** добавить опубликованный HTTPS-домен (например, `<project>.pages.dev` или `<project>.vercel.app`, а при необходимости локальной отладки по IP — `127.0.0.1`).
2. В **Authentication → Sign-in method** убедиться, что включены **Google** и **Email/Password** (а **Apple** — только при наличии платного Apple Developer Program).
3. Опубликовать правила безопасности `firestore.rules` в Cloud Firestore (база `ai-studio-vocabularyoslear-1227e903-0a5d-48cf-b95c-286fd7683339`).

---

## 3. Бесплатный HTTPS-хостинг (без App Store)

### Вариант A: Cloudflare Pages (рекомендуется)
1. Подключите репозиторий в Cloudflare Dashboard → **Workers & Pages** → **Pages**.
2. Укажите:
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
3. После деплоя добавьте выданный домен `*.pages.dev` в **Firebase Console → Authorized domains**.

### Вариант B: Vercel
В репозитории подготовлен `vercel.json` с fallback на `index.html` и заголовками для `sw.js` и `manifest.webmanifest`. Выберите **Vite**, Build Command `npm run build`, Output Directory `dist`, затем добавьте домен `*.vercel.app` в **Firebase Console → Authorized domains**.

---

## 4. Установка на iPhone 17 Pro (iOS Safari)

1. Откройте опубликованный **HTTPS-адрес** в **Safari** на iPhone 17 Pro.
2. Нажмите **«Поделиться»** (квадрат со стрелкой вверх) на нижней панели.
3. Выберите **«На экран Домой» (Add to Home Screen)** и подтвердите.
4. Приложение откроется в полноэкранном режиме (`standalone`) и будет сохранять словарь, курс и прогресс локально в IndexedDB (а при подтверждённом входе в аккаунт — синхронизировать с Firestore при наличии сети).

---

## 5. Резервное копирование и перенос данных

1. Откройте **Импорт** → **Экспорт и копия** → **«Полный бэкап (.json)»**.
2. Файл `vocabulary-os-backup-YYYY-MM-DD.json` включает словари, карточки, историю повторений, ошибки, попытки НМТ, дневной прогресс, настройки, а также прогресс курса A1–C2, чекпоинты, план курса, попытки официальных экзаменов и локальный профиль.
3. На другом устройстве импортируйте этот `.json` файл во вкладке **Импорт** в режиме **Merge** (объединить) или **Replace** (заменить).
