import { NextResponse } from "next/server";
import { geminiEnabled, geminiText } from "@/lib/ai/gemini";
import { assistantSystem } from "@/lib/ai/prompts";
import { mockAssistant } from "@/lib/ai/mock";
import type { AssistantReq, AssistantRes } from "@/lib/ai/types";

export async function POST(req: Request) {
  const body = (await req.json()) as AssistantReq;
  body.messages = (body.messages ?? []).slice(-12).map((m) => ({ role: m.role, text: String(m.text).slice(0, 4000) }));
  const mode = body.context?.mode ?? "chat";
  const nextStage = mode === "help" ? Math.min(body.stage, 3) + 1 : body.stage;

  if (geminiEnabled()) {
    try {
      const messages = body.messages.length ? body.messages : [{ role: "user" as const, text: mode === "why_wrong" ? "Неге менің жауабым қате?" : "Көмектесші" }];
      const reply = await geminiText(assistantSystem(body), messages);
      if (reply) return NextResponse.json<AssistantRes>({ reply, stage: nextStage, source: "gemini" });
    } catch (e) {
      console.error("Gemini assistant error:", e);
    }
  }
  const r = mockAssistant(body);
  return NextResponse.json<AssistantRes>({ reply: r.reply, stage: r.stage, source: "demo" });
}
