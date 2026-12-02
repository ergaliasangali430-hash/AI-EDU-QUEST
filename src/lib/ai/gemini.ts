import { GoogleGenAI } from "@google/genai";

const KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";

export const geminiEnabled = () => Boolean(KEY);

let ai: GoogleGenAI | null = null;
function client() {
  if (!ai) ai = new GoogleGenAI({ apiKey: KEY! });
  return ai;
}

export async function geminiText(system: string, contents: { role: "user" | "model"; text: string }[], temperature = 0.6) {
  const res = await client().models.generateContent({
    model: MODEL,
    contents: contents.map((c) => ({ role: c.role, parts: [{ text: c.text }] })),
    config: { systemInstruction: system, temperature },
  });
  return (res.text ?? "").trim();
}

export async function geminiJson<T>(system: string, prompt: string, temperature = 0.8): Promise<T> {
  const res = await client().models.generateContent({
    model: MODEL,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: { systemInstruction: system, temperature, responseMimeType: "application/json" },
  });
  const txt = (res.text ?? "").trim().replace(/^```(?:json)?/i, "").replace(/```$/, "");
  return JSON.parse(txt) as T;
}
