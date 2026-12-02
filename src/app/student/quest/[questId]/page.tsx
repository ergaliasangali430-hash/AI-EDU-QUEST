"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Lock, Play } from "lucide-react";
import { useStudent } from "@/components/student-data";
import { useApp } from "@/components/providers";
import { Empty, Progress, Spinner } from "@/components/ui";
import { BOSS_BONUS, isLevelUnlocked, questStatus, questionXp, resolveQuest } from "@/lib/game";

const OFFSETS = [0, 90, 20, -80, -10, 85, 0, -85];
const STEP = 150;

export default function QuestMap() {
  const { questId } = useParams<{ questId: string }>();
  const id = decodeURIComponent(questId);
  const { progress, taskSets, ready } = useStudent();
  const { tr, lang } = useApp();
  const router = useRouter();
  if (!ready) return <Spinner />;
  const quest = resolveQuest(id, taskSets);
  if (!quest)
    return (
      <Empty emoji="🗺️" title={tr("Quest табылмады", "Квест не найден")}>
        <Link href="/student/quests" className="btn-primary">{tr("Артқа", "Назад")}</Link>
      </Empty>
    );

  const st = questStatus(quest, progress);
  const pts = quest.levels.map((_, i) => ({ x: 200 + OFFSETS[i % OFFSETS.length], y: 70 + i * STEP }));
  const height = pts.at(-1)!.y + 110;
  const d = pts.reduce((acc, p, i) => {
    if (i === 0) return `M ${p.x} ${p.y}`;
    const prev = pts[i - 1];
    const my = (prev.y + p.y) / 2;
    return `${acc} C ${prev.x} ${my}, ${p.x} ${my}, ${p.x} ${p.y}`;
  }, "");
  const current = quest.levels.findIndex((l, i) => isLevelUnlocked(quest, i, progress) && !progress.some((p) => p.questId === quest.id && p.levelId === l.id && p.completed));

  return (
    <div>
      <button onClick={() => router.back()} className="mb-4 inline-flex items-center gap-1 text-sm font-extrabold text-ink/50 hover:text-ink">
        <ArrowLeft size={16} /> {tr("Артқа", "Назад")}
      </button>

      <section className={`relative overflow-hidden rounded-[2rem] bg-gradient-to-br ${quest.color} p-6 text-white sm:p-8`}>
        <div className="absolute -right-8 -top-10 text-[10rem] leading-none opacity-20">{quest.emoji}</div>
        <div className="relative">
          <span className="chip bg-black/15">🗺️ Quest Map</span>
          <h1 className="mt-3 text-3xl font-black sm:text-4xl">
            {quest.emoji} {quest.title[lang]}
          </h1>
          <p className="mt-2 max-w-xl font-semibold text-white/85">{quest.description[lang]}</p>
          <div className="mt-5 max-w-sm">
            <Progress value={st.pct} track="bg-black/15" color="bg-white" />
            <div className="mt-1.5 text-sm font-extrabold">
              {st.done}/{st.total} {tr("деңгей аяқталды", "уровней пройдено")}
            </div>
          </div>
        </div>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[440px_1fr]">
        {/* the map */}
        <div className="card bg-grid relative mx-auto w-full max-w-[440px] overflow-hidden" style={{ height }}>
          <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 400 ${height}`} preserveAspectRatio="none" aria-hidden>
            <path d={d} fill="none" stroke="rgb(27 22 64 / 0.12)" strokeWidth="16" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            <path d={d} fill="none" stroke="rgb(109 74 255 / 0.55)" strokeWidth="4" strokeDasharray="2 14" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {quest.levels.map((l, i) => {
            const p = progress.find((x) => x.questId === quest.id && x.levelId === l.id);
            const done = Boolean(p?.completed);
            const open = isLevelUnlocked(quest, i, progress);
            const isCur = i === current;
            const size = l.boss ? 92 : 74;
            const stars = p ? (p.score >= 90 ? 3 : p.score >= 75 ? 2 : p.score >= 60 ? 1 : 0) : 0;
            return (
              <div key={l.id} className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: `${(pts[i].x / 400) * 100}%`, top: pts[i].y }}>
                <button
                  onClick={() => open && router.push(`/student/play/${encodeURIComponent(quest.id)}/${l.id}`)}
                  disabled={!open}
                  aria-label={l.title[lang]}
                  className={`relative grid place-items-center rounded-full border-b-[6px] text-2xl font-black transition ${
                    done
                      ? "border-ok-dark bg-ok text-white hover:scale-105"
                      : open
                        ? `${l.boss ? "border-orange-700 bg-gradient-to-b from-xp to-orange-500" : "border-brand-dark bg-brand"} text-white hover:scale-105 ${isCur ? "animate-glow" : ""}`
                        : "border-ink/20 bg-ink/10 text-ink/30"
                  }`}
                  style={{ width: size, height: size }}
                >
                  {done ? (l.boss ? "🏆" : "✓") : !open ? <Lock /> : l.boss ? "👾" : i + 1}
                  {isCur && <span className="absolute -top-9 animate-float whitespace-nowrap rounded-xl bg-ink px-2.5 py-1 text-xs text-white">{tr("Бастау!", "Старт!")}</span>}
                </button>
                <div className="mt-1 flex gap-0.5 text-sm">{done && [0, 1, 2].map((s) => <span key={s} className={s < stars ? "" : "opacity-20 grayscale"}>⭐</span>)}</div>
                <div className={`max-w-36 text-center text-xs font-black leading-tight ${open ? "text-ink" : "text-ink/35"}`}>{l.title[lang].replace("🏆 ", "")}</div>
              </div>
            );
          })}
        </div>

        {/* level list */}
        <div className="space-y-3">
          {quest.levels.map((l, i) => {
            const p = progress.find((x) => x.questId === quest.id && x.levelId === l.id);
            const open = isLevelUnlocked(quest, i, progress);
            const maxXp = l.questions.reduce((s, q) => s + questionXp(q), 0) + (l.boss ? BOSS_BONUS : 0);
            return (
              <div key={l.id} className={`card flex items-center gap-4 p-4 ${!open ? "opacity-55" : ""}`}>
                <div className={`grid size-12 shrink-0 place-items-center rounded-2xl text-xl font-black ${p?.completed ? "bg-ok text-white" : l.boss ? "bg-xp/25" : "bg-brand-soft text-brand"}`}>
                  {p?.completed ? "✓" : l.boss ? "🏆" : i + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-black">{l.title[lang]}</div>
                  <div className="text-sm font-semibold text-ink/50">
                    {l.questions.length} {tr("тапсырма", "заданий")} · {tr("макс.", "макс.")} {maxXp} XP{l.boss && ` (Boss +${BOSS_BONUS})`}
                    {p && ` · ${tr("үздік", "лучший")}: ${p.score}%`}
                  </div>
                </div>
                {open ? (
                  <Link href={`/student/play/${encodeURIComponent(quest.id)}/${l.id}`} className={`${p?.completed ? "btn-ghost" : "btn-primary"} btn-sm`}>
                    <Play size={14} /> {p?.completed ? tr("Қайта", "Ещё раз") : tr("Бастау", "Начать")}
                  </Link>
                ) : (
                  <Lock className="text-ink/30" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
