"use client";
import { MissionPath } from "./mission-path";
import { useState } from "react";
import { useApp, Icon, Head, Empty } from "./ui";
import { lessons, t, source, lessonArt } from "../lib/lessons";
export function Student({ page }: { page: string }) {
  const { s, L, lang, go, act } = useApp(),
    [filter, F] = useState("all"),
    [search, Q] = useState(""),[level,setLevel]=useState(s.assignments.some(a=>a.lesson>5)&&!s.assignments.some(a=>a.lesson<=5)?4:3);
  const done = (aid: string) => s.missionStatus[aid] === "passed",
    available = (aid: string) => s.missionStatus[aid] !== "locked",
    completed = s.assignments.filter((x) => done(x.id)).length;
  const next = s.assignments.find((a) => !done(a.id) && available(a.id)) || s.assignments[0];
  const start = async (id: string) => {
    const r = await act("attempts", { aid: id });
    if (r) go("game/" + r.id);
  };
  const chapter = (n: number) => {
    const a = s.assignments.filter((a) => a.lesson === n);
    return { a, open: a.some(x => available(x.id)), done: a.length > 0 && a.every((x) => done(x.id)) };
  };
  const card = (n: number) => {
    const lesson = lessons[n - 1],
      v = chapter(n);
    return (
      <button className="lessoncard" key={n} onClick={() => go("chapter/" + n)}>
        <div className={"cardart art" + n}>
          <img src={lessonArt(lesson)} alt="" />
          <span
            className={
              "cardstatus " +
              (!v.open ? "locked" : v.done ? "finished" : "available")
            }
          >
            <Icon
              n={v.done ? "check" : v.open ? "flag" : "lock"}
              size={13}
            />
            {v.done
              ? L("Пройден", "Аяқталды")
              : v.open
                ? L("Открыт", "Ашық")
                : L("Закрыт", "Жабық")}
          </span>
        </div>
        <div className="cardbody">
          <span className="over">
            {L("Раздел", "Бөлім")} {String(n).padStart(2, "0")}
          </span>
          <h3>{t(lesson.section, lang)}</h3>
          <div className="cardfoot">
            <Icon n="book" size={16} />
            <span>{t(lesson.topic, lang)}</span>
            <Icon n="chev" size={16} />
          </div>
        </div>
      </button>
    );
  };
  if (page.startsWith("chapter/")) {
    const l = lessons[Number(page.split("/")[1]) - 1];
    if (!l) return <Empty title={L("Раздел не найден", "Бөлім табылмады")} />;
    const v = chapter(l.n);
    return (
      <>
        <button className="textbtn" onClick={() => go("catalog")}>
          <Icon n="back" />
          {L("Все разделы", "Барлық бөлімдер")}
        </button>
        <Head
          label={L("Раздел", "Бөлім") + " " + l.n}
          title={t(l.section, lang)}
          text={source(l.n, lang)}
        />
        <div className="panel chaptercover">
          <img src={lessonArt(l)} alt="" />
          <div>
            <h2>{t(l.name, lang)}</h2>
            <p>{t(l.intro, lang)}</p>
          </div>
        </div>
        {v.a.length ? (
          v.a.map((a) => (
            <div className="listrow" key={a.id}>
              <div>
                <h3>{t(a.title, lang)}</h3>
                <p>
                  {a.graded
                    ? L("Оцениваемая работа", "Бағаланатын жұмыс")
                    : L("Тренировка", "Жаттығу")}{" "}
                  · {a.max} {L("баллов", "ұпай")}
                </p>
              </div>
              <button className="purple" disabled={!available(a.id)} onClick={() => start(a.id)}>
                {!available(a.id) ? L("После предыдущей миссии","Алдыңғы миссиядан кейін") : done(a.id)
                  ? L("Повторить", "Қайталау")
                  : L("Открыть миссию", "Миссияны ашу")}
              </button>
            </div>
          ))
        ) : (
          <Empty
            title={L(
              "Учитель откроет после урока",
              "Мұғалім сабақтан кейін ашады",
            )}
            icon="lock"
          />
        )}
      </>
    );
  }
  if (page === "results") {
    const finished = s.attempts
      .filter((x) => x.finished)
      .sort((a, b) => b.updated.localeCompare(a.updated));
    return (
      <>
        <Head
          title={L("Мои результаты", "Менің нәтижелерім")}
          text={L(
            "Завершённые миссии, баллы и отметки учителя.",
            "Аяқталған миссиялар, ұпайлар және мұғалім бағалары.",
          )}
        />
        <div className="metrics">
          {[
            [completed, L("Миссий пройдено", "Аяқталған миссия")],
            [finished.length, L("Попыток завершено", "Аяқталған әрекет")],
            [
              s.grades.filter((g) => g.confirmed).length,
              L("Оценок подтверждено", "Расталған баға"),
            ],
          ].map(([v, l]) => (
            <div className="metric" key={l}>
              <strong>{v}</strong>
              <span>{l}</span>
            </div>
          ))}
        </div>
        <section className="panel"><h2>{L("Мои достижения","Менің жетістіктерім")}</h2><div className="awardlist">{lessons.map(l=>{
          const assigned=s.assignments.filter(a=>a.lesson===l.n);
          const mastered=assigned.length>0&&assigned.every(a=>finished.some(x=>x.aid===a.id&&100*x.points/a.max>=65));
          return <div className={mastered?"award earned":"award"} key={l.n}><Icon n={mastered?"cup":"lock"}/><div><b>{t(l.section,lang)}</b><small>{mastered?L("Раздел освоен","Бөлім меңгерілді"):L("Цель — от 65% за каждую миссию","Мақсат — әр миссия үшін кемінде 65%")}</small></div></div>})}</div></section>
        <h2>{L("История миссий", "Миссиялар тарихы")}</h2>
        {finished.length ? (
          finished.map((a) => {
            const w = s.assignments.find((w) => w.id === a.aid)!,
              g = s.grades.find((g) => g.attempt === a.id);
            return (
              <div className="listrow" key={a.id}>
                <div>
                  <h3>{t(w.title, lang)}</h3>
                  <p>
                    {new Date(a.updated).toLocaleDateString(
                      lang === "ru" ? "ru-RU" : "kk-KZ",
                    )}{" "}
                    ·{" "}
                    {g
                      ? g.confirmed
                        ? L("Оценка", "Баға") + " " + g.mark
                        : L("Ожидает проверки", "Тексеруді күтуде")
                      : L("Выполнено", "Орындалды")}
                  </p>
                </div>
                <strong>
                  {a.points} / {w.max}
                </strong>
              </div>
            );
          })
        ) : (
          <Empty
            title={L("Пока нет результатов", "Әзірге нәтиже жоқ")}
            text={L(
              "Заверши первую миссию, чтобы увидеть здесь свои баллы.",
              "Алғашқы миссияны аяқтағанда ұпайларың осында көрінеді.",
            )}
            icon="cup"
          />
        )}
      </>
    );
  }
  const list = lessons.filter(l=>(l.gradeLevel??3)===level).filter(
    (l) =>
      (filter === "all" ||
        (filter === "open" ? chapter(l.n).open : chapter(l.n).done)) &&
      [...l.section, ...l.topic, ...l.name]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <>
      {page === "home" ? (
        <>
          <div className="headline">
            <Head
              title={L("Мой учебный путь", "Менің оқу жолым")}
              text={L(
                "Пройди миссию, чтобы открыть следующую.",
                "Келесі миссияны ашу үшін осы миссияны орында.",
              )}
            />
          </div>
          {next && (
            <section className="hero">
              <div className="herocopy">
                <span className="herotag">
                  <Icon n="spark" size={16} />
                  {completed === s.assignments.length
                    ? L("Повторение", "Қайталау")
                    : L("Ближайшая миссия", "Келесі миссия")}
                </span>
                <h2>{t(next.title, lang)}</h2>
                <p>{t(lessons[next.lesson - 1].intro, lang)}</p>
                <button className="herobutton" onClick={() => start(next.id)}>
                  <Icon n="play" size={17} />
                  {s.attempts.some((x) => x.aid === next.id && !x.finished)
                    ? L("Продолжить", "Жалғастыру")
                    : L("Начать миссию", "Миссияны бастау")}
                </button>
              </div>
              <img
                className="heroart"
                src="/art/hero.webp"
                alt={L(
                  "Робот Байт на игровом острове",
                  "Ойын аралындағы Байт роботы",
                )}
              />
            </section>
          )}
          {!next && (
            <Empty
              title={L("Назначений пока нет", "Тапсырма әзірге жоқ")}
              text={L(
                "Когда учитель откроет тему, она появится здесь.",
                "Мұғалім тақырыпты ашқан кезде ол осында көрінеді.",
              )}
            />
          )}
          <div className="progressband">
            <span className="progressicon">
              <Icon n="route" size={24} />
            </span>
            <div className="progressdesc">
              <strong>{L("Мой прогресс", "Менің ілгерілеуім")}</strong>
              <span>
                {completed} {L("из", "/")} {s.assignments.length}{" "}
                {L("миссий пройдено", "миссия аяқталды")}
              </span>
            </div>
            <div className="meter">
              <i
                style={{
                  width:
                    (s.assignments.length
                      ? (100 * completed) / s.assignments.length
                      : 0) + "%",
                }}
              />
            </div>
            <b>
              {s.assignments.length
                ? Math.round((100 * completed) / s.assignments.length)
                : 0}
              %
            </b>
          </div>
        </>
      ) : (
        <Head
          title={L("Учебные разделы", "Оқу бөлімдері")}
          text={L(
            "Интерактивные уроки по цифровой грамотности для 3 и 4 классов.",
            "3 және 4-сыныптарға арналған цифрлық сауаттылық сабақтары.",
          )}
        />
      )}
      {page === "home" && <MissionPath start={start}/>}
      {page !== "home" && <>
      {page === "catalog" && (
        <div className="filters">
          <label className="search">
            <Icon n="search" />
            <input
              aria-label={L("Найти тему", "Тақырыпты табу")}
              placeholder={L("Найти тему…", "Тақырыпты іздеу…")}
              value={search}
              onChange={(e) => Q(e.target.value)}
            />
          </label>
          <select
            aria-label={L("Доступность", "Қолжетімділік")}
            value={filter}
            onChange={(e) => F(e.target.value)}
          >
            <option value="all">{L("Все разделы", "Барлық бөлімдер")}</option>
            <option value="open">{L("Открытые", "Ашық")}</option>
            <option value="done">{L("Пройденные", "Аяқталған")}</option>
          </select>
        </div>
      )}
      <div className="chips grade-tabs">{[3,4].map(n=><button key={n} className={level===n?"chip on":"chip"} aria-pressed={level===n} onClick={()=>setLevel(n)}>{L(n+" класс",n+"-сынып")}</button>)}</div>
      <div className="cards">{list.map((l) => card(l.n))}</div>
      {!list.length && (
        <Empty title={L("Разделы не найдены", "Бөлімдер табылмады")} />
      )}
      </>}
    </>
  );
}
