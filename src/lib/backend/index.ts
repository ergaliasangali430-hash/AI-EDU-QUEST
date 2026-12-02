import type {
  ClassData,
  ClassRoom,
  LeaderRow,
  LevelProgress,
  LevelResult,
  Profile,
  Role,
  SignUpData,
  Submission,
  TaskSet,
} from "../types";
import { localBackend } from "./local";
import { supabaseBackend, supabaseConfigured } from "./supabase";

/** Single data-access contract. Two implementations: Supabase (production) and localStorage (demo). */
export interface Backend {
  mode: "supabase" | "demo";
  getSession(): Promise<Profile | null>;
  onAuthChange(cb: () => void): () => void;
  signUp(data: SignUpData): Promise<Profile | null>;
  signIn(email: string, password: string): Promise<Profile>;
  signInWithGoogle(): Promise<void>;
  completeProfile(id: string, data: { role: Role; grade?: number; school: string; subject?: string; firstName: string; lastName: string }): Promise<Profile>;
  signOut(): Promise<void>;
  updateProfile(id: string, patch: Partial<Profile>): Promise<Profile>;

  // student
  getProgress(studentId: string): Promise<LevelProgress[]>;
  getSubmissions(studentId: string): Promise<Submission[]>;
  saveLevelResult(r: LevelResult): Promise<void>;
  saveAchievements(studentId: string, ids: string[]): Promise<void>;
  joinClass(studentId: string, code: string): Promise<ClassRoom>;
  getClass(id: string): Promise<ClassRoom | null>;
  getLeaderboard(classId: string): Promise<LeaderRow[]>;
  getClassTaskSets(classId: string): Promise<TaskSet[]>;

  // teacher
  listClasses(teacherId: string): Promise<ClassRoom[]>;
  createClass(teacherId: string, name: string, grade: number): Promise<ClassRoom>;
  updateClass(id: string, patch: Partial<Pick<ClassRoom, "name" | "grade" | "leaderboardEnabled" | "hiddenQuests">>): Promise<void>;
  deleteClass(id: string): Promise<void>;
  getClassData(classId: string): Promise<ClassData>;
  getStudent(id: string): Promise<{ profile: Profile; progress: LevelProgress[]; submissions: Submission[] } | null>;
  listTaskSets(teacherId: string): Promise<TaskSet[]>;
  saveTaskSet(ts: TaskSet): Promise<TaskSet>;
  deleteTaskSet(id: string): Promise<void>;
}

let instance: Backend | null = null;
export function backend(): Backend {
  if (!instance) instance = supabaseConfigured() ? supabaseBackend() : localBackend();
  return instance;
}
