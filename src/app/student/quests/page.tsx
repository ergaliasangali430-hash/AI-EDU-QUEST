"use client";
import { useState } from "react";
import { useStudent } from "@/components/student-data";
import { useApp } from "@/components/providers";
import { Empty, PageTitle } from "@/components/ui";
import { QuestCard } from "@/components/quest-card";
import { questsForGrade } from "@/content/quests";
import { questStatus, taskSetAsQuest } from "@/lib/game";

export default function MyQuests() {
  const { me, progress, taskSets, classroom } = useStudent();
  const { tr } = useApp();
  const [tab, setTab] = useState<"active" | "done" | "teacher">("active");
  const hidden = new Set(classroom?.hiddenQuests ?? []);
  const quests = questsForGrade(me.grade).filter((q) => !hidden.has(q.id));
  const teacher = taskSets.map(taskSetAsQuest);
  const list =
    tab === "teacher" ? teacher : quests.filter((q) => (tab === "done" ? questStatus(q, progress).completed : !questStatus(q, progress).completed));
  const tabs = [
    ["active", tr("Белсенді", "Активные"), quests.filter((q) => !questStatus(q, progress).completed).length],
    ["done", tr("Аяқталған", "Пройденные"), quests.filter((q) => questStatus(q, progress).completed).length],
    ["teacher", tr("Мұғалім тапсырмалары", "Задания учителя"), teacher.length],
  ] as const;
  return (
    <div>
      <PageTitle emoji="🎮" title={tr("Менің Quest-терім", "Мои квесты")} />
      <div className="mb-6 flex flex-wrap gap-2">
        {tabs.map(([k, label, n]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-2xl px-4 py-2 font-extrabold transition ${tab === k ? "bg-ink text-white" : "bg-white text-ink/60 hover:text-ink"}`}>
            {label} <span className="ml-1 opacity-60">{n}</span>
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <Empty
          emoji={tab === "done" ? "🏁" : tab === "teacher" ? "📭" : "🏆"}
          title={tab === "done" ? tr("Әзірге аяқталған Quest жоқ", "Пока нет пройденных квестов") : tab === "teacher" ? tr("Мұғалім тапсырмасы жоқ", "Нет заданий от учителя") : tr("Барлығы аяқталды!", "Всё пройдено!")}
          text={tab === "teacher" && !me.classId ? tr("Профильде мұғалім берген сынып кодын енгіз.", "Введи код класса от учителя в профиле.") : undefined}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((q) => (
            <QuestCard key={q.id} quest={q} progress={progress} />
          ))}
        </div>
      )}
    </div>
  );
}
