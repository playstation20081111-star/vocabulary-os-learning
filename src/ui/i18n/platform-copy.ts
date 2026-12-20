import type { UiLanguage } from '@contracts/models';

export interface PlatformCopy {
  auth: {
    signIn: string;
    signUp: string;
    signOut: string;
    guestMode: string;
    continueAsGuest: string;
    languageLabel: string;
    heroHeadline: string;
    heroFeatures: string;
    sheetTitle: string;
    sheetSubtitle: string;
    googleButton: string;
    appleButton: string;
    emailTab: string;
    signUpTab: string;
    resetTab: string;
    displayNamePlaceholder: string;
    emailPlaceholder: string;
    passwordPlaceholder: string;
    submitSignIn: string;
    submitSignUp: string;
    submitReset: string;
    resetSent: string;
    forgotPassword: string;
    verifyEmailBanner: string;
    resendVerification: string;
    verificationSent: string;
    iAlreadyVerified: string;
    appleSetupNotice: string;
    emailSetupNotice: string;
    unauthorizedDomainNotice: string;
    unauthorizedDomainLocalhostHint: string;
    openLocalhostButton: string;
    popupBlockedNotice: string;
    invalidCredsNotice: string;
    emailInUseNotice: string;
    weakPasswordNotice: string;
    networkErrorNotice: string;
    unknownErrorNotice: string;
    iosRedirectNote: string;
    orDivider: string;
  };
  sync: {
    localOnly: string;
    offline: string;
    unverified: string;
    syncing: string;
    synced: string;
    error: string;
    syncNow: string;
    lastSynced: string;
    neverSynced: string;
    retry: string;
    cloudConnectedHint: string;
    offlineHint: string;
  };
  merge: {
    title: string;
    subtitle: string;
    localColumn: string;
    accountColumn: string;
    mergedColumn: string;
    decks: string;
    entries: string;
    courseUnits: string;
    sessions: string;
    attempts: string;
    streak: string;
    duplicatesPrevented: string;
    mergeAction: string;
    keepAccountAction: string;
    cancelAction: string;
    safetyNote: string;
    reportTitle: string;
    reportDismiss: string;
  };
  streak: {
    label: string;
    daysShort: string;
    current: string;
    longest: string;
    activeToday: string;
    notActiveToday: string;
    dailyGoalMet: string;
    dailyGoalProgress: string;
    activeDaysTotal: string;
    keepGoingHint: string;
  };
  notifications: {
    sectionTitle: string;
    dailyLabel: string;
    goalCompletedLabel: string;
    goalCompletedHint: string;
    streakRiskLabel: string;
    streakRiskHint: string;
    streakRiskTimeLabel: string;
    streakRecordLabel: string;
    streakRecordHint: string;
    goalCompletedBannerTitle: string;
    goalCompletedBannerBody: string;
    streakRiskBannerTitle: string;
    streakRiskBannerBody: string;
    streakRecordBannerTitle: string;
    streakRecordBannerBody: string;
    antiSpamNote: string;
  };
  confirm: {
    defaultTitle: string;
    confirmLabel: string;
    cancelLabel: string;
  };
  nav: {
    account: string;
    more: string;
  };
  account: {
    title: string;
    subtitle: string;
    signInPromptTitle: string;
    signInPromptBody: string;
    localProfileTitle: string;
    localProfileHint: string;
    localNameLabel: string;
    providerLabel: string;
    openStats: string;
    openSettings: string;
    signOutConfirmTitle: string;
    signOutConfirmBody: string;
    unsyncedWarning: string;
  };
}

