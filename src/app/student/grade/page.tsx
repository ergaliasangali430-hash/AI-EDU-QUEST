"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useStudent } from "@/components/student-data";
import { useApp } from "@/components/providers";
import { PageTitle } from "@/components/ui";
import { GRADES, PLANNED, questsForGrade } from "@/content/quests";
import { backend } from "@/lib/backend";

export default function GradeSelect() {
  const { me } = useStudent();
  const { tr, refresh, toast } = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState<number | null>(null);

  async function pick(g: number) {
    setBusy(g);
    await backend().updateProfile(me.id, { grade: g });
    await refresh();
    toast(tr(`${g}-сынып таңдалды ✓`, `Выбран ${g} класс ✓`));
    router.push("/student/topics");
  }

  return (
    <div>
      <PageTitle emoji="🎒" title={tr("Сыныбыңды таңда", "Выбери свой класс")} sub={tr("Жүйе саған тек өз сыныбыңа сәйкес материалдарды көрсетеді.", "Система покажет материалы только для твоего класса.")} />
      {me.classId && <p className="mb-4 rounded-2xl bg-xp/15 px-4 py-3 text-sm font-bold">ℹ️ {tr("Сен мұғалімнің сыныбына қосылғансың — сыныпты өзгерту тек өзіңнің Quest-теріңе әсер етеді.", "Ты состоишь в классе учителя — смена класса влияет только на твои квесты.")}</p>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {GRADES.map((g) => {
          const q = questsForGrade(g).length;
          const planned = PLANNED.filter((p) => p.grade === g).length;
          const active = me.grade === g;
          return (
            <button
              key={g}
              onClick={() => pick(g)}
              disabled={busy !== null}
              className={`card group relative overflow-hidden p-6 text-left transition hover:-translate-y-1 ${active ? "ring-4 ring-brand" : ""}`}
            >
              <div className="absolute -right-3 -top-6 text-[6rem] font-black text-brand/10 transition group-hover:text-brand/20">{g}</div>
              <div className="relative text-4xl font-black text-brand">{g}</div>
              <div className="relative font-black">{tr("сынып", "класс")}</div>
              <div className="relative mt-3 text-sm font-bold text-ink/55">
                🎮 {q} Quest {planned > 0 && <span>· 🔜 {planned}</span>}
              </div>
              {active && <span className="chip absolute right-3 top-3 bg-brand text-white">✓</span>}
              {busy === g && <span className="relative mt-2 block text-sm font-bold text-brand">...</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
