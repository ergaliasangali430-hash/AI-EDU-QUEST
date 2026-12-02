"use client";
import { useEffect, useRef, useState } from "react";
import { Send, Trash2 } from "lucide-react";
import { useStudent } from "@/components/student-data";
import { useApp } from "@/components/providers";
import { ChatBubble, Typing, askAssistant, type ChatMsg } from "@/components/ai-chat";
import { PageTitle } from "@/components/ui";

const KEY = "aeq_chat";

export default function Assistant() {
  const { me } = useStudent();
  const { tr, lang, gemini } = useApp();
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      setMsgs(JSON.parse(localStorage.getItem(`${KEY}_${me.id}`) ?? "[]"));
    } catch {
      /* ignore */
    }
  }, [me.id]);
  useEffect(() => {
    localStorage.setItem(`${KEY}_${me.id}`, JSON.stringify(msgs.slice(-40)));
    box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" });
  }, [msgs, me.id]);

  async function send(t: string) {
    if (!t.trim() || busy) return;
    const history: ChatMsg[] = [...msgs, { role: "user", text: t.trim() }];
    setMsgs(history);
    setText("");
    setBusy(true);
    try {
      const r = await askAssistant({ lang, grade: me.grade, stage: 0, messages: history.map(({ role, text }) => ({ role, text })), context: { mode: "chat" } });
      setMsgs([...history, { role: "model", text: r.reply }]);
    } catch {
      setMsgs([...history, { role: "model", text: tr("Кешір, қате шықты. Қайта көр.", "Извини, произошла ошибка. Попробуй ещё раз.") }]);
    } finally {
      setBusy(false);
    }
  }

  const suggestions = [
    tr("Цикл деген не?", "Что такое цикл?"),
    tr("if / else қалай жұмыс істейді?", "Как работает if / else?"),
    tr("Бит пен байттың айырмасы неде?", "Чем бит отличается от байта?"),
    tr("Маған қосымша тапсырма бер", "Дай мне дополнительное задание"),
    tr("Фишингтен қалай сақтанамын?", "Как защититься от фишинга?"),
  ];

  return (
    <div className="flex h-[calc(100dvh-9rem)] flex-col">
      <PageTitle emoji="🤖" title="AI Edu Assistant" sub={tr("Тақырыпты түсіндіремін, кодты талдаймын, hint беремін — бірақ дайын жауапты айтпаймын 😉", "Объясняю темы, разбираю код, даю подсказки — но готовый ответ не скажу 😉")}>
        <div className="flex items-center gap-2">
          <span className={`chip ${gemini ? "bg-ok/15 text-ok-dark" : "bg-ink/10 text-ink/60"}`}>● {gemini ? "Gemini API" : "Demo AI"}</span>
          {msgs.length > 0 && (
            <button className="btn-ghost btn-sm" onClick={() => setMsgs([])}>
              <Trash2 size={14} /> {tr("Тазалау", "Очистить")}
            </button>
          )}
        </div>
      </PageTitle>
      <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
        <div ref={box} className="scrollbar-thin flex-1 space-y-4 overflow-y-auto bg-paper/60 p-4 sm:p-6">
          {msgs.length === 0 && (
            <div className="mx-auto max-w-lg py-8 text-center">
              <div className="animate-float text-6xl">🤖</div>
              <h2 className="mt-4 text-xl font-black">
                {tr("Сәлем", "Привет")}, {me.firstName}!
              </h2>
              <p className="mt-2 font-semibold text-ink/55">{tr("Не туралы білгің келеді? Python кодыңды да жібере аласың — жолма-жол түсіндіремін.", "О чём хочешь узнать? Можешь прислать и код на Python — объясню построчно.")}</p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {suggestions.map((s) => (
                  <button key={s} onClick={() => send(s)} className="rounded-2xl border-2 border-ink/10 bg-white px-3 py-2 text-sm font-bold hover:border-brand/40 hover:bg-brand-soft">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <ChatBubble key={i} m={m} />
          ))}
          {busy && <Typing />}
        </div>
        <form
          className="flex items-end gap-2 border-t border-ink/5 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
        >
          <textarea
            rows={1}
            className="input max-h-40 min-h-12 resize-y py-3"
            placeholder={tr("Сұрағыңды немесе кодыңды жаз... (Shift+Enter — жаңа жол)", "Напиши вопрос или код... (Shift+Enter — новая строка)")}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(text);
              }
            }}
          />
          <button className="btn-primary h-12" disabled={busy || !text.trim()} aria-label="send">
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
