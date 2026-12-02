"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Copy } from "lucide-react";
import { useTeacher } from "@/components/teacher-data";
import { useApp } from "@/components/providers";
import { Empty, PageTitle, Progress, Spinner } from "@/components/ui";
import { AiInsight } from "@/components/ai-insight";
import { analyzeClass } from "@/lib/analytics";
import { backend } from "@/lib/backend";

type SortKey = "xp" | "result" | "name";

export default function ClassDetail() {
  const { id } = useParams<{ id: string }>();
  const { classes, data, taskSets, ready, reload } = useTeacher();
  const { tr, lang, toast } = useApp();
  const [sort, setSort] = useState<SortKey>("xp");
  const cls = classes.find((c) => c.id === id);
  const a = useMemo(() => (cls ? analyzeClass(cls, data[cls.id] ?? { students: [], progress: [], submissions: [] }, taskSets, lang) : null), [cls, data, taskSets, lang]);
  if (!ready) return <Spinner />;
  if (!cls || !a) return <Empty emoji="🏫" title={tr("Сынып табылмады", "Класс не найден")} />;
  const rows = [...a.rows].sort((x, y) => (sort === "name" ? x.name.localeCompare(y.name) : y[sort] - x[sort]));
  const heads: [SortKey, string][] = [
    ["name", tr("Оқушы", "Ученик")],
    ["xp", "XP"],
    ["result", tr("Нәтиже", "Результат")],
  ];

  return (
    <div className="space-y-6">
      <Link href="/teacher/classes" className="text-sm font-extrabold text-ink/50 hover:text-ink">
        ← {tr("Сыныптар", "Классы")}
      </Link>
      <PageTitle emoji="🏫" title={`${cls.name} ${tr("сыныбы", "класс")}`} sub={`${cls.grade}-${tr("сынып", "класс")} · ${a.total} ${tr("оқушы", "учеников")}`}>
        <div className="flex flex-wrap items-center gap-2">
          <button
            className="btn-ghost btn-sm font-mono tracking-widest"
            onClick={() => {
              navigator.clipboard?.writeText(cls.code);
              toast(tr("Код көшірілді", "Код скопирован"));
            }}
          >
            {cls.code} <Copy size={14} />
          </button>
          <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-extrabold ring-1 ring-ink/10">
            <input
              type="checkbox"
              className="size-4 accent-brand"
              checked={cls.leaderboardEnabled}
              onChange={async (e) => {
                await backend().updateClass(cls.id, { leaderboardEnabled: e.target.checked });
                reload();
              }}
            />
            🏆 {tr("Рейтинг", "Рейтинг")}
          </label>
        </div>
      </PageTitle>

      {a.total === 0 ? (
        <Empty
          emoji="🧑‍🎓"
          title={tr("Сыныпта әзірге оқушы жоқ", "В классе пока нет учеников")}
          text={tr(`Оқушыларға ${cls.code} кодын беріңіз: олар тіркелу кезінде немесе профильде енгізеді.`, `Дайте ученикам код ${cls.code}: его вводят при регистрации или в профиле.`)}
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[680px] text-left">
            <thead className="bg-paper text-sm text-ink/50">
              <tr>
                {heads.map(([k, l]) => (
                  <th key={k} className="px-5 py-3 font-black">
                    <button onClick={() => setSort(k)} className={sort === k ? "text-brand" : ""}>
                      {l} {sort === k ? "↓" : ""}
                    </button>
                  </th>
                ))}
                <th className="px-5 py-3 font-black">{tr("Деңгей", "Уровень")}</th>
                <th className="px-5 py-3 font-black">Quest</th>
                <th className="px-5 py-3 font-black">{tr("Соңғы белсенділік", "Последняя активность")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/5">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-paper/60">
                  <td className="px-5 py-3">
                    <Link href={`/teacher/student/${r.id}`} className="flex items-center gap-3 font-black hover:text-brand">
                      <span className="grid size-9 place-items-center rounded-xl bg-paper text-xl">{r.avatar}</span>
                      {r.name}
                    </Link>
                  </td>
                  <td className="px-5 py-3 font-black text-xp-dark">{r.xp}</td>
                  <td className="w-44 px-5 py-3">
                    <div className="flex items-center gap-2">
                      <Progress value={r.result} height="h-2" color="bg-brand" />
                      <span className="w-10 text-sm font-black">{r.result}%</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 font-bold">
                    {r.level}{" "}
                    <span className="text-xs text-ink/45">
                      {r.rank.emoji} {r.rank.id}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-bold">
                    {r.questsDone}/{a.quests.length}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`chip ${r.active ? "bg-ok/15 text-ok-dark" : "bg-ink/5 text-ink/50"}`}>
                      {r.active ? "🟢" : "⚪"} {r.last ? new Date(r.last).toLocaleDateString(lang === "ru" ? "ru-RU" : "kk-KZ") : "—"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <AiInsight cls={cls} a={a} />
    </div>
  );
}
