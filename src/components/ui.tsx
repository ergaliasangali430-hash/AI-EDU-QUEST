"use client";
import Link from "next/link";
import { useEffect } from "react";
import { X } from "lucide-react";
import { useApp } from "./providers";

export function Logo({ light = false, small = false }: { light?: boolean; small?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="AI Edu Quest">
      <span className={`grid place-items-center rounded-2xl bg-gradient-to-br from-brand to-fuchsia-500 font-black text-white shadow-lg shadow-brand/30 ${small ? "size-9 text-base" : "size-11 text-lg"}`}>
        AI
      </span>
      <span className={`font-black leading-none tracking-tight ${small ? "text-lg" : "text-xl"} ${light ? "text-white" : "text-ink"}`}>
        Edu<span className="text-xp">Quest</span>
      </span>
    </Link>
  );
}

export function LangSwitch({ dark = false }: { dark?: boolean }) {
  const { lang, setLang } = useApp();
  return (
    <div className={`inline-flex rounded-xl p-1 text-xs font-black ${dark ? "bg-white/10" : "bg-ink/5"}`} role="group" aria-label="Тіл / Язык">
      {(["kk", "ru"] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`rounded-lg px-2.5 py-1 uppercase transition ${lang === l ? (dark ? "bg-white text-ink" : "bg-white text-brand shadow") : dark ? "text-white/60 hover:text-white" : "text-ink/50 hover:text-ink"}`}
        >
          {l === "kk" ? "ҚАЗ" : "РУС"}
        </button>
      ))}
    </div>
  );
}

export function Progress({ value, className = "", color = "bg-gradient-to-r from-xp to-orange-400", track = "bg-ink/10", height = "h-3" }: { value: number; className?: string; color?: string; track?: string; height?: string }) {
  return (
    <div className={`${height} w-full overflow-hidden rounded-full ${track} ${className}`} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${color} transition-[width] duration-700`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-ink/50">
      <div className="size-10 animate-spin rounded-full border-4 border-brand/20 border-t-brand" />
      {label && <p className="font-bold">{label}</p>}
    </div>
  );
}

export function PageTitle({ emoji, title, sub, children }: { emoji?: string; title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="flex items-center gap-3 text-2xl font-black sm:text-3xl">
          {emoji && <span aria-hidden>{emoji}</span>}
          {title}
        </h1>
        {sub && <p className="mt-1 font-semibold text-ink/55">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function Stat({ icon, label, value, accent = "bg-brand-soft text-brand", sub }: { icon: React.ReactNode; label: string; value: React.ReactNode; accent?: string; sub?: string }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className={`grid size-12 shrink-0 place-items-center rounded-2xl text-2xl ${accent}`}>{icon}</div>
      <div className="min-w-0">
        <div className="line-clamp-2 text-sm font-bold leading-tight text-ink/50">{label}</div>
        <div className="text-2xl font-black leading-tight">{value}</div>
        {sub && <div className="text-xs font-semibold text-ink/45">{sub}</div>}
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-night/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal aria-label={title} className={`card max-h-[90dvh] w-full animate-pop overflow-y-auto p-6 ${wide ? "max-w-3xl" : "max-w-md"}`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-xl font-black">{title}</h2>
          <button onClick={onClose} className="rounded-xl p-2 text-ink/50 hover:bg-ink/5" aria-label="Close">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Empty({ emoji, title, text, children }: { emoji: string; title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <div className="animate-float text-5xl">{emoji}</div>
      <h3 className="text-lg font-black">{title}</h3>
      {text && <p className="max-w-md font-semibold text-ink/55">{text}</p>}
      {children}
    </div>
  );
}

export function ModeBadge() {
  const { mode, gemini, tr } = useApp();
  return (
    <div className="flex flex-wrap gap-1.5 text-[11px] font-black">
      <span className={`chip ${mode === "supabase" ? "bg-ok/15 text-ok-dark" : "bg-xp/20 text-xp-dark"}`} title={mode === "supabase" ? "Supabase" : "localStorage"}>
        ● {mode === "supabase" ? "Supabase" : tr("Демо режим", "Демо-режим")}
      </span>
      <span className={`chip ${gemini ? "bg-ok/15 text-ok-dark" : "bg-ink/10 text-ink/60"}`}>● {gemini ? "Gemini API" : tr("AI демо", "AI демо")}</span>
    </div>
  );
}

/** Human-friendly duration: 45 → "45 сек", 80 → "1 мин 20 сек", 3700 → "1 сағ 1 мин". */
export function formatDuration(totalSec: number, tr: (kk: string, ru: string) => string): string {
  const s = Math.max(0, Math.round(totalSec));
  const sec = tr("сек", "сек"), min = tr("мин", "мин"), hr = tr("сағ", "ч");
  if (s < 60) return `${s} ${sec}`;
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  if (h) return m ? `${h} ${hr} ${m} ${min}` : `${h} ${hr}`;
  return r ? `${m} ${min} ${r} ${sec}` : `${m} ${min}`;
}

export const DIFF_LABEL = {
  easy: ["Жеңіл", "Лёгкий"],
  medium: ["Орташа", "Средний"],
  hard: ["Күрделі", "Сложный"],
} as const;

export const TYPE_LABEL: Record<string, [string, string, string]> = {
  test: ["Тест", "Тест", "🔘"],
  match: ["Сәйкестендіру", "Сопоставление", "🔗"],
  dragdrop: ["Drag & Drop", "Drag & Drop", "🧲"],
  fill: ["Кодты толықтыру", "Дополнить код", "✍️"],
  output: ["Код нәтижесі", "Результат кода", "🖨️"],
  bugfix: ["Қатені табу", "Найти ошибку", "🐞"],
  logic: ["Логикалық", "Логическое", "🧩"],
  minigame: ["Mini Game", "Mini Game", "🎮"],
};
