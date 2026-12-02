                                                                     # AI Edu Quest

**Жасанды интеллект көмегімен информатиканы ойын арқылы оқыту платформасы** — веб-платформа для 5–11 классов и учителей информатики, сделанная по техническому заданию «AI EDU QUEST.docx».

Стек (ТЗ §23): **Next.js 16 · TypeScript · Tailwind CSS 4 · Supabase (Auth + PostgreSQL) · Gemini API · Vercel**.
Язык интерфейса: казахский (основной) и русский (переключатель ҚАЗ / РУС).

## Быстрый старт

```powershell
cd ai-edu-quest
npm install
npm run dev
```

Откройте http://localhost:3000.

Без ключей платформа работает в **демо-режиме**: данные хранятся в localStorage браузера, AI отвечает встроенным демо-движком. Демо-аккаунты (пароль `demo123`):

| Роль | Email |
|---|---|
| Ученик (7 «А») | `student@demo.kz` |
| Учитель | `teacher@demo.kz` |

Код демо-класса для регистрации ученика: `7A2026` (или `6B2026`).

## Подключение Supabase и Gemini

1. Скопируйте `.env.example` → `.env.local` и заполните:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   GEMINI_API_KEY=...
   GEMINI_MODEL=gemini-flash-latest
   ```
2. В Supabase → SQL Editor выполните [`supabase/schema.sql`](supabase/schema.sql) — создаёт таблицы из ТЗ §22 (`users, students, teachers, classes, topics, quests, levels, questions, answers, submissions, student_progress, achievements, student_achievements, ai_generations`), триггер создания профиля, RPC (`join_class`, `class_leaderboard`) и политики RLS.
3. Для входа через Google: Supabase → Authentication → Providers → Google, а в Redirect URLs добавьте `http://localhost:3000/auth/callback` и адрес продакшена.
4. Перезапустите `npm run dev`. Индикаторы в интерфейсе покажут «Supabase» и «Gemini API».

Ключ Gemini используется только на сервере (route handlers `src/app/api/ai/*`), в браузер не попадает.

## Деплой на Vercel

Импортируйте папку `ai-edu-quest` в Vercel, добавьте те же переменные окружения — сборка `next build` без дополнительных настроек.

## Что реализовано (соответствие ТЗ)

| ТЗ | Где |
|---|---|
| §4 Регистрация/вход, выбор роли, Google | `/register` (Role Selection → форма), `/login`, `/auth/complete` |
| §5–6 Классы 5–11 и темы | `/student/grade`, `/student/topics`, `src/content/quests.ts` |
| §7 Quest-система, Boss Level | `/student/quest/[id]` (Quest Map), уровни открываются по очереди |
| §8 8 типов заданий | `src/components/tasks.tsx`: тест, сопоставление, drag & drop, дополнить код, результат кода, найти ошибку, логика, mini game (двоичный код / сортировка) |
| §9 XP и ранги | +10 / +15 / +20, Boss +50; Beginner → Explorer → Programmer → Expert → AI Master |
| §10 Достижения | Quest Master, Python Beginner, Cyber Defender, Logic Master, 7 Day Streak и др. |
| §11, §21 Кабинет и профиль ученика | `/student/*` |
| §12 AI-ассистент (без готового ответа: Объяснение → Hint → Пример → Направление) | `/student/assistant`, панель помощи на странице задания |
| §13–14, §29 AI-генератор заданий (сохранить, изменить, перегенерировать, удалить, опубликовать) | `/teacher/generator`, `/teacher/tasks` |
| §15–18 Кабинет учителя, классы, статистика | `/teacher/*` |
| §19 AI-аналитика | карточка «AI аналитика» на дашборде, в классе и статистике |
| §20 Рейтинг (учитель может отключить) | `/student/leaderboard`, `/teacher/leaderboard` |
| §30 MVP-контент | 5 кл. — 3 темы, 6 кл. — 3 темы, 7 кл. — 3 темы + полный Python Quest (5 уровней) |

## Структура

```
src/
  app/            страницы (App Router) и API (/api/ai/assistant|generate|analytics|status)
  components/     UI, задания, AI-чат, графики, оболочки кабинетов
  content/        учебный контент (квесты, уровни, вопросы)
  lib/
    backend/      единый интерфейс данных: supabase.ts (прод) и local.ts (демо)
    ai/           Gemini, промпты, демо-AI
    game.ts       XP, ранги, достижения, streak
    analytics.ts  статистика класса
supabase/schema.sql
```

## Примечания

- Учебный контент MVP написан на казахском языке; генератор умеет создавать задания на казахском и русском.
- Демо-режим хранит пароли в localStorage — он предназначен только для показа. Для реальных пользователей подключите Supabase.
- Темы 8–11 классов из ТЗ показаны как «скоро»; Python Quest доступен 7–11 классам.
- Папка проекта лежит в OneDrive: синхронизация иногда блокирует файлы в `.next` (ошибка `EPERM ... rename`, пустая страница или HTTP 500). Помогает перезапуск `npm run dev`; надёжнее — приостановить синхронизацию OneDrive на время разработки или перенести проект в папку вне OneDrive (например, `C:\dev\ai-edu-quest`).
