import { lessons, t, type Lang, type Pair } from "./lessons";
export type AISettings = { key: string; model: string };
export async function askModel(
  settings: AISettings,
  instruction: string,
  context: object,
) {
  const result = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    signal: AbortSignal.timeout(8000),
    headers: {
      Authorization: "Bearer " + settings.key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: settings.model,
      store: false,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: instruction },
        { role: "user", content: JSON.stringify(context) },
      ],
    }),
  });
  if (!result.ok) throw Error("provider");
  const data: any = await result.json();
  return JSON.parse(data.choices[0].message.content);
}
export async function lessonHint(
  settings: AISettings,
  n: number,
  lang: Lang,
  errors: number,
  kind: string,
  level: number,
): Promise<number> {
  const l = lessons[n - 1];
  const result = await askModel(
    settings,
    "You are a tutor for grade 3. Choose one supplied and teacher-approved hint suited to the current error. Return JSON with a single integer index field, 0 to 2.",
    {
      lesson: l.topic,
      language: lang,
      errors,
      kind,
      level,
      hints: l.hint.map((h) => t(h, lang)),
    },
  );
  if (!Number.isInteger(result.index) || result.index < 0 || result.index > 2)
    throw Error("format");
  return result.index;
}
export async function teacherDraft(
  settings: AISettings,
  n: number,
): Promise<{ title: Pair; instruction: Pair }> {
  const l = lessons[n - 1];
  const r = await askModel(
    settings,
    "Write a child-friendly grade 3 task. Preserve the given mechanics, scene, objective and page reference. Do not reveal the answer. Return JSON with title and instruction, both arrays [Russian, Kazakh]. No markup, URLs, personal information or additional fields.",
    {
      source: {
        textbook: "Цифрлық сауаттылық, 2021",
        page: l.page,
        paragraph: l.par,
      },
      topic: l.topic,
      goal: l.goal,
      mechanic: l.type,
      scene: l.type === "loop" ? l.size : l.steps,
    },
  );
  const pair = (x: unknown, max: number): x is Pair =>
    Array.isArray(x) &&
    x.length === 2 &&
    x.every(
      (z) =>
        typeof z === "string" &&
        z.trim().length > 2 &&
        z.length <= max &&
        !/[<>@]|https?:/i.test(z),
    );
  if (!pair(r.title, 120) || !pair(r.instruction, 600)) throw Error("format");
  return { title: r.title, instruction: r.instruction };
}