const RU: PlatformCopy = {
  auth: {
    signIn: 'Войти',
    signUp: 'Регистрация',
    signOut: 'Выйти',
    guestMode: 'Гостевой режим',
    continueAsGuest: 'Продолжить без аккаунта',
      languageLabel: 'Язык интерфейса',
      heroHeadline: 'Войдите в своё пространство',
      heroFeatures: 'СЛОВАРЬ · ПРОГРЕСС · СИНХРОНИЗАЦИЯ',
    sheetTitle: 'Добро пожаловать в AURA ENGLISH',
    sheetSubtitle: 'Сохраняйте слова, серию огоньков и прогресс курса между устройствами или занимайтесь офлайн.',
    googleButton: 'Войти через Google / Gmail',
    appleButton: 'Войти через Apple',
    emailTab: 'Вход',
    signUpTab: 'Регистрация',
    resetTab: 'Сброс',
    displayNamePlaceholder: 'Имя (необязательно)',
    emailPlaceholder: 'Эл. почта',
    passwordPlaceholder: 'Пароль (от 6 символов)',
    submitSignIn: 'Войти по почте',
    submitSignUp: 'Создать аккаунт',
    submitReset: 'Отправить ссылку',
    resetSent: 'Если аккаунт существует, письмо для сброса пароля отправлено.',
    forgotPassword: 'Забыли пароль?',
    verifyEmailBanner: 'Подтвердите email, перейдя по ссылке из письма, чтобы включить облачную синхронизацию. Офлайн-обучение уже работает.',
    resendVerification: 'Отправить письмо снова',
    verificationSent: 'Письмо для подтверждения отправлено.',
    iAlreadyVerified: 'Я подтвердил(а)',
    appleSetupNotice: 'Вход через Apple требует платный Apple Developer Program ($99/год), Services ID и ключ .p8 в Firebase Console → Authentication → Sign-in method → Apple.',
    emailSetupNotice: 'Вход по email/паролю нужно включить в Firebase Console → Authentication → Sign-in method → Email/Password.',
    unauthorizedDomainNotice: 'Домен не авторизован в Firebase Authentication. Добавьте этот адрес в Firebase Console → Authentication → Settings → Authorized domains.',
    unauthorizedDomainLocalhostHint: 'Адрес 127.0.0.1 не добавлен в Firebase Console по умолчанию, а localhost уже авторизован. Откройте приложение через localhost для входа через Google.',
    openLocalhostButton: 'Открыть через localhost',
    popupBlockedNotice: 'Окно входа было закрыто или заблокировано браузером. Разрешите всплывающие окна и попробуйте снова.',
    invalidCredsNotice: 'Неверная почта или пароль.',
    emailInUseNotice: 'Аккаунт с такой почтой уже существует.',
    weakPasswordNotice: 'Пароль должен содержать не менее 6 символов.',
    networkErrorNotice: 'Нет связи с сервером авторизации. Проверьте интернет или продолжите офлайн.',
    unknownErrorNotice: 'Не удалось выполнить вход. Попробуйте ещё раз.',
    iosRedirectNote: 'Для отдельного PWA на iOS добавьте свой домен в Firebase Console → Authentication → Authorized domains.',
    orDivider: 'или',
  },
  sync: {
    localOnly: 'Только на устройстве',
    offline: 'Офлайн (данные сохранены)',
    unverified: 'Ожидает подтверждения email',
    syncing: 'Синхронизация…',
    synced: 'Синхронизировано',
    error: 'Ошибка синхронизации',
    syncNow: 'Синхронизировать',
    lastSynced: 'Последняя синхронизация',
    neverSynced: 'ещё не выполнялась',
    retry: 'Повторить',
    cloudConnectedHint: 'Прогресс сохраняется локально в IndexedDB и синхронизируется с Firestore.',
    offlineHint: 'Вы занимаетесь офлайн. Изменения сохранены локально и отправятся при появлении сети.',
  },
  merge: {
    title: 'Перенести локальный прогресс?',
    subtitle: 'На этом устройстве найдены данные занятий. Перед объединением проверьте, что будет добавлено в аккаунт.',
    localColumn: 'На устройстве',
    accountColumn: 'В аккаунте',
    mergedColumn: 'После слияния',
    decks: 'Колоды',
    entries: 'Слова и фразы',
    courseUnits: 'Уроки курса',
    sessions: 'Сессии',
    attempts: 'Тесты и экзамены',
    streak: 'Серия (дней)',
    duplicatesPrevented: 'Дубликатов объединено',
    mergeAction: 'Объединить данные',
    keepAccountAction: 'Оставить только аккаунт',
    cancelAction: 'Отмена',
    safetyNote: 'Существующий прогресс аккаунта не обнуляется. Для совпадающих слов сохраняется более высокий SRS-прогресс, а дни не удваиваются.',
    reportTitle: 'Прогресс успешно объединён',
    reportDismiss: 'Понятно',
  },
  streak: {
    label: 'Серия',
    daysShort: 'дн.',
    current: 'Текущая серия',
    longest: 'Лучший рекорд',
    activeToday: 'Сегодня засчитано',
    notActiveToday: 'Сегодня ещё нет занятия',
    dailyGoalMet: 'Дневная цель выполнена',
    dailyGoalProgress: 'Дневная цель',
    activeDaysTotal: 'Активных дней',
    keepGoingHint: 'Повторите карточку или завершите урок, чтобы сохранить серию.',
  },
  notifications: {
    sectionTitle: 'Уведомления и мотивация',
    dailyLabel: 'Ежедневное напоминание о занятии',
    goalCompletedLabel: 'Уведомление о выполнении дневной цели',
    goalCompletedHint: 'Показывается один раз в день после достижения всех целей.',
    streakRiskLabel: 'Напоминание о сохранении серии огоньков',
    streakRiskHint: 'Сработает вечером, только если серия активна и сегодня ещё не было занятия.',
    streakRiskTimeLabel: 'Время напоминания о серии',
    streakRecordLabel: 'Уведомление о новом рекорде серии',
    streakRecordHint: 'Показывается, когда текущая серия превышает предыдущий рекорд.',
    goalCompletedBannerTitle: 'Дневная цель выполнена!',
    goalCompletedBannerBody: 'Отличная работа — все задачи на сегодня закрыты.',
    streakRiskBannerTitle: 'Сохраните серию огоньков',
    streakRiskBannerBody: 'Сегодня ещё не было занятия. Хватит 1–2 минут, чтобы не прервать серию.',
    streakRecordBannerTitle: 'Новый рекорд серии!',
    streakRecordBannerBody: 'Вы обновили личный максимум подряд активных дней.',
    antiSpamNote: 'Каждое уведомление приходит не чаще одного раза в день и не тревожит без причины.',
  },
  confirm: {
    defaultTitle: 'Подтвердите действие',
    confirmLabel: 'Подтвердить',
    cancelLabel: 'Отмена',
  },
  nav: {
    account: 'Аккаунт',
    more: 'Ещё',
  },
  account: {
    title: 'Аккаунт и синхронизация',
    subtitle: 'Вход, честный статус облака и перенос локального прогресса.',
    signInPromptTitle: 'Сохраните свой прогресс',
    signInPromptBody: 'Войдите через Google / Gmail, Apple или Email, чтобы объединить локальные данные и синхронизировать их между устройствами.',
    localProfileTitle: 'Локальный профиль',
    localProfileHint: 'Имя хранится на устройстве и отображается в шапке кабинета.',
    localNameLabel: 'Имя',
    providerLabel: 'Способ входа',
    openStats: 'Статистика и серия',
    openSettings: 'Настройки',
    signOutConfirmTitle: 'Выйти из аккаунта?',
    signOutConfirmBody: 'Локальная копия данных останется на этом устройстве. Вы сможете продолжить в гостевом режиме.',
    unsyncedWarning: 'Есть несинхронизированные изменения — дождитесь завершения синхронизации перед выходом.',
  },
};

