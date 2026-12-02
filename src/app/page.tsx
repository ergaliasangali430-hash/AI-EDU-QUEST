"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowRight, BarChart3, Bot, Gamepad2, GraduationCap, Sparkles, Users } from "lucide-react";
import { LangSwitch, Logo, ModeBadge, TYPE_LABEL } from "@/components/ui";
import { useApp } from "@/components/providers";
import { ACHIEVEMENTS, RANKS } from "@/lib/game";
import { QUESTS } from "@/content/quests";

export default function Landing() {
  const { tr, lang, profile } = useApp();
  const router = useRouter();
  useEffect(() => {
    router.prefetch("/login");
  }, [router]);
  const home = profile?.role === "teacher" ? "/teacher" : profile?.role === "student" ? "/student" : null;
  const py = QUESTS.find((q) => q.id === "python")!;

  return (
    <div className="overflow-x-hidden">
      {/* ---------------- header ---------------- */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-night/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Logo light />
          <nav className="hidden items-center gap-6 text-sm font-bold text-white/70 md:flex">
            <a href="#quest" className="hover:text-white">Quest</a>
            <a href="#ai" className="hover:text-white">AI</a>
            <a href="#teacher" className="hover:text-white">{tr("Мұғалімге", "Учителю")}</a>
            <a href="#demo" className="hover:text-white">{tr("Демо", "Демо")}</a>
          </nav>
          <div className="flex items-center gap-2">
            <LangSwitch dark />
            {home ? (
              <Link href={home} className="btn-xp btn-sm">
                {tr("Кабинет", "Кабинет")} <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn-sm hidden rounded-xl px-3 py-2 font-extrabold text-white hover:bg-white/10 sm:inline-flex">
                  {tr("Кіру", "Войти")}
                </Link>
                <Link href="/register" className="btn-xp btn-sm">
                  {tr("Тіркелу", "Регистрация")}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ---------------- hero ---------------- */}
      <section className="relative bg-night text-white">
        <div className="bg-grid absolute inset-0 opacity-40" />
        <div className="absolute -left-32 top-10 size-96 rounded-full bg-brand/40 blur-3xl" />
        <div className="absolute -right-20 bottom-0 size-80 rounded-full bg-fuchsia-500/30 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-24 pt-14 lg:grid-cols-[1.1fr_1fr] lg:pt-20">
          <div className="animate-rise">
            <span className="chip bg-white/10 text-white/80">
              <Sparkles size={14} className="text-xp" /> {tr("5–11 сынып · Информатика · Gemini AI", "5–11 класс · Информатика · Gemini AI")}
            </span>
            <h1 className="mt-5 text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl">
              {tr("Информатиканы", "Изучай информатику")} <span className="text-gradient">{tr("ойын арқылы", "через игру")}</span> {tr("меңгер!", "!")}
            </h1>
            <p className="mt-5 max-w-xl text-lg font-semibold text-white/70">
              {tr(
                "AI Edu Quest — Quest, деңгейлер, XP, жетістіктер мен рейтинг арқылы оқыту платформасы. AI ассистент тақырыпты түсіндіреді, ал мұғалім тапсырмаларды AI көмегімен бірнеше секундта жасайды.",
                "AI Edu Quest — платформа обучения через квесты, уровни, XP, достижения и рейтинг. AI-ассистент объясняет тему, а учитель создаёт задания с помощью AI за секунды.",
              )}
            </p>
            {/* ТЗ §4: role buttons on entry */}
            <div className="mt-8 grid max-w-xl gap-3 sm:grid-cols-2">
              <Link href="/login?role=student" className="btn-xp text-base">
                <Gamepad2 size={20} /> {tr("Оқушы ретінде кіру", "Войти как ученик")}
              </Link>
              <Link href="/login?role=teacher" className="btn-primary text-base">
                <GraduationCap size={20} /> {tr("Мұғалім ретінде кіру", "Войти как учитель")}
              </Link>
            </div>
            <p className="mt-4 text-sm font-semibold text-white/50">
              {tr("Аккаунтың жоқ па?", "Нет аккаунта?")}{" "}
              <Link href="/register" className="font-extrabold text-xp underline-offset-4 hover:underline">
                {tr("Тіркелу", "Зарегистрироваться")}
              </Link>
            </p>
            <div className="mt-6">
              <ModeBadge />
            </div>
          </div>

          {/* hero visual: mini quest card */}
          <div className="relative animate-rise [animation-delay:150ms]">
            <div className="rounded-[2rem] border border-white/10 bg-white/5 p-5 shadow-2xl backdrop-blur">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="grid size-12 place-items-center rounded-2xl bg-white/10 text-2xl">🦊</div>
                  <div>
                    <div className="font-black">Айдана</div>
                    <div className="text-xs font-bold text-white/50">Programmer · Lvl 9</div>
                  </div>
                </div>
                <div className="chip bg-xp text-ink">⚡ 850 XP</div>
              </div>
              <div className="mt-5 rounded-2xl bg-gradient-to-br from-yellow-400/90 to-emerald-500/90 p-4 text-ink">
                <div className="text-sm font-black opacity-70">🐍 Python Quest</div>
                <div className="mt-3 space-y-2">
                  {py.levels.map((l, i) => (
                    <div key={l.id} className="flex items-center gap-3 rounded-xl bg-white/60 px-3 py-2 text-sm font-extrabold">
                      <span className={`grid size-7 place-items-center rounded-full text-xs ${i < 3 ? "bg-ok text-white" : i === 3 ? "animate-glow bg-xp" : "bg-ink/15"}`}>{i < 3 ? "✓" : l.boss ? "🏆" : i + 1}</span>
                      <span className="truncate">{l.title[lang].split(" — ")[0]}</span>
                      {i === 3 && <span className="ml-auto text-xs text-ink/60">{tr("келесі", "далее")}</span>}
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-4 flex items-start gap-3 rounded-2xl bg-white/10 p-3 text-sm">
                <span className="text-xl">🤖</span>
                <p className="font-semibold text-white/80">{tr("💡 Hint: range(3) — 0, 1, 2 мәндерін береді. 3 кіре ме, ойлан!", "💡 Подсказка: range(3) даёт 0, 1, 2. Входит ли 3 — подумай!")}</p>
              </div>
            </div>
            <div className="absolute -right-3 -top-5 animate-float rounded-2xl bg-white px-3 py-2 text-sm font-black text-ink shadow-xl">🔥 7 Day Streak</div>
            <div className="absolute -bottom-5 -left-3 animate-float rounded-2xl bg-white px-3 py-2 text-sm font-black text-ink shadow-xl [animation-delay:1s]">🏆 +50 XP Boss!</div>
          </div>
        </div>
      </section>

      {/* ---------------- formula ---------------- */}
      <section className="mx-auto -mt-10 max-w-6xl px-4">
        <div className="card grid gap-4 p-6 sm:grid-cols-3">
          {[
            { i: <Gamepad2 />, t: "GAME", d: tr("Оқу процесін ойынға айналдырады: Quest, Level, XP, Badge.", "Превращает обучение в игру: квесты, уровни, XP, бейджи."), c: "bg-xp/20 text-xp-dark" },
            { i: <Bot />, t: "AI", d: tr("Тақырыпты түсіндіреді, hint береді, тапсырмаларды жекелендіреді.", "Объясняет темы, даёт подсказки, персонализирует задания."), c: "bg-brand-soft text-brand" },
            { i: <BarChart3 />, t: "ANALYTICS", d: tr("Мұғалімге әлсіз тақырыптар мен прогресті көрсетеді.", "Показывает учителю слабые темы и прогресс учеников."), c: "bg-ok/15 text-ok-dark" },
          ].map((f) => (
            <div key={f.t} className="flex gap-4">
              <div className={`grid size-12 shrink-0 place-items-center rounded-2xl ${f.c}`}>{f.i}</div>
              <div>
                <div className="font-black">{f.t}</div>
                <p className="text-sm font-semibold text-ink/60">{f.d}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-6 text-center text-lg font-black text-ink/70">
          AI + {tr("БІЛІМ", "ЗНАНИЯ")} + {tr("ОЙЫН", "ИГРА")} + {tr("ПЕДАГОГИКА", "ПЕДАГОГИКА")} = <span className="text-gradient">AI EDU QUEST</span>
        </p>
      </section>

      {/* ---------------- quests ---------------- */}
      <section id="quest" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20">
        <h2 className="text-center text-3xl font-black sm:text-4xl">{tr("Әр тақырып — жеке Quest", "Каждая тема — отдельный квест")}</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center font-semibold text-ink/60">
          {tr("Сыныбыңды таңда, деңгейлерді бірінен соң бірін аш және Boss-ты жең. Әр деңгейден кейін келесісі ашылады.", "Выбери класс, открывай уровни один за другим и побеждай Босса. После каждого уровня открывается следующий.")}
        </p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {QUESTS.map((q) => (
            <div key={q.id} className={`rounded-3xl bg-gradient-to-br ${q.color} p-4 text-white shadow-lg transition hover:-translate-y-1`}>
              <div className="text-3xl">{q.emoji}</div>
              <div className="mt-2 font-black leading-tight">{q.title[lang]}</div>
              <div className="mt-2 text-xs font-extrabold text-white/80">
                {q.grades.length > 1 ? `${q.grades[0]}–${q.grades.at(-1)}` : q.grades[0]} {tr("сынып", "класс")} · {q.levels.length} {tr("деңгей", "ур.")}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-16 grid gap-6 lg:grid-cols-2">
          <div className="card p-6">
            <h3 className="text-xl font-black">{tr("8 тапсырма түрі", "8 типов заданий")}</h3>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {Object.entries(TYPE_LABEL).map(([k, v]) => (
                <div key={k} className="flex items-center gap-2 rounded-2xl bg-paper px-3 py-2.5 text-sm font-extrabold">
                  <span className="text-lg">{v[2]}</span> {lang === "ru" ? v[1] : v[0]}
                </div>
              ))}
            </div>
          </div>
          <div className="card p-6">
            <h3 className="text-xl font-black">{tr("XP және деңгейлер", "XP и ранги")}</h3>
            <div className="mt-4 flex flex-wrap gap-2 text-sm font-extrabold">
              {[
                [tr("Жеңіл", "Лёгкое"), "+10"],
                [tr("Орташа", "Среднее"), "+15"],
                [tr("Күрделі", "Сложное"), "+20"],
                ["Boss Level", "+50"],
              ].map(([a, b]) => (
                <span key={a} className="rounded-xl bg-xp/15 px-3 py-1.5">
                  {a} <b className="text-xp-dark">{b} XP</b>
                </span>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-1.5 text-sm font-black">
              {RANKS.map((r, i) => (
                <span key={r.id} className="flex items-center gap-1.5">
                  <span className="rounded-xl bg-brand-soft px-2.5 py-1.5 text-brand">
                    {r.emoji} {r.id}
                  </span>
                  {i < RANKS.length - 1 && <ArrowRight size={14} className="text-ink/30" />}
                </span>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {ACHIEVEMENTS.slice(0, 6).map((a) => (
                <span key={a.id} title={a.desc[lang]} className="chip bg-paper px-3 py-1.5 text-sm">
                  {a.emoji} {a.title}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- AI ---------------- */}
      <section id="ai" className="scroll-mt-20 bg-white py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 lg:grid-cols-2">
          <div>
            <span className="chip bg-brand-soft text-brand">🤖 AI Edu Assistant</span>
            <h2 className="mt-4 text-3xl font-black sm:text-4xl">{tr("Жауапты айтпайды — ойлауға үйретеді", "Не говорит ответ — учит думать")}</h2>
            <p className="mt-4 font-semibold text-ink/60">
              {tr(
                "AI ассистент тақырыпты түсіндіреді, қатенің себебін талдайды, Python кодын жолма-жол түсіндіреді және қосымша тапсырма ұсынады. Бірақ дайын жауапты бірден көрсетпейді:",
                "AI-ассистент объясняет тему, разбирает причину ошибки, построчно объясняет код на Python и предлагает дополнительные задания. Но готовый ответ сразу не показывает:",
              )}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2 font-black">
              {[tr("Түсіндірме", "Объяснение"), "Hint", tr("Мысал", "Пример"), tr("Қосымша бағыт", "Доп. направление")].map((s, i, a) => (
                <span key={s} className="flex items-center gap-2">
                  <span className="rounded-2xl bg-night px-3 py-2 text-white">
                    {i + 1}. {s}
                  </span>
                  {i < a.length - 1 && <ArrowRight size={16} className="text-ink/30" />}
                </span>
              ))}
            </div>
          </div>
          <div className="card space-y-3 bg-paper p-5">
            <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand px-4 py-3 font-semibold text-white">{tr("Неге менің жауабым қате? Мен 0 1 2 3 деп жаздым 😕", "Почему мой ответ неверный? Я написал 0 1 2 3 😕")}</div>
            <div className="w-fit max-w-[90%] rounded-2xl rounded-bl-md bg-white px-4 py-3 font-semibold shadow">
              🤖{" "}
              {tr(
                "Жақсы талпыныс! range(n) функциясы 0-ден басталады, бірақ n санының өзі кірмейді. Енді range(3) қандай сандарды беретінін қайта санап көрші?",
                "Хорошая попытка! range(n) начинается с 0, но само n не включается. Пересчитай ещё раз, какие числа даёт range(3)?",
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- teacher ---------------- */}
      <section id="teacher" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="card order-2 p-6 lg:order-1">
            <div className="flex items-center gap-2 font-black">🤖 {tr("AI арқылы тапсырма жасау", "Создание заданий через AI")}</div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-sm font-bold">
              {[
                [tr("Сынып", "Класс"), "7"],
                [tr("Тақырып", "Тема"), "Python"],
                [tr("Бөлім", "Раздел"), "If / Else"],
                [tr("Қиындық", "Сложность"), tr("Орташа", "Средняя")],
                [tr("Саны", "Кол-во"), "10"],
                [tr("Түрі", "Тип"), tr("Тест", "Тест")],
              ].map(([a, b]) => (
                <div key={a} className="rounded-xl bg-paper px-3 py-2">
                  <div className="text-xs text-ink/45">{a}</div>
                  {b}
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-2xl bg-ok/10 p-3 text-sm font-bold text-ok-dark">✓ {tr("10 тапсырма генерацияланды → тексеру → жариялау", "10 заданий сгенерировано → проверка → публикация")}</div>
          </div>
          <div className="order-1 lg:order-2">
            <span className="chip bg-ok/15 text-ok-dark">
              <Users size={14} /> {tr("Мұғалім кабинеті", "Кабинет учителя")}
            </span>
            <h2 className="mt-4 text-3xl font-black sm:text-4xl">{tr("Тапсырманы AI жасайды, шешімді мұғалім қабылдайды", "Задания создаёт AI, решение принимает учитель")}</h2>
            <ul className="mt-5 space-y-2 font-semibold text-ink/70">
              {[
                tr("Сынып құру және оқушыларды код арқылы қосу", "Создание классов и подключение учеников по коду"),
                tr("AI генератор: сақтау, өзгерту, қайта генерациялау, өшіру, жариялау", "AI-генератор: сохранить, изменить, перегенерировать, удалить, опубликовать"),
                tr("Статистика: тақырып бойынша нәтиже, қиын сұрақтар, белсенділік", "Статистика: результаты по темам, сложные вопросы, активность"),
                tr("AI аналитика әлсіз тақырыптарды тауып, ұсыныс береді", "AI-аналитика находит слабые темы и даёт рекомендации"),
              ].map((x) => (
                <li key={x} className="flex gap-2">
                  <span className="text-ok">✓</span> {x}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------------- demo ---------------- */}
      <section id="demo" className="scroll-mt-20 bg-night py-20 text-white">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-3xl font-black sm:text-4xl">{tr("Демо сценарийлер", "Демо-сценарии")}</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {[
              {
                t: tr("1-сценарий — Оқушы", "Сценарий 1 — Ученик"),
                s: [tr("Тіркелу", "Регистрация"), tr("Оқушы", "Ученик"), tr("7-сынып", "7 класс"), "Python", "Quest", tr("Тапсырма", "Задание"), "+XP", tr("AI көмекші", "AI-помощник")],
                href: "/login?role=student&demo=1",
                b: tr("Оқушы демосын ашу", "Открыть демо ученика"),
                cls: "btn-xp",
              },
              {
                t: tr("2-сценарий — Мұғалім", "Сценарий 2 — Учитель"),
                s: [tr("Тіркелу", "Регистрация"), tr("Мұғалім", "Учитель"), "7 «А»", "AI Task Generator", tr("10 тапсырма", "10 заданий"), tr("Тексеру", "Проверка"), tr("Жариялау", "Публикация"), tr("Статистика", "Статистика")],
                href: "/login?role=teacher&demo=1",
                b: tr("Мұғалім демосын ашу", "Открыть демо учителя"),
                cls: "btn-primary",
              },
            ].map((d) => (
              <div key={d.t} className="rounded-3xl border border-white/10 bg-white/5 p-6">
                <h3 className="text-xl font-black">{d.t}</h3>
                <div className="mt-4 flex flex-wrap items-center gap-1.5 text-sm font-bold">
                  {d.s.map((x, i) => (
                    <span key={i} className="flex items-center gap-1.5">
                      <span className="rounded-lg bg-white/10 px-2 py-1">{x}</span>
                      {i < d.s.length - 1 && <span className="text-white/30">→</span>}
                    </span>
                  ))}
                </div>
                <Link href={d.href} className={`${d.cls} mt-6`}>
                  {d.b} <ArrowRight size={18} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="bg-night pb-10 text-center text-sm font-semibold text-white/40">
        <div className="mx-auto max-w-6xl border-t border-white/10 px-4 pt-8">
          © {new Date().getFullYear()} AI Edu Quest · Next.js · Supabase · Gemini API
        </div>
      </footer>
    </div>
  );
}
