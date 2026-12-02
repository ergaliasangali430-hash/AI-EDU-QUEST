"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { GraduationCap, Gamepad2, LogIn } from "lucide-react";
import { AuthLayout, GoogleButton } from "@/components/auth-layout";
import { errorText, useApp } from "@/components/providers";
import { backend } from "@/lib/backend";
import { DEMO_ACCOUNTS } from "@/lib/backend/local";
import type { Role } from "@/lib/types";

export default function LoginPage() {
  const { tr, mode, profile, loading } = useApp();
  const router = useRouter();
  const [role, setRole] = useState<Role>("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const r = q.get("role") === "teacher" ? "teacher" : "student";
    setRole(r);
    if (q.get("demo") && backend().mode === "demo") {
      setEmail(DEMO_ACCOUNTS[r].email);
      setPassword(DEMO_ACCOUNTS[r].password);
    }
  }, []);

  useEffect(() => {
    if (!loading && profile?.role) router.replace(profile.role === "teacher" ? "/teacher" : "/student");
  }, [loading, profile, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const p = await backend().signIn(email, password);
      router.replace(!p.role ? "/auth/complete" : p.role === "teacher" ? "/teacher" : "/student");
    } catch (e) {
      setErr(errorText(e, tr));
      setBusy(false);
    }
  }

  async function google() {
    setErr("");
    try {
      await backend().signInWithGoogle();
    } catch (e) {
      setErr(errorText(e, tr));
    }
  }

  return (
    <AuthLayout>
      <h1 className="text-3xl font-black">{tr("Қош келдің! 👋", "С возвращением! 👋")}</h1>
      <p className="mt-1 font-semibold text-ink/55">{tr("Платформаға кіру", "Вход на платформу")}</p>

      <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl bg-ink/5 p-1.5" role="tablist">
        {(
          [
            ["student", <Gamepad2 key="s" size={18} />, tr("Оқушы ретінде кіру", "Как ученик")],
            ["teacher", <GraduationCap key="t" size={18} />, tr("Мұғалім ретінде кіру", "Как учитель")],
          ] as const
        ).map(([r, icon, label]) => (
          <button
            key={r}
            role="tab"
            aria-selected={role === r}
            onClick={() => setRole(r)}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-extrabold transition ${role === r ? "bg-white text-brand shadow" : "text-ink/55 hover:text-ink"}`}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@mail.kz" />
        </div>
        <div>
          <label className="label" htmlFor="pw">{tr("Құпия сөз", "Пароль")}</label>
          <input id="pw" type="password" required autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••" />
        </div>
        {err && <p className="animate-shake rounded-xl bg-bad/10 px-4 py-2.5 text-sm font-bold text-bad">{err}</p>}
        <button className={`${role === "teacher" ? "btn-primary" : "btn-xp"} w-full text-base`} disabled={busy}>
          <LogIn size={18} /> {busy ? "..." : tr("Кіру", "Войти")}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs font-bold text-ink/35">
        <span className="h-px flex-1 bg-ink/10" /> {tr("немесе", "или")} <span className="h-px flex-1 bg-ink/10" />
      </div>
      <GoogleButton onClick={google} />

      {mode === "demo" && (
        <div className="mt-6 rounded-2xl border-2 border-dashed border-xp/50 bg-xp/10 p-4 text-sm">
          <div className="font-black">🎮 {tr("Демо аккаунттар", "Демо-аккаунты")}</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["student", "teacher"] as const).map((r) => (
              <button
                key={r}
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => {
                  setRole(r);
                  setEmail(DEMO_ACCOUNTS[r].email);
                  setPassword(DEMO_ACCOUNTS[r].password);
                }}
              >
                {r === "student" ? "🦊 student@demo.kz" : "🧑‍🏫 teacher@demo.kz"}
              </button>
            ))}
          </div>
          <p className="mt-2 font-semibold text-ink/55">{tr("Құпия сөз: demo123", "Пароль: demo123")}</p>
        </div>
      )}

      <p className="mt-6 text-center font-semibold text-ink/60">
        {tr("Аккаунтың жоқ па?", "Нет аккаунта?")}{" "}
        <Link href={`/register?role=${role}`} className="font-extrabold text-brand hover:underline">
          {tr("Тіркелу", "Зарегистрироваться")}
        </Link>
      </p>
    </AuthLayout>
  );
}
