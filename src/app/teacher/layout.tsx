"use client";
import Link from "next/link";
import { GuardSpinner, Shell, useRoleGuard } from "@/components/shell";
import { TeacherDataProvider } from "@/components/teacher-data";
import { useApp } from "@/components/providers";
import { fullName } from "@/lib/game";

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  const me = useRoleGuard("teacher");
  const { tr } = useApp();
  if (!me) return <GuardSpinner />;
  const nav = [
    { href: "/teacher", emoji: "📊", label: "Dashboard" },
    { href: "/teacher/classes", emoji: "👥", label: tr("Менің сыныптарым", "Мои классы") },
    { href: "/teacher/tasks", emoji: "📝", label: tr("Тапсырмалар", "Задания") },
    { href: "/teacher/generator", emoji: "🤖", label: tr("AI генератор", "AI-генератор") },
    { href: "/teacher/quests", emoji: "🎮", label: tr("Quest басқару", "Управление квестами") },
    { href: "/teacher/stats", emoji: "📈", label: tr("Статистика", "Статистика") },
    { href: "/teacher/leaderboard", emoji: "🏆", label: tr("Рейтинг", "Рейтинг") },
    { href: "/teacher/settings", emoji: "⚙️", label: tr("Баптаулар", "Настройки") },
  ];
  return (
    <TeacherDataProvider me={me}>
      <Shell
        nav={nav}
        dark={false}
        top={
          <>
            <Link href="/teacher/generator" className="btn-primary btn-sm hidden sm:inline-flex">🤖 {tr("AI арқылы тапсырма жасау", "Создать задания с AI")}</Link>
            <Link href="/teacher/settings" className="flex items-center gap-2 rounded-2xl bg-white py-1 pl-1 pr-3 shadow-sm ring-1 ring-ink/5">
              <span className="grid size-8 place-items-center rounded-xl bg-ok/15 text-lg">{me.avatar}</span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-sm font-black">{fullName(me)}</span>
                <span className="block text-[11px] font-bold text-ink/50">{me.subject ?? "Информатика"}</span>
              </span>
            </Link>
          </>
        }
      >
        {children}
      </Shell>
    </TeacherDataProvider>
  );
}
