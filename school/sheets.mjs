import {
  createHash,
  randomBytes,
  randomUUID,
  createCipheriv,
  createDecipheriv,
} from "node:crypto";
const e = process.env,
  base = "https://sheets.googleapis.com/v4/spreadsheets";
const json = (v, status = 200) =>
  Response.json(v, { status, headers: { "Cache-Control": "no-store" } });
const hash = (s) => createHash("sha256").update(s).digest("hex");
const columns = [
  "grade_id",
  "revision",
  "Ученик",
  "Класс",
  "Предмет",
  "Тема",
  "Работа",
  "Баллы",
  "Максимум",
  "Процент",
  "Отметка",
  "Дата выполнения",
  "Подтверждено",
];
const secret = () => {
  const k = Buffer.from(e.QUEST_TOKEN_KEY, "base64");
  if (k.length !== 32) throw Error("key");
  return k;
};
function encrypt(value) {
  const iv = randomBytes(12),
    c = createCipheriv("aes-256-gcm", secret(), iv),
    data = Buffer.concat([c.update(value, "utf8"), c.final()]);
  return [iv, data, c.getAuthTag()].map((x) => x.toString("base64")).join(".");
}
function decrypt(value) {
  const [iv, data, tag] = value.split(".").map((x) => Buffer.from(x, "base64"));
  const c = createDecipheriv("aes-256-gcm", secret(), iv);
  c.setAuthTag(tag);
  return Buffer.concat([c.update(data), c.final()]).toString("utf8");
}
async function external(url, options) {
  const r = await fetch(url, { ...options, signal: AbortSignal.timeout(8500) });
  if (!r.ok) throw Object.assign(Error("provider"), { status: r.status });
  return await r.json();
}
const token = (fields) =>
  external("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      client_id: e.GOOGLE_CLIENT_ID,
      client_secret: e.GOOGLE_CLIENT_SECRET,
      ...fields,
    }),
  });
const google = (url, access, method = "GET", payload) =>
  external(url, {
    method,
    headers: {
      Authorization: "Bearer " + access,
      "Content-Type": "application/json",
    },
    body: payload ? JSON.stringify(payload) : undefined,
  });