const UK: PlatformCopy = {
  auth: {
    signIn: 'Увійти',
    signUp: 'Реєстрація',
    signOut: 'Вийти',
    guestMode: 'Гостьовий режим',
    continueAsGuest: 'Продовжити без акаунта',
      languageLabel: 'Мова інтерфейсу',
      heroHeadline: 'Увійдіть у свій простір',
      heroFeatures: 'СЛОВНИК · ПРОГРЕС · СИНХРОНІЗАЦІЯ',
    sheetTitle: 'Ласкаво просимо до AURA ENGLISH',
    sheetSubtitle: 'Зберігайте слова, серію вогників і прогрес курсу між пристроями або займайтесь офлайн.',
    googleButton: 'Увійти через Google / Gmail',
    appleButton: 'Увійти через Apple',
    emailTab: 'Вхід',
    signUpTab: 'Реєстрація',
    resetTab: 'Скидання',
    displayNamePlaceholder: "Ім'я (необов'язково)",
    emailPlaceholder: 'Ел. пошта',
    passwordPlaceholder: 'Пароль (від 6 символів)',
    submitSignIn: 'Увійти через пошту',
    submitSignUp: 'Створити акаунт',
    submitReset: 'Надіслати посилання',
    resetSent: 'Якщо акаунт існує, лист для скидання пароля надіслано.',
    forgotPassword: 'Забули пароль?',
    verifyEmailBanner: 'Підтвердьте email за посиланням із листа, щоб увімкнути хмарну синхронізацію. Офлайн-навчання вже працює.',
    resendVerification: 'Надіслати лист ще раз',
    verificationSent: 'Лист для підтвердження надіслано.',
    iAlreadyVerified: 'Я підтвердив(ла)',
    appleSetupNotice: 'Вхід через Apple потребує платний Apple Developer Program ($99/рік), Services ID і ключ .p8 у Firebase Console → Authentication → Sign-in method → Apple.',
    emailSetupNotice: 'Вхід через email/пароль потрібно увімкнути у Firebase Console → Authentication → Sign-in method → Email/Password.',
    unauthorizedDomainNotice: 'Домен не авторизовано у Firebase Authentication. Додайте цю адресу у Firebase Console → Authentication → Settings → Authorized domains.',
    unauthorizedDomainLocalhostHint: 'Адреса 127.0.0.1 не додана у Firebase Console за замовчуванням, а localhost вже авторизований. Відкрийте застосунок через localhost для входу через Google.',
    openLocalhostButton: 'Відкрити через localhost',
    popupBlockedNotice: 'Вікно входу було закрито або заблоковано браузером. Дозвольте спливні вікна та спробуйте ще раз.',
    invalidCredsNotice: 'Невірна пошта або пароль.',
    emailInUseNotice: 'Акаунт із такою поштою вже існує.',
    weakPasswordNotice: 'Пароль має містити щонайменше 6 символів.',
    networkErrorNotice: "Немає зв'язку із сервером авторизації. Перевірте інтернет або продовжуйте офлайн.",
    unknownErrorNotice: 'Не вдалося виконати вхід. Спробуйте ще раз.',
    iosRedirectNote: 'Для окремого PWA на iOS додайте свій домен у Firebase Console → Authentication → Authorized domains.',
    orDivider: 'або',
  },
  sync: {
    localOnly: 'Лише на пристрої',
    offline: 'Офлайн (дані збережено)',
    unverified: 'Очікує підтвердження email',
    syncing: 'Синхронізація…',
    synced: 'Синхронізовано',
    error: 'Помилка синхронізації',
    syncNow: 'Синхронізувати',
    lastSynced: 'Остання синхронізація',
    neverSynced: 'ще не виконувалась',
    retry: 'Повторити',
    cloudConnectedHint: 'Прогрес зберігається локально в IndexedDB і синхронізується з Firestore.',
    offlineHint: 'Ви займаєтесь офлайн. Зміни збережено локально і відправляться при появі мережі.',
  },
  merge: {
    title: 'Перенести локальний прогрес?',
    subtitle: 'На цьому пристрої знайдено дані занять. Перед об’єднанням перевірте, що буде додано до акаунта.',
    localColumn: 'На пристрої',
    accountColumn: 'В акаунті',
    mergedColumn: 'Після злиття',
    decks: 'Колоди',
    entries: 'Слова і фрази',
    courseUnits: 'Уроки курсу',
    sessions: 'Сесії',
    attempts: 'Тести й іспити',
    streak: 'Серія (днів)',
    duplicatesPrevented: 'Дублікатів об’єднано',
    mergeAction: 'Об’єднати дані',
    keepAccountAction: 'Залишити лише акаунт',
    cancelAction: 'Скасувати',
    safetyNote: 'Існуючий прогрес акаунта не обнуляється. Для однакових слів зберігається вищий SRS-прогрес, а дні не подвоюються.',
    reportTitle: 'Прогрес успішно об’єднано',
    reportDismiss: 'Зрозуміло',
  },
  streak: {
    label: 'Серія',
    daysShort: 'дн.',
    current: 'Поточна серія',
    longest: 'Найкращий рекорд',
    activeToday: 'Сьогодні зараховано',
    notActiveToday: 'Сьогодні ще немає заняття',
    dailyGoalMet: 'Денну ціль виконано',
    dailyGoalProgress: 'Денна ціль',
    activeDaysTotal: 'Активних днів',
    keepGoingHint: 'Повторіть картку або завершіть урок, щоб зберегти серію.',
  },
  notifications: {
    sectionTitle: 'Сповіщення та мотивація',
    dailyLabel: 'Щоденне нагадування про заняття',
    goalCompletedLabel: 'Сповіщення про виконання денної цілі',
    goalCompletedHint: 'Показується один раз на день після досягнення всіх цілей.',
    streakRiskLabel: 'Нагадування про збереження серії вогників',
    streakRiskHint: 'Спрацює ввечері, лише якщо серія активна і сьогодні ще не було заняття.',
    streakRiskTimeLabel: 'Час нагадування про серію',
    streakRecordLabel: 'Сповіщення про новий рекорд серії',
    streakRecordHint: 'Показується, коли поточна серія перевищує попередній рекорд.',
    goalCompletedBannerTitle: 'Денну ціль виконано!',
    goalCompletedBannerBody: 'Чудова робота — усі завдання на сьогодні закрито.',
    streakRiskBannerTitle: 'Збережіть серію вогників',
    streakRiskBannerBody: 'Сьогодні ще не було заняття. Достатньо 1–2 хвилин, щоб не перервати серію.',
    streakRecordBannerTitle: 'Новий рекорд серії!',
    streakRecordBannerBody: 'Ви оновили особистий максимум активних днів поспіль.',
    antiSpamNote: 'Кожне сповіщення приходить не частіше одного разу на день і не турбує без потреби.',
  },
  confirm: {
    defaultTitle: 'Підтвердіть дію',
    confirmLabel: 'Підтвердити',
    cancelLabel: 'Скасувати',
  },
  nav: {
    account: 'Акаунт',
    more: 'Ще',
  },
  account: {
    title: 'Акаунт і синхронізація',
    subtitle: 'Вхід, чесний статус хмари та перенесення локального прогресу.',
    signInPromptTitle: 'Збережіть свій прогрес',
    signInPromptBody: 'Увійдіть через Google / Gmail, Apple або Email, щоб об’єднати локальні дані та синхронізувати їх між пристроями.',
    localProfileTitle: 'Локальний профіль',
    localProfileHint: "Ім'я зберігається на пристрої та показується в шапці кабінету.",
    localNameLabel: "Ім'я",
    providerLabel: 'Спосіб входу',
    openStats: 'Статистика і серія',
    openSettings: 'Налаштування',
    signOutConfirmTitle: 'Вийти з акаунта?',
    signOutConfirmBody: 'Локальна копія даних залишиться на цьому пристрої. Ви зможете продовжити у гостьовому режимі.',
    unsyncedWarning: 'Є несинхронізовані зміни — дочекайтесь завершення синхронізації перед виходом.',
  },
};

