"use client";
import { useApp } from "./providers";
import type { Role } from "@/lib/types";

export function RoleCards({ onPick }: { onPick: (r: Role) => void }) {
  const { tr } = useApp();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {(
        [
          ["student", "🎮", tr("Мен оқушымын", "Я ученик"), tr("Quest орындаймын, XP жинаймын, AI-дан көмек аламын", "Прохожу квесты, собираю XP, получаю помощь AI"), "from-xp to-orange-400"],
          ["teacher", "🧑‍🏫", tr("Мен мұғаліммін", "Я учитель"), tr("Сынып құрамын, AI арқылы тапсырма жасаймын, статистика көремін", "Создаю классы, генерирую задания AI, смотрю статистику"), "from-brand to-fuchsia-500"],
        ] as const
      ).map(([r, e, t, d, c]) => (
        <button key={r} onClick={() => onPick(r)} className="card group p-5 text-left transition hover:-translate-y-1 hover:border-brand/40">
          <div className={`grid size-16 place-items-center rounded-2xl bg-gradient-to-br ${c} text-4xl shadow-lg transition group-hover:scale-110`}>{e}</div>
          <div className="mt-4 text-lg font-black">{t}</div>
          <p className="mt-1 text-sm font-semibold text-ink/55">{d}</p>
        </button>
      ))}
    </div>
  );
}
