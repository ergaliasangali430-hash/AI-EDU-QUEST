"use client";
import Link from "next/link";
import { useState } from "react";
import { useStudent } from "@/components/student-data";
import { errorText, useApp } from "@/components/providers";
import { Modal, PageTitle, Progress } from "@/components/ui";
import { questsForGrade } from "@/content/quests";
import { ACHIEVEMENTS, AVATARS, fullName, questStatus } from "@/lib/game";
import { backend } from "@/lib/backend";

export default function Profile() {
  const { me, xp, rank, level, streak, achievements, submissions, progress, classroom, reload } = useStudent();
  const { tr, refresh, toast } = useApp();
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ firstName: me.firstName, lastName: me.lastName, school: me.school ?? "", avatar: me.avatar });
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");

  const avg = submissions.length ? Math.round((submissions.filter((s) => s.correct).length / submissions.length) * 100) : 0;
  const doneQuests = questsForGrade(me.grade).filter((q) => questStatus(q, progress).completed).length;

  async function save() {
    await backend().updateProfile(me.id, f);
    await refresh();
    setEdit(false);
    toast(tr("Профиль сақталды ✓", "Профиль сохранён ✓"));
  }
  async function join() {
    setErr("");
    try {
      const c = await backend().joinClass(me.id, code);
      await refresh();
      await reload();
      setCode("");
      toast(tr(`${c.name} сыныбына қосылдың! 🎉`, `Ты в классе ${c.name}! 🎉`));
    } catch (e) {
      setErr(errorText(e, tr));
    }
  }

  const rows: [string, React.ReactNode][] = [
    [tr("Аты-жөні", "Имя и фамилия"), fullName(me)],
    [tr("Сыныбы", "Класс"), me.grade ? `${me.grade}${classroom ? ` · ${classroom.name}` : ""}` : "—"],
    [tr("Мектебі", "Школа"), me.school || "—"],
    ["Email", me.email],
    ["XP", `⚡ ${xp}`],
    [tr("Деңгейі", "Уровень"), `${rank.emoji} ${rank.id} · Lvl ${level.level}`],
    ["Streak", `🔥 ${streak} ${tr("күн", "дн.")}`],
    [tr("Орташа нәтижесі", "Средний результат"), `${avg}%`],
    [tr("Аяқталған Quest", "Пройдено квестов"), doneQuests],
  ];

  return (
    <div className="space-y-6">
      <PageTitle emoji="👤" title={tr("Профиль", "Профиль")}>
        <button className="btn-ghost btn-sm" onClick={() => setEdit(true)}>✏️ {tr("Өзгерту", "Изменить")}</button>
      </PageTitle>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="card flex flex-col items-center p-6 text-center">
          <div className="grid size-28 place-items-center rounded-[2rem] bg-gradient-to-br from-brand-soft to-white text-7xl shadow-inner">{me.avatar}</div>
          <h2 className="mt-4 text-2xl font-black">{fullName(me)}</h2>
          <p className="font-bold text-ink/50">
            {rank.emoji} {rank.id}
          </p>
          <div className="mt-4 w-full">
            <Progress value={level.inLevel} />
            <div className="mt-1 text-xs font-extrabold text-ink/50">
              Lvl {level.level} → {level.level + 1}: {level.inLevel}/100 XP
            </div>
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-1.5">
            {ACHIEVEMENTS.filter((a) => achievements.has(a.id)).map((a) => (
              <span key={a.id} title={a.title} className="grid size-10 place-items-center rounded-xl bg-xp/20 text-xl">
                {a.emoji}
              </span>
            ))}
          </div>
        </div>
        <div className="space-y-6">
          <div className="card divide-y divide-ink/5">
            {rows.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-4 px-5 py-3">
                <span className="font-bold text-ink/50">{k}</span>
                <span className="text-right font-black">{v}</span>
              </div>
            ))}
          </div>
          <div className="card p-5">
            <h3 className="font-black">🏫 {tr("Сыныпқа қосылу", "Присоединиться к классу")}</h3>
            <p className="mt-1 text-sm font-semibold text-ink/55">
              {classroom ? tr(`Қазір сен «${classroom.name}» сыныбындасың. Басқа код енгізсең, ауысасың.`, `Сейчас ты в классе «${classroom.name}». Новый код переведёт тебя.`) : tr("Мұғалім берген кодты енгіз (демо: 7A2026).", "Введи код от учителя (демо: 7A2026).")}
            </p>
            <div className="mt-3 flex gap-2">
              <input className="input uppercase" placeholder="7A2026" value={code} onChange={(e) => setCode(e.target.value)} maxLength={8} />
              <button className="btn-primary" disabled={!code.trim()} onClick={join}>
                {tr("Қосылу", "Войти")}
              </button>
            </div>
            {err && <p className="mt-2 text-sm font-bold text-bad">{err}</p>}
            <Link href="/student/grade" className="mt-4 inline-block text-sm font-extrabold text-brand hover:underline">🎒 {tr("Сыныпты (5–11) өзгерту", "Сменить класс (5–11)")} →</Link>
          </div>
        </div>
      </div>

      <Modal open={edit} onClose={() => setEdit(false)} title={tr("Профильді өзгерту", "Изменить профиль")}>
        <div className="space-y-4">
          <div>
            <span className="label">Avatar</span>
            <div className="grid grid-cols-6 gap-2">
              {AVATARS.map((a) => (
                <button key={a} onClick={() => setF({ ...f, avatar: a })} className={`grid aspect-square place-items-center rounded-2xl text-2xl transition ${f.avatar === a ? "scale-110 bg-brand-soft ring-2 ring-brand" : "bg-paper hover:bg-brand-soft"}`}>
                  {a}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input className="input" value={f.firstName} onChange={(e) => setF({ ...f, firstName: e.target.value })} aria-label={tr("Аты", "Имя")} />
            <input className="input" value={f.lastName} onChange={(e) => setF({ ...f, lastName: e.target.value })} aria-label={tr("Тегі", "Фамилия")} />
          </div>
          <input className="input" value={f.school} onChange={(e) => setF({ ...f, school: e.target.value })} aria-label={tr("Мектеп", "Школа")} />
          <button className="btn-primary w-full" onClick={save}>{tr("Сақтау", "Сохранить")}</button>
        </div>
      </Modal>
    </div>
  );
}
