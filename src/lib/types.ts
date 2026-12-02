export type Lang = "kk" | "ru";
export type L = { kk: string; ru: string };

export type Role = "student" | "teacher";
export type Difficulty = "easy" | "medium" | "hard";

export type QuestionType =
  | "test"
  | "match"
  | "dragdrop"
  | "fill"
  | "output"
  | "bugfix"
  | "logic"
  | "minigame";

interface BaseQuestion {
  id: string;
  difficulty: Difficulty;
  prompt: string;
  /** Short explanation of the idea (shown after answering / used by AI). */
  explain?: string;
  /** A gentle hint that never reveals the answer. */
  hint?: string;
}

export interface TestQuestion extends BaseQuestion {
  type: "test";
  code?: string;
  options: string[];
  answer: number;
}
export interface MatchQuestion extends BaseQuestion {
  type: "match";
  pairs: [string, string][];
}
export interface DragDropQuestion extends BaseQuestion {
  type: "dragdrop";
  /** Items in the CORRECT order. Shown shuffled. */
  items: string[];
}
export interface FillQuestion extends BaseQuestion {
  type: "fill";
  /** Code containing exactly one "___" blank. */
  code: string;
  answers: string[];
}
export interface OutputQuestion extends BaseQuestion {
  type: "output";
  code: string;
  answers: string[];
}
export interface BugfixQuestion extends BaseQuestion {
  type: "bugfix";
  code: string;
  bugLine: number; // 0-based
  fixes: string[];
  fixAnswer: number;
}
export interface LogicQuestion extends BaseQuestion {
  type: "logic";
  options?: string[];
  answer?: number;
  answers?: string[];
}
export type MiniGame =
  | { kind: "binary"; target: number; bits: number }
  | { kind: "sort"; buckets: [string, string]; items: { text: string; bucket: 0 | 1 }[] };
export interface MiniGameQuestion extends BaseQuestion {
  type: "minigame";
  game: MiniGame;
}

export type Question =
  | TestQuestion
  | MatchQuestion
  | DragDropQuestion
  | FillQuestion
  | OutputQuestion
  | BugfixQuestion
  | LogicQuestion
  | MiniGameQuestion;

export interface Level {
  id: string;
  title: L;
  boss?: boolean;
  /** Short theory shown before the level and used by the AI assistant. */
  theory?: string;
  /** Example used by the AI assistant at the "example" step. */
  example?: string;
  questions: Question[];
}

export interface Quest {
  id: string;
  emoji: string;
  title: L;
  description: L;
  grades: number[];
  /** tailwind gradient classes */
  color: string;
  /** subject area used for achievements / analytics */
  area: "info" | "hardware" | "files" | "cyber" | "algo" | "logic" | "process" | "flowchart" | "python";
  levels: Level[];
}

export interface PlannedTopic {
  grade: number;
  title: L;
}

/* ---------------- persisted entities ---------------- */

export interface Profile {
  id: string;
  role: Role | null;
  firstName: string;
  lastName: string;
  email: string;
  avatar: string;
  createdAt: string;
  // student
  grade?: number | null;
  school?: string | null;
  classId?: string | null;
  // teacher
  subject?: string | null;
}

export interface LevelProgress {
  studentId: string;
  questId: string;
  levelId: string;
  score: number; // best %, 0..100
  xp: number; // best xp for this level
  completed: boolean;
  attempts: number;
  updatedAt: string;
}

export interface Submission {
  studentId: string;
  questId: string;
  levelId: string;
  questionId: string;
  questionText: string;
  correct: boolean;
  timeMs: number;
  createdAt: string;
}

export interface ClassRoom {
  id: string;
  name: string;
  grade: number;
  teacherId: string;
  code: string;
  leaderboardEnabled: boolean;
  hiddenQuests: string[];
  createdAt: string;
}

export interface GenParams {
  grade: number;
  topic: string;
  section: string;
  difficulty: Difficulty;
  count: number;
  lang: Lang;
  type: Exclude<QuestionType, "minigame">;
}

export interface TaskSet {
  id: string;
  teacherId: string;
  classId: string | null;
  title: string;
  params: GenParams;
  questions: Question[];
  published: boolean;
  createdAt: string;
}

export interface LeaderRow {
  studentId: string;
  name: string;
  avatar: string;
  xp: number;
}

export interface SignUpData {
  role: Role;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  grade?: number;
  school: string;
  subject?: string;
  classCode?: string;
}

export interface LevelResult {
  studentId: string;
  questId: string;
  levelId: string;
  score: number;
  xp: number;
  completed: boolean;
  submissions: Submission[];
}

export interface ClassData {
  students: Profile[];
  progress: LevelProgress[];
  submissions: Submission[];
}

type DistributiveOmit<T, K extends keyof never> = T extends unknown ? Omit<T, K> : never;
/** A question without id (as produced by AI / templates). */
export type QuestionDraft = DistributiveOmit<Question, "id">;
