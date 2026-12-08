"use client";
import { useEffect, useState } from "react";
import { useApp, Icon, Head, Empty } from "./ui";
import {
  lessons,
  t,
  source,
  initial,
  solved,
  type Answer,
} from "../lib/lessons";
export function Game({
  id,
  preview = false,
}: {
  id: string;
  preview?: boolean;
}) {
  const { s, L, lang, go, act, busy } = useApp();
  const a = s.attempts.find((a) => a.id === id);
  const w = preview
    ? s.drafts.find((d) => d.id === id)
    : s.assignments.find((w) => w.id === a?.aid);
  const [local, S] = useState<Answer>({ ...initial }),
    [ran, R] = useState(false),
    [pos, P] = useState(-1),
    [hint, H] = useState(-1),
    [animate, A] = useState(false);
  useEffect(() => {
    if (!animate) return;
    const timer = setTimeout(() => {
      if (
        pos <
        Math.min(
          (a?.answer || local).count,
          (lessons[(w?.lesson || 1) - 1].size || 1) - 1,
        )
      ) {
        P(pos + 1);
      } else A(false);
    }, 220);
    return () => clearTimeout(timer);
  }, [animate, pos, a, local, w]);
  if (!w || (!preview && !a))
    return <Empty title={L("Работа недоступна", "Жұмыс қолжетімсіз")} />;
  const l = lessons[w.lesson - 1],
    ans = preview ? local : a!.answer,
    checked = preview ? ran : a!.run,
    ok = solved(l.n, ans);
  const change = async (x: Partial<Answer>) => {
    const v = { ...ans, ...x };
    if (preview) {
      S(v);
      R(false);
    } else await act("answer", { id, rev: a!.rev, answer: v });
    P(-1);
    H(-1);
  };
  const run = async () => {
    if (preview) R(true);
    else if (!(await act("run", { id, rev: a!.rev }))) return;
    if (l.type === "loop") {
      P(0);
      if (
        !document.documentElement.classList.contains("still") &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        A(true);
      else P(Math.min(ans.count, l.size! - 1));
    }
  };
  const teaching = async (kind: string) => {
    if (preview) {
      H(
        kind === "example" ? 1 : kind === "explain" ? 2 : Math.min(hint + 1, 2),
      );
      return;
    }
    const r = await act("hint", { id, kind, lang });
    if (r) H(r.index);
  };
  if (a?.finished && !preview)
    return (
      <div className="resultbox panel">
        <span className="winicon">
          <Icon n={a.points ? "cup" : "flag"} size={42} />
        </span>
        <Head
          title={L("Миссия завершена", "Миссия аяқталды")}
          text={t(w.title, lang)}
        />
        <div className="score">
          {a.points} / {w.max}
        </div>
        <p>{L("Баллы за попытку", "Әрекет үшін ұпай")}</p>
        <p>
          {ok
            ? L("Ты выполнил учебную цель!", "Сен оқу мақсатына жеттің!")
            : t(l.hint[0], lang)}
        </p>
        <div className="actions">
          <button className="purple" onClick={() => go("home")}>
            {L("К маршруту миссий", "Миссиялар бағытына")}
          </button>
          <button className="secondary" onClick={() => go("results")}>
            {L("Мои результаты", "Менің нәтижелерім")}
          </button>
          <button
            className="secondary"
            onClick={async () => {
              const r = await act("attempts", { aid: a.aid });
              if (r) go("game/" + r.id);
            }}
          >
            {L("Повторить", "Қайталау")}
          </button>
        </div>
      </div>
    );
  const position =
    pos >= 0 ? pos : checked ? Math.min(ans.count, (l.size || 1) - 1) : 0;
  return (
    <>
      <button
        className="textbtn"
        onClick={() => go(preview ? "library" : "home")}
      >
        <Icon n="back" />
        {preview
          ? L("В библиотеку", "Кітапханаға")
          : L("Мой учебный путь", "Менің оқу жолым")}
      </button>
      <Head
        label={
          preview
            ? L("Предпросмотр учителя", "Мұғалімнің алдын ала қарауы")
            : l.type === "loop"
              ? "Algorithm World"
              : "Error Detective"
        }
        title={t(w.title, lang)}
        text={t(w.instruction, lang)}
      />
      <div className="gamepanel">
        <div className="gamesource">
          <Icon n="book" />
          {source(l.n, lang)}
        </div>
        {l.type === "loop" ? (
          <>
            <div
              className="board"
              style={{ gridTemplateColumns: "repeat(" + l.size + ",1fr)" }}
            >
              {Array.from({ length: l.size! }, (_, i) => (
                <div
                  className={"tile " + (i === position ? "current" : "")}
                  key={i}
                >
                  <span className="tilemark">{i + 1}</span>
                  {i === position ? (
                    <span className="robot">
                      <i />
                      <b />
                      <b />
                    </span>
                  ) : i === l.size! - 1 ? (
                    <Icon n="star" size={30} />
                  ) : l.n === 3 && i > position ? (
                    <span>✦</span>
                  ) : null}
                </div>
              ))}
            </div>
            <div className="program">
              <Icon n="repeat" />
              <strong>{L("Повторить", "Қайталау")}</strong>
              <div className="stepper">
                <button
                  disabled={busy || animate || ans.count <= 1}
                  onClick={() => change({ count: ans.count - 1 })}
                  aria-label={L("Уменьшить", "Азайту")}
                >
                  <Icon n="minus" />
                </button>
                <b aria-live="polite">{ans.count}</b>
                <button
                  disabled={busy || animate || ans.count >= 9}
                  onClick={() => change({ count: ans.count + 1 })}
                  aria-label={L("Увеличить", "Арттыру")}
                >
                  <Icon n="plus" />
                </button>
              </div>
              <span>{L("раз", "рет")}</span>
            </div>
            <div className="command">
              <Icon n="route" />
              {l.n === 3
                ? L("Шагнуть и очистить клетку", "Қадам жасап, ұяшықты тазалау")
                : L("Шаг вперёд", "Алға бір қадам")}
            </div>
          </>
        ) : (
          <div className="detect">
            <h3>{L("Выбери ошибочный шаг", "Қате қадамды таңда")}</h3>
            {l.steps!.map((x, i) => (
              <button
                key={i}
                className={ans.step === i ? "pick selected" : "pick"}
                aria-pressed={ans.step === i}
                disabled={busy}
                onClick={() => change({ step: i })}
              >
                <b>{i + 1}</b>
                {t(x, lang)}
              </button>
            ))}
            <label>
              {L("Замени его командой", "Оны мына командамен ауыстыр")}
              <select
                value={ans.fix}
                disabled={busy}
                onChange={(e) => change({ fix: Number(e.target.value) })}
              >
                <option value={-1}>
                  {L("Выбери команду", "Команданы таңда")}
                </option>
                {l.choices!.map((x, i) => (
                  <option key={i} value={i}>
                    {t(x, lang)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
        <div className="gameactions">
          <button
            className="purple"
            disabled={
              busy ||
              animate ||
              (l.type === "detect" && (ans.step < 0 || ans.fix < 0))
            }
            onClick={run}
          >
            <Icon n="play" />
            {L("Запустить", "Іске қосу")}
          </button>
          {!preview && (
            <small aria-live="polite">
              {busy
                ? L("Сохраняем…", "Сақталып жатыр…")
                : L("Шаг сохранён", "Қадам сақталды")}
            </small>
          )}
        </div>
        {checked && !animate && (
          <div
            className={"feedback " + (ok ? "success" : "retry")}
            role="status"
          >
            <strong>
              {ok
                ? L("Получилось!", "Сәтті шықты!")
                : L("Попробуй ещё раз", "Қайта байқап көр")}
            </strong>
            <p>
              {ok
                ? t(l.goal, lang)
                : l.type === "loop" && ans.count > l.size! - 1
                  ? L(
                      "Последняя команда выводит робота за край дорожки.",
                      "Соңғы команда роботты жолдан шығарады.",
                    )
                  : t(l.hint[0], lang)}
            </p>
            <button
              className="secondary"
              disabled={busy || (preview && !ok)}
              onClick={async () => {
                if (preview) {
                  const r = await act("preview", {
                    id,
                    version: w.version,
                    answer: ans,
                  });
                  if (r) go("library");
                } else await act("finish", { id, rev: a!.rev });
              }}
            >
              {preview
                ? L("Подтвердить предпросмотр", "Тексерісті растау")
                : ok
                  ? L("Завершить миссию", "Миссияны аяқтау")
                  : L("Сдать с 0 баллов", "0 ұпаймен тапсыру")}
            </button>
          </div>
        )}
      </div>
      <div className="tutor">
        <div className="tutorhead">
          <span className="emptyicon">
            <Icon n="bot" />
          </span>
          <div>
            <h3>{L("Подсказка Байта", "Байттың кеңесі")}</h3>
            <small>
              {L(
                "Подготовленные подсказки по уроку",
                "Сабақ бойынша дайын кеңестер",
              )}
            </small>
          </div>
        </div>
        <div className="actions">
          {[
            ["hint", "Намекни", "Кеңес бер"],
            ["example", "Похожий пример", "Ұқсас мысал"],
            ["explain", "Объясни иначе", "Басқаша түсіндір"],
          ].map(([k, r, z]) => (
            <button
              className="secondary"
              key={k}
              disabled={busy}
              onClick={() => teaching(k)}
            >
              {L(r, z)}
            </button>
          ))}
        </div>
        {hint >= 0 && (
          <p aria-live="polite">
            <b>{t(l.hint[hint], lang)}</b>
            <br />
            {source(l.n, lang)}
          </p>
        )}
        <div className="tutorfoot">
          <small>
            {L("ИИ-помощник может ошибаться", "ЖИ көмекшісі қателесуі мүмкін")}
          </small>
          {!preview && (
            <button
              className="textbtn"
              disabled={
                busy || s.requests.some((r) => r.aid === a!.aid && !r.done)
              }
              onClick={() => act("help", { id })}
            >
              {s.requests.some((r) => r.aid === a!.aid && !r.done)
                ? L("Учитель приглашён", "Мұғалім шақырылды")
                : L("Позвать учителя", "Мұғалімді шақыру")}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
