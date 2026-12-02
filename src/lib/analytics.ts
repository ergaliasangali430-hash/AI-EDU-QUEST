import { questsForGrade } from "@/content/quests";
import { dayKey, fullName, levelFor, questStatus, rankFor, taskSetAsQuest, totalXp } from "./game";
import type { ClassData, ClassRoom, Lang, Quest, TaskSet } from "./types";

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const WEEK = 7 * 864e5;

export function analyzeClass(cls: ClassRoom, data: ClassData, taskSets: TaskSet[], lang: Lang) {
  const quests: Quest[] = [...questsForGrade(cls.grade).filter((q) => !cls.hiddenQuests.includes(q.id)), ...taskSets.filter((t) => t.classId === cls.id && t.published).map(taskSetAsQuest)];
  const { students, progress, submissions } = data;
  const now = Date.now();

  const rows = students
    .map((s) => {
      const subs = submissions.filter((x) => x.studentId === s.id);
      const prog = progress.filter((p) => p.studentId === s.id);
      const xp = totalXp(prog);
      const last = subs.reduce((m, x) => (x.createdAt > m ? x.createdAt : m), "");
      return {
        id: s.id,
        name: fullName(s),
        avatar: s.avatar,
        xp,
        result: pct(subs.filter((x) => x.correct).length, subs.length),
        level: levelFor(xp).level,
        rank: rankFor(xp),
        answered: subs.length,
        last,
        active: last ? now - new Date(last).getTime() < WEEK : false,
        questsDone: quests.filter((q) => questStatus(q, prog).completed).length,
        levelsDone: prog.filter((p) => p.completed).length,
      };
    })
    .sort((a, b) => b.xp - a.xp);

  const byTopic = quests
    .map((q) => {
      const subs = submissions.filter((s) => s.questId === q.id);
      return {
        id: q.id,
        name: `${q.emoji} ${q.title[lang]}`,
        title: q.title.kk,
        value: pct(subs.filter((s) => s.correct).length, subs.length),
        answers: subs.length,
        avgTime: subs.length ? Math.round(subs.reduce((t, s) => t + s.timeMs, 0) / subs.length / 1000) : 0,
        completion: pct(students.filter((st) => questStatus(q, progress.filter((p) => p.studentId === st.id)).completed).length, students.length),
        started: students.filter((st) => progress.some((p) => p.studentId === st.id && p.questId === q.id)).length,
      };
    })
    .filter((t) => t.answers > 0 || t.started > 0 || quests.length < 8);

  const qmap = new Map<string, { text: string; ok: number; n: number; time: number; questId: string }>();
  for (const s of submissions) {
    const e = qmap.get(s.questionId) ?? { text: s.questionText, ok: 0, n: 0, time: 0, questId: s.questId };
    e.n++;
    e.time += s.timeMs;
    if (s.correct) e.ok++;
    qmap.set(s.questionId, e);
  }
  const hardest = [...qmap.entries()]
    .filter(([, e]) => e.n >= 2)
    .map(([id, e]) => ({ id, text: e.text, pct: pct(e.ok, e.n), n: e.n, avgTime: Math.round(e.time / e.n / 1000), questId: e.questId }))
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 6);

  const activity = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 13 + i);
    const k = dayKey(d);
    const day = submissions.filter((s) => dayKey(s.createdAt) === k);
    return { day: `${d.getDate()}.${d.getMonth() + 1}`, value: day.length, pct: day.length ? pct(day.filter((s) => s.correct).length, day.length) : null };
  });

  return {
    quests,
    rows,
    byTopic,
    hardest,
    activity,
    total: students.length,
    active: rows.filter((r) => r.active).length,
    average: pct(submissions.filter((s) => s.correct).length, submissions.length),
    answered: submissions.length,
    levelsDone: progress.filter((p) => p.completed).length,
    avgTime: submissions.length ? Math.round(submissions.reduce((t, s) => t + s.timeMs, 0) / submissions.length / 1000) : 0,
  };
}
export type ClassAnalysis = ReturnType<typeof analyzeClass>;
