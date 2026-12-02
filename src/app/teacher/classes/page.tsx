"use client";
import Link from "next/link";
import { useState } from "react";
import { Copy, Plus, Trash2 } from "lucide-react";
import { useTeacher } from "@/components/teacher-data";
import { useApp } from "@/components/providers";
import { Empty, Modal, PageTitle, Spinner } from "@/components/ui";
import { GRADES } from "@/content/quests";
import { analyzeClass } from "@/lib/analytics";
import { backend } from "@/lib/backend";

export default function Classes() {
  const { me, classes, data, taskSets, ready, reload } = useTeacher();
  const { tr, lang, toast } = useApp();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [grade, setGrade] = useState(7);

  if (!ready) return <Spinner />;

  async function create() {
    await backend().createClass(me.id, name.trim(), grade);
    setOpen(false);
    setName("");
    await reload();
    toast(tr("Сынып құрылды ✓", "Класс создан ✓"));
  }
  async function remove(id: string, n: string) {
    if (!confirm(tr(`«${n}» сыныбын өшіру керек пе? Оқушылар сыныптан шығарылады.`, `Удалить класс «${n}»? Ученики будут исключены из класса.`))) return;
    await backend().deleteClass(id);
    await reload();
  }

  return (
    <div>
      <PageTitle emoji="👥" title={tr("Менің сыныптарым", "Мои классы")}>
        <button className="btn-primary" onClick={() => setOpen(true)}>
          <Plus size={18} /> {tr("Сынып құру", "Создать класс")}
        </button>
      </PageTitle>
      {!classes.length ? (
        <Empty emoji="🏫" title={tr("Әзірге сынып жоқ", "Пока нет классов")} text={tr("Сынып құрыңыз — жүйе оқушыларға беретін код жасайды.", "Создайте класс — система сгенерирует код для учеников.")} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((c) => {
            const a = analyzeClass(c, data[c.id] ?? { students: [], progress: [], submissions: [] }, taskSets, lang);
            const cells: [string, string | number][] = [
              ["👥", a.total],
              ["🟢", a.active],
              ["📊", `${a.average}%`],
            ];
            return (
              <div key={c.id} className="card flex flex-col p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-2xl font-black">{c.name}</div>
                    <div className="text-sm font-bold text-ink/50">
                      {c.grade}-{tr("сынып", "класс")}
                    </div>
                  </div>
                  <button className="rounded-xl p-2 text-ink/30 hover:bg-bad/10 hover:text-bad" onClick={() => remove(c.id, c.name)} aria-label="delete">
                    <Trash2 size={18} />
                  </button>
                </div>
                <button
                  className="mt-4 flex items-center justify-between rounded-2xl bg-paper px-4 py-3 font-mono text-lg font-black tracking-widest hover:bg-brand-soft"
                  onClick={() => {
                    navigator.clipboard?.writeText(c.code);
                    toast(tr("Код көшірілді", "Код скопирован"));
                  }}
                  title={tr("Оқушыларға беретін код", "Код для учеников")}
                >
                  {c.code} <Copy size={16} className="text-ink/40" />
                </button>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  {cells.map(([e, v]) => (
                    <div key={e} className="rounded-xl bg-paper py-2">
                      <div className="text-xs">{e}</div>
                      <div className="font-black">{v}</div>
                    </div>
                  ))}
                </div>
                <Link href={`/teacher/classes/${c.id}`} className="btn-ghost btn-sm mt-4">
                  {tr("Оқушылар мен прогресс", "Ученики и прогресс")} →
                </Link>
              </div>
            );
          })}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title={tr("Жаңа сынып", "Новый класс")}>
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="cn">{tr("Атауы", "Название")}</label>
            <input id="cn" className="input" placeholder="7 «А»" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <span className="label">{tr("Сынып", "Класс")}</span>
            <div className="grid grid-cols-7 gap-1.5">
              {GRADES.map((g) => (
                <button key={g} onClick={() => setGrade(g)} className={`rounded-xl border-2 py-2 font-black ${grade === g ? "border-brand bg-brand text-white" : "border-ink/10"}`}>
                  {g}
                </button>
              ))}
            </div>
          </div>
          <button className="btn-primary w-full" disabled={!name.trim()} onClick={create}>
            {tr("Құру", "Создать")}
          </button>
        </div>
      </Modal>
    </div>
  );
}
