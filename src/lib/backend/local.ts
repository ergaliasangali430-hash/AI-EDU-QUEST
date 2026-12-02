"use client";
/**
 * DEMO backend: everything is stored in the browser's localStorage.
 * Used automatically when Supabase env variables are not set,
 * so the platform can be shown without any server setup.
 */
import { QUESTS, questsForGrade } from "@/content/quests";
import type { Backend } from "./index";
import type { ClassRoom, LevelProgress, Profile, Submission, TaskSet } from "../types";
import { BOSS_BONUS, PASS_SCORE, XP_BY_DIFFICULTY, classCode, fullName, totalXp, uid } from "../game";

type StoredUser = Profile & { pass: string };
interface DB {
  version: number;
  users: StoredUser[];
  progress: LevelProgress[];
  submissions: Submission[];
  classes: ClassRoom[];
  taskSets: TaskSet[];
  achievements: { studentId: string; id: string; at: string }[];
  session: string | null;
}

const KEY = "aeq_db_v2";
const EVT = "aeq-auth";

function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return "h" + (h >>> 0).toString(36);
}

function load(): DB {
  const raw = typeof window !== "undefined" ? localStorage.getItem(KEY) : null;
  if (raw) {
    try {
      return JSON.parse(raw) as DB;
    } catch {
      /* fallthrough → reseed */
    }
  }
  const db = seed();
  save(db);
  return db;
}
function save(db: DB) {
  localStorage.setItem(KEY, JSON.stringify(db));
}
function mutate<T>(fn: (db: DB) => T): T {
  const db = load();
  const r = fn(db);
  save(db);
  return r;
}
const strip = (u: StoredUser): Profile => {
  const { pass: _pass, ...p } = u;
  void _pass;
  return p;
};
const wait = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 60));

export function resetDemo() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVT));
}

