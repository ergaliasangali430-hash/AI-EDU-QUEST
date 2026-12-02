"use client";
import { useState } from "react";
import type { Question } from "@/lib/types";
import { useApp } from "./providers";
import { DIFF_LABEL, TYPE_LABEL } from "./ui";
import { correctAnswerText } from "./tasks";

const lines = (s: string) => s.split("\n").map((x) => x.replace(/\r$/, "")).filter((x) => x.trim());

/** Read-only preview of a question with the correct answer highlighted (teacher view). */
export function QuestionPreview({ q }: { q: Question }) {
  const { lang, tr } = useApp();
  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        <span className="chip bg-brand-soft text-brand">
          {TYPE_LABEL[q.type][2]} {lang === "ru" ? TYPE_LABEL[q.type][1] : TYPE_LABEL[q.type][0]}
        </span>
        <span className="chip bg-ink/5 text-ink/60">{DIFF_LABEL[q.difficulty][lang === "ru" ? 1 : 0]}</span>
      </div>
      <p className="mt-2 whitespace-pre-line font-black">{q.prompt}</p>
      {"code" in q && q.code && <pre className="code mt-2 p-3 text-xs">{q.code}</pre>}
      {(q.type === "test" || (q.type === "logic" && q.options)) && (
        <ul className="mt-2 grid gap-1 sm:grid-cols-2">
          {q.options!.map((o, i) => (
            <li key={i} className={`rounded-xl px-3 py-1.5 text-sm font-bold ${i === q.answer ? "bg-ok/15 text-ok-dark" : "bg-paper"}`}>
              {"ABCDEF"[i]}) {o}
            </li>
          ))}
        </ul>
      )}
      {!(q.type === "test" || (q.type === "logic" && q.options)) && (
        <p className="mt-2 rounded-xl bg-ok/10 px-3 py-1.5 text-sm font-bold text-ok-dark">
          ✓ {tr("Жауап", "Ответ")}: <span className="font-mono">{correctAnswerText(q)}</span>
        </p>
      )}
      {q.hint && <p className="mt-2 text-xs font-semibold text-ink/50">💡 {q.hint}</p>}
    </div>
  );
}

export function QuestionEditor({ q, onSave, onCancel }: { q: Question; onSave: (q: Question) => void; onCancel: () => void }) {
  const { tr } = useApp();
  const [d, setD] = useState<Question>(structuredClone(q));
  const set = (patch: Partial<Question>) => setD({ ...d, ...patch } as Question);
  const hasOptions = d.type === "test" || (d.type === "logic" && d.options);

  return (
    <div className="space-y-3">
      <div>
        <label className="label">{tr("Сұрақ", "Вопрос")}</label>
        <textarea className="input" rows={2} value={d.prompt} onChange={(e) => set({ prompt: e.target.value })} />
      </div>
      {"code" in d && (d.type !== "test" || d.code !== undefined) && (
        <div>
          <label className="label">{tr("Код", "Код")} {d.type === "fill" && <span className="text-ink/40">({tr("бос орын: ___", "пропуск: ___")})</span>}</label>
          <textarea className="input font-mono text-sm" rows={4} value={d.code ?? ""} onChange={(e) => set({ code: e.target.value } as Partial<Question>)} />
        </div>
      )}
      {hasOptions && (
        <div className="space-y-2">
          <label className="label">{tr("Нұсқалар (дұрысын белгілеңіз)", "Варианты (отметьте верный)")}</label>
          {(d as { options: string[] }).options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="radio" name="correct" className="size-5 accent-ok" checked={(d as { answer?: number }).answer === i} onChange={() => set({ answer: i } as Partial<Question>)} />
              <input
                className="input py-2"
                value={o}
                onChange={(e) => {
                  const opts = [...(d as { options: string[] }).options];
                  opts[i] = e.target.value;
                  set({ options: opts } as Partial<Question>);
                }}
              />
            </div>
          ))}
        </div>
      )}
      {(d.type === "fill" || d.type === "output" || (d.type === "logic" && !d.options)) && (
        <div>
          <label className="label">{tr("Дұрыс жауаптар (әр жолға біреу)", "Верные ответы (по одному в строке)")}</label>
          <textarea className="input font-mono" rows={2} value={(d.answers ?? []).join("\n")} onChange={(e) => set({ answers: lines(e.target.value) } as Partial<Question>)} />
        </div>
      )}
      {d.type === "match" && (
        <div>
          <label className="label">{tr("Жұптар (термин = анықтама)", "Пары (термин = определение)")}</label>
          <textarea
            className="input"
            rows={4}
            value={d.pairs.map((p) => `${p[0]} = ${p[1]}`).join("\n")}
            onChange={(e) => set({ pairs: lines(e.target.value).map((l) => { const [a, ...b] = l.split("="); return [a.trim(), b.join("=").trim()] as [string, string]; }) } as Partial<Question>)}
          />
        </div>
      )}
      {d.type === "dragdrop" && (
        <div>
          <label className="label">{tr("Элементтер (дұрыс ретпен, әр жолға біреу)", "Элементы (в правильном порядке, по строке)")}</label>
          <textarea className="input font-mono text-sm" rows={5} value={d.items.join("\n")} onChange={(e) => set({ items: e.target.value.split("\n").filter((x) => x.trim()) } as Partial<Question>)} />
        </div>
      )}
      {d.type === "bugfix" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">{tr("Қате жол нөмірі", "Номер строки с ошибкой")}</label>
            <input type="number" min={1} className="input" value={d.bugLine + 1} onChange={(e) => set({ bugLine: Math.max(0, Number(e.target.value) - 1) } as Partial<Question>)} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">{tr("Түзету нұсқалары (дұрысын белгілеңіз)", "Варианты исправления (отметьте верный)")}</label>
            {d.fixes.map((f, i) => (
              <div key={i} className="mb-2 flex items-center gap-2">
                <input type="radio" name="fix" className="size-5 accent-ok" checked={d.fixAnswer === i} onChange={() => set({ fixAnswer: i } as Partial<Question>)} />
                <input
                  className="input py-2 font-mono text-sm"
                  value={f}
                  onChange={(e) => {
                    const fx = [...d.fixes];
                    fx[i] = e.target.value;
                    set({ fixes: fx } as Partial<Question>);
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}
      <div>
        <label className="label">Hint</label>
        <input className="input py-2" value={d.hint ?? ""} onChange={(e) => set({ hint: e.target.value || undefined })} />
      </div>
      <div className="flex justify-end gap-2">
        <button className="btn-ghost btn-sm" onClick={onCancel}>{tr("Болдырмау", "Отмена")}</button>
        <button className="btn-ok btn-sm" onClick={() => onSave(d)}>{tr("Сақтау", "Сохранить")}</button>
      </div>
    </div>
  );
}
