"use client";
/**
 * Production backend: Supabase Auth + PostgreSQL.
 * Schema & RLS policies: /supabase/schema.sql
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Backend } from "./index";
import type { ClassRoom, LevelProgress, Profile, Question, Submission, TaskSet } from "../types";
import { classCode } from "../game";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigured = () => Boolean(URL && KEY);

let client: SupabaseClient | null = null;
export function sb() {
  if (!client) client = createClient(URL!, KEY!, { auth: { persistSession: true, flowType: "pkce", detectSessionInUrl: true } });
  return client;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const one = (x: any) => (Array.isArray(x) ? x[0] : x);

function toProfile(row: any): Profile {
  const st = one(row.students);
  const te = one(row.teachers);
  return {
    id: row.id,
    role: row.role,
    firstName: row.first_name ?? "",
    lastName: row.last_name ?? "",
    email: row.email ?? "",
    avatar: row.avatar ?? "🦊",
    createdAt: row.created_at,
    grade: st?.grade ?? null,
    school: st?.school ?? te?.school ?? null,
    classId: st?.class_id ?? null,
    subject: te?.subject ?? null,
  };
}
const toClass = (r: any): ClassRoom => ({
  id: r.id,
  name: r.name,
  grade: r.grade,
  teacherId: r.teacher_id,
  code: r.code,
  leaderboardEnabled: r.leaderboard_enabled,
  hiddenQuests: r.hidden_quests ?? [],
  createdAt: r.created_at,
});
const toProgress = (r: any): LevelProgress => ({
  studentId: r.student_id,
  questId: r.quest_id,
  levelId: r.level_id,
  score: r.score,
  xp: r.xp,
  completed: r.completed,
  attempts: r.attempts,
  updatedAt: r.updated_at,
});
const toSub = (r: any): Submission => ({
  studentId: r.student_id,
  questId: r.quest_id,
  levelId: r.level_id,
  questionId: r.question_id,
  questionText: r.question_text ?? "",
  correct: r.correct,
  timeMs: r.time_ms,
  createdAt: r.created_at,
});
const toTaskSet = (r: any): TaskSet => ({
  id: r.id,
  teacherId: r.teacher_id,
  classId: r.class_id,
  title: r.title,
  params: r.params,
  published: r.published,
  createdAt: r.created_at,
  questions: [...(r.questions ?? [])].sort((a: any, b: any) => a.position - b.position).map((q: any) => q.payload as Question),
});

function check<T>(res: { data: T; error: any }): NonNullable<T> {
  if (res.error) throw new Error(res.error.message);
  return (res.data ?? []) as NonNullable<T>;
}

const PROFILE_SELECT = "*, students(*), teachers(*)";

export function supabaseBackend(): Backend {
  const db = sb();

  async function profile(id: string): Promise<Profile | null> {
    const { data } = await db.from("users").select(PROFILE_SELECT).eq("id", id).maybeSingle();
    return data ? toProfile(data) : null;
  }

  return {
    mode: "supabase",
    async getSession() {
      const { data } = await db.auth.getSession();
      const u = data.session?.user;
      if (!u) return null;
      return (
        (await profile(u.id)) ?? {
          id: u.id,
          role: null,
          firstName: (u.user_metadata?.full_name ?? "").split(" ")[0] ?? "",
          lastName: (u.user_metadata?.full_name ?? "").split(" ").slice(1).join(" "),
          email: u.email ?? "",
          avatar: "🦊",
          createdAt: u.created_at,
        }
      );
    },
    onAuthChange(cb) {
      const { data } = db.auth.onAuthStateChange(() => cb());
      return () => data.subscription.unsubscribe();
    },
    async signUp(d) {
      const res = await db.auth.signUp({
        email: d.email.trim(),
        password: d.password,
        options: {
          emailRedirectTo: `${location.origin}/auth/callback`,
          data: { role: d.role, first_name: d.firstName, last_name: d.lastName, grade: d.grade ?? null, school: d.school, subject: d.subject ?? "Информатика" },
        },
      });
      if (res.error) throw new Error(res.error.message.includes("registered") ? "email_taken" : res.error.message);
      if (!res.data.session) return null; // email confirmation required
      const p = await profile(res.data.user!.id);
      if (p && d.role === "student" && d.classCode) await this.joinClass(p.id, d.classCode);
      return profile(res.data.user!.id);
    },
    async signIn(email, password) {
      const res = await db.auth.signInWithPassword({ email: email.trim(), password });
      if (res.error) throw new Error("invalid_credentials");
      const p = await this.getSession();
      if (!p) throw new Error("invalid_credentials");
      return p;
    },
    async signInWithGoogle() {
      const res = await db.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/auth/callback` } });
      if (res.error) throw new Error(res.error.message);
    },
    async completeProfile(id, d) {
      check(await db.from("users").upsert({ id, role: d.role, first_name: d.firstName, last_name: d.lastName, email: (await db.auth.getUser()).data.user?.email }));
      if (d.role === "student") check(await db.from("students").upsert({ id, grade: d.grade, school: d.school }));
      else check(await db.from("teachers").upsert({ id, school: d.school, subject: d.subject ?? "Информатика" }));
      return (await profile(id))!;
    },
    async signOut() {
      await db.auth.signOut();
    },
    async updateProfile(id, patch) {
      const u: Record<string, unknown> = {};
      if (patch.firstName !== undefined) u.first_name = patch.firstName;
      if (patch.lastName !== undefined) u.last_name = patch.lastName;
      if (patch.avatar !== undefined) u.avatar = patch.avatar;
      if (Object.keys(u).length) check(await db.from("users").update(u).eq("id", id));
      const s: Record<string, unknown> = {};
      if (patch.grade !== undefined) s.grade = patch.grade;
      if (patch.school !== undefined) s.school = patch.school;
      if (patch.classId !== undefined) s.class_id = patch.classId;
      const me = await profile(id);
      if (me?.role === "student" && Object.keys(s).length) check(await db.from("students").update(s).eq("id", id));
      if (me?.role === "teacher" && (patch.school !== undefined || patch.subject !== undefined))
        check(await db.from("teachers").update({ school: patch.school ?? me.school, subject: patch.subject ?? me.subject }).eq("id", id));
      return (await profile(id))!;
    },

    async getProgress(studentId) {
      return check(await db.from("student_progress").select("*").eq("student_id", studentId)).map(toProgress);
    },
    async getSubmissions(studentId) {
      return check(await db.from("submissions").select("*").eq("student_id", studentId).order("created_at")).map(toSub);
    },
    async saveLevelResult(r) {
      const ex = check(await db.from("student_progress").select("*").eq("student_id", r.studentId).eq("quest_id", r.questId).eq("level_id", r.levelId).maybeSingle()) as any;
      check(
        await db.from("student_progress").upsert(
          {
            student_id: r.studentId,
            quest_id: r.questId,
            level_id: r.levelId,
            score: Math.max(ex?.score ?? 0, r.score),
            xp: Math.max(ex?.xp ?? 0, r.xp),
            completed: Boolean(ex?.completed) || r.completed,
            attempts: (ex?.attempts ?? 0) + 1,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "student_id,quest_id,level_id" },
        ),
      );
      if (r.submissions.length)
        check(
          await db.from("submissions").insert(
            r.submissions.map((s) => ({ student_id: s.studentId, quest_id: s.questId, level_id: s.levelId, question_id: s.questionId, question_text: s.questionText, correct: s.correct, time_ms: s.timeMs })),
          ),
        );
    },
    async saveAchievements(studentId, ids) {
      if (!ids.length) return;
      await db.from("student_achievements").upsert(ids.map((achievement_id) => ({ student_id: studentId, achievement_id })), { onConflict: "student_id,achievement_id", ignoreDuplicates: true });
    },
    async joinClass(_studentId, code) {
      const res = await db.rpc("join_class", { p_code: code.trim().toUpperCase() });
      if (res.error || !res.data) throw new Error("class_not_found");
      return toClass(one(res.data));
    },
    async getClass(id) {
      const { data } = await db.from("classes").select("*").eq("id", id).maybeSingle();
      return data ? toClass(data) : null;
    },
    async getLeaderboard(classId) {
      const rows = check(await db.rpc("class_leaderboard", { p_class: classId })) as any[];
      return (rows ?? []).map((r) => ({ studentId: r.student_id, name: `${r.first_name} ${r.last_name}`, avatar: r.avatar, xp: r.xp }));
    },
    async getClassTaskSets(classId) {
      return check(await db.from("ai_generations").select("*, questions(*)").eq("class_id", classId).eq("published", true)).map(toTaskSet);
    },

    async listClasses(teacherId) {
      return check(await db.from("classes").select("*").eq("teacher_id", teacherId).order("created_at")).map(toClass);
    },
    async createClass(teacherId, name, grade) {
      return toClass(check(await db.from("classes").insert({ teacher_id: teacherId, name, grade, code: classCode() }).select().single()));
    },
    async updateClass(id, patch) {
      const u: Record<string, unknown> = {};
      if (patch.name !== undefined) u.name = patch.name;
      if (patch.grade !== undefined) u.grade = patch.grade;
      if (patch.leaderboardEnabled !== undefined) u.leaderboard_enabled = patch.leaderboardEnabled;
      if (patch.hiddenQuests !== undefined) u.hidden_quests = patch.hiddenQuests;
      check(await db.from("classes").update(u).eq("id", id));
    },
    async deleteClass(id) {
      check(await db.from("classes").delete().eq("id", id));
    },
    async getClassData(classId) {
      const st = check(await db.from("students").select("*, users!inner(*)").eq("class_id", classId)) as any[];
      const students = st.map((s) => toProfile({ ...one(s.users), students: s }));
      const ids = students.map((s) => s.id);
      if (!ids.length) return { students, progress: [], submissions: [] };
      const [p, s] = await Promise.all([
        db.from("student_progress").select("*").in("student_id", ids),
        db.from("submissions").select("*").in("student_id", ids).order("created_at"),
      ]);
      return { students, progress: check(p).map(toProgress), submissions: check(s).map(toSub) };
    },
    async getStudent(id) {
      const p = await profile(id);
      if (!p) return null;
      return { profile: p, progress: await this.getProgress(id), submissions: await this.getSubmissions(id) };
    },
    async listTaskSets(teacherId) {
      return check(await db.from("ai_generations").select("*, questions(*)").eq("teacher_id", teacherId).order("created_at", { ascending: false })).map(toTaskSet);
    },
    async saveTaskSet(ts) {
      check(
        await db.from("ai_generations").upsert({ id: ts.id, teacher_id: ts.teacherId, class_id: ts.classId, title: ts.title, params: ts.params, published: ts.published, created_at: ts.createdAt }),
      );
      check(await db.from("questions").delete().eq("generation_id", ts.id));
      if (ts.questions.length)
        check(
          await db.from("questions").insert(
            ts.questions.map((q, i) => ({
              generation_id: ts.id,
              position: i,
              type: q.type,
              question: q.prompt,
              options: "options" in q ? q.options ?? null : "pairs" in q ? q.pairs : "items" in q ? q.items : null,
              correct_answer: "answer" in q ? q.answer ?? null : "answers" in q ? q.answers ?? null : "fixAnswer" in q ? q.fixAnswer : null,
              difficulty: q.difficulty,
              payload: q,
            })),
          ),
        );
      return ts;
    },
    async deleteTaskSet(id) {
      check(await db.from("ai_generations").delete().eq("id", id));
    },
  };
}
