"use client";
import Link from "next/link";
import { useState } from "react";
import { Eye, Megaphone, Pencil, Plus, Trash2 } from "lucide-react";
import { useTeacher } from "@/components/teacher-data";
import { useApp } from "@/components/providers";
import { Empty, Modal, PageTitle, Spinner, TYPE_LABEL } from "@/components/ui";
import { QuestionPreview } from "@/components/question-editor";
import { backend } from "@/lib/backend";
import type { TaskSet } from "@/lib/types";

export default function Tasks() {
  const { taskSets, classes, data, ready, reload } = useTeacher();
  const { tr, lang, toast } = useApp();
  const [view, setView] = useState<TaskSet | null>(null);
  if (!ready) return <Spinner />;

  async function togglePublish(t: TaskSet) {
    if (!t.classId) return toast(tr("Алдымен сыныпты таңдаңыз (өзгерту арқылы)", "Сначала выберите класс (через редактирование)"), "bad");
    await backend().saveTaskSet({ ...t, published: !t.published });
    await reload();
    toast(t.published ? tr("Жариялау тоқтатылды", "Публикация снята") : tr("📢 Жарияланды", "📢 Опубликовано"));
  }
  async function remove(t: TaskSet) {
    if (!confirm(tr(`«${t.title}» өшірілсін бе?`, `Удалить «${t.title}»?`))) return;
    await backend().deleteTaskSet(t.id);
    await reload();
  }

  return (
    <div>
      <PageTitle emoji="📝" title={tr("Тапсырмалар", "Задания")} sub={tr("AI арқылы жасалған және қолмен құрастырылған тапсырмалар жинағы", "Наборы заданий, созданные AI и вручную")}>
        <Link href="/teacher/generator" className="btn-primary">
          <Plus size={18} /> {tr("Жаңа тапсырма", "Новое задание")}
        </Link>
      </PageTitle>
      {!taskSets.length ? (
        <Empty emoji="📭" title={tr("Әзірге тапсырма жоқ", "Пока нет заданий")} text={tr("AI генератор арқылы 10 тапсырманы бірнеше секундта жасаңыз.", "Создайте 10 заданий за секунды через AI-генератор.")}>
          <Link href="/teacher/generator" className="btn-primary">🤖 {tr("AI генератор", "AI-генератор")}</Link>
        </Empty>
      ) : (
        <div className="space-y-3">
          {taskSets.map((t) => {
            const cls = classes.find((c) => c.id === t.classId);
            const subs = cls ? (data[cls.id]?.submissions ?? []).filter((s) => s.questId === `t:${t.id}`) : [];
            const solvers = new Set(subs.map((s) => s.studentId)).size;
            const pc = subs.length ? Math.round((subs.filter((s) => s.correct).length / subs.length) * 100) : null;
            return (
              <div key={t.id} className="card flex flex-wrap items-center gap-4 p-4">
                <span className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-2xl">{TYPE_LABEL[t.params.type]?.[2] ?? "📝"}</span>
                <div className="min-w-48 flex-1">
                  <div className="font-black">{t.title}</div>
                  <div className="text-sm font-semibold text-ink/50">
                    {t.questions.length} {tr("тапсырма", "заданий")} · {cls?.name ?? tr("сынып таңдалмаған", "класс не выбран")} · {new Date(t.createdAt).toLocaleDateString(lang === "ru" ? "ru-RU" : "kk-KZ")}
                    {t.published && ` · 👥 ${solvers} · ${pc === null ? "—" : `${pc}%`}`}
                  </div>
                </div>
                <span className={`chip ${t.published ? "bg-ok/15 text-ok-dark" : "bg-ink/5 text-ink/50"}`}>{t.published ? `● ${tr("Жарияланған", "Опубликовано")}` : `○ ${tr("Жоба", "Черновик")}`}</span>
                <div className="flex gap-1">
                  <button className="rounded-xl p-2 text-ink/50 hover:bg-ink/5" onClick={() => setView(t)} title={tr("Қарау", "Просмотр")}>
                    <Eye size={18} />
                  </button>
                  <Link className="rounded-xl p-2 text-ink/50 hover:bg-ink/5" href={`/teacher/generator?id=${t.id}`} title={tr("Өзгерту", "Изменить")}>
                    <Pencil size={18} />
                  </Link>
                  <button className={`rounded-xl p-2 hover:bg-ink/5 ${t.published ? "text-ok" : "text-ink/50"}`} onClick={() => togglePublish(t)} title={tr("Жариялау", "Публикация")}>
                    <Megaphone size={18} />
                  </button>
                  <button className="rounded-xl p-2 text-ink/50 hover:bg-bad/10 hover:text-bad" onClick={() => remove(t)} title={tr("Өшіру", "Удалить")}>
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <Modal open={!!view} onClose={() => setView(null)} title={view?.title ?? ""} wide>
        <div className="space-y-4">
          {view?.questions.map((q, i) => (
            <div key={q.id} className="rounded-2xl bg-paper p-4">
              <div className="mb-1 text-xs font-black text-ink/40">#{i + 1}</div>
              <QuestionPreview q={q} />
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
