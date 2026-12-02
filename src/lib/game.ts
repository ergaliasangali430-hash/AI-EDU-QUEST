import { QUESTS, getQuest, questsForGrade } from "@/content/quests";
import type { Difficulty, LevelProgress, Profile, Question, Quest, Submission, TaskSet } from "./types";

/* ---------------- XP (ТЗ §9) ---------------- */
export const XP_BY_DIFFICULTY: Record<Difficulty, number> = { easy: 10, medium: 15, hard: 20 };
export const BOSS_BONUS = 50;
export const PASS_SCORE = 60;

export const RANKS = [
  { id: "Beginner", min: 0, emoji: "🌱" },
  { id: "Explorer", min: 200, emoji: "🧭" },
  { id: "Programmer", min: 500, emoji: "💻" },
  { id: "Expert", min: 1000, emoji: "🚀" },
  { id: "AI Master", min: 2000, emoji: "🤖" },
] as const;

export function rankFor(xp: number) {
  let idx = 0;
  RANKS.forEach((r, i) => {
    if (xp >= r.min) idx = i;
  });
  const cur = RANKS[idx];
  const next = RANKS[idx + 1];
  const pct = next ? Math.round(((xp - cur.min) / (next.min - cur.min)) * 100) : 100;
  return { ...cur, index: idx, next, pct };
}

/** Numeric level: every 100 XP = +1 level. */
export function levelFor(xp: number) {
  return { level: Math.floor(xp / 100) + 1, inLevel: xp % 100 };
}

export const totalXp = (progress: LevelProgress[]) => progress.reduce((s, p) => s + p.xp, 0);

/* ---------------- answer checking ---------------- */
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/["'«»“”]/g, "")
    .replace(/\s+/g, "")
    .trim();

export function questionXp(q: Question) {
  return XP_BY_DIFFICULTY[q.difficulty];
}

/* ---------------- progress helpers ---------------- */
export function questStatus(quest: Quest | { id: string; levels: { id: string }[] }, progress: LevelProgress[]) {
  const done = quest.levels.filter((l) => progress.some((p) => p.questId === quest.id && p.levelId === l.id && p.completed)).length;
  return { done, total: quest.levels.length, pct: Math.round((done / quest.levels.length) * 100), completed: done === quest.levels.length };
}

export function isLevelUnlocked(quest: Quest, levelIdx: number, progress: LevelProgress[]) {
  if (levelIdx === 0) return true;
  const prev = quest.levels[levelIdx - 1];
  return progress.some((p) => p.questId === quest.id && p.levelId === prev.id && p.completed);
}

export function taskSetAsQuest(ts: TaskSet): Quest {
  return {
    id: `t:${ts.id}`,
    emoji: "📝",
    title: { kk: ts.title, ru: ts.title },
    description: { kk: "Мұғалім тапсырмасы", ru: "Задание учителя" },
    grades: [ts.params.grade],
    color: "from-fuchsia-500 to-purple-600",
    area: "python",
    levels: [{ id: "l1", title: { kk: ts.title, ru: ts.title }, questions: ts.questions }],
  };
}

export function resolveQuest(id: string, taskSets: TaskSet[] = []): Quest | undefined {
  if (id.startsWith("t:")) {
    const ts = taskSets.find((t) => `t:${t.id}` === id);
    return ts ? taskSetAsQuest(ts) : undefined;
  }
  return getQuest(id);
}

/* ---------------- streak ---------------- */
export const dayKey = (d: Date | string) => {
  const x = typeof d === "string" ? new Date(d) : d;
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};

export function streakFrom(dates: string[]) {
  const days = new Set(dates.map(dayKey));
  let streak = 0;
  const d = new Date();
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1); // yesterday still keeps the streak alive
  while (days.has(dayKey(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

/* ---------------- achievements (ТЗ §10) ---------------- */
export interface Achievement {
  id: string;
  emoji: string;
  title: string;
  desc: { kk: string; ru: string };
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first_step", emoji: "👣", title: "First Step", desc: { kk: "Алғашқы деңгейді аяқтады.", ru: "Прошёл первый уровень." } },
  { id: "quest_master", emoji: "🏆", title: "Quest Master", desc: { kk: "Өз сыныбындағы барлық Quest-терді орындады.", ru: "Выполнил все квесты своего класса." } },
  { id: "python_beginner", emoji: "🐍", title: "Python Beginner", desc: { kk: "Python бойынша алғашқы деңгейлерді аяқтады.", ru: "Прошёл первые уровни по Python." } },
  { id: "cyber_defender", emoji: "🔐", title: "Cyber Defender", desc: { kk: "Киберқауіпсіздік бөлімін толық аяқтады.", ru: "Полностью прошёл раздел кибербезопасности." } },
  { id: "logic_master", emoji: "🧠", title: "Logic Master", desc: { kk: "Логикалық тапсырмаларды жоғары нәтижемен орындады.", ru: "Выполнил логические задания с высоким результатом." } },
  { id: "streak7", emoji: "🔥", title: "7 Day Streak", desc: { kk: "7 күн қатарынан платформада тапсырма орындады.", ru: "7 дней подряд выполнял задания." } },
  { id: "boss_slayer", emoji: "⚔️", title: "Boss Slayer", desc: { kk: "Алғашқы Boss деңгейін жеңді.", ru: "Победил первого Босса." } },
  { id: "xp500", emoji: "⭐", title: "XP Hunter", desc: { kk: "500 XP жинады.", ru: "Набрал 500 XP." } },
];

export function earnedAchievements(profile: Profile, progress: LevelProgress[], submissions: Submission[]): Set<string> {
  const got = new Set<string>();
  const completed = progress.filter((p) => p.completed);
  if (completed.length > 0) got.add("first_step");

  const mine = questsForGrade(profile.grade);
  if (mine.length && mine.every((q) => questStatus(q, progress).completed)) got.add("quest_master");

  const py = progress.filter((p) => p.questId === "python" && p.completed);
  if (py.some((p) => p.levelId === "l1") && py.some((p) => p.levelId === "l2")) got.add("python_beginner");

  const cyber = QUESTS.find((q) => q.area === "cyber");
  if (cyber && questStatus(cyber, progress).completed) got.add("cyber_defender");

  const logicSubs = submissions.filter((s) => s.questId === "logic6" || s.questionId.includes(".logic"));
  const logicProgress = progress.filter((p) => p.questId === "logic6" && p.completed);
  if (logicProgress.length >= 2 && logicProgress.every((p) => p.score >= 80)) got.add("logic_master");
  else if (logicSubs.length >= 6 && logicSubs.filter((s) => s.correct).length / logicSubs.length >= 0.9) got.add("logic_master");

  if (streakFrom(submissions.map((s) => s.createdAt)) >= 7) got.add("streak7");

  if (completed.some((p) => getQuest(p.questId)?.levels.find((l) => l.id === p.levelId)?.boss)) got.add("boss_slayer");
  if (totalXp(progress) >= 500) got.add("xp500");
  return got;
}

/* ---------------- misc ---------------- */
export const AVATARS = ["🦊", "🐼", "🐯", "🦉", "🐸", "🐧", "🦄", "🐲", "🤖", "👾", "🐱", "🐻"];

export function shuffle<T>(arr: T[], seed = Math.random()): T[] {
  const a = [...arr];
  let s = Math.floor(seed * 2147483647) || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const fullName = (p: Pick<Profile, "firstName" | "lastName">) => `${p.firstName} ${p.lastName}`.trim();

export function uid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function classCode() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => abc[Math.floor(Math.random() * abc.length)]).join("");
}
