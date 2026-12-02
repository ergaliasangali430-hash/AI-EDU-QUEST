"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, UserPlus } from "lucide-react";
import { AuthLayout, GoogleButton } from "@/components/auth-layout";
import { errorText, useApp } from "@/components/providers";
import { backend } from "@/lib/backend";
import { GRADES } from "@/content/quests";
import type { Role } from "@/lib/types";
import { RoleCards } from "@/components/role-cards";

export default function RegisterPage() {
  const { tr, profile, loading } = useApp();
  const router = useRouter();
  const [role, setRole] = useState<Role | null>(null);
  const [f, setF] = useState({ firstName: "", lastName: "", email: "", password: "", grade: 7, school: "", subject: "Информатика", classCode: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmSent, setConfirmSent] = useState(false);

  useEffect(() => {
    const r = new URLSearchParams(location.search).get("role");
    if (r === "student" || r === "teacher") setRole(r);
  }, []);
  useEffect(() => {
    if (!loading && profile?.role) router.replace(profile.role === "teacher" ? "/teacher" : "/student");
  }, [loading, profile, router]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!role) return;
    if (f.password.length < 6) return setErr(tr("Құпия сөз кемінде 6 таңба болуы керек.", "Пароль должен содержать минимум 6 символов."));
    setErr("");
    setBusy(true);
    try {
      const p = await backend().signUp({ role, ...f, grade: role === "student" ? f.grade : undefined, classCode: f.classCode || undefined });
      if (!p) {
        setConfirmSent(true);
        setBusy(false);
        return;
      }
      router.replace(role === "teacher" ? "/teacher" : "/student");
    } catch (e) {
      setErr(errorText(e, tr));
      setBusy(false);
    }
  }

  if (confirmSent)
    return (
      <AuthLayout>
        <div className="card p-8 text-center">
          <div className="text-5xl">📬</div>
          <h1 className="mt-4 text-2xl font-black">{tr("Поштаңызды тексеріңіз", "Проверьте почту")}</h1>
          <p className="mt-2 font-semibold text-ink/60">{tr("Тіркелуді растау үшін email-ге сілтеме жіберілді.", "Мы отправили ссылку для подтверждения регистрации.")}</p>
          <Link href="/login" className="btn-primary mt-6">{tr("Кіру бетіне", "Ко входу")}</Link>
        </div>
      </AuthLayout>
    );

  return (
    <AuthLayout>
      {!role ? (
        <>
          <h1 className="text-3xl font-black">{tr("Тіркелу", "Регистрация")}</h1>
          <p className="mb-6 mt-1 font-semibold text-ink/55">{tr("Алдымен рөліңді таңда", "Сначала выбери роль")}</p>
          <RoleCards onPick={setRole} />
          <p className="mt-8 text-center font-semibold text-ink/60">
            {tr("Аккаунтың бар ма?", "Уже есть аккаунт?")}{" "}
            <Link href="/login" className="font-extrabold text-brand hover:underline">{tr("Кіру", "Войти")}</Link>
          </p>
        </>
      ) : (
        <>
          <button onClick={() => setRole(null)} className="mb-4 inline-flex items-center gap-1 text-sm font-extrabold text-ink/50 hover:text-ink">
            <ArrowLeft size={16} /> {tr("Рөлді өзгерту", "Сменить роль")}
          </button>
          <h1 className="text-3xl font-black">{role === "student" ? tr("Оқушыны тіркеу 🎮", "Регистрация ученика 🎮") : tr("Мұғалімді тіркеу 🧑‍🏫", "Регистрация учителя 🧑‍🏫")}</h1>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="fn">{tr("Аты", "Имя")}</label>
                <input id="fn" required className="input" value={f.firstName} onChange={set("firstName")} />
              </div>
              <div>
                <label className="label" htmlFor="ln">{tr("Тегі", "Фамилия")}</label>
                <input id="ln" required className="input" value={f.lastName} onChange={set("lastName")} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="em">{tr("Email (электрондық пошта)", "Email")}</label>
              <input id="em" type="email" required autoComplete="email" className="input" value={f.email} onChange={set("email")} placeholder="name@mail.kz" />
            </div>
            <div>
              <label className="label" htmlFor="pw">{tr("Құпия сөз", "Пароль")}</label>
              <input id="pw" type="password" required autoComplete="new-password" className="input" value={f.password} onChange={set("password")} placeholder={tr("кемінде 6 таңба", "минимум 6 символов")} />
            </div>
            {role === "student" && (
              <div>
                <span className="label">{tr("Сынып", "Класс")}</span>
                <div className="grid grid-cols-7 gap-1.5">
                  {GRADES.map((g) => (
                    <button
                      type="button"
                      key={g}
                      onClick={() => setF({ ...f, grade: g })}
                      aria-pressed={f.grade === g}
                      className={`rounded-xl border-2 py-2.5 font-black transition ${f.grade === g ? "border-brand bg-brand text-white" : "border-ink/10 bg-white hover:border-brand/40"}`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <label className="label" htmlFor="sc">{role === "student" ? tr("Мектеп", "Школа") : tr("Оқу орны (мектеп / колледж)", "Учебное заведение (школа / колледж)")}</label>
              <input id="sc" required className="input" value={f.school} onChange={set("school")} placeholder={tr("№ 25 мектеп-гимназия", "Школа-гимназия № 25")} />
            </div>
            {role === "teacher" ? (
              <div>
                <label className="label" htmlFor="sb">{tr("Пәні", "Предмет")}</label>
                <input id="sb" className="input" value={f.subject} onChange={set("subject")} />
              </div>
            ) : (
              <div>
                <label className="label" htmlFor="cc">{tr("Сынып коды (міндетті емес)", "Код класса (необязательно)")}</label>
                <input id="cc" className="input uppercase" value={f.classCode} onChange={set("classCode")} placeholder="7A2026" maxLength={8} />
                <p className="mt-1 text-xs font-semibold text-ink/45">{tr("Мұғалімің берген кодты енгізсең, оның сыныбына қосыласың.", "Введи код от учителя, чтобы попасть в его класс.")}</p>
              </div>
            )}
            {err && <p className="animate-shake rounded-xl bg-bad/10 px-4 py-2.5 text-sm font-bold text-bad">{err}</p>}
            <button className={`${role === "teacher" ? "btn-primary" : "btn-xp"} w-full text-base`} disabled={busy}>
              <UserPlus size={18} /> {busy ? "..." : tr("Тіркелу", "Зарегистрироваться")}
            </button>
          </form>
          <div className="my-5 flex items-center gap-3 text-xs font-bold text-ink/35">
            <span className="h-px flex-1 bg-ink/10" /> {tr("немесе", "или")} <span className="h-px flex-1 bg-ink/10" />
          </div>
          <GoogleButton
            onClick={async () => {
              try {
                localStorage.setItem("aeq_pending_role", role);
                await backend().signInWithGoogle();
              } catch (e) {
                setErr(errorText(e, tr));
              }
            }}
          />
        </>
      )}
    </AuthLayout>
  );
}
