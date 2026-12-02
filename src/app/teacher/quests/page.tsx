"use client";
import Link from "next/link";
import { useMemo } from "react";
import { ClassPicker, useSelectedClass, useTeacher } from "@/components/teacher-data";
import { useApp } from "@/components/providers";
import { Empty, PageTitle, Progress, Spinner } from "@/components/ui";
import { questsForGrade } from "@/content/quests";
import { analyzeClass } from "@/lib/analytics";
import { backend } from "@/lib/backend";

export default function QuestManage() {
  const { classes, data, taskSets, ready, reload } = useTeacher();
  const { tr, lang, toast } = useApp();
  const { cls, select } = useSelectedClass();
  const a = useMemo(() => (cls ? analyzeClass({ ...cls, hiddenQuests: [] }, data[cls.id] ?? { students: [], progress: [], submissions: [] }, taskSets, lang) : null), [cls, data, taskSets, lang]);
  if (!ready) return <Spinner />;
  if (!cls || !a) return <Empty emoji="🎮" title={tr("Алдымен сынып құрыңыз", "Сначала создайте класс")}><Link href="/teacher/classes" className="btn-primary">{tr("Сыныптар", "Классы")}</Link></Empty>;

  const quests = questsForGrade(cls.grade);
  async function toggle(id: string) {
    const hidden = cls!.hiddenQuests.includes(id) ? cls!.hiddenQuests.filter((x) => x !== id) : [...cls!.hiddenQuests, id];
    await backend().updateClass(cls!.id, { hiddenQuests: hidden });
    await reload();
    toast(tr("Сақталды ✓", "Сохранено ✓"));
  }
  const teacherSets = taskSets.filter((t) => t.classId === cls.id);

  return (
    <div className="space-y-6">
      <PageTitle emoji="🎮" title={tr("Quest басқару", "Управление квестами")} sub={tr("Сыныпқа қай Quest-тер көрінетінін таңдаңыз және олардың аяқталу көрсеткішін бақылаңыз.", "Выберите, какие квесты видит класс, и следите за их прохождением.")}>
        {classes.length > 0 && <ClassPicker value={cls.id} onChange={select} />}
      </PageTitle>
      <div className="grid gap-4 md:grid-cols-2">
        {quests.map((q) => {
          const on = !cls.hiddenQuests.includes(q.id);
          const t = a.byTopic.find((x) => x.id === q.id);
          return (
            <div key={q.id} className={`card flex gap-4 p-5 ${on ? "" : "opacity-60"}`}>
              <span className={`grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${q.color} text-3xl`}>{q.emoji}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-black">{q.title[lang]}</div>
                    <div className="text-sm font-semibold text-ink/50">
                      {q.levels.length} {tr("деңгей", "уровней")} · {q.levels.reduce((s, l) => s + l.questions.length, 0)} {tr("тапсырма", "заданий")}
                    </div>
                  </div>
                  <label className="relative inline-flex cursor-pointer items-center" title={on ? tr("Көрінеді", "Виден") : tr("Жасырылған", "Скрыт")}>
                    <input type="checkbox" className="peer sr-only" checked={on} onChange={() => toggle(q.id)} />
                    <span className="h-7 w-12 rounded-full bg-ink/15 transition peer-checked:bg-ok" />
                    <span className="absolute left-1 top-1 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
                  </label>
                </div>
                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-xs font-extrabold text-ink/50">
                    <span>{tr("Аяқтау көрсеткіші", "Процент прохождения")}</span>
                    <span>{t?.completion ?? 0}% · {tr("нәтиже", "результат")} {t?.answers ? `${t.value}%` : "—"}</span>
                  </div>
                  <Progress value={t?.completion ?? 0} height="h-2" color="bg-brand" />
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <section>
        <h2 className="mb-3 text-lg font-black">📝 {tr("Мұғалім Quest-тері (жарияланған тапсырмалар)", "Квесты учителя (опубликованные задания)")}</h2>
        {teacherSets.length === 0 ? (
          <p className="font-semibold text-ink/50">{tr("Бұл сыныпқа әзірге тапсырма жарияланбаған.", "Для этого класса пока нет опубликованных заданий.")} <Link href="/teacher/generator" className="font-extrabold text-brand">🤖 AI генератор →</Link></p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {teacherSets.map((t) => (
              <Link key={t.id} href={`/teacher/generator?id=${t.id}`} className="card flex items-center gap-3 p-4 hover:-translate-y-0.5">
                <span className="text-2xl">📝</span>
                <span className="flex-1 font-black">{t.title}</span>
                <span className={`chip ${t.published ? "bg-ok/15 text-ok-dark" : "bg-ink/5 text-ink/50"}`}>{t.published ? tr("Жарияланған", "Опубликовано") : tr("Жоба", "Черновик")}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
