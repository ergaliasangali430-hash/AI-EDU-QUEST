"use client";
import Link from "next/link";
import { GuardSpinner, Shell, useRoleGuard } from "@/components/shell";
import { StudentDataProvider, useStudent } from "@/components/student-data";
import { useApp } from "@/components/providers";

function TopBar() {
  const { xp, streak, rank, me, level } = useStudent();
  return (
    <>
      <span className="chip bg-orange-100 px-3 py-1.5 text-sm text-orange-600" title="Streak">🔥 {streak}</span>
      <span className="chip bg-xp/20 px-3 py-1.5 text-sm text-xp-dark">⚡ {xp} XP</span>
      <Link href="/student/profile" className="flex items-center gap-2 rounded-2xl bg-white py-1 pl-1 pr-3 shadow-sm ring-1 ring-ink/5 hover:ring-brand/30">
        <span className="grid size-8 place-items-center rounded-xl bg-brand-soft text-lg">{me.avatar}</span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-sm font-black">{me.firstName}</span>
          <span className="block text-[11px] font-bold text-ink/50">
            {rank.emoji} {rank.id} · Lvl {level.level}
          </span>
        </span>
      </Link>
    </>
  );
}

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const me = useRoleGuard("student");
  const { tr } = useApp();
  if (!me) return <GuardSpinner />;
  const nav = [
    { href: "/student", emoji: "🏠", label: tr("Басты бет", "Главная") },
    { href: "/student/quests", emoji: "🎮", label: tr("Менің Quest-терім", "Мои квесты") },
    { href: "/student/topics", emoji: "📚", label: tr("Тақырыптар", "Темы") },
    { href: "/student/assistant", emoji: "🤖", label: tr("AI ассистент", "AI-ассистент") },
    { href: "/student/achievements", emoji: "🏆", label: tr("Жетістіктер", "Достижения") },
    { href: "/student/results", emoji: "📊", label: tr("Менің нәтижелерім", "Мои результаты") },
    { href: "/student/leaderboard", emoji: "🏅", label: tr("Рейтинг", "Рейтинг") },
    { href: "/student/profile", emoji: "👤", label: tr("Профиль", "Профиль") },
  ];
  return (
    <StudentDataProvider me={me}>
      <Shell nav={nav} top={<TopBar />}>
        {children}
      </Shell>
    </StudentDataProvider>
  );
}
