"use client";
import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { RichText } from "./rich-text";
import { useApp } from "./providers";
import type { ClassAnalysis } from "@/lib/analytics";
import type { AnalyticsRes } from "@/lib/ai/types";
import type { ClassRoom } from "@/lib/types";

export function AiInsight({ cls, a, auto = false }: { cls: ClassRoom; a: ClassAnalysis; auto?: boolean }) {
  const { tr, lang, gemini } = useApp();
  const [text, setText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    try {
      const weak = [...a.byTopic].filter((t) => t.answers > 0).sort((x, y) => x.value - y.value).slice(0, 3);
      const r = await fetch("/api/ai/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang,
          className: cls.name,
          average: a.average,
          weakTopics: weak.map((w) => ({ title: w.name.replace(/^\S+\s/, ""), pct: w.value })),
          hardQuestions: a.hardest.slice(0, 3).map((h) => ({ text: h.text, pct: h.pct })),
          inactive: a.rows.filter((r) => !r.active).map((r) => r.name),
          top: a.rows.slice(0, 3).map((r) => r.name),
        }),
      });
      const d = (await r.json()) as AnalyticsRes;
      setText(d.text);
    } catch {
      setText(tr("AI талдауы қазір қолжетімсіз.", "AI-анализ сейчас недоступен."));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    setText(null);
    if (auto && a.answered > 0) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cls.id, lang]);

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-brand to-fuchsia-500 px-5 py-3 text-white">
        <div className="flex items-center gap-2 font-black">
          <Sparkles size={18} /> {tr("AI аналитика", "AI-аналитика")} · {cls.name}
        </div>
        <span className="chip bg-white/20 text-[10px]">{gemini ? "Gemini" : "Demo AI"}</span>
      </div>
      <div className="p-5">
        {text ? (
          <div className="font-medium">
            <RichText text={text} />
          </div>
        ) : (
          <p className="font-semibold text-ink/55">
            {a.answered === 0 ? tr("Талдау үшін әзірге дерек жоқ.", "Пока недостаточно данных для анализа.") : tr("AI сыныптың нәтижелерін талдап, әлсіз тақырыптарды анықтайды.", "AI проанализирует результаты класса и найдёт слабые темы.")}
          </p>
        )}
        <button className="btn-primary btn-sm mt-4" onClick={run} disabled={busy || a.answered === 0}>
          {busy ? tr("Талдап жатыр...", "Анализирую...") : text ? tr("Қайта талдау", "Обновить анализ") : tr("AI талдау жасау", "Запустить AI-анализ")}
        </button>
      </div>
    </div>
  );
}
