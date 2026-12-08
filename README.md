<div align="center">
  <img src="public/brand.svg" alt="AI EDU QUEST логотипі" width="144" />
  <h1>AI EDU QUEST</h1>
  <p><strong>Білімді ойын арқылы меңгер. Жасанды интеллектпен дамы.</strong></p>
  <p>AI · EDUCATION · GAMIFICATION · ANALYTICS</p>
  <img src="https://img.shields.io/badge/EdTech-AI%20Quest-7C3AED?style=for-the-badge" alt="EdTech" />
  <img src="https://img.shields.io/badge/Scope-MVP-6366F1?style=for-the-badge" alt="MVP scope" />
  <img src="https://img.shields.io/badge/Language-KK%20%7C%20RU-0891B2?style=for-the-badge" alt="Languages" />
  <br />
  <img src="https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/Gemini_API-8E75B2?style=flat-square&logo=googlegemini&logoColor=white" alt="Gemini API" />
  <img src="https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel" />
  <p><a href="#about">Жоба туралы</a> · <a href="#features">Мүмкіндіктер</a> · <a href="#stack">Технологиялар</a> · <a href="#architecture">Архитектура</a> · <a href="#mvp">MVP</a> · <a href="#setup">Іске қосу</a></p>
</div>

---

<a id="about"></a>
## 🌌 Жоба туралы

**AI EDU QUEST** — жасанды интеллект, геймификация және педагогикалық технологияларды біріктіретін информатиканы оқытуға арналған веб-платформа. Жоба 5–11 сынып оқушылары мен информатика мұғалімдеріне бағытталған. Негізгі тіл — қазақ тілі, қосымша тіл — орыс тілі.

> AI + БІЛІМ + ОЙЫН + ПЕДАГОГИКА = AI EDU QUEST

### 🎯 Мақсаты

Информатиканы оқытуды қызықты, интерактивті және жекелендірілген форматқа көшіру. Оқушылардың оқу мотивациясын арттыру, мұғалімдердің тапсырма дайындауын жеңілдету және оқу нәтижелерін деректер арқылы бақылау.

| Мәселе | Ұсынылатын шешім |
| --- | --- |
| Дәстүрлі тапсырмаларға қызығушылықтың төмендеуі | Quest, Level, XP және жетістіктер |
| Тақырыпты түсінудегі қиындықтар | AI Edu Assistant және қадамдық бағыт |
| Тапсырма дайындауға кететін уақыт | AI Task Generator |
| Әлсіз тақырыптарды анықтау қиындығы | Статистика және AI аналитика |

<a id="features"></a>
## ✨ Негізгі мүмкіндіктер

| 🎮 GAME | 🤖 AI | 📊 ANALYTICS |
| --- | --- | --- |
| Quest картасы, деңгейлер, XP, Badge, рейтинг | Жеке түсіндірме, Hint, тапсырма генерациясы | Жеке прогресс, сынып статистикасы, әлсіз тақырыптарды анықтау |

### 🎓 Оқушы кабинеті

- Сыныпқа сәйкес тақырыптар мен Quest таңдау.
- Интерактивті тапсырмаларды орындау, келесі деңгейді ашу.
- XP жинау, жетістіктер алу, рейтингке қатысу.
- AI ассистенттен көмек алу және жеке прогресті бақылау.

### 👨‍🏫 Мұғалім кабинеті

- Сынып құру, оқушыларды және Quest-терді басқару.
- AI көмегімен тапсырма генерациялау, өңдеу, қайта генерациялау, сақтау және жариялау.
- Оқушы нәтижелерін, белсенділігін, қателерін және орындау уақытын талдау.
- AI ұсыныстарын алу; қажет болғанда рейтингті өшіру.

### 📚 Оқу контенті

