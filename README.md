# Woplest

Node.js 22.24+, npm. Запуск: `npm ci`, затем `npm run dev` и открыть /app/ на адресе Vite.
Лендинг расположен на /, админка на /admin/.

- `npm test` — проверка TypeScript, сборка и тест интерфейса в jsdom с имитацией Supabase.
- `npm run build` — собрать сайт в dist. Для локальной проверки сборки: `npm run preview`.
- Cloudflare Pages: Build command — `npm run build`, Output directory — `dist`. Для Wrangler сначала выполнить сборку. Не публиковать корень проекта.
- GitHub Pages: личная копия https://vladlenacravcenco.github.io/woplest/app/, собирается через `npm run build:pages` после каждого push в main ([workflow](.github/workflows/pages.yml)). [pages.mjs](pages.mjs) добавляет к путям `/woplest/`.

## Структура

[HTML приложения](app/index.html) подключает стили, SDK Supabase и [точку входа](src/main.ts).
В [auth](src/auth/) форма входа и регистрации использует React, TypeScript и Zustand.
После установки ключа weekplanner.v1.<uid> загружается [runtime](src/runtime.js).
Он инициализирует общее состояние, подписки и синхронизацию. Не импортировать его из формы входа статически.

Навигация, мобильная шапка и [Обзор](src/dashboard/Dashboard.tsx) перенесены на React и TypeScript.
[Адаптер](src/shell/reactViews.tsx) сохраняет корни React между обновлениями и размонтирует Обзор при выходе.
[Недельный планер](src/tasks/Planner.tsx), [карточка задачи](src/tasks/TaskCard.tsx),
[сетка календаря](src/calendar/Calendar.tsx) и [поля события](src/calendar/EventFields.tsx)
рендерятся через React-порталы. Формат сохранения и действия остаются в общих JS-модулях.
Панель дня, отчёты и финансы пока используют DOM. [Отрисовка](src/shell/render.js)
выбирает раздел: dashboard, tasks, calendar, finance или settings.
В services находятся алгоритм слияния, сохранение и облачная синхронизация.
Модули разделов читают общие переменные runtime через живые импорты, поэтому не обращаться к ним до инициализации.
Стили в src/styles глобальные, порядок подключения важен. Последними идут
[shell.css](src/styles/shell.css) (нейтральная палитра, меню), [overview.css](src/styles/overview.css) (Обзор), [board.css](src/styles/board.css) (Рабочий), [finance.css](src/styles/finance.css) (Финансы), [calendar.css](src/styles/calendar.css) (Календарь) и [settings.css](src/styles/settings.css) (Настройки и Аккаунт). Медленное движение цветных плашек: [lava.css](src/styles/lava.css). Окно задачи и подсказки первого запуска: [task.css](src/styles/task.css), [tour.js](src/shell/tour.js). Состояние задачи следует за её шагами ([actions.js](src/tasks/actions.js)). Прикреплённые файлы лежат в браузере ([files.js](src/services/files.js)), в аккаунт попадают только их названия. Ежемесячный повтор: `every: "month"` и число `dom` у задачи ([runtime.js](src/runtime.js)). Анимации интерфейса на GSAP: [motion.js](src/shared/motion.js). Заметки-стикеры на Обзоре: [notes.js](src/dashboard/notes.js). Порядок карточек Обзора меняется удержанием: [arrange.js](src/dashboard/arrange.js).
Цвета разделов взяты из логотипа: работа голубая, календарь мятный, финансы фиолетовые. На них только тёмный текст.

[Сборка](vite.config.js) копирует статические страницы и подставляет версию и список ресурсов в [service worker](sw.js).
Проверять офлайн-режим на сборке, не на dev-сервере.
