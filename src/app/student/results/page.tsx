"use client";
import { useStudent } from "@/components/student-data";
import { useApp } from "@/components/providers";
import { Empty, PageTitle, Progress, Stat, formatDuration } from "@/components/ui";
import { ActivityChart } from "@/components/charts";
import { questsForGrade } from "@/content/quests";
import { dayKey, questStatus, resolveQuest } from "@/lib/game";

export default function Results() {
  const { progress, submissions, me, taskSets } = useStudent();
  const { tr, lang } = useApp();
  if (!submissions.length) return <Empty emoji="📊" title={tr("Әзірге нәтиже жоқ", "Пока нет результатов")} text={tr("Алғашқы деңгейді өтсең, мұнда статистикаң пайда болады.", "Пройди первый уровень — и здесь появится статистика.")} />;

  const correct = submissions.filter((s) => s.correct).length;
  const avg = Math.round((correct / submissions.length) * 100);
  const avgTime = Math.round(submissions.reduce((s, x) => s + x.timeMs, 0) / submissions.length / 1000);
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 13 + i);
    const k = dayKey(d);
    return { day: `${d.getDate()}.${d.getMonth() + 1}`, value: submissions.filter((s) => dayKey(s.createdAt) === k).length };
  });

  return (
    <div className="space-y-6">
      <PageTitle emoji="📊" title={tr("Менің нәтижелерім", "Мои результаты")} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon="🎯" label={tr("Орташа нәтиже", "Средний результат")} value={`${avg}%`} />
        <Stat icon="✅" label={tr("Дұрыс жауаптар", "Верных ответов")} value={`${correct}/${submissions.length}`} accent="bg-ok/15" />
        <Stat icon="⏱" label={tr("Орташа уақыт", "Среднее время")} value={formatDuration(avgTime, tr)} accent="bg-sky-100" />
        <Stat icon="🗺️" label={tr("Аяқталған деңгейлер", "Пройдено уровней")} value={progress.filter((p) => p.completed).length} accent="bg-xp/20" />
      </div>
      <section className="card p-5">
        <h2 className="mb-4 font-black">{tr("Белсенділік (14 күн)", "Активность (14 дней)")}</h2>
        <ActivityChart data={days} label={tr("тапсырма", "заданий")} />
      </section>
      <section className="card p-5">
        <h2 className="mb-4 font-black">{tr("Тақырыптар бойынша", "По темам")}</h2>
        <div className="space-y-4">
          {[...questsForGrade(me.grade), ...taskSets.map((t) => resolveQuest(`t:${t.id}`, taskSets)!)].map((q) => {
            const subs = submissions.filter((s) => s.questId === q.id);
            const pct = subs.length ? Math.round((subs.filter((s) => s.correct).length / subs.length) * 100) : null;
            const st = questStatus(q, progress);
            return (
              <div key={q.id} className="grid items-center gap-2 sm:grid-cols-[1fr_2fr_auto]">
                <div className="font-extrabold">
                  {q.emoji} {q.title[lang]}
                </div>
                <Progress value={pct ?? 0} color={pct === null ? "bg-ink/10" : pct >= 80 ? "bg-ok" : pct >= 60 ? "bg-xp" : "bg-bad"} />
                <div className="text-sm font-black text-ink/60">
                  {pct === null ? "—" : `${pct}%`} · {st.done}/{st.total}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