| Сынып | Тақырыптардың мысалдары |
| --- | --- |
| 5 | Ақпарат, компьютер құрылғылары, қауіпсіздік, файлдар мен бумалар, интернет |
| 6 | Компьютер құрылымы, операциялық жүйе, файлдық жүйе, интернет, қауіпсіздік, алгоритмдер, логика |
| 7 | Ақпараттық процестер, алгоритмдер, блок-схема, Python, айнымалылар, шарттар, циклдер |
| 8–9 | Python, интернет технологиялары, киберқауіпсіздік, деректер, бағдарламалау, AI негіздері |
| 10–11 | Python, алгоритмдер, деректер құрылымы, ақпараттық қауіпсіздік, AI, машиналық оқыту негіздері |

Тақырыптар ҚР информатика пәнінің оқу бағдарламасына сәйкестендіріліп толықтырылады.

## 🕹️ Quest және XP жүйесі

```mermaid
flowchart LR
 A[Variables] --> B[Input / Output] --> C[If / Else] --> D[Loops] --> E[Boss Level]
 classDef quest fill:#4338ca,color:#fff,stroke:#818cf8
 classDef boss fill:#7c3aed,color:#fff,stroke:#c4b5fd
 class A,B,C,D quest
 class E boss
```

Әр деңгей аяқталғаннан кейін келесі деңгей ашылады.

| Тапсырма | XP |
| --- | ---: |
| Жеңіл | +10 |
| Орташа | +15 |
| Күрделі | +20 |
| Boss Level | +50 |

**Beginner → Explorer → Programmer → Expert → AI Master**

Жетістіктер: 🏆 Quest Master · 🐍 Python Beginner · 🔐 Cyber Defender · 🧠 Logic Master · 🔥 7 Day Streak.

### Тапсырмалардың 8 түрі

Тест · Сәйкестендіру · Drag & Drop · Кодты толықтыру · Код нәтижесін анықтау · Қатені табу · Логикалық тапсырма · Mini Game.

## 🤖 Жасанды интеллект

### AI Edu Assistant

Gemini API негізіндегі көмекші тақырыпты және Python кодын түсіндіруге, қатенің себебін анықтауға, Hint және қосымша тапсырма ұсынуға арналған.

**Педагогикалық қағида:** дайын жауапты бірден бермеу.

`Түсіндірме → Hint → Мысал → Қосымша бағыт`

### AI Task Generator

Мұғалім сыныпты, тақырыпты, бөлімді, қиындықты, тапсырма түрін, санын және тілін таңдайды.

```mermaid
flowchart TD
 A[Параметрлер] --> B[Gemini API] --> C[Тапсырмалар] --> D[Мұғалім тексереді]
 D --> E[Сақтау] --> F[Оқушыларға жариялау]
 D --> G[Өңдеу немесе қайта генерациялау] --> D
```

### AI Analytics

Оқушылардың нәтижелерін талдау, қиындық туғызатын тақырыптарды анықтау және мұғалімге қосымша практикалық тапсырмалар бойынша ұсыныс беру.

<a id="stack"></a>
## 🛠️ Технологиялық стек

| Қабат | Технология |
| --- | --- |
| Frontend | Next.js |
| Бағдарламалау тілі | TypeScript |
| UI | Tailwind CSS |
| Backend | Supabase |
| Database | PostgreSQL / Supabase |
| Authentication | Supabase Auth (Email + пароль, Google) |
| AI | Gemini API |
| Deployment | Vercel |

<a id="architecture"></a>
## 🏗️ Жүйе архитектурасы

Техникалық тапсырма негізіндегі концептуалдық схема:

```mermaid
flowchart TD
 S[Оқушы] --> W[Next.js веб-платформасы]
 T[Мұғалім] --> W
 W --> A[Supabase Auth]
 W --> Q[Quest және XP]
 W --> M[Сынып және статистика]
 W --> I[AI функциялары]
 Q --> DB[(Supabase / PostgreSQL)]
 M --> DB
 I --> G[Gemini API]
 classDef main fill:#4338ca,color:#fff,stroke:#818cf8
 class W,I main
```

