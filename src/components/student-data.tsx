"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { backend } from "@/lib/backend";
import { ACHIEVEMENTS, earnedAchievements, levelFor, rankFor, streakFrom, totalXp } from "@/lib/game";
import type { ClassRoom, LevelProgress, Profile, Submission, TaskSet } from "@/lib/types";
import { useApp } from "./providers";

interface StudentCtx {
  me: Profile;
  progress: LevelProgress[];
  submissions: Submission[];
  classroom: ClassRoom | null;
  taskSets: TaskSet[];
  xp: number;
  rank: ReturnType<typeof rankFor>;
  level: ReturnType<typeof levelFor>;
  streak: number;
  achievements: Set<string>;
  ready: boolean;
  reload: () => Promise<void>;
}

const Ctx = createContext<StudentCtx | null>(null);

export function StudentDataProvider({ me, children }: { me: Profile; children: React.ReactNode }) {
  const { toast, lang } = useApp();
  const [progress, setProgress] = useState<LevelProgress[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [classroom, setClassroom] = useState<ClassRoom | null>(null);
  const [taskSets, setTaskSets] = useState<TaskSet[]>([]);
  const [ready, setReady] = useState(false);
  const known = useRef<Set<string> | null>(null);

  const reload = useCallback(async () => {
    const b = backend();
    const [p, s, c, t] = await Promise.all([
      b.getProgress(me.id),
      b.getSubmissions(me.id),
      me.classId ? b.getClass(me.classId) : Promise.resolve(null),
      me.classId ? b.getClassTaskSets(me.classId) : Promise.resolve([]),
    ]);
    setProgress(p);
    setSubmissions(s);
    setClassroom(c);
    setTaskSets(t);
    setReady(true);
  }, [me.id, me.classId]);

  useEffect(() => {
    reload();
  }, [reload]);

  const value = useMemo(() => {
    const xp = totalXp(progress);
    return {
      me,
      progress,
      submissions,
      classroom,
      taskSets,
      xp,
      rank: rankFor(xp),
      level: levelFor(xp),
      streak: streakFrom(submissions.map((s) => s.createdAt)),
      achievements: earnedAchievements(me, progress, submissions),
      ready,
      reload,
    };
  }, [me, progress, submissions, classroom, taskSets, ready, reload]);

  // announce & persist newly earned achievements
  useEffect(() => {
    if (!ready) return;
    const now = value.achievements;
    if (known.current) {
      const fresh = [...now].filter((a) => !known.current!.has(a));
      fresh.forEach((id) => {
        const a = ACHIEVEMENTS.find((x) => x.id === id);
        if (a) toast(`${a.emoji} ${lang === "ru" ? "Новое достижение" : "Жаңа жетістік"}: ${a.title}!`, "xp");
      });
    }
    known.current = new Set(now);
    backend().saveAchievements(me.id, [...now]).catch(() => {});
  }, [value.achievements, ready, me.id, toast, lang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStudent() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useStudent outside provider");
  return c;
}
