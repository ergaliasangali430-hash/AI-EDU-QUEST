"use client";
import { useState } from "react";
import { Head, Empty, useApp, Icon } from "./ui";
import { lessons, t, source, grade, type Pair } from "../lib/lessons";
import type { Grade } from "../lib/school";
export function Staff({ page }: { page: string }) {
  const { s, L, lang, go, act, busy, notice } = useApp();
  const [period, setPeriod] = useState(0);
  const [section, setSection] = useState(0);
  const [cls, C] = useState(s.classes[0]?.id || ""),
    [name, N] = useState(""),
    [authId, setAuthId] = useState(""),
    [role, Role] = useState("student"),
    [code, Code] = useState(""),
    [graded, G] = useState(false);
  const [q, Q] = useState(""),
    [topic, Topic] = useState(1),
    [title, T] = useState<Pair>([...lessons[0].name]),
    [instruction, I] = useState<Pair>([...lessons[0].goal]),
    [max, M] = useState(10),
    [did, D] = useState(""),
    [editLang, E] = useState(0),
    [quota, K] = useState(s.overview?.quota ?? 0);
  const l = lessons[topic - 1];
  const pick = (n: number) => {
    const w = lessons[n - 1];
    Topic(n);
    T([...w.name]);
    I([...w.goal]);
    D("");
    M(10);
  };
  const classField = (
    <label>
      {L("Класс", "Сынып")}
      <select value={cls} onChange={(e) => C(e.target.value)}>
        {s.classes.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );
  const relevant = s.assignments.filter((a) => a.classId === cls && (page !== "home" || !section || a.lesson === section)),
    aids = new Set(relevant.map((a) => a.id)),
    attempts = s.attempts.filter((a) => aids.has(a.aid)),
    finished = attempts.filter((a) => a.finished && (!period || Date.parse(a.updated) >= Date.now()-period*86400000)),
    latest = new Map<string, (typeof finished)[number]>();
  for (const a of finished.sort((a, b) => a.updated.localeCompare(b.updated)))
    latest.set(a.aid + a.user, a);
  const rowName = (id: string) => s.users.find((x) => x.id === id)?.name || "—";
  if (s.role === "owner")
    return (
      <>
        <Head
          title={L("Панель владельца", "Иесі панелі")}
          text={L(
            "Обезличенные итоги школы",
            "Мектептің иесіздендірілген қорытындысы",
          )}
        />
        <div className="metrics">
          {[
            [s.overview?.students, L("Учеников", "Оқушы")],
            [s.overview?.classes, L("Классов", "Сынып")],
            [
              s.overview?.completed,
              L("Завершённых попыток", "Аяқталған әрекет"),
            ],
          ].map(([v, lab]) => (
            <div className="metric" key={lab}>
              <strong>{v}</strong>
              {lab}
            </div>
          ))}
        </div>
        <form
          className="panel form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await act("quota", { quota }))
              notice(L("Лимит сохранён", "Шек сақталды"));
          }}
        >
          <h2>{s.school}</h2>
          <label>
            {L("Лимит запросов ИИ", "ЖИ сұрауларының шегі")}
            <input
              type="number"
              min="0"
              max="100000"
              value={quota}
              onChange={(e) => K(Number(e.target.value))}
            />
          </label>
          <p>
            {L("Запросов к внешнему ИИ", "Сыртқы ЖИ сұраулары")} ·{" "}
            {s.overview?.aiUsage || 0}
          </p>
          <button className="purple">
            {L("Сохранить лимит", "Шекті сақтау")}
          </button>
        </form>
      </>
    );
  if (page === "school")
    return (
      <>
        <Head
          title={L("Управление школой", "Мектепті басқару")}
          text={L(
            "Классы, участники и индивидуальные коды входа.",
            "Сыныптар, қатысушылар және жеке кіру кодтары.",
          )}
        />
        <div className="panel form">
          <h2>{L("Классы и участники", "Сыныптар мен қатысушылар")}</h2>
          {classField}
          <form
            className="inlineform"
            onSubmit={async (e) => {
              e.preventDefault();
              const el = e.currentTarget;
              const r = await act("class", {
                name: new FormData(el).get("class"),
              });
              if (r) {
                C(r.id);
                el.reset();
              }
            }}
          >
            <input
              name="class"
              required
              maxLength={30}
              aria-label={L("Новый класс", "Жаңа сынып")}
              placeholder={L("Название нового класса", "Жаңа сыныптың атауы")}
            />
            <button className="secondary">
              {L("Добавить класс", "Сынып қосу")}
            </button>
          </form>
          <form
            className="inlineform"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await act("enroll", { name, role, authId, classId: cls }))
                N("");
            }}
          >
            <input
              required
              value={name}
              onChange={(e) => N(e.target.value)}
              maxLength={40}
              placeholder={L("Школьный псевдоним", "Мектептегі бүркеншік ат")}
              aria-label={L("Школьный псевдоним", "Мектептегі бүркеншік ат")}
            />
            <select
              aria-label={L("Роль", "Рөл")}
              value={role}
              onChange={(e) => Role(e.target.value)}
            >
              <option value="student">{L("Ученик", "Оқушы")}</option>
              <option value="teacher">{L("Учитель", "Мұғалім")}</option>
            </select>
            {role === "teacher" && !s.demo && (
              <input
                required
                aria-label="Auth ID"
                placeholder="Auth ID"
                value={authId}
                onChange={(e) => setAuthId(e.target.value)}
              />
            )}
            <button className="purple" disabled={busy || !cls}>
              {L("Зачислить", "Қабылдау")}
            </button>
          </form>
        </div>
        {code && (
          <div className="tutor" role="status">
            <h3>{L("Личный одноразовый код", "Жеке бір реттік код")}</h3>
            <strong className="code">{code}</strong>
            <p>
              {L(
                "Действует 24 часа. Передай его ученику лично.",
                "24 сағат жарамды. Оқушыға жеке бер.",
              )}
            </p>
          </div>
        )}
        {s.users
          .filter(
            (x) =>
              x.active &&
              x.classes.includes(cls) &&
              ["student", "teacher"].includes(x.role),
          )
          .map((u) => (
            <div className="listrow" key={u.id}>
              <div>
                <h3>{u.name}</h3>
                <small>
                  {u.role === "student"
                    ? L("Ученик", "Оқушы")
                    : L("Учитель", "Мұғалім")}
                </small>
              </div>
              <div className="actions">
                {u.role === "student" && (
                  <button
                    className="secondary"
                    onClick={async () => {
                      const r = await act("code", { user: u.id });
                      if (r) Code(r.code);
                    }}
                  >
                    {L("Выдать код", "Код беру")}
                  </button>
                )}
                <button
                  className="textbtn"
                  onClick={() => {
                    if (
                      confirm(
                        L(
                          "Отозвать доступ участника?",
                          "Қатысушының кіру рұқсатын қайтарып алу керек пе?",
                        ),
                      )
                    )
                      act("revoke", { user: u.id });
                  }}
                >
                  {L("Отозвать доступ", "Рұқсатты қайтару")}
                </button>
              </div>
            </div>
          ))}
      </>
    );
  if (page === "studio")
    return (
      <>
        <Head
          title={L("Студия заданий", "Тапсырмалар студиясы")}
          text={L(
            "Подготовь миссию по проверенному сценарию учебника.",
            "Оқулықтың тексерілген сценарийі бойынша миссия дайында.",
          )}
        />
        <div className="panel form">
          <h2>{L("Выбор урока", "Сабақты таңдау")}</h2>
          <label>
            {L("Поиск темы", "Тақырыпты іздеу")}
            <input
              value={q}
              onChange={(e) => Q(e.target.value)}
              placeholder={L("Например, Циклдер", "Мысалы, Циклдер")}
            />
          </label>
          <div className="chips">
            {lessons
              .filter((x) =>
                [...x.section, ...x.topic]
                  .join(" ")
                  .toLowerCase()
                  .includes(q.toLowerCase()),
              )
              .map((x) => (
                <button
                  className={topic === x.n ? "chip on" : "chip"}
                  onClick={() => pick(x.n)}
                  key={x.n}
                >
                  {t(x.topic, lang)}
                </button>
              ))}
          </div>
          {!lessons.some((x) =>
            [...x.topic, ...x.section]
              .join(" ")
              .toLowerCase()
              .includes(q.toLowerCase()),
          ) && (
            <p>
              {L(
                "Уточни тему или номер раздела. Подтверждённый источник не найден.",
                "Тақырыпты нақтыла. Расталған дереккөз табылмады.",
              )}
            </p>
          )}
        </div>
        <form
          className="panel form"
          onSubmit={async (e) => {
            e.preventDefault();
            const r = await act("draft", {
              id: did || undefined,
              lesson: topic,
              title,
              instruction,
              max,
            });
            if (r) {
              D(r.id);
              go("library");
            }
          }}
        >
          <div className="sectionhead">
            <h2>{L("Черновик миссии", "Миссия жобасы")}</h2>
            <select
              value={editLang}
              onChange={(e) => E(Number(e.target.value))}
              aria-label={L("Язык текста", "Мәтін тілі")}
            >
              <option value="0">Русский</option>
              <option value="1">Қазақша</option>
            </select>
          </div>
          <button
            type="button"
            className="secondary"
            disabled={
              busy ||
              ![...l.topic, ...l.section]
                .join(" ")
                .toLowerCase()
                .includes(q.toLowerCase())
            }
            onClick={async () => {
              const r = await act("generate", { lesson: topic });
              if (r) {
                T(r.title);
                I(r.instruction);
                notice(
                  r.model
                    ? L(
                        "Черновик создан ИИ. Проверь текст.",
                        "ЖИ жоба жасады. Мәтінді тексер.",
                      )
                    : L(
                        "Загружен проверенный сценарий урока.",
                        "Тексерілген сабақ сценарийі жүктелді.",
                      ),
                );
              }
            }}
          >
            {L("Создать по теме", "Тақырып бойынша жасау")}
          </button>
          <span className="source">
            {source(topic, lang)} ·{" "}
            {l.type === "loop" ? "Algorithm World" : "Error Detective"}
          </span>
          <label>
            {L("Название", "Атауы")}
            <input
              required
              maxLength={120}
              value={title[editLang]}
              onChange={(e) => {
                const v: Pair = [...title];
                v[editLang] = e.target.value;
                T(v);
              }}
            />
          </label>
          <label>
            {L("Учебная цель и инструкция", "Оқу мақсаты мен нұсқау")}
            <textarea
              required
              maxLength={600}
              value={instruction[editLang]}
              onChange={(e) => {
                const v: Pair = [...instruction];
                v[editLang] = e.target.value;
                I(v);
              }}
            />
          </label>
          <label>
            {L("Максимум баллов", "Ең көп ұпай")}
            <input
              required
              type="number"
              min="1"
              max="100"
              value={max}
              onChange={(e) => M(Number(e.target.value))}
            />
          </label>
          <button
            className="purple"
            disabled={
              busy ||
              !lessons.some((x) =>
                [...x.topic, ...x.section]
                  .join(" ")
                  .toLowerCase()
                  .includes(q.toLowerCase()),
              )
            }
          >
            {L("Сохранить в библиотеку", "Кітапханаға сақтау")}
          </button>
        </form>
      </>
    );
  if (page === "library")
    return (
      <>
        <Head
          title={L("Библиотека заданий", "Тапсырмалар кітапханасы")}
          text={L(
            "Проверь миссию перед назначением классу.",
            "Сыныпқа тағайындамас бұрын миссияны тексер.",
          )}
        />
        <div className="actions">
          <button
            className="purple"
            onClick={() => {
              pick(1);
              go("studio");
            }}
          >
            <Icon n="plus" />
            {L("Создать задание", "Тапсырма жасау")}
          </button>
        </div>
        {s.drafts.length > 0 && (
          <div className="filters">
            {classField}
            <label className="inline">
              <input
                type="checkbox"
                checked={graded}
                onChange={(e) => G(e.target.checked)}
              />
              {L("С оценкой", "Бағаланатын жұмыс")}
            </label>
          </div>
        )}
        {s.drafts.length ? (
          s.drafts.map((d) => (
            <div className="panel form" key={d.id}>
              <h3>{t(d.title, lang)}</h3>
              <small>
                {source(d.lesson, lang)} · v{d.version}
              </small>
              <div className="actions">
                <button
                  className="secondary"
                  onClick={() => {
                    D(d.id);
                    Topic(d.lesson);
                    T(d.title);
                    I(d.instruction);
                    M(d.max);
                    go("studio");
                  }}
                >
                  {L("Редактировать", "Өңдеу")}
                </button>
                <button
                  className="secondary"
                  onClick={() => go("preview/" + d.id)}
                >
                  {L("Предпросмотр", "Алдын ала қарау")}
                </button>
                <button
                  className="purple"
                  disabled={
                    !d.preview ||
                    busy ||
                    !cls ||
                    s.assignments.some(
                      (a) =>
                        a.classId === cls &&
                        a.version === d.version &&
                        a.draft === d.id,
                    )
                  }
                  onClick={async () => {
                    if (
                      await act("assign", {
                        id: d.id,
                        version: d.version,
                        classId: cls,
                        graded,
                      })
                    )
                      notice(
                        L(
                          "Классу назначена миссия",
                          "Сыныпқа миссия тағайындалды",
                        ),
                      );
                  }}
                >
                  {s.assignments.some(
                    (a) =>
                      a.classId === cls &&
                      a.version === d.version &&
                      a.draft === d.id,
                  )
                    ? L("Назначено", "Тағайындалды")
                    : L("Опубликовать и назначить", "Жариялау және тағайындау")}
                </button>
              </div>
            </div>
          ))
        ) : (
          <Empty title={L("Библиотека пока пуста", "Кітапхана әзірге бос")} />
        )}
      </>
    );
  if (page === "journal")
    return (
      <>
        <Head
          title={L("Журнал результатов", "Нәтижелер журналы")}
          text={L(
            "Подтверди попытку и итоговую оценку.",
            "Әрекетті және қорытынды бағаны раста.",
          )}
        />
        {classField}
        {s.grades
          .filter((g) => aids.has(g.aid))
          .map((g) => (
            <GradeRow key={g.id + "-" + g.rev} g={g} />
          ))}
        {!s.grades.some((g) => aids.has(g.aid)) && (
          <Empty
            title={L("Пока нет оценок", "Әзірге баға жоқ")}
            text={L(
              "Здесь появятся сданные оцениваемые работы.",
              "Тапсырылған бағаланатын жұмыстар осында көрінеді.",
            )}
            icon="list"
          />
        )}
      </>
    );
  return (
    <>
      <Head
        title={L("Обзор класса", "Сыныпқа шолу")}
        text={L(
          "Назначения, прогресс и обращения учеников.",
          "Тапсырмалар, үлгерім және оқушылардың өтініштері.",
        )}
      />
      <div className="filters">{classField}<label>{L("Период","Кезең")}<select value={period} onChange={e=>setPeriod(Number(e.target.value))}><option value={0}>{L("Всё время","Барлық уақыт")}</option><option value={7}>{L("За неделю","Соңғы апта")}</option><option value={30}>{L("За месяц","Соңғы ай")}</option></select></label><label>{L("Тема","Тақырып")}<select value={section} onChange={e=>setSection(Number(e.target.value))}><option value={0}>{L("Все темы","Барлық тақырып")}</option>{lessons.map(l=><option key={l.n} value={l.n}>{t(l.topic,lang)}</option>)}</select></label></div>
      <div className="metrics">
        {[
          [
            s.users.filter(
              (x) => x.role === "student" && x.classes.includes(cls),
            ).length,
            L("Учеников", "Оқушы"),
          ],
          [latest.size, L("Работ выполнено", "Орындалған жұмыс")],
          [
            latest.size
              ? Math.round(
                  ([...latest.values()].reduce(
                    (sum, a) =>
                      sum +
                      (100 * a.points) /
                        relevant.find((w) => w.id === a.aid)!.max,
                    0,
                  ) /
                    latest.size) *
                    10,
                ) /
                  10 +
                "%"
              : "—",
            L("Средний результат", "Орташа нәтиже"),
          ],
        ].map(([v, l]) => (
          <div className="metric" key={l}>
            <strong>{v}</strong>
            {l}
          </div>
        ))}
      </div>
      <h2>{L("Назначенные миссии", "Тағайындалған миссиялар")}</h2>
      {relevant.length ? (
        relevant.map((a) => (
          <div className="listrow" key={a.id}>
            <div>
              <h3>{t(a.title, lang)}</h3>
              <small>{source(a.lesson, lang)}</small>
            </div>
            <span className="tag">
              {a.graded
                ? L("С оценкой", "Бағаланатын")
                : L("Тренировка", "Жаттығу")}
            </span>
          </div>
        ))
      ) : (
        <Empty title={L("Назначений пока нет", "Тапсырма әзірге жоқ")} />
      )}
      <h2>{L("Нужна помощь", "Көмек қажет")}</h2>
      {s.requests
        .filter((r) => !r.done && aids.has(r.aid))
        .map((r) => (
          <div className="listrow" key={r.id}>
            {rowName(r.user)} ·{" "}
            {t(relevant.find((w) => w.id === r.aid)!.title, lang)}
            {s.role === "teacher" && (
              <button
                className="secondary"
                onClick={() => act("helpDone", { id: r.id })}
              >
                {L("Отметить решённым", "Шешілді деп белгілеу")}
              </button>
            )}
          </div>
        ))}
      {attempts
        .filter((a) => a.errors >= 2 && !a.finished)
        .map((a) => (
          <p key={a.id}>
            {rowName(a.user)} ·{" "}
            {t(relevant.find((w) => w.id === a.aid)!.title, lang)} ·{" "}
            {L("Ошибок", "Қате саны")} {a.errors}
          </p>
        ))}
      {!s.requests.some((r) => !r.done && aids.has(r.aid)) &&
        !attempts.some((a) => a.errors >= 2 && !a.finished) && (
          <p>
            {L(
              "Обращений и повторяющихся ошибок пока нет.",
              "Өтініштер мен қайталанған қателер әзірге жоқ.",
            )}
          </p>
        )}
    </>
  );
}
function GradeRow({ g }: { g: Grade }) {
  const { s, L, lang, act, busy } = useApp(),
    [mark, M] = useState(g.mark),
    [aid, A] = useState(g.attempt),
    [reason, R] = useState("");
  const w = s.assignments.find((w) => w.id === g.aid)!,
    options = s.attempts.filter(
      (a) => a.aid === g.aid && a.user === g.user && a.finished,
    ),
    selected = options.find((x) => x.id === aid)!;
  return (
    <form
      className="panel form"
      onSubmit={(e) => {
        e.preventDefault();
        act("confirm", { id: g.id, rev: g.rev, attempt: aid, mark, reason });
      }}
    >
      <span className="tag">
        {g.confirmed
          ? L("Подтверждено", "Расталды")
          : L("Ожидает проверки", "Тексеруді күтуде")}
      </span>
      <h3>
        {t(w.title, lang)} · {s.users.find((x) => x.id === g.user)?.name}
      </h3>
      <label>
        {L("Зачётная попытка", "Есепке алынатын әрекет")}
        <select
          value={aid}
          onChange={(e) => {
            A(e.target.value);
            M(
              grade(
                options.find((x) => x.id === e.target.value)!.points,
                w.max,
              ),
            );
          }}
        >
          {options.map((a, i) => (
            <option key={a.id} value={a.id}>
              {i + 1} · {a.points}/{w.max}
            </option>
          ))}
        </select>
      </label>
      <label>
        {L("Отметка", "Баға")}
        <select value={mark} onChange={(e) => M(Number(e.target.value))}>
          {[2, 3, 4, 5].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      {(g.confirmed || mark !== grade(selected.points, w.max)) && (
        <label>
          {L("Причина изменения", "Өзгерту себебі")}
          <input
            required
            maxLength={300}
            value={reason}
            onChange={(e) => R(e.target.value)}
          />
        </label>
      )}
      <button className="purple" disabled={busy}>
        {L("Подтвердить оценку", "Бағаны растау")}
      </button>
    </form>
  );
}
