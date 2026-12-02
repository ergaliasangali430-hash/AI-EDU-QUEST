"use client";
import { LangSwitch, Logo, ModeBadge } from "./ui";
import { useApp } from "./providers";

export function AuthLayout({ children, side }: { children: React.ReactNode; side?: React.ReactNode }) {
  const { tr } = useApp();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-night p-10 text-white lg:flex lg:flex-col">
        <div className="bg-grid absolute inset-0 opacity-30" />
        <div className="absolute -left-24 top-1/3 size-96 rounded-full bg-brand/40 blur-3xl" />
        <div className="relative">
          <Logo light />
        </div>
        <div className="relative my-auto">
          {side ?? (
            <>
              <div className="flex gap-3 text-5xl">
                <span className="animate-float">🐍</span>
                <span className="animate-float [animation-delay:.4s]">🏆</span>
                <span className="animate-float [animation-delay:.8s]">🤖</span>
              </div>
              <h2 className="mt-6 text-4xl font-black leading-tight">
                {tr("Білім — ойын.", "Знания — это игра.")}
                <br />
                <span className="text-gradient">{tr("Әр деңгей — жаңа жеңіс!", "Каждый уровень — новая победа!")}</span>
              </h2>
              <p className="mt-4 max-w-md font-semibold text-white/60">{tr("Quest орында, XP жина, жетістіктер ал және AI ассистенттен көмек сұра.", "Проходи квесты, собирай XP, получай достижения и спрашивай AI-ассистента.")}</p>
            </>
          )}
        </div>
        <div className="relative">
          <ModeBadge />
        </div>
      </aside>
      <main className="flex flex-col bg-paper">
        <div className="flex items-center justify-between p-4 lg:justify-end">
          <span className="lg:hidden">
            <Logo small />
          </span>
          <LangSwitch />
        </div>
        <div className="flex flex-1 items-start justify-center px-4 pb-12 pt-4 sm:items-center">
          <div className="w-full max-w-lg animate-rise">{children}</div>
        </div>
      </main>
    </div>
  );
}

export function GoogleButton({ onClick, busy }: { onClick: () => void; busy?: boolean }) {
  const { tr } = useApp();
  return (
    <button type="button" onClick={onClick} disabled={busy} className="btn-ghost w-full">
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      {tr("Google аккаунты арқылы кіру", "Войти через Google")}
    </button>
  );
}
