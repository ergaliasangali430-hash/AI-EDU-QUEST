"use client";
/** Interactive task renderers for all 8 task types from the spec (§8). */
import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { normalize, shuffle } from "@/lib/game";
import type {
  BugfixQuestion,
  DragDropQuestion,
  FillQuestion,
  LogicQuestion,
  MatchQuestion,
  MiniGameQuestion,
  OutputQuestion,
  Question,
  TestQuestion,
} from "@/lib/types";
import { useApp } from "./providers";

export interface Verdict {
  correct: boolean;
  given: string;
}
interface P<Q> {
  q: Q;
  done: Verdict | null;
  onSubmit: (v: Verdict) => void;
}

const seedOf = (id: string) => (Array.from(id).reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) >>> 0) / 4294967295;

function CheckBtn({ disabled, onClick }: { disabled?: boolean; onClick: () => void }) {
  const { tr } = useApp();
  return (
    <button className="btn-ok mt-5 w-full text-base sm:w-auto sm:min-w-48" disabled={disabled} onClick={onClick}>
      {tr("Тексеру", "Проверить")}
    </button>
  );
}

export function Code({ code }: { code: string }) {
  return <pre className="code mt-4 whitespace-pre text-sm sm:text-[15px]">{code}</pre>;
}

/* ---------------- 8.1 Test + 8.7 Logic (options) ---------------- */
function Options({ options, answer, done, onSubmit, qid }: { options: string[]; answer: number; done: Verdict | null; onSubmit: (v: Verdict) => void; qid: string }) {
  const [sel, setSel] = useState<number | null>(null);
  useEffect(() => setSel(null), [qid]);
  return (
    <>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {options.map((o, i) => {
          const isSel = sel === i;
          const state = done ? (i === answer && done.correct ? "ok" : isSel && !done.correct ? "bad" : "") : "";
          return (
            <button
              key={i}
              disabled={!!done}
              onClick={() => setSel(i)}
              className={`flex items-center gap-3 rounded-2xl border-2 border-b-4 px-4 py-3.5 text-left font-bold transition ${
                state === "ok" ? "border-ok bg-ok/10" : state === "bad" ? "animate-shake border-bad bg-bad/10" : isSel ? "border-brand bg-brand-soft" : "border-ink/10 bg-white hover:border-brand/40"
              }`}
            >
              <span className={`grid size-8 shrink-0 place-items-center rounded-xl text-sm font-black ${isSel ? "bg-brand text-white" : "bg-ink/5"}`}>{"ABCDEF"[i]}</span>
              <span className="whitespace-pre-wrap">{o}</span>
            </button>
          );
        })}
      </div>
      {!done && <CheckBtn disabled={sel === null} onClick={() => onSubmit({ correct: sel === answer, given: options[sel!] })} />}
    </>
  );
}

function TestTask({ q, done, onSubmit }: P<TestQuestion>) {
  return (
    <>
      {q.code && <Code code={q.code} />}
      <Options qid={q.id} options={q.options} answer={q.answer} done={done} onSubmit={onSubmit} />
    </>
  );
}

function TextAnswer({ answers, done, onSubmit, multiline, placeholder, qid }: { answers: string[]; done: Verdict | null; onSubmit: (v: Verdict) => void; multiline?: boolean; placeholder: string; qid: string }) {
  const [v, setV] = useState("");
  useEffect(() => setV(""), [qid]);
  const submit = () => onSubmit({ correct: answers.some((a) => normalize(a) === normalize(v)), given: v });
  const cls = `input mt-5 font-mono text-lg ${done ? (done.correct ? "border-ok bg-ok/10" : "animate-shake border-bad bg-bad/10") : ""}`;
  return (
    <>
      {multiline ? (
        <textarea rows={3} className={cls} value={v} disabled={!!done} onChange={(e) => setV(e.target.value)} placeholder={placeholder} />
      ) : (
        <input className={cls} value={v} disabled={!!done} onChange={(e) => setV(e.target.value)} placeholder={placeholder} onKeyDown={(e) => e.key === "Enter" && v.trim() && !done && submit()} />
      )}
      {!done && <CheckBtn disabled={!v.trim()} onClick={submit} />}
    </>
  );
}

function LogicTask({ q, done, onSubmit }: P<LogicQuestion>) {
  const { tr } = useApp();
  if (q.options && q.answer !== undefined) return <Options qid={q.id} options={q.options} answer={q.answer} done={done} onSubmit={onSubmit} />;
  return <TextAnswer qid={q.id} answers={q.answers ?? []} done={done} onSubmit={onSubmit} placeholder={tr("Жауабыңды жаз...", "Напиши ответ...")} />;
}

