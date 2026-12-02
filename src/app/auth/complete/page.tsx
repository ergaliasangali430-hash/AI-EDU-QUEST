"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthLayout } from "@/components/auth-layout";
import { errorText, useApp } from "@/components/providers";
import { Spinner } from "@/components/ui";
import { RoleCards } from "@/components/role-cards";
import { backend } from "@/lib/backend";
import { GRADES } from "@/content/quests";
import type { Role } from "@/lib/types";

/** Role selection for accounts created via Google (no role yet). */
export default function CompleteProfile() {
  const { profile, loading, tr, refresh } = useApp();
  const router = useRouter();
  const [role, setRole] = useState<Role | null>(null);
  const [f, setF] = useState({ firstName: "", lastName: "", grade: 7, school: "", subject: "Информатика" });
  const [err, setErr] = useState("");

  useEffect(() => {
    if (loading) return;
    if (!profile) router.replace("/login");
    else if (profile.role) router.replace(profile.role === "teacher" ? "/teacher" : "/student");
    else {
      setF((x) => ({ ...x, firstName: profile.firstName, lastName: profile.lastName }));
      const pending = localStorage.getItem("aeq_pending_role");
      if (pending === "student" || pending === "teacher") setRole(pending);
    }
  }, [profile, loading, router]);

  if (loading || !profile) return <Spinner />;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      await backend().completeProfile(profile!.id, { role: role!, ...f });
      localStorage.removeItem("aeq_pending_role");
      await refresh();
      router.replace(role === "teacher" ? "/teacher" : "/student");
    } catch (e) {
      setErr(errorText(e, tr));
    }
  }

  return (
    <AuthLayout>
      <h1 className="text-3xl font-black">{tr("Рөліңді таңда", "Выбери роль")}</h1>
      <p className="mb-6 mt-1 font-semibold text-ink/55">{profile.email}</p>
      {!role ? (
        <RoleCards onPick={setRole} />
      ) : (
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <input required className="input" placeholder={tr("Аты", "Имя")} value={f.firstName} onChange={(e) => setF({ ...f, firstName: e.target.value })} />
            <input required className="input" placeholder={tr("Тегі", "Фамилия")} value={f.lastName} onChange={(e) => setF({ ...f, lastName: e.target.value })} />
          </div>
          {role === "student" && (
            <div className="grid grid-cols-7 gap-1.5">
              {GRADES.map((g) => (
                <button type="button" key={g} onClick={() => setF({ ...f, grade: g })} className={`rounded-xl border-2 py-2.5 font-black ${f.grade === g ? "border-brand bg-brand text-white" : "border-ink/10 bg-white"}`}>
                  {g}
                </button>
              ))}
            </div>
          )}
          <input required className="input" placeholder={tr("Мектеп / оқу орны", "Школа / учебное заведение")} value={f.school} onChange={(e) => setF({ ...f, school: e.target.value })} />
          {err && <p className="rounded-xl bg-bad/10 px-4 py-2.5 text-sm font-bold text-bad">{err}</p>}
          <button className="btn-primary w-full">{tr("Жалғастыру", "Продолжить")}</button>
        </form>
      )}
    </AuthLayout>
  );
}
