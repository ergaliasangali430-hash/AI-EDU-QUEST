"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Megaphone, Pencil, Plus, RefreshCw, Save, Sparkles, Trash2 } from "lucide-react";
import { useTeacher } from "@/components/teacher-data";
import { useApp } from "@/components/providers";
import { DIFF_LABEL, PageTitle, TYPE_LABEL } from "@/components/ui";
import { QuestionEditor, QuestionPreview } from "@/components/question-editor";
import { GRADES, generatorTopics } from "@/content/quests";
import { backend } from "@/lib/backend";
import { uid } from "@/lib/game";
import type { GenerateRes } from "@/lib/ai/types";
import type { Difficulty, GenParams, Question, TaskSet } from "@/lib/types";

const TYPES = ["test", "match", "dragdrop", "fill", "output", "bugfix", "logic"] as const;

async function generate(p: GenParams): Promise<GenerateRes> {
  const r = await fetch("/api/ai/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
  if (!r.ok) throw new Error("generate failed");
  return r.json();
}

export default function Generator() {
  const { me, classes, taskSets, reload } = useTeacher();
  const { tr, lang, toast, gemini } = useApp();
  const router = useRouter();

  const [p, setP] = useState<GenParams>({ grade: 7, topic: "Python", section: "If / Else", difficulty: "medium", count: 10, lang: "kk", type: "test" });
  const [setId, setSetId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [classId, setClassId] = useState<string | null>(null);
  const [qs, setQs] = useState<Question[]>([]);
  const [busy, setBusy] = useState<"all" | number | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [published, setPublished] = useState(false);
  const [source, setSource] = useState<string | null>(null);

  const topics = useMemo(() => generatorTopics(p.grade), [p.grade]);
  const sections = topics.find((t) => t.topic === p.topic)?.sections ?? ["Жалпы"];

  // edit an existing set: /teacher/generator?id=...
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("id");
    const ts = id ? taskSets.find((t) => t.id === id) : null;
    if (ts) {
      setSetId(ts.id);
      setTitle(ts.title);
      setClassId(ts.classId);
      setP(ts.params);
      setQs(ts.questions);
      setPublished(ts.published);
    }
  }, [taskSets]);
  useEffect(() => {
    if (!classId && classes.length) setClassId(classes.find((c) => c.grade === p.grade)?.id ?? classes[0].id);
  }, [classes, classId, p.grade]);
  useEffect(() => {
    if (!topics.some((t) => t.topic === p.topic)) setP((x) => ({ ...x, topic: topics[0]?.topic ?? "", section: topics[0]?.sections[0] ?? "" }));
  }, [topics, p.topic]);

  async function runAll() {
    setBusy("all");
    setEditing(null);
    try {
      const r = await generate(p);
      setQs(r.questions);
      setSource(r.source);
      if (!title) setTitle(`${p.topic}: ${p.section} (${p.grade}-${tr("сынып", "класс")})`);
      toast(tr(`🤖 ${r.questions.length} тапсырма генерацияланды`, `🤖 Сгенерировано заданий: ${r.questions.length}`));
    } catch {
      toast(tr("Генерация сәтсіз аяқталды", "Не удалось сгенерировать"), "bad");
    } finally {
      setBusy(null);
    }
  }
  async function regenOne(i: number) {
    setBusy(i);
    try {
      const r = await generate({ ...p, count: 1 });
      setQs(qs.map((q, k) => (k === i ? r.questions[0] : q)));
    } finally {
      setBusy(null);
    }
  }
  function addManual() {
    const q: Question = { id: `m.${uid()}`, type: "test", difficulty: p.difficulty, prompt: tr("Жаңа сұрақ", "Новый вопрос"), options: ["A", "B", "C", "D"], answer: 0 };
    setQs([...qs, q]);
    setEditing(qs.length);
  }

  async function save(publish?: boolean) {
    const willPublish = publish ?? published;
    if (willPublish && !classId) return toast(tr("Жариялау үшін сыныпты таңдаңыз", "Выберите класс для публикации"), "bad");
    const ts: TaskSet = {
      id: setId ?? uid(),
      teacherId: me.id,
      classId,
      title: title.trim() || `${p.topic}: ${p.section}`,
      params: p,
      questions: qs,
      published: willPublish,
      createdAt: taskSets.find((t) => t.id === setId)?.createdAt ?? new Date().toISOString(),
    };
    await backend().saveTaskSet(ts);
    setSetId(ts.id);
    setPublished(willPublish);
    await reload();
    toast(willPublish ? tr("📢 Оқушыларға жарияланды!", "📢 Опубликовано для учеников!") : tr("💾 Сақталды", "💾 Сохранено"));
    if (publish) router.push("/teacher/tasks");
  }

  const steps = [tr("Сынып", "Класс"), tr("Тақырып", "Тема"), tr("Қиындық", "Сложность"), tr("Түрі", "Тип"), tr("Саны", "Кол-во"), "AI", tr("Тексеру", "Проверка"), tr("Сақтау", "Сохранение"), tr("Жариялау", "Публикация")];
  const stage = published ? 9 : setId ? 8 : qs.length ? 7 : 5;

  return (
    <div className="space-y-6">
      <PageTitle emoji="🤖" title={tr("AI арқылы тапсырма жасау", "Создание заданий с AI")} sub={gemini ? "Gemini API" : tr("Демо генератор (Gemini кілті қосылмаған)", "Демо-генератор (ключ Gemini не подключён)")} />

      <ol className="flex flex-wrap gap-1.5 text-xs font-black">
        {steps.map((s, i) => (
          <li key={s} className={`rounded-full px-3 py-1.5 ${i < stage ? "bg-brand text-white" : "bg-white text-ink/40 ring-1 ring-ink/10"}`}>
            {i + 1}. {s}
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* parameters */}
        <section className="card h-fit space-y-4 p-5 lg:sticky lg:top-24">
          <div>
            <span className="label">{tr("Сынып", "Класс")}</span>
            <div className="grid grid-cols-7 gap-1">
              {GRADES.map((g) => (
                <button key={g} onClick={() => setP({ ...p, grade: g })} className={`rounded-lg border-2 py-1.5 text-sm font-black ${p.grade === g ? "border-brand bg-brand text-white" : "border-ink/10"}`}>
                  {g}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="tp">{tr("Тақырып", "Тема")}</label>
            <select id="tp" className="input py-2.5" value={p.topic} onChange={(e) => setP({ ...p, topic: e.target.value, section: topics.find((t) => t.topic === e.target.value)?.sections[0] ?? "" })}>
              {topics.map((t) => (
                <option key={t.topic}>{t.topic}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="sc">{tr("Бөлім", "Раздел")}</label>
            <select id="sc" className="input py-2.5" value={p.section} onChange={(e) => setP({ ...p, section: e.target.value })}>
              {sections.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <span className="label">{tr("Қиындық", "Сложность")}</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(["easy", "medium", "hard"] as Difficulty[]).map((d) => (
                <button key={d} onClick={() => setP({ ...p, difficulty: d })} className={`rounded-xl border-2 py-2 text-sm font-black ${p.difficulty === d ? "border-brand bg-brand-soft text-brand" : "border-ink/10"}`}>
                  {DIFF_LABEL[d][lang === "ru" ? 1 : 0]}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="cnt">{tr("Тапсырма саны", "Кол-во заданий")}</label>
              <input id="cnt" type="number" min={1} max={20} className="input py-2.5" value={p.count} onChange={(e) => setP({ ...p, count: Math.max(1, Math.min(20, Number(e.target.value) || 1)) })} />
            </div>
            <div>
              <label className="label" htmlFor="lng">{tr("Тілі", "Язык")}</label>
              <select id="lng" className="input py-2.5" value={p.lang} onChange={(e) => setP({ ...p, lang: e.target.value as GenParams["lang"] })}>
                <option value="kk">Қазақша</option>
                <option value="ru">Русский</option>
              </select>
            </div>
          </div>
          <div>
            <span className="label">{tr("Тапсырма түрі", "Тип заданий")}</span>
            <div className="grid grid-cols-2 gap-1.5">
              {TYPES.map((t) => (
                <button key={t} onClick={() => setP({ ...p, type: t })} className={`rounded-xl border-2 px-2 py-2 text-left text-xs font-black ${p.type === t ? "border-brand bg-brand-soft text-brand" : "border-ink/10"}`}>
                  {TYPE_LABEL[t][2]} {lang === "ru" ? TYPE_LABEL[t][1] : TYPE_LABEL[t][0]}
                </button>
              ))}
            </div>
          </div>
          <button className="btn-primary w-full text-base" onClick={runAll} disabled={busy !== null}>
            <Sparkles size={18} /> {busy === "all" ? tr("AI жасап жатыр...", "AI генерирует...") : tr("Генерациялау", "Сгенерировать")}
          </button>
        </section>

        {/* results */}
        <section className="space-y-4">
          {busy === "all" ? (
            <div className="space-y-3">
              {Array.from({ length: Math.min(p.count, 4) }).map((_, i) => (
                <div key={i} className="card h-32 animate-pulse bg-gradient-to-r from-white via-brand-soft to-white" />
              ))}
            </div>
          ) : qs.length === 0 ? (
            <div className="card flex flex-col items-center px-6 py-16 text-center">
              <div className="animate-float text-6xl">🤖</div>
              <h2 className="mt-4 text-xl font-black">{tr("Параметрлерді таңдап, «Генерациялау» батырмасын басыңыз", "Выберите параметры и нажмите «Сгенерировать»")}</h2>
              <p className="mt-2 max-w-md font-semibold text-ink/55">{tr("AI тапсырмаларды жасайды — сіз оларды тексеріп, өзгертіп, сақтап, оқушыларға жариялайсыз.", "AI создаст задания — вы проверите, отредактируете, сохраните и опубликуете их.")}</p>
            </div>
          ) : (
            <>
              <div className="card flex flex-wrap items-end gap-3 p-4">
                <div className="min-w-48 flex-1">
                  <label className="label" htmlFor="tt">{tr("Тапсырма атауы", "Название")}</label>
                  <input id="tt" className="input py-2.5" value={title} onChange={(e) => setTitle(e.target.value)} />
                </div>
                <div>
                  <label className="label" htmlFor="cl">{tr("Сынып", "Класс")}</label>
                  <select id="cl" className="input py-2.5" value={classId ?? ""} onChange={(e) => setClassId(e.target.value || null)}>
                    <option value="">—</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button className="btn-ghost btn-sm" onClick={() => save()}>
                    <Save size={16} /> {tr("Сақтау", "Сохранить")}
                  </button>
                  <button className="btn-ghost btn-sm" onClick={runAll} disabled={busy !== null}>
                    <RefreshCw size={16} /> {tr("Қайта генерациялау", "Перегенерировать")}
                  </button>
                  <button className="btn-ok btn-sm" onClick={() => save(true)} disabled={!classId}>
                    <Megaphone size={16} /> {published ? tr("Жариялау (жаңарту)", "Обновить публикацию") : tr("Оқушыларға жариялау", "Опубликовать")}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between text-sm font-bold text-ink/50">
                <span>
                  {qs.length} {tr("тапсырма", "заданий")} · {tr("мұқият тексеріңіз", "внимательно проверьте")} ✓
                </span>
                {source && <span className="chip bg-ink/5">{source === "gemini" ? "Gemini" : "Demo AI"}</span>}
              </div>
              {qs.map((q, i) => (
                <div key={q.id} className={`card p-5 ${busy === i ? "animate-pulse" : ""}`}>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="grid size-8 place-items-center rounded-xl bg-night text-sm font-black text-white">{i + 1}</span>
                    {editing !== i && (
                      <div className="flex gap-1">
                        <button className="rounded-xl p-2 text-ink/50 hover:bg-ink/5 hover:text-ink" onClick={() => setEditing(i)} title={tr("Өзгерту", "Изменить")}>
                          <Pencil size={16} />
                        </button>
                        <button className="rounded-xl p-2 text-ink/50 hover:bg-ink/5 hover:text-ink" onClick={() => regenOne(i)} disabled={busy !== null} title={tr("Қайта генерациялау", "Перегенерировать")}>
                          <RefreshCw size={16} />
                        </button>
                        <button className="rounded-xl p-2 text-ink/50 hover:bg-bad/10 hover:text-bad" onClick={() => setQs(qs.filter((_, k) => k !== i))} title={tr("Өшіру", "Удалить")}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                  {editing === i ? (
                    <QuestionEditor
                      q={q}
                      onCancel={() => setEditing(null)}
                      onSave={(nq) => {
                        setQs(qs.map((x, k) => (k === i ? nq : x)));
                        setEditing(null);
                      }}
                    />
                  ) : (
                    <QuestionPreview q={q} />
                  )}
                </div>
              ))}
              <button className="btn-ghost w-full border-dashed" onClick={addManual}>
                <Plus size={18} /> {tr("Қолмен тапсырма қосу", "Добавить задание вручную")}
              </button>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
