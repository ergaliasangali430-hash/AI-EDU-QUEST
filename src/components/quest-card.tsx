"use client";
import Link from "next/link";
import { Lock } from "lucide-react";
import { Progress } from "./ui";
import { useApp } from "./providers";
import { questStatus } from "@/lib/game";
import type { LevelProgress, Quest } from "@/lib/types";

export function QuestCard({ quest, progress, locked = false }: { quest: Quest; progress: LevelProgress[]; locked?: boolean }) {
  const { lang, tr } = useApp();
  const st = questStatus(quest, progress);
  const body = (
    <div className={`group relative h-full overflow-hidden rounded-3xl bg-gradient-to-br ${quest.color} p-5 text-white shadow-lg transition ${locked ? "opacity-60 grayscale" : "hover:-translate-y-1 hover:shadow-xl"}`}>
      <div className="absolute -right-6 -top-6 text-[7rem] leading-none opacity-15 transition group-hover:scale-110">{quest.emoji}</div>
      <div className="relative flex items-start justify-between gap-3">
        <span className="grid size-14 place-items-center rounded-2xl bg-white/20 text-3xl backdrop-blur">{quest.emoji}</span>
        {st.completed ? (
          <span className="chip bg-white text-ok-dark">✓ {tr("Аяқталды", "Пройден")}</span>
        ) : locked ? (
          <span className="chip bg-black/20">
            <Lock size={12} /> {tr("Жабық", "Закрыт")}
          </span>
        ) : (
          <span className="chip bg-black/15">
            {st.done}/{st.total}
          </span>
        )}
      </div>
      <h3 className="relative mt-4 text-lg font-black leading-tight">{quest.title[lang]}</h3>
      <p className="relative mt-1 line-clamp-2 text-sm font-semibold text-white/80">{quest.description[lang]}</p>
      <div className="relative mt-4">
        <Progress value={st.pct} track="bg-black/15" color="bg-white" height="h-2.5" />
        <div className="mt-1.5 flex justify-between text-xs font-extrabold text-white/80">
          <span>{st.pct}%</span>
          <span>
            {quest.levels.length} {tr("деңгей", "уровней")}
          </span>
        </div>
      </div>
    </div>
  );
  return locked ? body : <Link href={`/student/quest/${encodeURIComponent(quest.id)}`}>{body}</Link>;
}
