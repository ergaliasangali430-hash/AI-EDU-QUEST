"use client";
import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight } from "lucide-react";
import { ClassPicker, useSelectedClass, useTeacher } from "@/components/teacher-data";
import { useApp } from "@/components/providers";
import { Empty, PageTitle, Spinner, Stat } from "@/components/ui";
import { ActivityChart, PercentBars } from "@/components/charts";
import { AiInsight } from "@/components/ai-insight";
import { analyzeClass } from "@/lib/analytics";
import { fullName } from "@/lib/game";

export default function TeacherDashboard() {
  const { me, classes, data, taskSets, ready } = useTeacher();
  const { tr, lang } = useApp();
  const { cls, select } = useSelectedClass();
  const all = useMemo(() => classes.map((c) => analyzeClass(c, data[c.id] ?? { students: [], progress: [], submissions: [] }, taskSets, lang)), [classes, data, taskSets, lang]);
  const a = cls ? all[classes.findIndex((c) => c.id === cls.id)] : null;

  if (!ready) return <Spinner />;
  const total = all.reduce((s, x) => s + x.total, 0);
  const active = all.reduce((s, x) => s + x.active, 0);
  const answered = all.reduce((s, x) => s + x.answered, 0);
  const avg = answered ? Math.round(all.reduce((s, x) => s + x.average * x.answered, 0) / answered) : 0;

  return (
    <div className="space-y-6">
      <PageTitle emoji="📊" title={`${tr("Сәлеметсіз бе", "Здравствуйте")}, ${me.firstName}!`} sub={`${fullName(me)} · ${me.school ?? ""}`}>
        {classes.length > 0 && <ClassPicker value={cls?.id ?? null} onChange={select} />}
      </PageTitle>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon="👥" label={tr("Барлық оқушылар", "Всего учеников")} value={total} />
        <Stat icon="🟢" label={tr("Белсенді оқушылар", "Активные ученики")} value={active} accent="bg-ok/15" sub={tr("соңғы 7 күн", "за 7 дней")} />
        <Stat icon="📊" label={tr("Орташа нәтиже", "Средний результат")} value={`${avg}%`} accent="bg-xp/20" />
        <Stat icon="📝" label={tr("Аяқталған тапсырмалар", "Выполнено заданий")} value={answered} accent="bg-sky-100" />
      </div>

      {!classes.length ? (
        <Empty emoji="🏫" title={tr("Әзірге сынып жоқ", "Пока нет классов")} text={tr("Алғашқы сыныбыңызды құрып, оқушыларға кодын беріңіз.", "Создайте первый класс и дайте ученикам код.")}>
          <Link href="/teacher/classes" className="btn-primary">{tr("Сынып құру", "Создать класс")}</Link>
        </Empty>
      ) : (
        cls &&
        a && (
          <>
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="card p-5">
                <h2 className="mb-4 font-black">
                  {tr("Белсенділік", "Активность")} · {cls.name} <span className="font-semibold text-ink/40">({tr("14 күн, жауаптар саны", "14 дней, кол-во ответов")})</span>
                </h2>
                <ActivityChart data={a.activity} label={tr("жауап", "ответов")} />
              </section>
              <section className="card p-5">
                <h2 className="mb-4 font-black">{tr("Тақырып бойынша нәтиже", "Результат по темам")}</h2>
                <PercentBars data={a.byTopic.filter((t) => t.answers > 0).map((t) => ({ name: t.name, value: t.value }))} />
              </section>
            </div>
            <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
              <AiInsight cls={cls} a={a} auto />
              <section className="card p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-black">🏅 TOP {cls.name}</h2>
                  <Link href={`/teacher/classes/${cls.id}`} className="text-sm font-extrabold text-brand hover:underline">{tr("Барлығы", "Все")} →</Link>
                </div>
                <ul className="space-y-2">
                  {a.rows.slice(0, 5).map((r, i) => (
                    <li key={r.id}>
                      <Link href={`/teacher/student/${r.id}`} className="flex items-center gap-3 rounded-2xl px-2 py-1.5 hover:bg-paper">
                        <span className="w-6 text-center font-black text-ink/40">{["🥇", "🥈", "🥉"][i] ?? i + 1}</span>
                        <span className="text-xl">{r.avatar}</span>
                        <span className="flex-1 truncate font-bold">{r.name}</span>
                        <span className="font-black text-xp-dark">{r.xp} XP</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </>
        )
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ["/teacher/generator", "🤖", tr("AI арқылы тапсырма жасау", "Создать задания через AI"), tr("Сынып, тақырып, қиындық → 10 тапсырма", "Класс, тема, сложность → 10 заданий")],
          ["/teacher/classes", "👥", tr("Сыныптарды басқару", "Управление классами"), tr("Оқушылар, кодтар, прогресс", "Ученики, коды, прогресс")],
          ["/teacher/stats", "📈", tr("Толық статистика", "Полная статистика"), tr("Қиын сұрақтар, уақыт, белсенділік", "Сложные вопросы, время, активность")],
        ].map(([href, e, t, d]) => (
          <Link key={href} href={href} className="card group flex items-center gap-4 p-5 transition hover:-translate-y-0.5">
            <span className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-2xl">{e}</span>
            <span className="flex-1">
              <span className="block font-black">{t}</span>
              <span className="block text-sm font-semibold text-ink/50">{d}</span>
            </span>
            <ArrowRight className="text-ink/30 transition group-hover:translate-x-1 group-hover:text-brand" />
          </Link>
        ))}
      </section>
    </div>
  );
}
