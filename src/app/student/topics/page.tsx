"use client";
import Link from "next/link";
import { useStudent } from "@/components/student-data";
import { useApp } from "@/components/providers";
import { PageTitle } from "@/components/ui";
import { QuestCard } from "@/components/quest-card";
import { PLANNED, questsForGrade } from "@/content/quests";

export default function Topics() {
  const { me, progress, classroom } = useStudent();
  const { tr, lang } = useApp();
  const hidden = new Set(classroom?.hiddenQuests ?? []);
  const quests = questsForGrade(me.grade).filter((q) => !hidden.has(q.id));
  const planned = PLANNED.filter((p) => p.grade === me.grade);
  return (
    <div>
      <PageTitle emoji="📚" title={tr("Тақырыптар", "Темы")} sub={`${me.grade}-${tr("сынып · информатика", "класс · информатика")}`}>
        <Link href="/student/grade" className="btn-ghost btn-sm">🎒 {tr("Сыныпты өзгерту", "Сменить класс")}</Link>
      </PageTitle>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {quests.map((q) => (
          <QuestCard key={q.id} quest={q} progress={progress} />
        ))}
        {planned.map((p, i) => (
          <div key={i} className="flex min-h-48 flex-col justify-between rounded-3xl border-2 border-dashed border-ink/15 p-5">
            <span className="text-3xl opacity-50">🔜</span>
            <div>
              <div className="font-black text-ink/60">{p.title[lang]}</div>
              <div className="text-sm font-bold text-ink/40">{tr("Жақында қосылады", "Скоро появится")}</div>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-6 text-sm font-semibold text-ink/45">
        {tr("Ескерту: тақырыптар ҚР информатика пәнінің оқу бағдарламасына сәйкес толықтырылады.", "Примечание: темы дополняются в соответствии с учебной программой РК по информатике.")}
      </p>
    </div>
  );
}
