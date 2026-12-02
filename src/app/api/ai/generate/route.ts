import { NextResponse } from "next/server";
import { geminiEnabled, geminiJson } from "@/lib/ai/gemini";
import { generatorPrompt, generatorSystem } from "@/lib/ai/prompts";
import { mockGenerate } from "@/lib/ai/mock";
import type { GenerateReq, GenerateRes } from "@/lib/ai/types";
import type { Question, QuestionDraft } from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */
function valid(q: any): boolean {
  if (!q || typeof q.prompt !== "string" || !q.prompt.trim()) return false;
  const arr = (x: any, n = 2) => Array.isArray(x) && x.length >= n && x.every((v: any) => typeof v === "string");
  switch (q.type) {
    case "test":
      return arr(q.options) && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length;
    case "logic":
      return (arr(q.options) && Number.isInteger(q.answer) && q.answer < q.options.length) || arr(q.answers, 1);
    case "match":
      return Array.isArray(q.pairs) && q.pairs.length >= 2 && q.pairs.every((p: any) => arr(p, 2));
    case "dragdrop":
      return arr(q.items, 3);
    case "fill":
      return typeof q.code === "string" && q.code.includes("___") && arr(q.answers, 1);
    case "output":
      return typeof q.code === "string" && arr(q.answers, 1);
    case "bugfix":
      return typeof q.code === "string" && Number.isInteger(q.bugLine) && q.bugLine < q.code.split("\n").length && arr(q.fixes) && Number.isInteger(q.fixAnswer) && q.fixAnswer < q.fixes.length;
  }
  return false;
}

const withIds = (qs: QuestionDraft[]): Question[] =>
  qs.map((q) => ({ ...q, id: `g.${Date.now().toString(36)}.${Math.random().toString(36).slice(2, 8)}` }) as Question);

export async function POST(req: Request) {
  const p = (await req.json()) as GenerateReq;
  p.count = Math.max(1, Math.min(20, Number(p.count) || 5));
  if (!["test", "match", "dragdrop", "fill", "output", "bugfix", "logic"].includes(p.type)) p.type = "test";
  if (!["easy", "medium", "hard"].includes(p.difficulty)) p.difficulty = "medium";
  if (p.lang !== "ru") p.lang = "kk";

  if (geminiEnabled()) {
    try {
      const res = await geminiJson<{ questions: any[] }>(generatorSystem(), generatorPrompt(p));
      const qs = (res.questions ?? []).map((q) => ({ ...q, type: q.type ?? p.type, difficulty: p.difficulty })).filter(valid);
      if (qs.length) {
        const missing = p.count - qs.length;
        const all = missing > 0 ? [...qs, ...mockGenerate({ ...p, count: missing })] : qs.slice(0, p.count);
        return NextResponse.json<GenerateRes>({ questions: withIds(all), source: "gemini", warning: missing > 0 ? `${missing} invalid replaced` : undefined });
      }
    } catch (e) {
      console.error("Gemini generate error:", e);
    }
  }
  return NextResponse.json<GenerateRes>({ questions: withIds(mockGenerate(p)), source: "demo" });
}
