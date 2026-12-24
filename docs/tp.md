---
kind: appendix
letter: В
code: ТБФ.00001-01 12 01 (TBF-ТП)
subtitle: Клиентский прототип Travel Buddy Finder, версия 0.1.2
---

# Текст программы

## Аннотация

Документ содержит исходный код клиентского прототипа Travel Buddy Finder с поясняющими комментариями. Он предназначен для разработчика, который изменяет или проверяет программу.

Документ оформлен по ГОСТ 19.401-78. Напечатаны модули с данными, правилами и доступом к разделам, а также два экрана. Полный текст всех файлов передаётся в архиве вместе с отчётом.

<!-- toc -->

## 1 Общие сведения

### 1.1 Состав программы

Прототип написан на TypeScript с библиотеками React 18 и React Router 6, собирается Vite 5. Состав файлов папки `src` приведён в таблице 1.

Таблица 1 — Файлы программы

<!-- widths: 44 42 14 -->

| Файл | Назначение | Листинг |
| --- | --- | --- |
| `types/index.ts` | Сущности, статусы, состояние | 1 |
| `services/storage.ts` | Чтение и запись localStorage | 2 |
| `utils/security.ts` | Хеш пароля, идентификаторы | 3 |
| `context/AppContext.tsx` | Состояние и действия пользователя | 4 |
| `App.tsx` | Маршруты приложения | 5 |
| `components/ProtectedRoute.tsx` | Защита разделов без входа | 6 |
| `pages/TripsPage.tsx` | Каталог и фильтры | 7 |
| `pages/ChatPage.tsx` | Чат по принятому отклику | 8 |
| `main.tsx` | Точка входа | — |
| `data/demoData.ts` | Демонстрационные данные | — |
| `utils/format.ts` | Списки, даты, суммы | — |
| `components/Layout.tsx` | Меню и общий каркас | — |
| `components/StatusBadge.tsx` | Метка статуса | — |
| `components/TripCard.tsx` | Карточка поездки | — |
| `pages/AuthPage.tsx` | Вход и регистрация | — |
| `pages/ProfilePage.tsx` | Профиль | — |
| `pages/TripFormPage.tsx` | Создание и изменение заявки | — |
| `pages/TripDetailsPage.tsx` | Поездка и форма отклика | — |
| `pages/MyTripsPage.tsx` | Мои заявки | — |
| `pages/TripResponsesPage.tsx` | Отклики на заявку | — |
| `pages/MyResponsesPage.tsx` | Мои отклики | — |
| `pages/NotificationsPage.tsx` | Уведомления | — |
| `vite-env.d.ts` | Типы переменных Vite | — |
| `styles.css` | Оформление | — |

Прочерк означает, что файл есть только в архиве.

### 1.2 Связь с требованиями

Соответствие требований TBF-ТЗ и кода показано в таблице 2.

Таблица 2 — Реализация требований в коде

<!-- widths: 18 46 36 -->

| Требование | Действие `AppContext` | Экран |
| --- | --- | --- |
| Ф-01, Ф-02 | `register`, `login`, `logout` | `AuthPage` |
| Ф-03 | `updateProfile` | `ProfilePage` |
| Ф-04 | `createTrip`, `validateTripInput` | `TripFormPage` |
| Ф-05 | `updateTrip` | `TripFormPage` |
| Ф-06 | `changeTripStatus` | `MyTripsPage` |
| Ф-07 | Фильтрация в экране | `TripsPage` |
| Ф-08, Ф-09 | `createResponse` | `TripDetailsPage` |
| Ф-10 | `changeResponseStatus` | `TripResponsesPage` |
| Ф-11 | `sendMessage` | `ChatPage` |
| Ф-12 | `markNotificationRead` | `NotificationsPage` |

### 1.3 Правила документирования кода

Комментарии написаны по единым правилам:

- каждый файл начинается с описания назначения и границ модуля;
- комментарий TSDoc объясняет правило и ошибки, а не пересказывает код;
- идентификаторы пишутся на английском языке, пояснения — на русском;
- ограничения прототипа указаны рядом с кодом, на который они влияют.

По сравнению с версией 0.1.0 добавлены комментарии и исправлены два дефекта: регистрация отклоняет пустой email, а статус своего отклика на странице поездки показан по-русски. Маршрутизатор учитывает вложенный адрес GitHub Pages. В версии 0.1.2 из уведомления можно перейти в чат.

### 1.4 Установка, запуск и проверка

Прототип опубликован по адресу <https://xsini.github.io/travel-buddy-finder/>. Исходный код размещён в репозитории <https://github.com/xsini/travel-buddy-finder>.

Для локального запуска нужен Node.js версии 18 или новее. Команды выполняются в папке проекта:

```bash
npm install
npm run dev
```

Vite выводит адрес приложения, обычно `http://localhost:5173`. Если порт занят, используется следующий.

Сборка с проверкой типов выполняется командой `npm run build`. Проверки TBF-ПМИ на собранном приложении повторяет сценарий `tests/scenarios.mjs`.

## 2 Текст программы

Листинги 1–8 содержат полный текст выбранных файлов.

### 2.1 Модель данных

<!-- code: src/types/index.ts -->

### 2.2 Хранилище

<!-- code: src/services/storage.ts -->

### 2.3 Хеширование и идентификаторы

<!-- code: src/utils/security.ts -->

### 2.4 Состояние и правила

<!-- code: src/context/AppContext.tsx -->

### 2.5 Маршруты

<!-- code: src/App.tsx -->

### 2.6 Защита разделов

<!-- code: src/components/ProtectedRoute.tsx -->

### 2.7 Каталог поездок

<!-- code: src/pages/TripsPage.tsx -->

### 2.8 Чат

<!-- code: src/pages/ChatPage.tsx -->
