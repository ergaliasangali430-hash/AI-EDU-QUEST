"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon, AppCtx, Head, Empty } from "./ui";
import { Student } from "./student";
import { Staff } from "./staff";
import { Integrations } from "./integrations";
import {Register} from "./register";
import {Live} from "./live";
import { Game } from "./game";
import type { View, Role } from "../lib/school";
import type { Lang } from "../lib/lessons";
const names = {
  student: ["Ученик", "Оқушы"],
  teacher: ["Учитель", "Мұғалім"],
  admin: ["Администратор", "Әкімші"],
  owner: ["Владелец", "Иесі"],
};
const errors: Record<string, string[]> = {
  missionLocked: ["Сначала успешно пройди предыдущую миссию.","Алдымен алдыңғы миссияны сәтті аяқта."],
  server: [
    "Не удалось связаться с сервером. Попробуй ещё раз.",
    "Сервермен байланыс орнатылмады. Қайта байқап көр.",
  ],
  code: [
    "Код недействителен или уже использован.",
    "Код жарамсыз немесе бұрын қолданылған.",
  ],
  forbidden: ["Нет доступа к этой работе.", "Бұл жұмысқа рұқсат жоқ."],
  conflict: [
    "Появилась другая версия. Загружен актуальный шаг.",
    "Жаңа нұсқа пайда болды. Соңғы қадам жүктелді.",
  ],
  invalid: ["Проверь заполненные поля.", "Толтырылған өрістерді тексер."],
  limit: [
    "Слишком много попыток. Попробуй через 10 минут.",
    "Әрекет тым көп. 10 минуттан кейін қайтала.",
  ],
  login: ["Сессия завершена. Войди ещё раз.", "Сеанс аяқталды. Қайта кір."],
  previewFirst: [
    "Сначала пройди предпросмотр этой версии.",
    "Алдымен осы нұсқаны тексер.",
  ],
  runFirst: ["Сначала запусти решение.", "Алдымен шешімді іске қос."],
};
async function api(a: string, b?: any) {
  const res = await fetch("/api/" + a, {
    method: b === undefined ? "GET" : "POST",
    cache: "no-store",
    credentials: "same-origin",
    ...(b === undefined
      ? {}
      : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(b),
        }),
  });
  const v: any = await res.json();
  if (!res.ok)
    throw Object.assign(new Error(v.error || "server"), { status: res.status });
  return v;
}
export default function Home() {
  const [remembered, setRemembered] = useState<View | null>(null);
  const [s, S] = useState<View | null>(null),
    [lang, Lang] = useState<Lang>("ru"),
    [page, Page] = useState("home"),
    [busy, B] = useState(false),
    [loading, Load] = useState(true),
    [err, Err] = useState(""),
    [modal, Modal] = useState(""),
    [menu, Menu] = useState(false),
    [toast, Notice] = useState(""),
    [offline, Off] = useState(false),
    [code, C] = useState(""),
    [still, Still] = useState(false);
  const lock = useRef(false),
    boot = useRef(false);
  const [services, Services] = useState({
      school: false,
      auth: "",
      sheets: false,
    }),
    [email, Email] = useState("");
  const L = (ru: string, kk: string) => (lang === "ru" ? ru : kk);
  const msg = (e: any) =>
    (errors[e.message] || errors.server)[lang === "kk" ? 1 : 0];
  const go = (p: string) => {
    location.hash = p;
    Page(p);
    Menu(false);
    Modal("");
    window.scrollTo({ top: 0 });
  };
  const reload = useCallback(async () => {
    S(await api("state"));
  }, []);
  const enter = async (role: Role | "code") => {
    if (lock.current) return;
    lock.current = true;
    B(true);
    Err("");
    try {
      await api(
        role === "code" ? "redeem" : "demo",
        role === "code" ? { code } : { role },
      );
      await reload();
      localStorage.removeItem("quest-signed-out");
      C("");
      go("home");
    } catch (e) {
      Err(msg(e));
    } finally {
      B(false);
      lock.current = false;
    }
  };
  const init = async () => {
    Load(true);
    Err("");
    try {
      const cfg = await api("services");
      Services(cfg);
      const token = new URLSearchParams(location.hash.slice(1)).get(
        "access_token",
      );
      if (token && cfg.school) {
        history.replaceState(null, "", location.pathname);
        const v = await api("staffLogin", { token });
        if (v.pending) {
          Err(
            L(
              "Передай администратору идентификатор для подтверждения доступа: ",
              "Кіруді растау үшін әкімшіге идентификаторды жібер: ",
            ) + v.pending,
          );
          return;
        }
      }
      try {
        const session = await api("state");
        if (token && cfg.school) {
          S(session);
          go("home");
        } else {
          setRemembered(new URLSearchParams(location.search).has("join") ? null : session);
        }
      } catch (e: any) {
        if (e.status !== 401 && e.status !== 403) throw e;
        setRemembered(null);
      }
    } catch (e) {
      Err(msg(e));
    } finally {
      Load(false);
    }
  };
  useEffect(() => {
    if (boot.current) return;
    boot.current = true;
    Lang(localStorage.getItem("quest-lang") === "kk" ? "kk" : "ru");
    Still(localStorage.getItem("quest-still") === "yes");
    init();
  }, []);
  useEffect(() => {
    const sync = () => {
        Page(location.hash.slice(1) || (new URLSearchParams(location.search).has("join") ? "dashboard" : "home"));
        Menu(false);
        Modal("");
      },
      online = () => Off(!navigator.onLine);
    sync();
    online();
    window.addEventListener("hashchange", sync);
    window.addEventListener("online", online);
    window.addEventListener("offline", online);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("online", online);
      window.removeEventListener("offline", online);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem("quest-lang", lang);
  }, [lang]);
  useEffect(() => {
    document.documentElement.classList.toggle("still", still);
    localStorage.setItem("quest-still", still ? "yes" : "no");
  }, [still]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => Notice(""), 6000);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (!modal && !menu) return;
    const previous = document.activeElement as HTMLElement;
    const box = document.querySelector<HTMLElement>(
      modal ? ".dialog" : ".sidebar",
    );
    const els = () =>
      Array.from(
        box?.querySelectorAll<HTMLElement>(
          "button:not(:disabled), input, select, textarea, a[href]",
        ) || [],
      );
    els()[0]?.focus();
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        Modal("");
        Menu(false);
      } else if (e.key === "Tab") {
        const v = els();
        if (e.shiftKey && document.activeElement === v[0]) {
          e.preventDefault();
          v[v.length - 1]?.focus();
        } else if (!e.shiftKey && document.activeElement === v[v.length - 1]) {
          e.preventDefault();
          v[0]?.focus();
        }
      }
    }
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, [modal, menu]);
  const act = async (a: string, b: any = {}) => {
    if (lock.current) return;
    lock.current = true;
    B(true);
    try {
      const event = { ...b, eventKey: crypto.randomUUID() };
      let v;
      try {
        v = await api(a, event);
      } catch (e: any) {
        if (e.status || !navigator.onLine) throw e;
        v = await api(a, event);
      }
      if (v.state) S(v.state);
      return v.result ?? v;
    } catch (e: any) {
      Notice(msg(e));
      if (e.status === 409) await reload().catch(() => {});
      if (e.status === 401) {
        S(null);
        localStorage.setItem("quest-signed-out", "yes");
      }
    } finally {
      lock.current = false;
      B(false);
    }
  };
  useEffect(()=>{
    if(!s)return;
    let current=true;
    const refresh=async()=>{
      if(lock.current||document.hidden)return;
      try{const next=await api("state");if(current&&!lock.current)S(v=>v&&v.user===next.user&&v.role===next.role?next:v)}catch(e:any){if(current&&e.status===401)S(null)}
    };
    const timer=setInterval(refresh,2500);
    document.addEventListener("visibilitychange",refresh);
    return()=>{current=false;clearInterval(timer);document.removeEventListener("visibilitychange",refresh)};
  },[s?.user,s?.role]);
  const register=async(action:string,body:object)=>{Err("");try{return await api(action,body)}catch(e){Err(msg(e))}};
  const afterRegistration=async()=>{try{await reload();history.replaceState(null,"",location.pathname);go("dashboard")}catch(e){Err(msg(e))}};
  const logout = async () => {
    try {
      await api("logout", {});
      localStorage.setItem("quest-signed-out", "yes");
      S(null);
      setRemembered(null);
      Err("");
      go("home");
    } catch (e) {
      Notice(msg(e));
    }
  };
  const role = s?.role || "student";
  const base =
    role === "student"
      ? [
          ["home", "map", "Мой путь", "Менің жолым"],
          ["catalog", "book", "Учебные разделы", "Оқу бөлімдері"],
          ["results", "cup", "Мои результаты", "Менің нәтижелерім"],
        ]
      : role === "teacher"
        ? [
            ["home", "grid", "Обзор класса", "Сыныпқа шолу"],
            ["studio", "spark", "Студия заданий", "Тапсырмалар студиясы"],
            ["library", "book", "Библиотека", "Кітапхана"],
            ["journal", "list", "Журнал", "Журнал"],
          ]
        : role === "admin"
          ? [
              ["home", "grid", "Обзор школы", "Мектепке шолу"],
              ["school", "school", "Управление школой", "Мектепті басқару"],
            ]
          : [["home", "grid", "Панель владельца", "Иесі панелі"]];
  if((role==="teacher"||role==="student"))base.unshift(["dashboard","chart","Дашборд","Бақылау тақтасы"]);
  if (role === "teacher" || role === "admin")
    base.push(["integrations", "layers", "Интеграции", "Интеграциялар"]);
  const navigation = [
    ...base,
    ["settings", "settings", "Настройки", "Баптаулар"],
  ];
  const current = navigation.find((x) => x[0] === page);
  const label = current
    ? L(current[2], current[3])
    : page.startsWith("chapter")
      ? L("Учебный раздел", "Оқу бөлімі")
      : L("Миссия", "Миссия");
  const brand = (
    <div className="brand">
      <img src="/brand.svg" alt="" />
      <span>
        AI EDU <b>QUEST</b>
      </span>
    </div>
  );
  const language = (
    <div
      className="langswitch"
      aria-label={L("Язык интерфейса", "Интерфейс тілі")}
    >
      <Icon n="globe" size={16} />
      {(["ru", "kk"] as Lang[]).map((v) => (
        <button
          key={v}
          aria-pressed={lang === v}
          className={lang === v ? "active" : ""}
          onClick={() => Lang(v)}
        >
          {v === "ru" ? "РУС" : "ҚАЗ"}
        </button>
      ))}
    </div>
  );
  const signin = (
    <div className="loginforms">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          enter("code");
        }}
      >
        <label>
          {L("Личный школьный код", "Жеке мектеп коды")}
          <input
            required
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => C(e.target.value)}
            placeholder={L("Введи свой код", "Өз кодыңды енгіз")}
          />
        </label>
        <button className="purple" disabled={busy}>
          {L("Войти по коду", "Кодпен кіру")}
        </button>
      </form>
      {services.school ? (
        <>
          <h3>{L("Вход сотрудника", "Қызметкердің кіруі")}</h3>
          <div className="actions">
            {["google", "apple"].map((p) => (
              <a
                className="secondary"
                key={p}
                href={
                  services.auth +
                  "/auth/v1/authorize?provider=" +
                  p +
                  "&redirect_to=" +
                  encodeURIComponent(location.origin + "/")
                }
              >
                {p === "google" ? "Google" : "Apple"}
              </a>
            ))}
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api("email", { email });
                Err(L("Проверь школьную почту.", "Мектеп поштаңды тексер."));
              } catch (x) {
                Err(msg(x));
              }
            }}
          >
            <label>
              Email
              <input
                type="email"
                required
                value={email}
                onChange={(e) => Email(e.target.value)}
              />
            </label>
            <button className="secondary">
              {L("Получить ссылку", "Сілтеме алу")}
            </button>
          </form>
        </>
      ) : (
        <>
          <h3>{L("Демонстрационный класс", "Демонстрациялық сынып")}</h3>
          <p>
            {L(
              "Выбери роль для знакомства с платформой. Используй вымышленные данные.",
              "Платформамен танысу үшін рөлді таңда. Ойдан шығарылған деректерді қолдан.",
            )}
          </p>
          <div className="rolelist">
            {Object.entries(names).map(([r, n], i) => (
              <button
                key={r}
                className="secondary"
                disabled={busy}
                onClick={() => enter(r as Role)}
              >
                <Icon n={["user", "book", "school", "layers"][i]} />
                {L(n[0], n[1])}
              </button>
            ))}
          </div>
        </>
      )}
      {err && (
        <p role="alert" className="error">
          {err}
        </p>
      )}
    </div>
  );
  if (!s)
    return (
      <div className="loginpage entry">
        <header>
          {brand}
          {language}
        </header>
        <main className="entrylayout">
        <section className="loginpanel panel">
          <span className="eyebrow">
            {L(
              "Цифровая грамотность · 3–4 классы",
              "Цифрлық сауаттылық · 3–4-сыныптар",
            )}
          </span>
          <h1>
            {loading
              ? L("Открываем учебный путь…", "Оқу жолы ашылуда…")
              : L("Вход и регистрация", "Кіру және тіркелу")}
          </h1>
          {!loading&&remembered&&<div className="remembered">
            <div><strong>{L("Продолжить как ", "Осы атпен жалғастыру: ")}{remembered.user}</strong>
            <small>{L(...names[remembered.role] as [string,string])}</small></div>
            <button className="purple" onClick={async()=>{try{await reload()}catch(e){setRemembered(null);Err(msg(e))}}}>{L("Продолжить","Жалғастыру")}</button>
          </div>}
          {!loading&&(services.school?signin:<><Register L={L} submit={register} next={()=>void afterRegistration()} error={err}/><details><summary>{L("Демонстрация и личный школьный код","Демо және жеке мектеп коды")}</summary>{signin}</details></>)}
          {!loading && err && (
            <button className="secondary" onClick={init}>
              {L("Повторить загрузку", "Қайта жүктеу")}
            </button>
          )}
        </section>
        <div className="entryscene" aria-hidden="true"><img src="/art/hero.webp" alt="" /></div>
        </main>
      </div>
    );
  return (
    <AppCtx.Provider
      value={{ s, lang, L, go, act, busy, notice: Notice, reload }}
    >
      <div className="shell">
        {menu && <div className="menushade" onClick={() => Menu(false)} />}
        <aside className={"sidebar " + (menu ? "visible" : "")}>
          <button className="brandbutton" onClick={() => go("home")}>
            {brand}
          </button>
          <div className="course">
            <span className="courseicon">
              <Icon n="school" size={20} />
            </span>
            <div>
              <strong>{L("Цифровая грамотность", "Цифрлық сауаттылық")}</strong>
              <small>{L("3–4 классы", "3–4-сыныптар")}</small>
            </div>
          </div>
          <div className="navlabel">{L("Навигация", "Навигация")}</div>
          <nav>
            {base.map(([p, n, r, k]) => (
              <button
                key={p}
                aria-current={page === p ? "page" : undefined}
                className={
                  page === p || (p === "catalog" && page.startsWith("chapter"))
                    ? "chosen"
                    : ""
                }
                onClick={() => go(p)}
              >
                <Icon n={n} />
                {L(r, k)}
              </button>
            ))}
          </nav>
          <div className="lowernav">
            <div className="guide">
              <div className="guidehead">
                <span className="guideicon">
                  <Icon n="bot" />
                </span>
                <b>{L("Робот Байт", "Байт роботы")}</b>
              </div>
              <p>
                {L(
                  "Твой проводник по миру цифровых миссий.",
                  "Цифрлық миссиялар әлеміндегі жолсерігің.",
                )}
              </p>
              <button onClick={() => Modal("help")}>
                {L("Как это работает", "Бұл қалай жұмыс істейді")}
                <Icon n="chev" size={15} />
              </button>
            </div>
            <nav>
              <button
                onClick={() => go("settings")}
                className={page === "settings" ? "chosen" : ""}
              >
                <Icon n="settings" />
                {L("Настройки", "Баптаулар")}
              </button>
              <button onClick={logout}>
                <Icon n="logout" />
                {L("Выйти", "Шығу")}
              </button>
            </nav>
          </div>
        </aside>
        <div className="mainarea">
          <header className="topbar">
            <div className="crumb">
              <button
                className="mobilemenu iconbutton"
                aria-label={L("Открыть меню", "Мәзірді ашу")}
                onClick={() => Menu(true)}
              >
                <Icon n="menu" />
              </button>
              <Icon n="layers" size={18} />
              <span>Quest</span>
              <span className="slashes">/</span>
              <strong>{label}</strong>
            </div>
            <div className="headtools">
              {language}
              <span className="divider" />
              <button
                className="profile"
                onClick={() => {
                  Err("");
                  Modal("account");
                }}
              >
                <span className="avatar">
                  <Icon n="user" size={18} />
                </span>
                <span>{L(...(names[role] as [string, string]))}</span>
                <Icon n="down" size={14} />
              </button>
            </div>
          </header>
          <main className="content" id="main">
            {offline && (
              <div role="status" className="feedback retry">
                {L(
                  "Нет связи. Сохранённые шаги останутся на сервере.",
                  "Байланыс жоқ. Сақталған қадамдар серверде қалады.",
                )}
              </div>
            )}
            {page==="dashboard"&&(role==="teacher"||role==="student")?<Live/>:page === "integrations" &&
            (role === "teacher" || role === "admin") ? (
              <Integrations enabled={services.sheets} />
            ) : page === "settings" ? (
              <>
                <Head title={L("Настройки", "Баптаулар")} />
                <div className="panel form">
                  <h2>{L("Профиль и интерфейс", "Профиль және интерфейс")}</h2>
                  <p>
                    {L("Режим", "Режим")} ·{" "}
                    {s.demo
                      ? L("Демонстрационный класс", "Демонстрациялық сынып")
                      : s.school}
                  </p>
                  {language}
                  <label className="inline">
                    <input
                      type="checkbox"
                      checked={still}
                      onChange={(e) => Still(e.target.checked)}
                    />
                    {L("Отключить анимацию", "Анимацияны өшіру")}
                  </label>
                  <button
                    className="secondary"
                    onClick={() => Modal("account")}
                  >
                    {L("Сменить профиль", "Профильді өзгерту")}
                  </button>
                </div>
              </>
            ) : page.startsWith("game/") || page.startsWith("preview/") ? (
              <Game
                key={page}
                id={page.split("/")[1]}
                preview={page.startsWith("preview/")}
              />
            ) : role === "student" ? (
              <Student page={page} />
            ) : (
              <Staff key={role} page={page} />
            )}
          </main>
          <footer>
            <span>AI EDU QUEST</span>
            <span>
              {L(
                "Цифровая грамотность · 3–4 классы",
                "Цифрлық сауаттылық · 3–4-сыныптар",
              )}
            </span>
          </footer>
        </div>
      </div>
      {toast && (
        <div className="toast" role="status">
          {toast}
          <button onClick={() => Notice("")} aria-label={L("Закрыть", "Жабу")}>
            <Icon n="close" size={16} />
          </button>
        </div>
      )}
      {modal && (
        <div
          className="overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) Modal("");
          }}
        >
          <section
            className="dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
          >
            <button
              className="x iconbutton"
              aria-label={L("Закрыть", "Жабу")}
              onClick={() => Modal("")}
            >
              <Icon n="close" />
            </button>
            <h2 id="dialog-title">
              {modal === "account"
                ? L("Сменить профиль", "Профильді өзгерту")
                : L("Как пройти миссию", "Миссияны қалай орындауға болады")}
            </h2>
            {modal === "account" ? (
              signin
            ) : (
              <>
                <ol>
                  <li>
                    {L(
                      "Открой назначенную миссию на странице «Мой путь».",
                      "«Менің жолым» бетіндегі тағайындалған миссияны аш.",
                    )}
                  </li>
                  <li>
                    {L(
                      "Собери решение и нажми «Запустить». Байт даст подсказку, если понадобится.",
                      "Шешім құрып, «Іске қосу» түймесін бас. Қажет болса, Байт кеңес береді.",
                    )}
                  </li>
                  <li>
                    {L(
                      "Заверши миссию и открой «Мои результаты», чтобы увидеть баллы.",
                      "Миссияны аяқтап, ұпайларыңды «Менің нәтижелерім» бетінен көр.",
                    )}
                  </li>
                </ol>
                <button className="purple" onClick={() => Modal("")}>
                  {L("Понятно", "Түсінікті")}
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </AppCtx.Provider>
  );
}