const EN: PlatformCopy = {
  auth: {
    signIn: 'Sign in',
    signUp: 'Sign up',
    signOut: 'Sign out',
    guestMode: 'Guest mode',
    continueAsGuest: 'Continue without account',
      languageLabel: 'Interface language',
      heroHeadline: 'Step into your learning space',
      heroFeatures: 'VOCABULARY · PROGRESS · SYNC',
    sheetTitle: 'Welcome to AURA ENGLISH',
    sheetSubtitle: 'Sync vocabulary, streaks, and course progress across devices or keep learning completely offline.',
    googleButton: 'Continue with Google / Gmail',
    appleButton: 'Continue with Apple',
    emailTab: 'Sign in',
    signUpTab: 'Create account',
    resetTab: 'Reset',
    displayNamePlaceholder: 'Name (optional)',
    emailPlaceholder: 'Email address',
    passwordPlaceholder: 'Password (6+ chars)',
    submitSignIn: 'Sign in with email',
    submitSignUp: 'Create account',
    submitReset: 'Send reset link',
    resetSent: 'If an account exists, a password reset email has been sent.',
    forgotPassword: 'Forgot password?',
    verifyEmailBanner: 'Verify your email using the link we sent to enable cloud sync. Offline learning already works.',
    resendVerification: 'Resend email',
    verificationSent: 'Verification email sent.',
    iAlreadyVerified: 'I verified my email',
    appleSetupNotice: 'Sign in with Apple requires a paid Apple Developer Program ($99/yr), Services ID, and .p8 key in Firebase Console → Authentication → Sign-in method → Apple.',
    emailSetupNotice: 'Email/Password sign-in must be enabled in Firebase Console → Authentication → Sign-in method → Email/Password.',
    unauthorizedDomainNotice: 'This domain is not authorized in Firebase Authentication. Add it in Firebase Console → Authentication → Settings → Authorized domains.',
    unauthorizedDomainLocalhostHint: '127.0.0.1 is not authorized by default in Firebase Console, whereas localhost is. Open the app on localhost to sign in with Google.',
    openLocalhostButton: 'Open on localhost',
    popupBlockedNotice: 'Sign-in popup was closed or blocked. Allow popups and try again.',
    invalidCredsNotice: 'Invalid email or password.',
    emailInUseNotice: 'An account with this email already exists.',
    weakPasswordNotice: 'Password must be at least 6 characters long.',
    networkErrorNotice: 'Could not reach the auth server. Check your connection or continue offline.',
    unknownErrorNotice: 'Sign-in failed. Please try again.',
    iosRedirectNote: 'For standalone iOS PWA, add your production domain under Firebase Console → Authentication → Authorized domains.',
    orDivider: 'or',
  },
  sync: {
    localOnly: 'On this device only',
    offline: 'Offline (saved locally)',
    unverified: 'Waiting for email verification',
    syncing: 'Syncing…',
    synced: 'Synced',
    error: 'Sync error',
    syncNow: 'Sync now',
    lastSynced: 'Last synced',
    neverSynced: 'never',
    retry: 'Retry',
    cloudConnectedHint: 'Progress is stored locally in IndexedDB and synced to Firestore.',
    offlineHint: 'You are offline. Changes are saved locally and sync when you reconnect.',
  },
  merge: {
    title: 'Move local progress into your account?',
    subtitle: 'We found existing study data on this device. Review what will be merged before proceeding.',
    localColumn: 'On device',
    accountColumn: 'In account',
    mergedColumn: 'After merge',
    decks: 'Decks',
    entries: 'Words & phrases',
    courseUnits: 'Course lessons',
    sessions: 'Sessions',
    attempts: 'Exams & tests',
    streak: 'Streak (days)',
    duplicatesPrevented: 'Duplicates merged',
    mergeAction: 'Merge data',
    keepAccountAction: 'Keep account only',
    cancelAction: 'Cancel',
    safetyNote: 'Existing account progress is never wiped. Higher SRS progress wins and daily totals are never double-counted.',
    reportTitle: 'Progress merged successfully',
    reportDismiss: 'Got it',
  },
  streak: {
    label: 'Streak',
    daysShort: 'd',
    current: 'Current streak',
    longest: 'Longest streak',
    activeToday: 'Active today',
    notActiveToday: 'No activity yet today',
    dailyGoalMet: 'Daily goal met',
    dailyGoalProgress: 'Daily goal',
    activeDaysTotal: 'Active days',
    keepGoingHint: 'Review a card or finish a lesson to keep your streak alive.',
  },
  notifications: {
    sectionTitle: 'Notifications & motivation',
    dailyLabel: 'Daily study reminder',
    goalCompletedLabel: 'Daily goal completed notification',
    goalCompletedHint: 'Shown once per day after all daily targets are reached.',
    streakRiskLabel: 'Streak-at-risk reminder',
    streakRiskHint: 'Triggers in the evening only if your streak is active and today has no activity.',
    streakRiskTimeLabel: 'Streak reminder time',
    streakRecordLabel: 'New streak record notification',
    streakRecordHint: 'Shown when your current streak beats your previous longest record.',
    goalCompletedBannerTitle: 'Daily goal completed!',
    goalCompletedBannerBody: 'Great job — you hit all of your targets for today.',
    streakRiskBannerTitle: 'Keep your streak alive',
    streakRiskBannerBody: 'You have not studied yet today. A quick 2-minute review keeps it going.',
    streakRecordBannerTitle: 'New streak record!',
    streakRecordBannerBody: 'You just set a new personal best for consecutive active days.',
    antiSpamNote: 'Each notification fires at most once per day and stays quiet when not needed.',
  },
  confirm: {
    defaultTitle: 'Confirm action',
    confirmLabel: 'Confirm',
    cancelLabel: 'Cancel',
  },
  nav: {
    account: 'Account',
    more: 'More',
  },
  account: {
    title: 'Account & sync',
    subtitle: 'Sign-in options, honest cloud status, and safe guest migration.',
    signInPromptTitle: 'Back up your progress',
    signInPromptBody: 'Sign in with Google / Gmail, Apple, or Email to merge local data and sync across devices.',
    localProfileTitle: 'Local profile',
    localProfileHint: 'Stored on this device and shown in your account header.',
    localNameLabel: 'Name',
    providerLabel: 'Provider',
    openStats: 'Stats & streak',
    openSettings: 'Settings',
    signOutConfirmTitle: 'Sign out?',
    signOutConfirmBody: 'A local copy stays on this device so you can continue in guest mode.',
    unsyncedWarning: 'There are unsynced changes — please wait for sync to finish before signing out.',
  },
};

export function getPlatformCopy(lang: UiLanguage): PlatformCopy {
  if (lang === 'uk') return UK;
  if (lang === 'en') return EN;
  return RU;
}
