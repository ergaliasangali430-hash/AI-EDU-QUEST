"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, Menu, X } from "lucide-react";
import { LangSwitch, Logo, ModeBadge, Spinner } from "./ui";
import { useApp } from "./providers";
import { backend } from "@/lib/backend";
import type { Role } from "@/lib/types";

export interface NavItem {
  href: string;
  emoji: string;
  label: string;
}

/** Guards a role-specific area and redirects otherwise. */
export function useRoleGuard(role: Role) {
  const { profile, loading } = useApp();
  const router = useRouter();
  useEffect(() => {
    if (loading) return;
    if (!profile) router.replace(`/login?role=${role}`);
    else if (!profile.role) router.replace("/auth/complete");
    else if (profile.role !== role) router.replace(profile.role === "teacher" ? "/teacher" : "/student");
  }, [profile, loading, role, router]);
  return !loading && profile?.role === role ? profile : null;
}

export function Shell({ nav, top, children, dark = true }: { nav: NavItem[]; top?: React.ReactNode; children: React.ReactNode; dark?: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const { tr } = useApp();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);

  const isActive = (href: string) => (href === nav[0].href ? path === href : path.startsWith(href));
  const logout = async () => {
    await backend().signOut();
    router.replace("/");
  };

  const side = (
    <div className={`flex h-full flex-col gap-1 p-4 ${dark ? "bg-night text-white" : "border-r border-ink/5 bg-white"}`}>
      <div className="mb-6 flex items-center justify-between px-2 pt-1">
        <Logo light={dark} small />
        <button className="rounded-lg p-1.5 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
          <X />
        </button>
      </div>
      <nav className="flex flex-col gap-1">
        {nav.map((n) => {
          const a = isActive(n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-current={a ? "page" : undefined}
              className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 font-extrabold transition ${
                a ? (dark ? "bg-white/12 text-white shadow-inner" : "bg-brand-soft text-brand") : dark ? "text-white/60 hover:bg-white/5 hover:text-white" : "text-ink/60 hover:bg-ink/5 hover:text-ink"
              }`}
            >
              <span className={`grid size-8 place-items-center rounded-xl text-lg ${a ? (dark ? "bg-white/15" : "bg-white") : ""}`}>{n.emoji}</span>
              {n.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto space-y-3 px-2 pt-6">
        <ModeBadge />
        <div className="flex items-center justify-between">
          <LangSwitch dark={dark} />
          <button onClick={logout} className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-extrabold ${dark ? "text-white/60 hover:bg-white/10 hover:text-white" : "text-ink/50 hover:bg-ink/5"}`}>
            <LogOut size={16} /> {tr("Шығу", "Выйти")}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{side}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-night/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 animate-rise shadow-2xl">{side}</div>
        </div>
      )}
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-ink/5 bg-paper/85 px-4 py-3 backdrop-blur sm:px-6">
        <button className="rounded-xl p-2 hover:bg-ink/5 lg:hidden" onClick={() => setOpen(true)} aria-label="Menu">
          <Menu />
        </button>
        <div className="flex flex-1 items-center justify-end gap-2 sm:gap-3">{top}</div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}

export function GuardSpinner() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <Spinner />
    </div>
  );
}
