"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { backend } from "@/lib/backend";
import type { Lang, Profile } from "@/lib/types";

interface AppCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  /** inline bilingual text: tr("Кіру", "Войти") */
  tr: (kk: string, ru: string) => string;
  profile: Profile | null;
  loading: boolean;
  refresh: () => Promise<void>;
  mode: "supabase" | "demo";
  gemini: boolean | null;
  toast: (msg: string, kind?: "ok" | "bad" | "xp") => void;
}

const Ctx = createContext<AppCtx | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("kk");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [gemini, setGemini] = useState<boolean | null>(null);
  const [toasts, setToasts] = useState<{ id: number; msg: string; kind: string }[]>([]);
  const [mode, setMode] = useState<"supabase" | "demo">("demo");

  const refresh = useCallback(async () => {
    try {
      setProfile(await backend().getSession());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("aeq_lang");
    if (saved === "ru" || saved === "kk") setLangState(saved);
    setMode(backend().mode);
    refresh();
    const off = backend().onAuthChange(() => refresh());
    fetch("/api/ai/status")
      .then((r) => r.json())
      .then((d) => setGemini(Boolean(d.gemini)))
      .catch(() => setGemini(false));
    return off;
  }, [refresh]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("aeq_lang", l);
  };
  const tr = useCallback((kk: string, ru: string) => (lang === "ru" ? ru : kk), [lang]);

  const toast = useCallback((msg: string, kind: "ok" | "bad" | "xp" = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const value = useMemo(() => ({ lang, setLang, tr, profile, loading, refresh, mode, gemini, toast }), [lang, tr, profile, loading, refresh, mode, gemini, toast]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`animate-pop rounded-2xl px-5 py-3 font-extrabold shadow-xl ${t.kind === "bad" ? "bg-bad text-white" : t.kind === "xp" ? "bg-xp text-ink" : "bg-ink text-white"}`}
          >
            {t.msg}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp outside AppProvider");
  return c;
}

export function errorText(e: unknown, tr: AppCtx["tr"]) {
  const m = e instanceof Error ? e.message : String(e);
  const map: Record<string, [string, string]> = {
    email_taken: ["Бұл email бұрын тіркелген.", "Этот email уже зарегистрирован."],
    invalid_credentials: ["Email немесе құпия сөз қате.", "Неверный email или пароль."],
    class_not_found: ["Мұндай сынып коды табылмады.", "Класс с таким кодом не найден."],
    google_demo: ["Google арқылы кіру Supabase қосылғанда жұмыс істейді. Демо режимде email мен құпия сөзді қолданыңыз.", "Вход через Google работает при подключённом Supabase. В демо-режиме используйте email и пароль."],
  };
  return map[m] ? tr(...map[m]) : m;
}
