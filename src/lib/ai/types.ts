import type { GenParams, Lang, Question } from "../types";

export interface AssistantContext {
  topic?: string;
  level?: string;
  theory?: string;
  example?: string;
  question?: string;
  code?: string;
  hint?: string;
  explain?: string;
  /** what the student answered (for "why is it wrong") */
  wrong?: string;
  mode?: "help" | "why_wrong" | "chat";
}

export interface AssistantReq {
  lang: Lang;
  grade?: number | null;
  /** escalation step for the current task: 0 explanation → 1 hint → 2 example → 3 extra direction */
  stage: number;
  messages: { role: "user" | "model"; text: string }[];
  context?: AssistantContext;
}
export interface AssistantRes {
  reply: string;
  stage: number;
  source: "gemini" | "demo";
}

export interface GenerateRes {
  questions: Question[];
  source: "gemini" | "demo";
  warning?: string;
}
export type GenerateReq = GenParams;

export interface AnalyticsReq {
  lang: Lang;
  className: string;
  average: number;
  weakTopics: { title: string; pct: number }[];
  hardQuestions: { text: string; pct: number }[];
  inactive: string[];
  top: string[];
}
export interface AnalyticsRes {
  text: string;
  source: "gemini" | "demo";
}

export const STAGES = [
  { kk: "Түсіндірме", ru: "Объяснение" },
  { kk: "Hint", ru: "Подсказка" },
  { kk: "Мысал", ru: "Пример" },
  { kk: "Қосымша бағыт", ru: "Доп. направление" },
];
