"use client";
import Link from "next/link";
import { useMemo } from "react";
import { ClassPicker, useSelectedClass, useTeacher } from "@/components/teacher-data";
import { useApp } from "@/components/providers";
import { Empty, PageTitle, Progress, Spinner, Stat, formatDuration } from "@/components/ui";
import { ActivityChart, PercentBars, TrendLine } from "@/components/charts";
import { AiInsight } from "@/components/ai-insight";
import { analyzeClass } from "@/lib/analytics";

export default function Stats() {
  const { classes, data, taskSets, ready } = useTeacher();
  const { tr, lang } = useApp();
  const { cls, select } = useSelectedClass();
  const a = useMemo(() => (cls ? analyzeClass(cls, data[cls.id] ?? { students: [], progress: [], submissions: [] }, taskSets, lang) : null), [cls, data, taskSets, lang]);
  if (!ready) return <Spinner />;
  if (!cls || !a)
    return (
      <Empty emoji="📈" title={tr("Статистика үшін сынып керек", "Для статистики нужен класс")}>
        <Link href="/teacher/classes" className="btn-primary">{tr("Сынып құру", "Создать класс")}</Link>
      </Empty>
    );
  const topics = a.byTopic.filter((t) => t.answers > 0);

  return (
    <div className="space-y-6">
      <PageTitle emoji="📈" title={tr("Статистика және аналитика", "Статистика и аналитика")} sub={cls.name}>
        <ClassPicker value={cls.id} onChange={select} />
      </PageTitle>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon="📊" label={tr("Сыныптың орташа нәтижесі", "Средний результат класса")} value={`${a.average}%`} />
        <Stat icon="🟢" label={tr("Белсенді оқушылар", "Активные ученики")} value={`${a.active}/${a.total}`} accent="bg-ok/15" />
        <Stat icon="⏱" label={tr("Орташа орындау уақыты", "Среднее время ответа")} value={formatDuration(a.avgTime, tr)} accent="bg-sky-100" />
        <Stat icon="🗺️" label={tr("Аяқталған деңгейлер", "Пройдено уровней")} value={a.levelsDone} accent="bg-xp/20" />
      </div>

      {a.answered === 0 ? (
        <Empty emoji="📭" title={tr("Әзірге жауаптар жоқ", "Пока нет ответов")} />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="card p-5">
              <h2 className="mb-4 font-black">{tr("Тақырып бойынша нәтиже", "Результат по темам")}</h2>
              <PercentBars data={topics.map((t) => ({ name: t.name, value: t.value }))} />
            </section>
            <section className="card p-5">
              <h2 className="mb-4 font-black">{tr("Күнделікті орташа нәтиже", "Средний результат по дням")}</h2>
              <TrendLine data={a.activity.map((d) => ({ day: d.day, value: d.pct }))} />
            </section>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="card p-5">
              <h2 className="mb-4 font-black">❗ {tr("Ең көп қате жіберілген сұрақтар", "Вопросы с наибольшим числом ошибок")}</h2>
              <ul className="space-y-3">
                {a.hardest.map((h) => (
                  <li key={h.id}>
                    <div className="mb-1 flex justify-between gap-3 text-sm">
                      <span className="line-clamp-2 font-bold">{h.text}</span>
                      <span className="whitespace-nowrap font-black text-bad">{h.pct}% ✓</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Progress value={h.pct} height="h-2" color="bg-bad" />
                      <span className="whitespace-nowrap text-xs font-bold text-ink/40">
                        {h.n} {tr("жауап", "отв.")} · {formatDuration(h.avgTime, tr)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
            <section className="card p-5">
              <h2 className="mb-4 font-black">{tr("Оқушының белсенділігі (14 күн)", "Активность учеников (14 дней)")}</h2>
              <ActivityChart data={a.activity} label={tr("жауап", "ответов")} />
            </section>
          </div>

          <section className="card overflow-x-auto">
            <h2 className="px-5 pt-5 font-black">{tr("Тақырыптар кестесі", "Таблица по темам")}</h2>
            <table className="mt-3 w-full min-w-[560px] text-left text-sm">
              <thead className="bg-paper text-ink/50">
                <tr>
                  <th className="px-5 py-2.5 font-black">{tr("Тақырып", "Тема")}</th>
                  <th className="px-5 py-2.5 font-black">{tr("Нәтиже", "Результат")}</th>
                  <th className="px-5 py-2.5 font-black">{tr("Орындау уақыты", "Время")}</th>
                  <th className="px-5 py-2.5 font-black">{tr("Quest аяқтау", "Прохождение")}</th>
                  <th className="px-5 py-2.5 font-black">{tr("Жауаптар", "Ответы")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {a.byTopic.map((t) => (
                  <tr key={t.id}>
                    <td className="px-5 py-2.5 font-bold">{t.name}</td>
                    <td className="px-5 py-2.5 font-black">{t.answers ? `${t.value}%` : "—"}</td>
                    <td className="px-5 py-2.5">{t.answers ? formatDuration(t.avgTime, tr) : "—"}</td>
                    <td className="px-5 py-2.5">{t.completion}%</td>
                    <td className="px-5 py-2.5">{t.answers}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="card p-5">
            <h2 className="mb-4 font-black">{tr("Оқушылардың жеке прогресі", "Индивидуальный прогресс учеников")}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {a.rows.map((r) => (
                <Link key={r.id} href={`/teacher/student/${r.id}`} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-paper">
                  <span className="text-2xl">{r.avatar}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between text-sm font-extrabold">
                      <span className="truncate">{r.name}</span>
                      <span className="text-ink/50">{r.result}%</span>
                    </div>
                    <Progress value={a.quests.length ? (r.levelsDone / a.quests.reduce((s, q) => s + q.levels.length, 0)) * 100 : 0} height="h-2" color="bg-brand" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
      <AiInsight cls={cls} a={a} />
    </div>
  );
}
