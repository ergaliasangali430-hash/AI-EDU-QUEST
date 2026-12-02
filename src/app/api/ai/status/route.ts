import { NextResponse } from "next/server";
import { geminiEnabled } from "@/lib/ai/gemini";

export function GET() {
  return NextResponse.json({ gemini: geminiEnabled() });
}
