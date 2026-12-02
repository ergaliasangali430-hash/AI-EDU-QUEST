"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Bot, RotateCcw, X } from "lucide-react";
import { useStudent } from "@/components/student-data";
import { useApp } from "@/components/providers";
import { DIFF_LABEL, Empty, Progress, Spinner, TYPE_LABEL } from "@/components/ui";
import { QuestionView, correctAnswerText, questionCode, type Verdict } from "@/components/tasks";
import { TaskHelper } from "@/components/ai-chat";
import { backend } from "@/lib/backend";
import { BOSS_BONUS, PASS_SCORE, isLevelUnlocked, questionXp, rankFor, resolveQuest, totalXp } from "@/lib/game";
import type { Submission } from "@/lib/types";

type Phase = "intro" | "play" | "result";

export default function LevelPage() {
  const params = useParams<{ questId: string; levelId: string }>();
  const questId = decodeURIComponent(params.questId);
  const { me, progress, taskSets, ready, reload } = useStudent();
  const { tr, lang, toast } = useApp();
  const router = useRouter();

  const quest = useMemo(() => resolveQuest(questId, taskSets), [questId, taskSets]);
  const levelIdx = quest?.levels.findIndex((l) => l.id === params.levelId) ?? -1;
  const level = quest?.levels[levelIdx];

  const [phase, setPhase] = useState<Phase>("intro");
  const [idx, setIdx] = useState(0);
  const [verdicts, setVerdicts] = useState<(Verdict | null)[]>([]);
  const [helpOpen, setHelpOpen] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [result, setResult] = useState<{ score: number; xp: number; gained: number; passed: boolean; rankUp: string | null } | null>(null);
  const started = useRef(Date.now());
  const subs = useRef<Submission[]>([]);

  useEffect(() => {
    setPhase("intro");
    setIdx(0);
    setVerdicts([]);
    setResult(null);
    subs.current = [];
  }, [questId, params.levelId]);

  useEffect(() => {
    started.current = Date.now();
    setReveal(false);
  }, [idx, phase]);

  if (!ready) return <Spinner />;
  if (!quest || !level)
    return (
      <Empty emoji="🧭" title={tr("Деңгей табылмады", "Уровень не найден")}>
        <Link href="/student/quests" className="btn-primary">{tr("Quest-терге", "К квестам")}</Link>
      </Empty>
    );
  if (!isLevelUnlocked(quest, levelIdx, progress))
    return (
      <Empty emoji="🔒" title={tr("Бұл деңгей әзірге жабық", "Этот уровень пока закрыт")} text={tr("Алдыңғы деңгейді аяқтасаң, бұл деңгей ашылады.", "Пройди предыдущий уровень, чтобы открыть этот.")}>
        <Link href={`/student/quest/${encodeURIComponent(quest.id)}`} className="btn-primary">🗺️ Quest Map</Link>
      </Empty>
    );

  const q = level.questions[idx];
  const v = verdicts[idx] ?? null;
  const correctCount = verdicts.filter((x) => x?.correct).length;
  const mapHref = `/student/quest/${encodeURIComponent(quest.id)}`;
  const nextLevel = quest.levels[levelIdx + 1];

  function submit(verdict: Verdict) {
    const nv = [...verdicts];
    nv[idx] = verdict;
    setVerdicts(nv);
    subs.current.push({
      studentId: me.id,
      questId: quest!.id,
      levelId: level!.id,
      questionId: q.id,
      questionText: q.prompt,
      correct: verdict.correct,
      timeMs: Date.now() - started.current,
      createdAt: new Date().toISOString(),
    });
    if (verdict.correct) toast(`+${questionXp(q)} XP ⚡`, "xp");
  }

  async function finish() {
    const score = Math.round((correctCount / level!.questions.length) * 100);
    const passed = score >= PASS_SCORE;
    let xp = level!.questions.reduce((s, qq, i) => s + (verdicts[i]?.correct ? questionXp(qq) : 0), 0);
    if (passed && level!.boss) xp += BOSS_BONUS;
    const prev = progress.find((p) => p.questId === quest!.id && p.levelId === level!.id);
    const gained = Math.max(0, xp - (prev?.xp ?? 0));
    const before = rankFor(totalXp(progress));
    const after = rankFor(totalXp(progress) + gained);
    await backend().saveLevelResult({ studentId: me.id, questId: quest!.id, levelId: level!.id, score, xp, completed: passed, submissions: subs.current });
    subs.current = [];
    setResult({ score, xp, gained, passed, rankUp: after.index > before.index ? `${after.emoji} ${after.id}` : null });
    setPhase("result");
    reload();
  }

  function restart() {
    setIdx(0);
    setVerdicts([]);
    setResult(null);
    setPhase("play");
  }

  /* ---------------- intro ---------------- */
  if (phase === "intro" && level.theory)
    return (
      <div className="mx-auto max-w-2xl">
        <Link href={mapHref} className="mb-4 inline-flex items-center gap-1 text-sm font-extrabold text-ink/50 hover:text-ink">
          ← {quest.title[lang]}
        </Link>
        <div className="card overflow-hidden">
          <div className={`bg-gradient-to-br ${level.boss ? "from-xp to-orange-500" : quest.color} p-6 text-white`}>
            <div className="text-5xl">{level.boss ? "👾" : quest.emoji}</div>
            <h1 className="mt-3 text-3xl font-black">{level.title[lang]}</h1>
            <p className="mt-1 font-bold text-white/85">
              {level.questions.length} {tr("тапсырма", "заданий")} · {tr("өту шегі", "порог")} {PASS_SCORE}%{level.boss && ` · Boss +${BOSS_BONUS} XP`}
            </p>
          </div>
          <div className="space-y-4 p-6">
            <div>
              <div className="mb-2 text-sm font-black uppercase tracking-wider text-brand">📘 {tr("Қысқаша теория", "Краткая теория")}</div>
              <p className="text-lg font-semibold leading-relaxed">{level.theory}</p>
            </div>
            {level.example && (
              <div>
                <div className="mb-2 text-sm font-black uppercase tracking-wider text-brand">🧩 {tr("Мысал", "Пример")}</div>
                {/[=()]/.test(level.example) ? <pre className="code text-sm">{level.example}</pre> : <p className="font-semibold text-ink/70">{level.example}</p>}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-2">
              {[...new Set(level.questions.map((x) => x.type))].map((t) => (
                <span key={t} className="chip bg-paper px-3 py-1.5 text-sm">
                  {TYPE_LABEL[t][2]} {lang === "ru" ? TYPE_LABEL[t][1] : TYPE_LABEL[t][0]}
                </span>
              ))}
            </div>
            <button className={`${level.boss ? "btn-xp" : "btn-primary"} w-full text-lg`} onClick={() => setPhase("play")}>
              {level.boss ? tr("Boss-пен шайқас! ⚔️", "В бой с Боссом! ⚔️") : tr("Бастау 🚀", "Начать 🚀")}
            </button>
          </div>
        </div>
      </div>
    );

  /* ---------------- result ---------------- */
  if (phase === "result" && result)
    return (
      <div className="mx-auto max-w-lg text-center">
        <div className="card relative overflow-hidden p-8">
          {result.passed && (
            <div className="pointer-events-none absolute inset-0" aria-hidden>
              {Array.from({ length: 18 }).map((_, i) => (
                <span key={i} className="absolute animate-float text-xl" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 90}%`, animationDelay: `${(i % 6) * 0.3}s` }}>
                  {["🎉", "⭐", "✨", "🏆"][i % 4]}
                </span>
              ))}
            </div>
          )}
          <div className="relative">
            <div className="animate-pop text-7xl">{result.passed ? (level.boss ? "🏆" : "🎉") : "💪"}</div>
            <h1 className="mt-4 text-3xl font-black">{result.passed ? tr("Деңгей аяқталды!", "Уровень пройден!") : tr("Тағы бір рет көрейік!", "Попробуем ещё раз!")}</h1>
            <p className="mt-1 font-semibold text-ink/55">
              {correctCount}/{level.questions.length} {tr("дұрыс жауап", "верных ответов")}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-brand-soft p-4">
                <div className="text-sm font-bold text-ink/50">{tr("Нәтиже", "Результат")}</div>
                <div className="text-3xl font-black text-brand">{result.score}%</div>
              </div>
              <div className="rounded-2xl bg-xp/20 p-4">
                <div className="text-sm font-bold text-ink/50">XP</div>
                <div className="text-3xl font-black text-xp-dark">+{result.gained}</div>
              </div>
            </div>
            {result.gained === 0 && result.xp > 0 && <p className="mt-3 text-sm font-semibold text-ink/45">{tr("XP тек жаңа рекорд үшін беріледі.", "XP начисляется только за новый рекорд.")}</p>}
            {result.rankUp && <div className="mt-4 animate-pop rounded-2xl bg-night p-4 font-black text-white">🆙 {tr("Жаңа деңгей", "Новый ранг")}: {result.rankUp}!</div>}
            {!result.passed && <p className="mt-4 font-semibold text-ink/60">{tr(`Келесі деңгейді ашу үшін кемінде ${PASS_SCORE}% жина. AI ассистенттен көмек сұрауды ұмытпа!`, `Набери минимум ${PASS_SCORE}%, чтобы открыть следующий уровень. Не забудь попросить помощи у AI!`)}</p>}
            <div className="mt-6 flex flex-col gap-2">
              {result.passed && nextLevel ? (
                <button className="btn-primary text-base" onClick={() => router.push(`/student/play/${encodeURIComponent(quest.id)}/${nextLevel.id}`)}>
                  {tr("Келесі деңгей", "Следующий уровень")} <ArrowRight size={18} />
                </button>
              ) : null}
              {!result.passed && (
                <button className="btn-xp text-base" onClick={restart}>
                  <RotateCcw size={18} /> {tr("Қайта өту", "Пройти снова")}
                </button>
              )}
              <Link href={mapHref} className="btn-ghost">🗺️ Quest Map</Link>
            </div>
          </div>
        </div>
      </div>
    );

  /* ---------------- play ---------------- */
  const helperCtx = {
    topic: quest.title.kk,
    level: level.title.kk,
    theory: level.theory,
    example: level.example,
    question: q.prompt,
    code: questionCode(q),
    hint: q.hint,
  };
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <div className="min-w-0">
        <div className="mb-5 flex items-center gap-3">
          <Link href={mapHref} className="rounded-xl p-2 text-ink/40 hover:bg-ink/5 hover:text-ink" aria-label="exit">
            <X />
          </Link>
          <Progress value={((idx + (v ? 1 : 0)) / level.questions.length) * 100} color="bg-gradient-to-r from-ok to-emerald-400" height="h-4" />
          <span className="whitespace-nowrap text-sm font-black text-ink/50">
            {idx + 1}/{level.questions.length}
          </span>
        </div>

        <div key={q.id} className="card animate-rise p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip bg-brand-soft text-brand">
              {TYPE_LABEL[q.type][2]} {lang === "ru" ? TYPE_LABEL[q.type][1] : TYPE_LABEL[q.type][0]}
            </span>
            <span className={`chip ${q.difficulty === "hard" ? "bg-bad/10 text-bad" : q.difficulty === "medium" ? "bg-xp/20 text-xp-dark" : "bg-ok/15 text-ok-dark"}`}>
              {DIFF_LABEL[q.difficulty][lang === "ru" ? 1 : 0]} · +{questionXp(q)} XP
            </span>
            {level.boss && <span className="chip bg-night text-white">👾 BOSS</span>}
          </div>
          <h2 className="mt-4 whitespace-pre-line text-xl font-black leading-snug sm:text-2xl">{q.prompt}</h2>
          <QuestionView q={q} done={v} onSubmit={submit} />
        </div>

        {v && (
          <div className={`mt-4 animate-rise rounded-3xl border-2 p-5 ${v.correct ? "border-ok/40 bg-ok/10" : "border-bad/30 bg-bad/5"}`}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className={`text-xl font-black ${v.correct ? "text-ok-dark" : "text-bad"}`}>{v.correct ? tr("Дұрыс! 🎉", "Верно! 🎉") : tr("Қате 😕", "Неверно 😕")}</div>
                {!v.correct &&
                  (reveal ? (
                    <p className="mt-1 text-sm font-semibold text-ink/70">
                      {tr("Дұрыс жауап", "Правильный ответ")}: <b className="font-mono">{correctAnswerText(q)}</b>
                    </p>
                  ) : (
                    <p className="mt-1 text-sm font-semibold text-ink/60">
                      {tr("Алдымен AI-дан «Неге қате?» деп сұрап көр.", "Сначала спроси у AI «Почему неверно?».")}{" "}
                      <button className="font-extrabold text-brand underline-offset-2 hover:underline" onClick={() => setReveal(true)}>
                        👁 {tr("Жауапты көрсету", "Показать ответ")}
                      </button>
                    </p>
                  ))}
                {q.explain && <p className="mt-1 text-sm font-semibold text-ink/60">{q.explain}</p>}
              </div>
              <div className="flex gap-2">
                {!v.correct && (
                  <button className="btn-ghost btn-sm xl:hidden" onClick={() => setHelpOpen(true)}>
                    🤔 {tr("Неге?", "Почему?")}
                  </button>
                )}
                {idx < level.questions.length - 1 ? (
                  <button className={v.correct ? "btn-ok" : "btn-primary"} onClick={() => setIdx(idx + 1)}>
                    {tr("Келесі", "Далее")} <ArrowRight size={18} />
                  </button>
                ) : (
                  <button className="btn-xp" onClick={finish}>
                    {tr("Аяқтау", "Завершить")} 🏁
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* AI helper: side panel on desktop, drawer on mobile */}
      <div className="hidden xl:block">
        <div className="sticky top-24">
          <TaskHelper ctx={helperCtx} resetKey={q.id} wrong={v && !v.correct ? v.given : null} />
        </div>
      </div>
      <button onClick={() => setHelpOpen(true)} className="fixed bottom-5 right-5 z-30 grid size-16 place-items-center rounded-full bg-gradient-to-br from-brand to-fuchsia-500 text-white shadow-2xl xl:hidden" aria-label="AI">
        <Bot size={28} />
      </button>
      {helpOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-night/50 p-3 xl:hidden" onClick={() => setHelpOpen(false)}>
          <div className="w-full animate-rise" onClick={(e) => e.stopPropagation()}>
            <TaskHelper ctx={helperCtx} resetKey={q.id} wrong={v && !v.correct ? v.given : null} />
          </div>
        </div>
      )}
    </div>
  );
}