export async function journal(req, sql, c) {
  const url = new URL(req.url),
    op = url.pathname.slice(12);
  if (!c.sheets) return json({ error: "unconfigured" }, 503);
  const session = hash(
    req.headers
      .get("cookie")
      ?.split(/;\s*/)
      .find((x) => x.startsWith("quest_session="))
      ?.slice(14) || "",
  );
  const [ss] =
    await sql`select * from sessions where hash=${session} and expires>${Date.now()}`;
  if (!ss) return json({ error: "login" }, 401);
  const [row] = await sql`select data from schools where id=${ss.school}`;
  const school = JSON.parse(row.data),
    u = school.users.find(
      (x) =>
        x.active && x.id === ss.user && ["teacher", "admin"].includes(x.role),
    );
  if (!u) return json({ error: "forbidden" }, 403);
  const can = (cid) =>
    school.classes.some((x) => x.id === cid) &&
    (u.role === "admin" || u.classes.includes(cid));
  if (
    req.method === "POST" &&
    (req.headers.get("origin") !== c.origin ||
      !req.headers.get("content-type")?.includes("application/json"))
  )
    return json({ error: "forbidden" }, 403);
  if (op === "status") {
    const all =
      await sql`select id,class_id,file,active,points,dates from google_integrations where school=${ss.school} and staff=${u.id}`;
    const items = [];
    for (const i of all.filter((x) => can(x.class_id))) {
      const logs =
        await sql`select grade_id,status,detail,revision from sync_queue where integration=${i.id} order by next_try desc limit 30`;
      items.push({ ...i, logs });
    }
    return json({ items });
  }
  if (op === "disconnect" && req.method === "POST") {
    const b = await req.json();
    if (!can(b.classId)) return json({ error: "forbidden" }, 403);
    await sql`update google_integrations set active=false,refresh_secret='' where school=${ss.school} and staff=${u.id} and class_id=${b.classId}`;
    return json({ ok: true });
  }
  if (op === "connect" && req.method === "POST") {
    const b = await req.json();
    if (!can(b.classId)) return json({ error: "forbidden" }, 403);
    const state = randomUUID();
    await sql`insert into oauth_states values(${hash(state)},${ss.school},${u.id},${b.classId},${session},${!!b.points},${!!b.dates},${Date.now() + 600000})`;
    const query = new URLSearchParams({
      client_id: e.GOOGLE_CLIENT_ID,
      redirect_uri: c.origin + "/api/sheets-callback",
      response_type: "code",
      scope: "https://www.googleapis.com/auth/drive.file",
      access_type: "offline",
      prompt: "consent",
      state,
    });
    return json({
      url: "https://accounts.google.com/o/oauth2/v2/auth?" + query,
    });
  }
  if (op === "callback" && req.method === "GET") {
    const [st] =
      await sql`delete from oauth_states where state=${hash(url.searchParams.get("state") || "")} and session_hash=${session} and expires>${Date.now()} returning *`;
    if (!st || !can(st.class_id)) return json({ error: "forbidden" }, 403);
    if (!url.searchParams.has("code"))
      return Response.redirect(c.origin + "/#integrations", 303);
    const tok = await token({
      code: url.searchParams.get("code"),
      redirect_uri: c.origin + "/api/sheets-callback",
      grant_type: "authorization_code",
    });
    if (!tok.refresh_token) throw Error("consent");
    const [old] =
      await sql`select id,staff,file,sheet from google_integrations where school=${ss.school} and class_id=${st.class_id}`;
    if (old && old.staff !== u.id) return json({ error: "forbidden" }, 403);
    let file = old?.file;
    const sheet = "Quest";
    if (!file) {
      const created = await google(base, tok.access_token, "POST", {
        properties: {
          title:
            "AI EDU QUEST · " +
            school.classes.find((x) => x.id === st.class_id).name,
        },
        sheets: [
          {
            properties: {
              title: sheet,
              sheetId: 0,
              gridProperties: { frozenRowCount: 1 },
            },
            data: [
              {
                rowData: [
                  {
                    values: columns.map((x) => ({
                      userEnteredValue: { stringValue: x },
                    })),
                  },
                ],
              },
            ],
          },
        ],
      });
      file = created.spreadsheetId;
      await google(
        base + "/" + file + ":batchUpdate",
        tok.access_token,
        "POST",
        {
          requests: [
            {
              addProtectedRange: {
                protectedRange: {
                  range: { sheetId: 0, startColumnIndex: 0, endColumnIndex: 2 },
                  description: "Quest IDs",
                  warningOnly: false,
                },
              },
            },
          ],
        },
      );
    } else {
      const head = await google(
        base + "/" + file + "/values/Quest!A1:M1",
        tok.access_token,
      );
      if (JSON.stringify(head.values?.[0]) !== JSON.stringify(columns))
        return json({ error: "header" }, 409);
      await google(
        base + "/" + file + "/values/Quest!A1:M1?valueInputOption=RAW",
        tok.access_token,
        "PUT",
        { values: [columns] },
      );
    }
    await sql.begin(async (tx) => {
      await tx`insert into google_integrations(id,school,staff,class_id,file,sheet,refresh_secret,points,dates) values(${randomUUID()},${ss.school},${u.id},${st.class_id},${file},${sheet},${encrypt(tok.refresh_token)},${st.points},${st.dates}) on conflict(school,class_id) do update set active=true,refresh_secret=excluded.refresh_secret,points=excluded.points,dates=excluded.dates where google_integrations.staff=excluded.staff`;
      await tx`update schools set data=data where id=${ss.school}`;
      await tx`update sync_queue set status='queued',next_try=now() where integration in(select id from google_integrations where school=${ss.school} and class_id=${st.class_id}) and status!='sent'`;
    });
    return Response.redirect(c.origin + "/#integrations", 303);
  }
  return json({ error: "missing" }, 404);
}
export async function pump(sql, c) {
  const pending =
    await sql`select distinct i.id from google_integrations i join sync_queue q on q.integration=i.id where i.active and q.status in('queued','retry') and q.next_try<=now() limit 8`;
  for (const p of pending) {
    const conn = await sql.reserve();
    try {
      const [lock] =
        await conn`select pg_try_advisory_lock(hashtext(${p.id})) as ok`;
      if (!lock.ok) continue;
      const [i] =
        await conn`select * from google_integrations where id=${p.id} and active`;
      if (!i) continue;
      const [q] =
        await conn`select * from sync_queue where integration=${i.id} and status in ('queued','retry') and next_try<=now() order by next_try limit 1`;
      if (!q) continue;
      try {
        const [school] =
          await conn`select data from schools where id=${i.school}`;
        const s = JSON.parse(school.data),
          teacher = s.users.find((x) => x.id === i.staff && x.active),
          g = s.grades.find(
            (x) => x.id === q.grade_id && x.confirmed && x.rev === q.revision,
          ),
          a =
            g &&
            s.assignments.find(
              (x) => x.id === g.aid && x.classId === i.class_id && x.graded,
            ),
          user =
            g &&
            s.users.find(
              (x) =>
                x.id === g.user && x.active && x.classes.includes(i.class_id),
            );
        if (!g) continue;
        if (
          !a ||
          !user ||
          !teacher ||
          (teacher.role !== "admin" && !teacher.classes.includes(i.class_id))
        )
          throw Object.assign(Error("membership"), { manual: true });
        const tok = await token({
            grant_type: "refresh_token",
            refresh_token: decrypt(i.refresh_secret),
          }),
          endpoint = base + "/" + i.file + "/values/Quest!";
        const head = await google(endpoint + "A1:M1", tok.access_token);
        if (JSON.stringify(head.values?.[0]) !== JSON.stringify(columns))
          throw Object.assign(Error("header"), { manual: true });
        const rows =
            (await google(endpoint + "A2:M", tok.access_token)).values || [],
          hits = rows
            .map((r, idx) => (r[0] === g.id ? idx + 2 : 0))
            .filter(Boolean);
        if (hits.length > 1)
          throw Object.assign(Error("duplicate"), { manual: true });
        let target = hits[0] || q.row_num;
        if (!target) {
          const [r] =
            await conn`select greatest(coalesce(max(row_num),1),${rows.length + 1}::int)+1 as n from sync_queue where integration=${i.id}`;
          target = r.n;
        }
        if (rows[target - 2]?.some(Boolean) && rows[target - 2][0] !== g.id)
          throw Object.assign(Error("row"), { manual: true });
        if (!hits.length && !q.row_num) await conn`update sync_queue set row_num=${target} where integration=${i.id} and grade_id=${g.id}`;
        const attempt = s.attempts.find((x) => x.id === g.attempt);
        const values = [
          g.id,
          g.rev,
          user.name,
          s.classes.find((x) => x.id === i.class_id).name,
          "Цифровая грамотность",
          a.lesson,
          a.title[0],
          i.points ? attempt.points : "",
          i.points ? a.max : "",
          (100 * attempt.points) / a.max,
          g.mark,
          i.dates ? attempt.updated : "",
          g.date,
        ];
        await google(
          endpoint + "A" + target + ":M" + target + "?valueInputOption=RAW",
          tok.access_token,
          "PUT",
          { values: [values] },
        );
        await conn`update sync_queue set status='sent',detail='',next_try=now() where integration=${i.id} and grade_id=${g.id} and revision=${g.rev}`;
      } catch (err) {
        const manual = err.manual || [400, 401, 403, 404].includes(err.status);
        await conn`update sync_queue set status=${manual ? "attention" : "retry"},detail=${err.manual ? err.message : String(err.status || "network")},tries=tries+1,next_try=now()+(${Math.min(3600, 10 * 2 ** Math.min(q.tries, 9))}::integer*interval '1 second') where integration=${i.id} and grade_id=${q.grade_id} and revision=${q.revision}`;
      }
    } finally {
      await conn`select pg_advisory_unlock_all()`;
      conn.release();
    }
  }
}