/* ---------------- 8.5 Output ---------------- */
function OutputTask({ q, done, onSubmit }: P<OutputQuestion>) {
  const { tr } = useApp();
  return (
    <>
      <Code code={q.code} />
      <div className="mt-4 flex items-center gap-2 text-sm font-extrabold text-ink/50">🖨️ {tr("Экранға шығатын нәтиже:", "Вывод на экран:")}</div>
      <TextAnswer qid={q.id} answers={q.answers} done={done} onSubmit={onSubmit} multiline={q.answers[0]?.includes(" ")} placeholder=">>> " />
    </>
  );
}

/* ---------------- 8.4 Fill the code ---------------- */
function FillTask({ q, done, onSubmit }: P<FillQuestion>) {
  const [v, setV] = useState("");
  useEffect(() => setV(""), [q.id]);
  const [before, after] = q.code.split("___");
  const submit = () => onSubmit({ correct: q.answers.some((a) => normalize(a) === normalize(v)), given: v });
  return (
    <>
      <pre className="code mt-4 whitespace-pre text-sm sm:text-[15px]">
        {before}
        <input
          aria-label="blank"
          value={v}
          disabled={!!done}
          onChange={(e) => setV(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && v.trim() && !done && submit()}
          size={Math.max(4, v.length + 1)}
          className={`mx-0.5 rounded-md border-b-2 px-1.5 py-0.5 font-mono font-bold outline-none ${done ? (done.correct ? "border-ok bg-ok/30 text-white" : "border-bad bg-bad/30 text-white") : "border-xp bg-white/10 text-xp focus:bg-white/20"}`}
          autoFocus
        />
        {after}
      </pre>
      {!done && <CheckBtn disabled={!v.trim()} onClick={submit} />}
    </>
  );
}

/* ---------------- 8.6 Find the bug ---------------- */
function BugfixTask({ q, done, onSubmit }: P<BugfixQuestion>) {
  const { tr } = useApp();
  const [line, setLine] = useState<number | null>(null);
  const [fix, setFix] = useState<number | null>(null);
  useEffect(() => {
    setLine(null);
    setFix(null);
  }, [q.id]);
  const lines = q.code.split("\n");
  return (
    <>
      <div className="mt-4 text-sm font-extrabold text-ink/50">1. {tr("Қатесі бар жолды бас:", "Нажми на строку с ошибкой:")}</div>
      <div className="code mt-2 p-2">
        {lines.map((l, i) => (
          <button
            key={i}
            disabled={!!done}
            onClick={() => {
              setLine(i);
              setFix(null);
            }}
            className={`flex w-full gap-3 rounded-lg px-2 py-1 text-left font-mono transition ${
              done && i === q.bugLine ? (done.correct ? "bg-ok/30" : "bg-bad/30") : line === i ? "bg-xp/25 ring-1 ring-xp" : "hover:bg-white/10"
            }`}
          >
            <span className="w-5 select-none text-right text-white/30">{i + 1}</span>
            <span className="whitespace-pre">{l || " "}</span>
          </button>
        ))}
      </div>
      {line !== null && (
        <div className="animate-rise">
          <div className="mt-4 text-sm font-extrabold text-ink/50">
            2. {tr(`${line + 1}-жолды қалай түзетесің?`, `Как исправить строку ${line + 1}?`)}
          </div>
          <div className="mt-2 grid gap-2">
            {q.fixes.map((f, i) => (
              <button
                key={i}
                disabled={!!done}
                onClick={() => setFix(i)}
                className={`whitespace-pre rounded-2xl border-2 px-4 py-2.5 text-left font-mono text-sm font-bold ${fix === i ? "border-brand bg-brand-soft" : "border-ink/10 bg-white hover:border-brand/40"}`}
              >
                {f.trimEnd()}
              </button>
            ))}
          </div>
        </div>
      )}
      {!done && <CheckBtn disabled={line === null || fix === null} onClick={() => onSubmit({ correct: line === q.bugLine && fix === q.fixAnswer, given: `${tr("жол", "строка")} ${line! + 1}: ${showIndent(q.fixes[fix!])}` })} />}
    </>
  );
}

/* ---------------- 8.2 Matching ---------------- */
const PAIR_COLORS = ["bg-sky-100 border-sky-400", "bg-amber-100 border-amber-400", "bg-pink-100 border-pink-400", "bg-lime-100 border-lime-500", "bg-violet-100 border-violet-400", "bg-teal-100 border-teal-400"];
function MatchTask({ q, done, onSubmit }: P<MatchQuestion>) {
  const { tr } = useApp();
  const right = useMemo(() => shuffle(q.pairs.map((p, i) => ({ text: p[1], i })), seedOf(q.id)), [q]);
  const [pick, setPick] = useState<number | null>(null);
  const [map, setMap] = useState<Record<number, number>>({}); // left idx → right original idx
  useEffect(() => {
    setPick(null);
    setMap({});
  }, [q.id]);
  const usedRight = new Map(Object.entries(map).map(([l, r]) => [r, Number(l)]));
  const color = (l: number) => PAIR_COLORS[Object.keys(map).map(Number).sort().indexOf(l) % PAIR_COLORS.length];

  return (
    <>
      <p className="mt-2 text-sm font-semibold text-ink/50">{tr("Сол жақтан біреуін, сосын оң жақтан сәйкесін бас.", "Нажми элемент слева, затем подходящий справа.")}</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="space-y-2">
          {q.pairs.map((p, l) => {
            const paired = map[l] !== undefined;
            const wrong = done && paired && map[l] !== l;
            return (
              <button
                key={l}
                disabled={!!done}
                onClick={() => {
                  if (paired) {
                    const m = { ...map };
                    delete m[l];
                    setMap(m);
                  } else setPick(l);
                }}
                className={`w-full rounded-2xl border-2 px-3 py-3 text-left text-sm font-extrabold transition ${
                  done ? (wrong ? "border-bad bg-bad/10" : "border-ok bg-ok/10") : paired ? color(l) : pick === l ? "border-brand bg-brand-soft ring-4 ring-brand/15" : "border-ink/10 bg-white hover:border-brand/40"
                }`}
              >
                {p[0]}
              </button>
            );
          })}
        </div>
        <div className="space-y-2">
          {right.map((r) => {
            const l = usedRight.get(r.i);
            return (
              <button
                key={r.i}
                disabled={!!done || pick === null || l !== undefined}
                onClick={() => {
                  if (pick === null) return;
                  setMap({ ...map, [pick]: r.i });
                  setPick(null);
                }}
                className={`w-full rounded-2xl border-2 px-3 py-3 text-left text-sm font-bold transition ${
                  l !== undefined ? (done ? (l === r.i ? "border-ok bg-ok/10" : "border-bad bg-bad/10") : color(l)) : pick !== null ? "border-dashed border-brand/50 bg-white hover:bg-brand-soft" : "border-ink/10 bg-white"
                }`}
              >
                {r.text}
              </button>
            );
          })}
        </div>
      </div>
      {!done && (
        <CheckBtn
          disabled={Object.keys(map).length !== q.pairs.length}
          onClick={() => onSubmit({ correct: q.pairs.every((_, l) => map[l] === l), given: q.pairs.map((p, l) => `${p[0]} → ${q.pairs[map[l]]?.[1]}`).join("; ") })}
        />
      )}
    </>
  );
}

/* ---------------- 8.3 Drag & Drop ordering ---------------- */
function DragDropTask({ q, done, onSubmit }: P<DragDropQuestion>) {
  const { tr } = useApp();
  const initial = useMemo(() => {
    let s = shuffle(q.items.map((t, i) => ({ t, i })), seedOf(q.id));
    if (s.every((x, k) => x.i === k)) s = [...s.slice(1), s[0]];
    return s;
  }, [q]);
  const [list, setList] = useState(initial);
  const [drag, setDrag] = useState<number | null>(null);
  useEffect(() => setList(initial), [initial]);
  const move = (from: number, to: number) => {
    if (to < 0 || to >= list.length) return;
    const l = [...list];
    const [x] = l.splice(from, 1);
    l.splice(to, 0, x);
    setList(l);
  };
  const isCode = q.items.some((x) => /^\s{2,}|[=():]/.test(x));
  return (
    <>
      <p className="mt-2 text-sm font-semibold text-ink/50">{tr("Элементтерді сүйреп немесе ↑↓ батырмаларымен орналастыр.", "Перетаскивай элементы или используй кнопки ↑↓.")}</p>
      <ol className="mt-4 space-y-2">
        {list.map((it, k) => (
          <li
            key={it.i}
            draggable={!done}
            onDragStart={() => setDrag(k)}
            onDragOver={(e) => {
              e.preventDefault();
              if (drag !== null && drag !== k) {
                move(drag, k);
                setDrag(k);
              }
            }}
            onDragEnd={() => setDrag(null)}
            className={`flex items-center gap-2 rounded-2xl border-2 bg-white px-3 py-2.5 transition ${
              done ? (it.i === k ? "border-ok bg-ok/10" : "border-bad bg-bad/10") : drag === k ? "scale-[1.02] border-brand shadow-lg" : "border-ink/10"
            } ${!done ? "cursor-grab active:cursor-grabbing" : ""}`}
          >
            <GripVertical size={18} className="shrink-0 text-ink/30" />
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-ink/5 text-xs font-black">{k + 1}</span>
            <span className={`flex-1 font-bold ${isCode ? "whitespace-pre font-mono text-sm" : ""}`}>{it.t}</span>
            {!done && (
              <span className="flex gap-1">
                <button className="rounded-lg p-1.5 hover:bg-ink/5 disabled:opacity-20" disabled={k === 0} onClick={() => move(k, k - 1)} aria-label="up">
                  <ArrowUp size={16} />
                </button>
                <button className="rounded-lg p-1.5 hover:bg-ink/5 disabled:opacity-20" disabled={k === list.length - 1} onClick={() => move(k, k + 1)} aria-label="down">
                  <ArrowDown size={16} />
                </button>
              </span>
            )}
          </li>
        ))}
      </ol>
      {!done && <CheckBtn onClick={() => onSubmit({ correct: list.every((x, k) => x.i === k), given: list.map((x) => x.t.trim()).join(" → ") })} />}
    </>
  );
}

/* ---------------- 8.8 Mini games ---------------- */
function BinaryGame({ q, done, onSubmit }: P<MiniGameQuestion>) {
  const { tr } = useApp();
  const g = q.game as Extract<MiniGameQuestion["game"], { kind: "binary" }>;
  const [bits, setBits] = useState<number[]>(Array(g.bits).fill(0));
  useEffect(() => setBits(Array(g.bits).fill(0)), [q.id, g.bits]);
  const value = bits.reduce((s, b, i) => s + b * 2 ** (g.bits - 1 - i), 0);
  return (
    <>
      <div className="mt-5 rounded-3xl bg-night p-6 text-center text-white">
        <div className="text-sm font-bold text-white/50">{tr("Мақсат", "Цель")}</div>
        <div className="text-5xl font-black text-xp">{g.target}</div>
        <div className="mt-6 flex justify-center gap-2 sm:gap-3">
          {bits.map((b, i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <span className="text-xs font-bold text-white/40">{2 ** (g.bits - 1 - i)}</span>
              <button
                disabled={!!done}
                onClick={() => setBits(bits.map((x, k) => (k === i ? 1 - x : x)))}
                className={`grid size-14 place-items-center rounded-2xl border-b-4 font-mono text-2xl font-black transition sm:size-16 ${b ? "border-emerald-700 bg-emerald-400 text-night shadow-[0_0_24px] shadow-emerald-400/60" : "border-white/10 bg-white/10 text-white/60"}`}
              >
                {b}
              </button>
            </div>
          ))}
        </div>
        <div className={`mt-6 text-lg font-black ${value === g.target ? "text-emerald-300" : "text-white/70"}`}>
          = {value} {value === g.target ? "✓" : ""}
        </div>
      </div>
      {!done && <CheckBtn onClick={() => onSubmit({ correct: value === g.target, given: `${bits.join("")} = ${value}` })} />}
    </>
  );
}

function SortGame({ q, done, onSubmit }: P<MiniGameQuestion>) {
  const { tr } = useApp();
  const g = q.game as Extract<MiniGameQuestion["game"], { kind: "sort" }>;
  const items = useMemo(() => shuffle(g.items.map((it, i) => ({ ...it, i })), seedOf(q.id)), [q, g.items]);
  const [placed, setPlaced] = useState<Record<number, 0 | 1>>({});
  const [sel, setSel] = useState<number | null>(null);
  const [sec, setSec] = useState(0);
  useEffect(() => {
    setPlaced({});
    setSel(null);
    setSec(0);
  }, [q.id]);
  useEffect(() => {
    if (done) return;
    const t = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [done]);
  const put = (bucket: 0 | 1) => {
    if (sel === null) return;
    setPlaced({ ...placed, [sel]: bucket });
    setSel(null);
  };
  const pool = items.filter((it) => placed[it.i] === undefined);
  return (
    <>
      <div className="mt-4 flex items-center justify-between text-sm font-extrabold text-ink/50">
        <span>{tr("Затты таңдап, оны дұрыс себетке сал", "Выбери элемент и положи в нужную корзину")}</span>
        <span className="chip bg-ink/5 text-ink">⏱ {sec} {tr("сек", "сек")}</span>
      </div>
      <div className="mt-3 flex min-h-14 flex-wrap gap-2 rounded-2xl bg-ink/5 p-3">
        {pool.map((it) => (
          <button
            key={it.i}
            draggable
            onDragStart={() => setSel(it.i)}
            onClick={() => setSel(it.i)}
            className={`rounded-xl border-2 px-3 py-2 text-sm font-extrabold transition ${sel === it.i ? "-translate-y-1 border-brand bg-brand text-white shadow-lg" : "border-ink/10 bg-white hover:border-brand/40"}`}
          >
            {it.text}
          </button>
        ))}
        {pool.length === 0 && <span className="m-auto text-sm font-bold text-ink/40">✓ {tr("Барлығы орналастырылды", "Всё разложено")}</span>}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {([0, 1] as const).map((b) => (
          <div
            key={b}
            onClick={() => put(b)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => put(b)}
            className={`min-h-36 rounded-3xl border-2 border-dashed p-3 transition ${sel !== null ? "cursor-pointer border-brand bg-brand-soft/60" : "border-ink/15 bg-white"}`}
          >
            <div className="mb-2 text-center font-black">{b === 0 ? "🅰️" : "🅱️"} {g.buckets[b]}</div>
            <div className="flex flex-wrap gap-1.5">
              {items
                .filter((it) => placed[it.i] === b)
                .map((it) => (
                  <button
                    key={it.i}
                    disabled={!!done}
                    onClick={(e) => {
                      e.stopPropagation();
                      const p = { ...placed };
                      delete p[it.i];
                      setPlaced(p);
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-extrabold ${done ? (it.bucket === b ? "bg-ok text-white" : "bg-bad text-white") : "bg-ink text-white"}`}
                  >
                    {it.text}
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
      {!done && (
        <CheckBtn disabled={pool.length > 0} onClick={() => onSubmit({ correct: items.every((it) => placed[it.i] === it.bucket), given: items.map((it) => `${it.text}→${g.buckets[placed[it.i]]}`).join("; ") })} />
      )}
    </>
  );
}

export function QuestionView({ q, done, onSubmit }: P<Question>) {
  switch (q.type) {
    case "test":
      return <TestTask q={q} done={done} onSubmit={onSubmit} />;
    case "logic":
      return <LogicTask q={q} done={done} onSubmit={onSubmit} />;
    case "output":
      return <OutputTask q={q} done={done} onSubmit={onSubmit} />;
    case "fill":
      return <FillTask q={q} done={done} onSubmit={onSubmit} />;
    case "bugfix":
      return <BugfixTask q={q} done={done} onSubmit={onSubmit} />;
    case "match":
      return <MatchTask q={q} done={done} onSubmit={onSubmit} />;
    case "dragdrop":
      return <DragDropTask q={q} done={done} onSubmit={onSubmit} />;
    case "minigame":
      return q.game.kind === "binary" ? <BinaryGame q={q} done={done} onSubmit={onSubmit} /> : <SortGame q={q} done={done} onSubmit={onSubmit} />;
  }
}

/** Leading spaces matter in Python: show them as ␣ in plain-text answers. */
const showIndent = (s: string) => s.trimEnd().replace(/^ +/, (m) => "␣".repeat(m.length));

/** Human-readable correct answer — shown only AFTER the student has answered. */
export function correctAnswerText(q: Question): string {
  switch (q.type) {
    case "test":
      return q.options[q.answer];
    case "logic":
      return q.options && q.answer !== undefined ? q.options[q.answer] : (q.answers?.[0] ?? "");
    case "output":
    case "fill":
      return q.answers[0];
    case "bugfix":
      return `${q.bugLine + 1}: ${showIndent(q.fixes[q.fixAnswer])}`;
    case "match":
      return q.pairs.map((p) => `${p[0]} → ${p[1]}`).join("; ");
    case "dragdrop":
      return q.items.map((x) => x.trim()).join(" → ");
    case "minigame":
      return q.game.kind === "binary" ? q.game.target.toString(2).padStart(q.game.bits, "0") : q.game.items.map((it) => `${it.text} → ${q.game.kind === "sort" ? q.game.buckets[it.bucket] : ""}`).join("; ");
  }
}

/** Code shown for the question, if any (used as AI context). */
export const questionCode = (q: Question) => ("code" in q && typeof q.code === "string" ? q.code : undefined);
