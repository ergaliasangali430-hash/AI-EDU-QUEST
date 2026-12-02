"use client";
import { useEffect, useState } from "react";
import { ClassPicker, useSelectedClass, useTeacher } from "@/components/teacher-data";
import { useApp } from "@/components/providers";
import { Empty, PageTitle, Spinner } from "@/components/ui";
import { Leaderboard } from "@/components/leaderboard";
import { backend } from "@/lib/backend";
import type { LeaderRow } from "@/lib/types";

export default function TeacherLeaderboard() {
  const { ready, reload, data } = useTeacher();
  const { tr, toast } = useApp();
  const { cls, select } = useSelectedClass();
  const [rows, setRows] = useState<LeaderRow[] | null>(null);
  useEffect(() => {
    if (cls) backend().getLeaderboard(cls.id).then(setRows);
  }, [cls, data]);
  if (!ready) return <Spinner />;
  if (!cls) return <Empty emoji="🏆" title={tr("Сынып жоқ", "Нет классов")} />;
  return (
    <div>
      <PageTitle emoji="🏆" title={tr("Рейтинг", "Рейтинг")} sub={tr("XP көрсеткіші бойынша", "По количеству XP")}>
        <div className="flex flex-wrap items-center gap-2">
          <ClassPicker value={cls.id} onChange={select} />
          <label className="flex cursor-pointer items-center gap-2 rounded-2xl bg-white px-4 py-2.5 font-extrabold ring-1 ring-ink/10">
            <input
              type="checkbox"
              className="size-4 accent-brand"
              checked={cls.leaderboardEnabled}
              onChange={async (e) => {
                await backend().updateClass(cls.id, { leaderboardEnabled: e.target.checked });
                await reload();
                toast(e.target.checked ? tr("Рейтинг қосылды", "Рейтинг включён") : tr("Рейтинг оқушыларға жасырылды", "Рейтинг скрыт от учеников"));
              }}
            />
            {tr("Оқушыларға көрсету", "Показывать ученикам")}
          </label>
        </div>
      </PageTitle>
      {!cls.leaderboardEnabled && <p className="mb-4 rounded-2xl bg-xp/15 px-4 py-3 font-bold">🙈 {tr("Рейтинг оқушылар үшін өшірілген. Тек сіз көресіз.", "Рейтинг отключён для учеников. Видите только вы.")}</p>}
      {rows ? <Leaderboard rows={rows} /> : <Spinner />}
    </div>
  );
}
