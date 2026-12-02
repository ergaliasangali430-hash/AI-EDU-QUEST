"use client";
import { useEffect, useState } from "react";
import { useStudent } from "@/components/student-data";
import { useApp } from "@/components/providers";
import { Empty, PageTitle, Spinner } from "@/components/ui";
import { Leaderboard } from "@/components/leaderboard";
import { backend } from "@/lib/backend";
import type { LeaderRow } from "@/lib/types";

export default function StudentLeaderboard() {
  const { me, classroom, xp } = useStudent();
  const { tr } = useApp();
  const [rows, setRows] = useState<LeaderRow[] | null>(null);
  useEffect(() => {
    if (me.classId) backend().getLeaderboard(me.classId).then(setRows);
    else setRows([]);
  }, [me.classId, xp]);

  if (!me.classId)
    return <Empty emoji="🏅" title={tr("Сен әлі сыныпқа қосылмағансың", "Ты ещё не в классе")} text={tr("Рейтингті көру үшін профильде мұғалім берген сынып кодын енгіз.", "Чтобы видеть рейтинг, введи код класса от учителя в профиле.")} />;
  if (classroom && !classroom.leaderboardEnabled) return <Empty emoji="🙈" title={tr("Мұғалім рейтингті уақытша өшірді", "Учитель временно отключил рейтинг")} />;
  if (!rows) return <Spinner />;
  return (
    <div>
      <PageTitle emoji="🏅" title={tr("Рейтинг", "Рейтинг")} sub={classroom ? `${classroom.name} ${tr("сыныбы", "класс")}` : undefined} />
      <Leaderboard rows={rows} meId={me.id} />
    </div>
  );
}