<details>
<summary><strong>Деректер базасының жоспарланған 14 кестесі</strong></summary>

| Санат | Кестелер |
| --- | --- |
| Пайдаланушылар | `users`, `students`, `teachers`, `classes` |
| Оқу контенті | `topics`, `quests`, `levels`, `questions`, `answers` |
| Нәтижелер | `submissions`, `student_progress` |
| Жетістіктер | `achievements`, `student_achievements` |
| AI | `ai_generations` |

</details>

## 🎨 UI / UX

Modern EdTech + Game UI: мобильді құрылғыларға бейімделген интерфейс, Quest Map, Progress Bar, Avatar, анимациялар және мұғалімге арналған аналитикалық Dashboard.

<details>
<summary><strong>MVP үшін жоспарланған 15 экран</strong></summary>

Landing Page · Login · Registration · Role Selection · Student Dashboard · Teacher Dashboard · Class / Grade Selection · Quest Map · Level / Task Page · AI Assistant · AI Task Generator · Statistics · Profile · Achievements · Leaderboard.

</details>

<a id="mvp"></a>
## 🚀 MVP және даму бағыты

Төмендегі тармақтар — техникалық тапсырмадағы жоспар, орындалған жұмыстар туралы есеп емес.

| Демонстрациялық MVP | Толық платформа бағыты |
| --- | --- |
| 5, 6, 7-сыныптарға 3 тақырыптан | 5–11 сыныптардың оқу контентін толықтыру |
| Толық Python Quest | Басқа тақырыптар бойынша Quest-тер |
| Тіркелу, екі рөлдің кабинеті, Quest, тапсырмалар, XP | Оқу контентін кеңейту |
| AI ассистент, AI генератор, статистика | Жекелендірілген оқыту мен аналитика |
| Supabase және Gemini API интеграциясы | Толық оқу платформасы |

### 🎬 Демо сценарийлері

**Оқушы:** тіркелу → 7-сынып → Python → Quest → тапсырма → XP → AI көмекші.

**Мұғалім:** тіркелу → 7А сыныбы → AI Task Generator → 10 тапсырма → тексеру → жариялау → статистика.

<a id="setup"></a>
## ⚙️ Іске қосу

Төмендегі командалар — Next.js жобасына арналған үлгі. Нақты репозиторий, тәуелділіктер, скрипттер және конфигурация берілмегендіктен, іске қосу тексерілген жоқ.

1. Репозиторийді компьютерге жүктеп, жоба бумасын ашыңыз.
2. Node.js және npm орнатылғанын тексеріңіз.
3. Егер репозиторийде npm конфигурациясы және `dev` скрипті болса:

```bash
npm install
npm run dev
```

4. Supabase жобасын, деректер базасын, авторизацияны және Gemini API интеграциясын нақты кодтағы конфигурацияға сәйкес баптаңыз. Құпия API кілттерін GitHub-қа жарияламаңыз.
5. Терминалда көрсетілген жергілікті мекенжайды браузерде ашыңыз. Vercel — ТЗ бойынша жоспарланған жариялау платформасы.

## 📂 README файлдарының құрылымы

```text
AI-EDU-QUEST/
├── README.md
└── public/
    └── brand.svg
```

Бұл тек құжаттама жинағының құрылымы; қолданбаның нақты бастапқы код құрылымы берілмеген.

## 👥 Команда

AI EDU QUEST — студенттік EdTech стартап жобасы. Команда мүшелерінің аты-жөні мен рөлдері нақтыланғаннан кейін қосылады.

## 📈 Күтілетін нәтиже

Информатикаға қызығушылықты арттыру, жеке прогресті бақылау, мұғалімнің тапсырма дайындауын жеңілдету, білімді бағалау мен бақылауды цифрландыру.

---

<div align="center">
  <strong>AI EDU QUEST</strong><br />
  Learn · Play · Explore · Grow<br />
  Қазақстан 🇰🇿 | EdTech & Artificial Intelligence
</div>
