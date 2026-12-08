"use client";
import { useEffect, useState } from "react";
import { Head, Empty, useApp } from "./ui";
type Connection = {
  id: string;
  class_id: string;
  file: string;
  active: boolean;
  logs: {
    grade_id: string;
    revision: number;
    status: string;
    detail: string;
  }[];
};
export function Integrations({ enabled }: { enabled: boolean }) {
  const { s, L, notice } = useApp();
  const [items, setItems] = useState<Connection[]>([]),
    [cls, setCls] = useState(s.classes[0]?.id || ""),
    [points, P] = useState(true),
    [dates, D] = useState(true),
    [pending, B] = useState(false),
    [failed, F] = useState(false);
  async function refresh() {
    if (!enabled) return;
    try {
      const r = await fetch("/api/sheets-status", { cache: "no-store" });
      if (!r.ok) throw Error();
      const data: any = await r.json();
      setItems(data.items);
      F(false);
    } catch {
      F(true);
    }
  }
  useEffect(() => {
    refresh();
    if (!enabled) return;
    const id = setInterval(refresh, 20000);
    return () => clearInterval(id);
  }, [enabled]);
  async function send(which: string) {
    B(true);
    try {
      const r = await fetch("/api/sheets-" + which, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classId: cls, points, dates }),
      });
      if (!r.ok) throw Error();
      const d: any = await r.json();
      if (d.url) location.assign(d.url);
      else await refresh();
    } catch {
      notice(
        L(
          "Не удалось обновить подключение",
          "Қосылымды жаңарту мүмкін болмады",
        ),
      );
    } finally {
      B(false);
    }
  }
  const live = items.find((i) => i.class_id === cls);
  return (
    <>
      <Head
        title="Google Sheets"
        text={L(
          "Журнал подтверждённых оценок класса.",
          "Сыныптың расталған бағалар журналы.",
        )}
      />
      {!enabled ? (
        <Empty
          icon="list"
          title={L("Журнал Google не подключён", "Google журналы қосылмаған")}
          text={L(
            "Внутренний журнал доступен в кабинете учителя. Для отправки в Google школа подключает свой аккаунт в школьной версии платформы.",
            "Ішкі журнал мұғалім кабинетінде. Google жүйесіне жіберу үшін мектеп платформаның мектептік нұсқасында өз аккаунтын қосады.",
          )}
        />
      ) : (
        <div className="panel form">
          <label>
            {L("Класс", "Сынып")}
            <select value={cls} onChange={(e) => setCls(e.target.value)}>
              {s.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="inline">
            <input
              type="checkbox"
              checked={points}
              onChange={(e) => P(e.target.checked)}
            />
            {L("Включить баллы", "Ұпайларды қосу")}
          </label>
          <label className="inline">
            <input
              type="checkbox"
              checked={dates}
              onChange={(e) => D(e.target.checked)}
            />
            {L("Включить дату выполнения", "Орындалған күнді қосу")}
          </label>
          <button
            className="purple"
            disabled={pending || !cls}
            onClick={() => send("connect")}
          >
            {live
              ? L("Переподключить Google", "Google жүйесіне қайта қосылу")
              : L("Подключить журнал Google", "Google журналын қосу")}
          </button>
          {live && (
            <>
              <a
                href={"https://docs.google.com/spreadsheets/d/" + live.file}
                target="_blank"
                rel="noreferrer"
              >
                {L("Открыть таблицу", "Кестені ашу")}
              </a>
              {live.active && (
                <button
                  className="secondary"
                  disabled={pending}
                  onClick={() => send("disconnect")}
                >
                  {L("Отключить отправку", "Жіберуді тоқтату")}
                </button>
              )}
              <h3>{L("Очередь оценок", "Бағалар кезегі")}</h3>
              {live.logs.length ? (
                live.logs.map((x) => (
                  <p key={x.grade_id}>
                    {
                      (
                        {
                          queued: L("В очереди", "Кезекте"),
                          retry: L("Повтор", "Қайталау"),
                          sent: L("Отправлено", "Жіберілді"),
                          attention: L(
                            "Требует внимания",
                            "Назар аудару қажет",
                          ),
                        } as Record<string, string>
                      )[x.status]
                    }{" "}
                    · v{x.revision} {x.detail}
                  </p>
                ))
              ) : (
                <p>{L("Очередь пуста", "Кезек бос")}</p>
              )}
            </>
          )}
          {failed && (
            <button className="secondary" onClick={refresh}>
              {L("Повторить загрузку", "Қайта жүктеу")}
            </button>
          )}
        </div>
      )}
    </>
  );
}
