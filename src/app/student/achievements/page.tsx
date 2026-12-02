"use client";
import { useStudent } from "@/components/student-data";
import { useApp } from "@/components/providers";
import { PageTitle, Progress } from "@/components/ui";
import { ACHIEVEMENTS, RANKS } from "@/lib/game";

export default function Achievements() {
  const { achievements, xp, rank } = useStudent();
  const { tr, lang } = useApp();
  return (
    <div className="space-y-8">
      <PageTitle emoji="🏆" title={tr("Жетістіктер", "Достижения")} sub={`${achievements.size}/${ACHIEVEMENTS.length} Badge`} />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {ACHIEVEMENTS.map((a) => {
          const got = achievements.has(a.id);
          return (
            <div key={a.id} className={`card relative flex flex-col items-center p-6 text-center transition ${got ? "hover:-translate-y-1" : "opacity-60"}`}>
              <div className={`grid size-20 place-items-center rounded-full text-4xl ${got ? "animate-pop bg-gradient-to-br from-xp to-orange-400 shadow-lg shadow-xp/40" : "bg-ink/5 grayscale"}`}>{a.emoji}</div>
              <div className="mt-4 font-black">{a.title}</div>
              <p className="mt-1 text-sm font-semibold text-ink/55">{a.desc[lang]}</p>
              <span className={`chip mt-3 ${got ? "bg-ok/15 text-ok-dark" : "bg-ink/5 text-ink/50"}`}>{got ? `✓ ${tr("Алынды", "Получено")}` : `🔒 ${tr("Жабық", "Закрыто")}`}</span>
            </div>
          );
        })}
      </div>

      <section className="card p-6">
        <h2 className="text-xl font-black">{tr("Деңгей жолы", "Путь рангов")}</h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-5">
          {RANKS.map((r, i) => {
            const reached = xp >= r.min;
            return (
              <div key={r.id} className={`rounded-2xl p-4 text-center ${i === rank.index ? "bg-brand text-white ring-4 ring-brand/20" : reached ? "bg-brand-soft text-brand" : "bg-ink/5 text-ink/40"}`}>
                <div className="text-3xl">{r.emoji}</div>
                <div className="mt-1 font-black">{r.id}</div>
                <div className="text-xs font-bold opacity-70">{r.min}+ XP</div>
              </div>
            );
          })}
        </div>
        {rank.next && (
          <div className="mt-6">
            <div className="mb-1.5 flex justify-between text-sm font-extrabold text-ink/60">
              <span>{xp} XP</span>
              <span>
                {rank.next.id}: {rank.next.min} XP
              </span>
            </div>
            <Progress value={rank.pct} height="h-4" />
          </div>
        )}
      </section>
    </div>
  );
}
