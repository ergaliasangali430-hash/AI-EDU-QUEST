"use client";
import { useState } from "react";
import { useTeacher } from "@/components/teacher-data";
import { useApp } from "@/components/providers";
import { LangSwitch, ModeBadge, PageTitle } from "@/components/ui";
import { backend } from "@/lib/backend";
import { resetDemo } from "@/lib/backend/local";

export default function Settings() {
  const { me } = useTeacher();
  const { tr, refresh, toast, mode, gemini } = useApp();
  const [f, setF] = useState({ firstName: me.firstName, lastName: me.lastName, school: me.school ?? "", subject: me.subject ?? "Информатика" });

  async function save() {
    await backend().updateProfile(me.id, f);
    await refresh();
    toast(tr("Сақталды ✓", "Сохранено ✓"));
  }

  return (
    <div className="max-w-2xl space-y-6">
      <PageTitle emoji="⚙️" title={tr("Баптаулар", "Настройки")} />
      <section className="card space-y-4 p-6">
        <h2 className="font-black">👤 {tr("Профиль", "Профиль")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="fn">{tr("Аты", "Имя")}</label>
            <input id="fn" className="input" value={f.firstName} onChange={(e) => setF({ ...f, firstName: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="ln">{tr("Тегі", "Фамилия")}</label>
            <input id="ln" className="input" value={f.lastName} onChange={(e) => setF({ ...f, lastName: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="sc">{tr("Оқу орны", "Учебное заведение")}</label>
            <input id="sc" className="input" value={f.school} onChange={(e) => setF({ ...f, school: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="sb">{tr("Пәні", "Предмет")}</label>
            <input id="sb" className="input" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} />
          </div>
        </div>
        <p className="text-sm font-semibold text-ink/50">Email: {me.email}</p>
        <button className="btn-primary" onClick={save}>{tr("Сақтау", "Сохранить")}</button>
      </section>
      <section className="card flex items-center justify-between gap-4 p-6">
        <div>
          <h2 className="font-black">🌐 {tr("Интерфейс тілі", "Язык интерфейса")}</h2>
          <p className="text-sm font-semibold text-ink/50">{tr("Негізгі тіл — қазақ, қосымша — орыс", "Основной язык — казахский, дополнительный — русский")}</p>
        </div>
        <LangSwitch />
      </section>
      <section className="card space-y-3 p-6">
        <h2 className="font-black">🔌 {tr("Интеграциялар", "Интеграции")}</h2>
        <ModeBadge />
        <ul className="space-y-1 text-sm font-semibold text-ink/60">
          <li>• Supabase: {mode === "supabase" ? tr("қосылған ✓", "подключён ✓") : tr("қосылмаған — деректер браузерде сақталады (демо)", "не подключён — данные хранятся в браузере (демо)")}</li>
          <li>• Gemini API: {gemini ? tr("қосылған ✓", "подключён ✓") : tr("кілт жоқ — AI демо режимде жауап береді", "ключа нет — AI отвечает в демо-режиме")}</li>
        </ul>
        <p className="text-xs font-semibold text-ink/40">{tr("Қосу үшін .env.local файлына NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY және GEMINI_API_KEY енгізіңіз (README қараңыз).", "Чтобы подключить, задайте NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY и GEMINI_API_KEY в .env.local (см. README).")}</p>
        {mode === "demo" && (
          <button
            className="btn-ghost btn-sm"
            onClick={() => {
              if (confirm(tr("Демо деректерді бастапқы күйге қайтару керек пе? Барлық өзгерістер өшеді.", "Сбросить демо-данные? Все изменения будут удалены."))) {
                resetDemo();
                location.href = "/";
              }
            }}
          >
            ♻️ {tr("Демо деректерді қалпына келтіру", "Сбросить демо-данные")}
          </button>
        )}
      </section>
    </div>
  );
}
