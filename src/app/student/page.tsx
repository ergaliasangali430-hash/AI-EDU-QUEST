"use client";
import Link from "next/link";
import { ArrowRight, Bot, Play } from "lucide-react";
import { useStudent } from "@/components/student-data";
import { useApp } from "@/components/providers";
import { Empty, Progress, Spinner, Stat } from "@/components/ui";
import { QuestCard } from "@/components/quest-card";
import { questsForGrade } from "@/content/quests";
import { ACHIEVEMENTS, isLevelUnlocked, questStatus, taskSetAsQuest } from "@/lib/game";

export default function StudentDashboard() {
  const { me, xp, rank, level, streak, progress, submissions, achievements, ready, taskSets, classroom } = useStudent();
  const { tr, lang } = useApp();
  if (!ready) return <Spinner />;
  if (!me.grade)
    return (
      <Empty emoji="🎒" title={tr("Сыныбыңды таңда", "Выбери свой класс")} text={tr("Сыныбыңды таңдасаң, саған сәйкес тақырыптар мен Quest-тер ашылады.", "Выбери класс — и откроются подходящие темы и квесты.")}>
        <Link href="/student/grade" className="btn-primary">{tr("Сынып таңдау", "Выбрать класс")}</Link>
      </Empty>
    );

  const hidden = new Set(classroom?.hiddenQuests ?? []);
  const quests = questsForGrade(me.grade).filter((q) => !hidden.has(q.id));
  const completedQuests = quests.filter((q) => questStatus(q, progress).completed).length;
  const totalLevels = quests.reduce((s, q) => s + q.levels.length, 0);
  const doneLevels = quests.reduce((s, q) => s + questStatus(q, progress).done, 0);

  // next level to continue
  let next: { questId: string; levelId: string; title: string; questTitle: string; emoji: string } | null = null;
  for (const q of [...quests].sort((a, b) => questStatus(b, progress).done - questStatus(a, progress).done)) {
    const idx = q.levels.findIndex((l, i) => isLevelUnlocked(q, i, progress) && !progress.some((p) => p.questId === q.id && p.levelId === l.id && p.completed));
    if (idx >= 0) {
      next = { questId: q.id, levelId: q.levels[idx].id, title: q.levels[idx].title[lang], questTitle: q.title[lang], emoji: q.emoji };
      break;
    }
  }
  const recent = [...submissions].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  const newTasks = taskSets.filter((t) => !progress.some((p) => p.questId === `t:${t.id}` && p.completed));

  return (
    <div className="space-y-6">
      {/* hero */}
      <section className="relative overflow-hidden rounded-[2rem] bg-night p-6 text-white sm:p-8">
        <div className="bg-grid absolute inset-0 opacity-30" />
        <div className="absolute -right-10 -top-10 size-64 rounded-full bg-brand/50 blur-3xl" />
        <div className="relative grid items-center gap-6 md:grid-cols-[1fr_auto]">
          <div>
            <p className="font-bold text-white/60">{tr("Сәлем", "Привет")}, {me.firstName}! 👋</p>
            <h1 className="mt-1 text-3xl font-black sm:text-4xl">
              {rank.emoji} {rank.id} <span className="text-white/40">·</span> <span className="text-xp">Lvl {level.level}</span>
            </h1>
            <div className="mt-5 max-w-md">
              <div className="mb-1.5 flex justify-between text-sm font-extrabold text-white/70">
                <span>⚡ {xp} XP</span>
                <span>{rank.next ? `${rank.next.emoji} ${rank.next.id}: ${rank.next.min} XP` : "MAX"}</span>
              </div>
              <Progress value={rank.pct} track="bg-white/10" height="h-4" />
            </div>
          </div>
          {next ? (
            <Link href={`/student/play/${encodeURIComponent(next.questId)}/${next.levelId}`} className="group rounded-3xl bg-white/10 p-5 ring-1 ring-white/15 backdrop-blur transition hover:bg-white/15">
              <div className="text-xs font-black uppercase tracking-wider text-white/50">{tr("Жалғастыру", "Продолжить")}</div>
              <div className="mt-2 flex items-center gap-3">
                <span className="text-3xl">{next.emoji}</span>
                <div>
                  <div className="font-black">{next.title}</div>
                  <div className="text-sm font-semibold text-white/60">{next.questTitle}</div>
                </div>
              </div>
              <span className="btn-xp btn-sm mt-4 w-full">
                <Play size={16} /> {tr("Ойнау", "Играть")}
              </span>
            </Link>
          ) : (
            <div className="rounded-3xl bg-white/10 p-5 text-center font-black">🏆 {tr("Барлық деңгей аяқталды!", "Все уровни пройдены!")}</div>
          )}
        </div>
      </section>

      {/* stats */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon="⚡" label="XP" value={xp} accent="bg-xp/20" />
        <Stat icon="🎯" label={tr("Аяқталған Quest", "Пройдено квестов")} value={`${completedQuests}/${quests.length}`} accent="bg-ok/15" />
        <Stat icon="📈" label={tr("Ағымдағы прогресс", "Текущий прогресс")} value={`${totalLevels ? Math.round((doneLevels / totalLevels) * 100) : 0}%`} sub={`${doneLevels}/${totalLevels} ${tr("деңгей", "ур.")}`} />
        <Stat icon="🔥" label="Streak" value={`${streak} ${tr("күн", "дн.")}`} accent="bg-orange-100" />
      </section>

      {newTasks.length > 0 && (
        <section className="card flex flex-wrap items-center gap-4 border-2 border-fuchsia-300 bg-fuchsia-50 p-5">
          <span className="text-3xl">📝</span>
          <div className="flex-1">
            <div className="font-black">{tr("Мұғалімнен жаңа тапсырма!", "Новое задание от учителя!")}</div>
            <div className="text-sm font-semibold text-ink/60">{newTasks.map((t) => t.title).join(", ")}</div>
          </div>
          <Link href={`/student/quest/${encodeURIComponent(taskSetAsQuest(newTasks[0]).id)}`} className="btn-primary btn-sm">
            {tr("Орындау", "Выполнить")} <ArrowRight size={16} />
          </Link>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-black">🎮 {tr("Менің Quest-терім", "Мои квесты")}</h2>
            <Link href="/student/quests" className="text-sm font-extrabold text-brand hover:underline">{tr("Барлығы", "Все")} →</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {quests.slice(0, 4).map((q) => (
              <QuestCard key={q.id} quest={q} progress={progress} />
            ))}
          </div>
        </section>
        <div className="space-y-6">
          <section className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-black">🏆 {tr("Жетістіктер", "Достижения")}</h2>
              <Link href="/student/achievements" className="text-sm font-extrabold text-brand hover:underline">{achievements.size}/{ACHIEVEMENTS.length}</Link>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {ACHIEVEMENTS.map((a) => (
                <div key={a.id} title={`${a.title} — ${a.desc[lang]}`} className={`grid aspect-square place-items-center rounded-2xl text-2xl ${achievements.has(a.id) ? "bg-xp/20" : "bg-ink/5 opacity-40 grayscale"}`}>
                  {a.emoji}
                </div>
              ))}
            </div>
          </section>
          <section className="card p-5">
            <h2 className="mb-3 font-black">🕑 {tr("Соңғы тапсырмалар", "Последние задания")}</h2>
            {recent.length === 0 ? (
              <p className="text-sm font-semibold text-ink/50">{tr("Әзірге тапсырма жоқ. Бірінші Quest-ті баста!", "Пока нет заданий. Начни первый квест!")}</p>
            ) : (
              <ul className="space-y-2">
                {recent.map((s, i) => (
                  <li key={i} className="flex items-center gap-3 text-sm">
                    <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-black text-white ${s.correct ? "bg-ok" : "bg-bad"}`}>{s.correct ? "✓" : "✗"}</span>
                    <span className="line-clamp-1 flex-1 font-semibold">{s.questionText}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <Link href="/student/assistant" className="card flex items-center gap-4 bg-gradient-to-br from-brand to-fuchsia-500 p-5 text-white transition hover:-translate-y-0.5">
            <Bot size={36} />
            <div>
              <div className="font-black">AI Edu Assistant</div>
              <div className="text-sm font-semibold text-white/80">{tr("Түсінбеген тақырыбыңды сұра", "Спроси, что непонятно")}</div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
