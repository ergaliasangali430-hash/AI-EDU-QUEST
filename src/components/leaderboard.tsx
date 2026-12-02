"use client";
import { rankFor } from "@/lib/game";
import type { LeaderRow } from "@/lib/types";
import { useApp } from "./providers";

const MEDALS = ["🥇", "🥈", "🥉"];

export function Leaderboard({ rows, meId }: { rows: LeaderRow[]; meId?: string }) {
  const { tr } = useApp();
  if (!rows.length) return <p className="font-semibold text-ink/50">{tr("Әзірге оқушылар жоқ.", "Пока нет учеников.")}</p>;
  const top = rows.slice(0, 3);
  const podium = [top[1], top[0], top[2]];
  return (
    <div className="space-y-6">
      <div className="card bg-night p-6 text-white">
        <div className="mb-4 text-center font-black text-white/70">🏆 TOP 3</div>
        <div className="grid grid-cols-3 items-end gap-3">
          {podium.map((r, i) =>
            r ? (
              <div key={r.studentId} className="flex flex-col items-center text-center">
                <div className={`grid place-items-center rounded-full bg-white/10 ${i === 1 ? "size-20 text-5xl ring-4 ring-xp" : "size-16 text-4xl"}`}>{r.avatar}</div>
                <div className="mt-2 line-clamp-1 font-black">{r.name.split(" ")[0]}</div>
                <div className="text-sm font-extrabold text-xp">{r.xp} XP</div>
                <div className={`mt-2 grid w-full place-items-center rounded-t-2xl bg-gradient-to-b from-white/20 to-white/5 text-3xl ${i === 1 ? "h-28" : i === 0 ? "h-20" : "h-14"}`}>{MEDALS[[1, 0, 2][i]]}</div>
              </div>
            ) : (
              <div key={i} />
            ),
          )}
        </div>
      </div>
      <div className="card divide-y divide-ink/5 overflow-hidden">
        {rows.map((r, i) => {
          const rk = rankFor(r.xp);
          return (
            <div key={r.studentId} className={`flex items-center gap-4 px-5 py-3 ${r.studentId === meId ? "bg-brand-soft" : ""}`}>
              <span className="w-8 text-center text-lg font-black text-ink/50">{MEDALS[i] ?? i + 1}</span>
              <span className="grid size-10 place-items-center rounded-xl bg-paper text-2xl">{r.avatar}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-black">
                  {r.name} {r.studentId === meId && <span className="chip ml-1 bg-brand text-white">{tr("сен", "ты")}</span>}
                </div>
                <div className="text-xs font-bold text-ink/50">
                  {rk.emoji} {rk.id}
                </div>
              </div>
              <span className="font-black text-xp-dark">{r.xp} XP</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
