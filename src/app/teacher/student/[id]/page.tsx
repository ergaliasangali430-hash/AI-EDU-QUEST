"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useTeacher } from "@/components/teacher-data";
import { useApp } from "@/components/providers";
import { Empty, PageTitle, Progress, Spinner, Stat, formatDuration } from "@/components/ui";
import { questsForGrade } from "@/content/quests";
import { ACHIEVEMENTS, earnedAchievements, fullName, levelFor, questStatus, rankFor, streakFrom, taskSetAsQuest, totalXp } from "@/lib/game";
import { backend } from "@/lib/backend";
import type { LevelProgress, Profile, Submission } from "@/lib/types";

type StudentData = { profile: Profile; progress: LevelProgress[]; submissions: Submission[] };

export default function StudentForTeacher() {
  const { id } = useParams<{ id: string }>();
  const { taskSets, classes } = useTeacher();
  const { tr, lang } = useApp();
  const [d, setD] = useState<StudentData | null | undefined>(undefined);
  useEffect(() => {
    backend().getStudent(id).then(setD);
  }, [id]);
  if (d === undefined) return <Spinner />;
  if (!d) return <Empty emoji="🧑‍🎓" title={tr("Оқушы табылмады", "Ученик не найден")} />;

  const { profile: p, progress, submissions } = d;
  const xp = totalXp(progress);
  const rk = rankFor(xp);
  const avg = submissions.length ? Math.round((submissions.filter((s) => s.correct).length / submissions.length) * 100) : 0;
  const ach = earnedAchievements(p, progress, submissions);
  const cls = classes.find((c) => c.id === p.classId);
  const quests = [...questsForGrade(p.grade), ...taskSets.filter((t) => t.classId === p.classId && t.published).map(taskSetAsQuest)];
  const recent = [...submissions].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 12);

  return (
    <div className="space-y-6">
      {cls && (
        <Link href={`/teacher/classes/${cls.id}`} className="text-sm font-extrabold text-ink/50 hover:text-ink">
          ← {cls.name}
        </Link>
      )}
      <PageTitle emoji={p.avatar} title={fullName(p)} sub={`${p.grade ?? "—"}-${tr("сынып", "класс")} · ${p.school ?? ""} · ${rk.emoji} ${rk.id}`} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon="⚡" label="XP" value={xp} accent="bg-xp/20" sub={`Lvl ${levelFor(xp).level}`} />
        <Stat icon="🎯" label={tr("Орташа нәтиже", "Средний результат")} value={`${avg}%`} />
        <Stat icon="🔥" label="Streak" value={streakFrom(submissions.map((s) => s.createdAt))} accent="bg-orange-100" />
        <Stat icon="🏆" label={tr("Жетістіктер", "Достижения")} value={`${ach.size}/${ACHIEVEMENTS.length}`} accent="bg-ok/15" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 font-black">{tr("Quest прогресі", "Прогресс по квестам")}</h2>
          <div className="space-y-4">
            {quests.map((q) => {
              const st = questStatus(q, progress);
              const subs = submissions.filter((s) => s.questId === q.id);
              const pc = subs.length ? Math.round((subs.filter((s) => s.correct).length / subs.length) * 100) : null;
              return (
                <div key={q.id}>
                  <div className="mb-1 flex justify-between gap-2 text-sm font-extrabold">
                    <span>
                      {q.emoji} {q.title[lang]}
                    </span>
                    <span className="whitespace-nowrap text-ink/50">
                      {st.done}/{st.total} · {pc === null ? "—" : `${pc}%`}
                    </span>
                  </div>
                  <Progress value={st.pct} height="h-2.5" color="bg-brand" />
                </div>
              );
            })}
          </div>
        </section>
        <section className="card p-5">
          <h2 className="mb-4 font-black">{tr("Соңғы жауаптар", "Последние ответы")}</h2>
          {recent.length === 0 ? (
            <p className="font-semibold text-ink/50">—</p>
          ) : (
            <ul className="space-y-2">
              {recent.map((s, i) => (
                <li key={i} className="flex items-center gap-3 text-sm">
                  <span className={`grid size-6 shrink-0 place-items-center rounded-full text-[10px] font-black text-white ${s.correct ? "bg-ok" : "bg-bad"}`}>{s.correct ? "✓" : "✗"}</span>
                  <span className="line-clamp-1 flex-1 font-semibold">{s.questionText}</span>
                  <span className="text-xs font-bold text-ink/40">{formatDuration(s.timeMs / 1000, tr)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
