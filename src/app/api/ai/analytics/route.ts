import { NextResponse } from "next/server";
import { geminiEnabled, geminiText } from "@/lib/ai/gemini";
import { analyticsPrompt, analyticsSystem } from "@/lib/ai/prompts";
import { mockAnalytics } from "@/lib/ai/mock";
import type { AnalyticsReq, AnalyticsRes } from "@/lib/ai/types";

export async function POST(req: Request) {
  const body = (await req.json()) as AnalyticsReq;
  if (geminiEnabled()) {
    try {
      const text = await geminiText(analyticsSystem(body.lang), [{ role: "user", text: analyticsPrompt(body) }], 0.4);
      if (text) return NextResponse.json<AnalyticsRes>({ text, source: "gemini" });
    } catch (e) {
      console.error("Gemini analytics error:", e);
    }
  }
  return NextResponse.json<AnalyticsRes>({ text: mockAnalytics(body), source: "demo" });
}