export function localBackend(): Backend {
  return {
    mode: "demo",
    async getSession() {
      const db = load();
      const u = db.users.find((x) => x.id === db.session);
      return wait(u ? strip(u) : null);
    },
    onAuthChange(cb) {
      window.addEventListener(EVT, cb);
      return () => window.removeEventListener(EVT, cb);
    },
    async signUp(d) {
      const email = d.email.trim().toLowerCase();
      const p = mutate((db) => {
        if (db.users.some((u) => u.email === email)) throw new Error("email_taken");
        let classId: string | null = null;
        if (d.role === "student" && d.classCode) {
          const c = db.classes.find((c) => c.code === d.classCode!.trim().toUpperCase());
          if (!c) throw new Error("class_not_found");
          classId = c.id;
        }
        const user: StoredUser = {
          id: uid(),
          role: d.role,
          firstName: d.firstName.trim(),
          lastName: d.lastName.trim(),
          email,
          avatar: d.role === "teacher" ? "🧑‍🏫" : "🦊",
          createdAt: new Date().toISOString(),
          grade: d.role === "student" ? d.grade ?? null : null,
          school: d.school,
          subject: d.role === "teacher" ? d.subject || "Информатика" : null,
          classId,
          pass: hash(d.password),
        };
        db.users.push(user);
        db.session = user.id;
        return strip(user);
      });
      window.dispatchEvent(new Event(EVT));
      return wait(p);
    },
    async signIn(email, password) {
      const p = mutate((db) => {
        const u = db.users.find((x) => x.email === email.trim().toLowerCase());
        if (!u || u.pass !== hash(password)) throw new Error("invalid_credentials");
        db.session = u.id;
        return strip(u);
      });
      window.dispatchEvent(new Event(EVT));
      return wait(p);
    },
    async signInWithGoogle() {
      throw new Error("google_demo");
    },
    async completeProfile(id, data) {
      return this.updateProfile(id, data);
    },
    async signOut() {
      mutate((db) => {
        db.session = null;
      });
      window.dispatchEvent(new Event(EVT));
    },
    async updateProfile(id, patch) {
      const p = mutate((db) => {
        const u = db.users.find((x) => x.id === id);
        if (!u) throw new Error("not_found");
        Object.assign(u, patch);
        return strip(u);
      });
      window.dispatchEvent(new Event(EVT));
      return wait(p);
    },

    async getProgress(studentId) {
      return wait(load().progress.filter((p) => p.studentId === studentId));
    },
    async getSubmissions(studentId) {
      return wait(load().submissions.filter((p) => p.studentId === studentId));
    },
    async saveLevelResult(r) {
      mutate((db) => {
        const now = new Date().toISOString();
        const ex = db.progress.find((p) => p.studentId === r.studentId && p.questId === r.questId && p.levelId === r.levelId);
        if (ex) {
          ex.score = Math.max(ex.score, r.score);
          ex.xp = Math.max(ex.xp, r.xp);
          ex.completed = ex.completed || r.completed;
          ex.attempts += 1;
          ex.updatedAt = now;
        } else {
          db.progress.push({ studentId: r.studentId, questId: r.questId, levelId: r.levelId, score: r.score, xp: r.xp, completed: r.completed, attempts: 1, updatedAt: now });
        }
        db.submissions.push(...r.submissions);
      });
    },
    async saveAchievements(studentId, ids) {
      mutate((db) => {
        for (const id of ids)
          if (!db.achievements.some((a) => a.studentId === studentId && a.id === id))
            db.achievements.push({ studentId, id, at: new Date().toISOString() });
      });
    },
    async joinClass(studentId, code) {
      const c = mutate((db) => {
        const c = db.classes.find((x) => x.code === code.trim().toUpperCase());
        if (!c) throw new Error("class_not_found");
        const u = db.users.find((x) => x.id === studentId)!;
        u.classId = c.id;
        u.grade = c.grade;
        return c;
      });
      window.dispatchEvent(new Event(EVT));
      return wait(c);
    },
    async getClass(id) {
      return wait(load().classes.find((c) => c.id === id) ?? null);
    },
    async getLeaderboard(classId) {
      const db = load();
      const rows = db.users
        .filter((u) => u.role === "student" && u.classId === classId)
        .map((u) => ({ studentId: u.id, name: fullName(u), avatar: u.avatar, xp: totalXp(db.progress.filter((p) => p.studentId === u.id)) }))
        .sort((a, b) => b.xp - a.xp);
      return wait(rows);
    },
    async getClassTaskSets(classId) {
      return wait(load().taskSets.filter((t) => t.classId === classId && t.published));
    },

    async listClasses(teacherId) {
      return wait(load().classes.filter((c) => c.teacherId === teacherId));
    },
    async createClass(teacherId, name, grade) {
      const c: ClassRoom = { id: uid(), name, grade, teacherId, code: classCode(), leaderboardEnabled: true, hiddenQuests: [], createdAt: new Date().toISOString() };
      mutate((db) => db.classes.push(c));
      return wait(c);
    },
    async updateClass(id, patch) {
      mutate((db) => Object.assign(db.classes.find((c) => c.id === id)!, patch));
    },
    async deleteClass(id) {
      mutate((db) => {
        db.classes = db.classes.filter((c) => c.id !== id);
        db.users.forEach((u) => {
          if (u.classId === id) u.classId = null;
        });
      });
    },
    async getClassData(classId) {
      const db = load();
      const students = db.users.filter((u) => u.role === "student" && u.classId === classId).map(strip);
      const ids = new Set(students.map((s) => s.id));
      return wait({ students, progress: db.progress.filter((p) => ids.has(p.studentId)), submissions: db.submissions.filter((s) => ids.has(s.studentId)) });
    },
    async getStudent(id) {
      const db = load();
      const u = db.users.find((x) => x.id === id);
      if (!u) return null;
      return wait({ profile: strip(u), progress: db.progress.filter((p) => p.studentId === id), submissions: db.submissions.filter((s) => s.studentId === id) });
    },
    async listTaskSets(teacherId) {
      return wait(load().taskSets.filter((t) => t.teacherId === teacherId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    },
    async saveTaskSet(ts) {
      mutate((db) => {
        const i = db.taskSets.findIndex((t) => t.id === ts.id);
        if (i >= 0) db.taskSets[i] = ts;
        else db.taskSets.push(ts);
      });
      return wait(ts);
    },
    async deleteTaskSet(id) {
      mutate((db) => {
        db.taskSets = db.taskSets.filter((t) => t.id !== id);
      });
    },
  };
}

/* ======================= demo seed ======================= */

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function seed(): DB {
  const r = rng(42);
  const now = Date.now();
  const db: DB = { version: 1, users: [], progress: [], submissions: [], classes: [], taskSets: [], achievements: [], session: null };
  const school = "№ 25 мектеп-гимназия";
  const teacher: StoredUser = {
    id: "t-demo",
    role: "teacher",
    firstName: "Гүлнар",
    lastName: "Сейітова",
    email: "teacher@demo.kz",
    avatar: "🧑‍🏫",
    createdAt: new Date(now - 30 * 864e5).toISOString(),
    school,
    subject: "Информатика",
    pass: hash("demo123"),
  };
  db.users.push(teacher);

  const c7: ClassRoom = { id: "c-7a", name: "7 «А»", grade: 7, teacherId: teacher.id, code: "7A2026", leaderboardEnabled: true, hiddenQuests: [], createdAt: teacher.createdAt };
  const c6: ClassRoom = { id: "c-6b", name: "6 «Б»", grade: 6, teacherId: teacher.id, code: "6B2026", leaderboardEnabled: true, hiddenQuests: [], createdAt: teacher.createdAt };
  db.classes.push(c7, c6);

  const roster: [ClassRoom, string, string, string, number][] = [
    [c7, "Айдана", "Серікова", "🦄", 0.95],
    [c7, "Данияр", "Әлиев", "🐯", 0.86],
    [c7, "Ерлан", "Нұрланов", "🐼", 0.7],
    [c7, "Әсел", "Қайратқызы", "🦉", 0.8],
    [c7, "Нұрлан", "Бекұлы", "🐲", 0.6],
    [c7, "Мадина", "Жанатова", "🐱", 0.75],
    [c7, "Тимур", "Ахметов", "👾", 0.5],
    [c7, "Аружан", "Мұратова", "🐧", 0.66],
    [c6, "Іңкәр", "Тоқтарова", "🦊", 0.9],
    [c6, "Санжар", "Омаров", "🐻", 0.72],
    [c6, "Жансая", "Ержанова", "🐸", 0.64],
    [c6, "Арман", "Қасымов", "🤖", 0.55],
    [c6, "Томирис", "Әбілова", "🦄", 0.82],
  ];

  roster.forEach(([cls, fn, ln, av, skill], idx) => {
    const st: StoredUser = {
      id: `s-${idx}`,
      role: "student",
      firstName: fn,
      lastName: ln,
      email: `student${idx}@demo.kz`,
      avatar: av,
      createdAt: teacher.createdAt,
      grade: cls.grade,
      school,
      classId: cls.id,
      pass: hash("demo123"),
    };
    db.users.push(st);
    simulate(db, st, skill, r, now, 14);
  });

  // the interactive demo student: a bit of progress so the dashboard isn't empty
  const me: StoredUser = {
    id: "s-demo",
    role: "student",
    firstName: "Әлихан",
    lastName: "Серікұлы",
    email: "student@demo.kz",
    avatar: "🦊",
    createdAt: new Date(now - 5 * 864e5).toISOString(),
    grade: 7,
    school,
    classId: c7.id,
    pass: hash("demo123"),
  };
  db.users.push(me);
  simulate(db, me, 0.97, r, now, 3, 3);
  return db;
}

/** Generate realistic progress & submissions for a seeded student. */
function simulate(db: DB, st: StoredUser, skill: number, r: () => number, now: number, days: number, maxLevels = 99) {
  let levelsDone = 0;
  for (const quest of [...questsForGrade(st.grade)].sort((a, b) => Number(b.id === "python") - Number(a.id === "python"))) {
    for (const level of quest.levels) {
      if (levelsDone >= maxLevels) return;
      if (r() > skill + 0.12) break;
      const date = new Date(now - Math.floor(r() * days) * 864e5 - Math.floor(r() * 8) * 36e5);
      let xp = 0;
      let correct = 0;
      for (const q of level.questions) {
        let p = skill - (q.difficulty === "hard" ? 0.15 : q.difficulty === "medium" ? 0.05 : -0.05);
        if (quest.id === "python" && level.id === "l4") p -= 0.35; // loops are the class' weak spot
        if (quest.id === "flow7" && level.id === "boss") p -= 0.2;
        const ok = r() < p;
        if (ok) {
          correct++;
          xp += XP_BY_DIFFICULTY[q.difficulty];
        }
        db.submissions.push({
          studentId: st.id,
          questId: quest.id,
          levelId: level.id,
          questionId: q.id,
          questionText: q.prompt,
          correct: ok,
          timeMs: Math.round((15 + r() * 60 + (q.difficulty === "hard" ? 40 : 0)) * 1000),
          createdAt: date.toISOString(),
        });
      }
      const score = Math.round((correct / level.questions.length) * 100);
      const completed = score >= PASS_SCORE;
      if (completed && level.boss) xp += BOSS_BONUS;
      db.progress.push({ studentId: st.id, questId: quest.id, levelId: level.id, score, xp, completed, attempts: 1 + Math.floor(r() * 2), updatedAt: date.toISOString() });
      levelsDone++;
      if (!completed) break;
    }
  }
}

export const DEMO_ACCOUNTS = {
  student: { email: "student@demo.kz", password: "demo123" },
  teacher: { email: "teacher@demo.kz", password: "demo123" },
};
export const ALL_QUEST_IDS = QUESTS.map((q) => q.id);
