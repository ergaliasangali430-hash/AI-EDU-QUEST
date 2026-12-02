"use client";
import { useEffect, useRef, useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { RichText } from "./rich-text";
import { useApp } from "./providers";
import { STAGES, type AssistantContext, type AssistantReq, type AssistantRes } from "@/lib/ai/types";

export interface ChatMsg {
  role: "user" | "model";
  text: string;
  tag?: string;
}

export async function askAssistant(req: AssistantReq): Promise<AssistantRes> {
  const r = await fetch("/api/ai/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(req) });
  if (!r.ok) throw new Error("AI error");
  return r.json();
}

export function ChatBubble({ m }: { m: ChatMsg }) {
  return m.role === "user" ? (
    <div className="ml-auto w-fit max-w-[85%] animate-rise whitespace-pre-wrap rounded-2xl rounded-br-md bg-brand px-4 py-2.5 font-semibold text-white">{m.text}</div>
  ) : (
    <div className="flex max-w-[95%] animate-rise gap-2">
      <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand to-fuchsia-500 text-base">🤖</span>
      <div className="min-w-0 rounded-2xl rounded-tl-md bg-white px-4 py-3 text-[15px] font-medium shadow-sm ring-1 ring-ink/5">
        {m.tag && <div className="mb-1 text-[11px] font-black uppercase tracking-wider text-brand">{m.tag}</div>}
        <RichText text={m.text} />
      </div>
    </div>
  );
}

export function Typing() {
  return (
    <div className="flex items-center gap-2 text-sm font-bold text-ink/40">
      <span className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-brand to-fuchsia-500">🤖</span>
      <span className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-2 animate-bounce rounded-full bg-brand/60" style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
      </span>
    </div>
  );
}

/** AI help panel attached to a task: escalates Explanation → Hint → Example → Direction. */
export function TaskHelper({ ctx, resetKey, wrong }: { ctx: AssistantContext; resetKey: string; wrong: string | null }) {
  const { tr, lang, gemini } = useApp();
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [stage, setStage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMsgs([]);
    setStage(0);
  }, [resetKey]);
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);

  async function run(mode: AssistantContext["mode"], userText?: string) {
    if (busy) return;
    const history: ChatMsg[] = userText ? [...msgs, { role: "user", text: userText }] : msgs;
    if (userText) setMsgs(history);
    setBusy(true);
    try {
      const res = await askAssistant({
        lang,
        stage,
        messages: history.map(({ role, text }) => ({ role, text })),
        context: { ...ctx, mode, wrong: wrong ?? undefined },
      });
      const tag = mode === "help" ? `${stage + 1}/4 · ${STAGES[Math.min(stage, 3)][lang]}` : mode === "why_wrong" ? tr("Қатені талдау", "Разбор ошибки") : undefined;
      setMsgs([...history, { role: "model", text: res.reply, tag }]);
      if (mode === "help") setStage(res.stage);
    } catch {
      setMsgs([...history, { role: "model", text: tr("Кешір, қазір жауап бере алмадым. Қайта көрші.", "Извини, сейчас не получилось ответить. Попробуй ещё раз.") }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card flex h-full max-h-[75dvh] flex-col overflow-hidden lg:max-h-[calc(100dvh-8rem)]">
      <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-brand to-fuchsia-500 px-4 py-3 text-white">
        <div className="flex items-center gap-2 font-black">
          <Sparkles size={18} /> AI Edu Assistant
        </div>
        <span className="chip bg-white/20 text-[10px]">{gemini ? "Gemini" : "Demo AI"}</span>
      </div>
      <div className="flex gap-1 px-4 pt-3" aria-label="help stages">
        {STAGES.map((s, i) => (
          <div key={i} className="flex-1">
            <div className={`h-1.5 rounded-full ${i < stage ? "bg-brand" : "bg-ink/10"}`} />
            <div className={`mt-1 truncate text-[10px] font-black ${i < stage ? "text-brand" : "text-ink/35"}`}>{s[lang]}</div>
          </div>
        ))}
      </div>
      <div ref={box} className="scrollbar-thin flex-1 space-y-3 overflow-y-auto bg-paper/60 p-4">
        {msgs.length === 0 && !busy && (
          <p className="text-sm font-semibold text-ink/50">
            {tr("Қиналып тұрсың ба? «Көмек» батырмасын бас — алдымен түсіндіремін, сосын hint, мысал және бағыт беремін. Дайын жауапты айтпаймын 😉", "Затрудняешься? Нажми «Помощь» — сначала объясню, потом подсказка, пример и направление. Готовый ответ не скажу 😉")}
          </p>
        )}
        {msgs.map((m, i) => (
          <ChatBubble key={i} m={m} />
        ))}
        {busy && <Typing />}
      </div>
      <div className="space-y-2 border-t border-ink/5 p-3">
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary btn-sm flex-1" disabled={busy || stage >= 4} onClick={() => run("help")}>
            💡 {stage >= 4 ? tr("Барлық көмек берілді", "Вся помощь выдана") : `${tr("Көмек", "Помощь")}: ${STAGES[stage][lang]}`}
          </button>
          {wrong !== null && (
            <button className="btn-ghost btn-sm" disabled={busy} onClick={() => run("why_wrong")}>
              🤔 {tr("Неге қате?", "Почему неверно?")}
            </button>
          )}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) {
              run("chat", text.trim());
              setText("");
            }
          }}
        >
          <input className="input py-2 text-sm" placeholder={tr("Сұрағыңды жаз...", "Задай вопрос...")} value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn-primary btn-sm" disabled={busy || !text.trim()} aria-label="send">
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
