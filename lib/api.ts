import { lessonHint, teacherDraft, type AISettings } from "./agents";
import { lessons } from "./lessons";
import {
  apply,
  need,
  now,
  Problem,
  upgradeDemo,
  seed,
  snapshot,
  uid,
  type Role,
  type School,
  textField,
} from "./school";
export type Db = {
  one: (q: string, ...args: any[]) => Promise<any>;
  write: (q: string, ...args: any[]) => Promise<number>;
};
const digest = async (s: string) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
const cookie = (req: Request, k: string) =>
  req.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((c) => c.startsWith(k + "="))
    ?.slice(k.length + 1) || "";
const response = (obj: any, status = 200, h: HeadersInit = {}) =>
  Response.json(obj, {
    status,
    headers: {
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...h,
    },
  });
const issue = (k: string, v: string, seconds: number, req: Request) =>
  k +
  "=" +
  v +
  "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" +
  seconds +
  (new URL(req.url).protocol === "https:" ? "; Secure" : "");
async function open(
  db: Db,
  req: Request,
  school: string,
  user: string,
  role: Role,
) {
  const raw = uid() + uid();
  await db.write(
    "INSERT INTO sessions (hash,school,user,role,expires) VALUES (?,?,?,?,?)",
    await digest(raw),
    school,
    user,
    role,
    Date.now() + 7 * 86400000,
  );
  return issue("quest_session", raw, 604800, req);
}
async function limit(db: Db, key: string, max: number) {
  const t = Date.now();
  await db.write(
    "INSERT INTO limits (key,count,expires) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN limits.expires < ? THEN 1 ELSE limits.count+1 END, expires=CASE WHEN limits.expires < ? THEN excluded.expires ELSE limits.expires END",
    key,
    t + 600000,
    t,
    t,
  );
  need(
    (await db.one("SELECT count FROM limits WHERE key=?", key)).count <= max,
    429,
    "limit",
  );
}
export type Config = {
  school?: string;
  supabase?: string;
  anon?: string;
  origin?: string;
  sheets?: boolean;
  ai?: AISettings;
};
export async function handle(req: Request, db: Db, config: Config = {}) {
  try {
    const url = new URL(req.url),
      action = url.pathname.split("/").filter(Boolean).pop()!;
    const post = req.method === "POST";
    need(post || req.method === "GET", 405);
    if (post) {
      need(
        !req.headers.get("origin") || req.headers.get("origin") === url.origin,
        403,
        "forbidden",
      );
      need(
        req.headers.get("content-type")?.startsWith("application/json"),
        415,
      );
    }
    const body = post ? await req.text() : "";
    need(body.length < 12000, 413);
    let b: any = {};
    if (body) {
      try {
        b = JSON.parse(body);
      } catch {
        throw new Problem(422, "invalid");
      }
    }
    need(b && typeof b === "object" && !Array.isArray(b));
    if (action === "services" && !post)
      return response({
        school: !!config.school,
        auth: config.supabase && config.anon ? config.supabase : "",
        sheets: !!config.sheets,
      });
    if (action === "email" && post) {
      need(
        config.supabase && config.anon && config.origin && config.school,
        403,
        "forbidden",
      );
      need(
        typeof b.email === "string" &&
          b.email.length <= 254 &&
          b.email.includes("@"),
      );
      await limit(db, "mail-" + (await digest(b.email.toLowerCase())), 5);
      const r = await fetch(
        config.supabase +
          "/auth/v1/otp?redirect_to=" +
          encodeURIComponent(config.origin),
        {
          method: "POST",
          headers: { apikey: config.anon, "Content-Type": "application/json" },
          body: JSON.stringify({ email: b.email, create_user: true }),
        },
      );
      need(r.ok, 422, "invalid");
      return response({ ok: true });
    }
    if (action === "staffLogin" && post) {
      need(config.school && config.supabase && config.anon, 403, "forbidden");
      need(typeof b.token === "string" && b.token.length < 10000);
      const r = await fetch(config.supabase + "/auth/v1/user", {
        headers: { apikey: config.anon, Authorization: "Bearer " + b.token },
      });
      need(r.ok, 401, "login");
      const profile: any = await r.json();
      need(profile.id && profile.email_confirmed_at, 403, "forbidden");
      const row = await db.one(
        "SELECT data FROM schools WHERE id=?",
        config.school,
      );
      const member =
        row &&
        JSON.parse(row.data).users.find(
          (u: any) => u.id === profile.id && u.active && u.role !== "student",
        );
      if (!member) return response({ pending: profile.id });
      return response({ ok: true }, 200, {
        "set-cookie": await open(
          db,
          req,
          config.school,
          member.id,
          member.role,
        ),
      });
    }
    let generated: any;
    const token = await digest(cookie(req, "quest_session")),
      session = await db.one(
        "SELECT * FROM sessions WHERE hash=? AND expires>?",
        token,
        Date.now(),
      );
    if (action === "logout" && post) {
      await db.write("DELETE FROM sessions WHERE hash=?", token);
      return response({ ok: true }, 200, {
        "set-cookie": issue("quest_session", "", 0, req),
      });
    }
    if (!config.school && post && ["register","join","access"].includes(action)) {
      if(action==="access"){
        need(typeof b.key==="string"&&b.key.length<=64,403,"code");
        const recovery=await db.one("SELECT * FROM sessions WHERE hash=? AND expires>?",await digest("recovery:"+b.key.trim()),Date.now());
        need(recovery,403,"code");
        const row=await db.one("SELECT data FROM schools WHERE id=?",recovery.school);
        const profile=row&&JSON.parse(row.data).users.find((u:any)=>u.active&&u.id===recovery.user);
        need(profile,403,"code");
        return response({ok:true},200,{"set-cookie":await open(db,req,recovery.school,profile.id,profile.role)});
      }
      const name=textField(b.name,40);
      const user={id:uid(),name,role:action==="register"?"teacher" as const:"student" as const,classes:[] as string[],active:true};
      let sid:string;
      if(action==="register"){
        await limit(db,"register-"+await digest(req.headers.get("cf-connecting-ip")||"local"),25);
        const state=seed(false);
        state.hosted=true;state.name="Quest";state.users.push(user);
        apply(state,user,"newClass",{name:b.className,level:b.level});
        sid=uid();
        await db.write("INSERT INTO schools (id,version,data) VALUES (?,0,?)",sid,JSON.stringify(state));
      }else{
        need(typeof b.code==="string"&&b.code.length<=40,403,"code");
        const invitation=await db.one("SELECT school,user FROM codes WHERE hash=? AND expires>?",await digest("join:"+b.code.trim().toUpperCase()),Date.now());
        need(invitation,403,"code");sid=invitation.school;
        user.classes=[invitation.user];
        let joined=false;
        for(let i=0;i<36;i++){
          const row=await db.one("SELECT version,data FROM schools WHERE id=?",sid);
          need(row,403,"code");
          const state:School=JSON.parse(row.data);
          need(state.hosted&&state.classes.some(c=>c.id===invitation.user),403,"code");
          need(state.users.filter(u=>u.active&&u.classes.includes(invitation.user)).length<151,422,"full");
          state.users.push(user);
          if(await db.write("UPDATE schools SET data=?,version=version+1 WHERE id=? AND version=?",JSON.stringify(state),sid,row.version)){joined=true;break}
          await new Promise(resolve=>setTimeout(resolve,10+Math.random()*25));
        }
        need(joined,409,"conflict");
      }
      const key=uid();
      await db.write("INSERT INTO sessions (hash,school,user,role,expires) VALUES (?,?,?,?,?)",await digest("recovery:"+key),sid,user.id,user.role,Date.now()+365*86400000);
      return response({key},200,{"set-cookie":await open(db,req,sid,user.id,user.role)});
    }
    if (action === "demo" && post) {
      need(!config.school, 403, "forbidden");
      let key = cookie(req, "quest_studio");
      let sid = key ? await digest(key) : "";
      let row = key
        ? await db.one("SELECT data FROM schools WHERE id=?", sid)
        : null;
      const role: Role = b.role || "student";
      need(["student", "teacher", "admin", "owner"].includes(role));
      if (!row) {
        key = uid() + uid();
        sid = await digest(key);
        await db.write(
          "INSERT INTO schools (id,version,data) VALUES (?,0,?)",
          sid,
          JSON.stringify(seed(true)),
        );
      } else need(JSON.parse(row.data).demo, 403, "forbidden");
      const res = response({ ok: true });
      res.headers.append(
        "set-cookie",
        issue("quest_studio", key, 2592000, req),
      );
      res.headers.append("set-cookie", await open(db, req, sid, role, role));
      return res;
    }
    if (action === "redeem" && post) {
      const key = "invalid-code-" + (await digest(req.headers.get("cf-connecting-ip") || "loopback"));
      const recent = await db.one("SELECT count FROM limits WHERE key=? AND expires>?", key, Date.now());
      need(!recent || recent.count < 30, 429, "limit");
      need(typeof b.code === "string" && b.code.length <= 40, 422, "code");
      const hash = await digest(b.code.toUpperCase().replace(/[-\s]/g, ""));
      const c = await db.one(
        "DELETE FROM codes WHERE hash=? AND expires>? RETURNING school,user",
        hash,
        Date.now(),
      );
      if (!c) { await limit(db, key, 30); throw new Problem(403, "code"); }
      const row = await db.one("SELECT data FROM schools WHERE id=?", c.school);
      const user =
        row &&
        JSON.parse(row.data).users.find(
          (u: any) => u.id === c.user && u.active && u.role === "student",
        );
      need(user, 403, "code");
      return response({ ok: true }, 200, {
        "set-cookie": await open(db, req, c.school, user.id, user.role),
      });
    }
    need(session, 401, "login");
    for (let i = 0; i < 36; i++) {
      const row = await db.one(
        "SELECT version,data FROM schools WHERE id=?",
        session.school,
      );
      need(row, 403, "forbidden");
      const s: School = JSON.parse(row.data),
        u = s.users.find(
          (u) => u.active && u.id === session.user && u.role === session.role,
        );
      need(u, 403, "forbidden");
      if (action === "state" && !post) {
        if (
          upgradeDemo(s) &&
          !(await db.write(
            "UPDATE schools SET data=?,version=version+1 WHERE id=? AND version=?",
            JSON.stringify(s),
            session.school,
            row.version,
          ))
        )
          continue;
        return response(snapshot(s, u));
      }
      need(post, 405);
      if(action==="invite"){
        need(s.hosted&&u.role==="teacher"&&u.classes.includes(b.classId),403,"forbidden");
        const code=uid().replaceAll("-","").slice(0,16).toUpperCase();
        await db.write("INSERT INTO codes (hash,school,user,expires) VALUES (?,?,?,?)",await digest("join:"+code),session.school,b.classId,Date.now()+86400000);
        return response({code});
      }
      if (action === "code") {
        need(u.role === "admin", 403, "forbidden");
        need(
          s.users.some(
            (x) => x.active && x.id === b.user && x.role === "student",
          ),
        );
        const code = Array.from(
          crypto.getRandomValues(new Uint8Array(7)),
          (v) => v.toString(16).padStart(2, "0"),
        )
          .join("")
          .toUpperCase();
        await db.write(
          "INSERT INTO codes (hash,school,user,expires) VALUES (?,?,?,?)",
          await digest(code),
          session.school,
          b.user,
          Date.now() + 86400000,
        );
        return response({ code });
      }
      const event = b.eventKey;
      if (event !== undefined)
        need(typeof event === "string" && /^[a-z0-9-]{36}$/i.test(event));
      const events = (s.events ??= []);
      const previous =
        event &&
        events.find(
          (x) => x.user === u.id && x.key === event && x.action === action,
        );
      if (previous)
        return response({ result: previous.result, state: snapshot(s, u) });
      let result: any;
      if (action === "generate") {
        need(u.role === "teacher", 403, "forbidden");
        const l = lessons.find((x) => x.n === b.lesson);
        need(l);
        result = { title: l.name, instruction: l.goal, model: false };
      } else result = apply(s, u, action, b);
      if (
        (action === "hint" || action === "generate") &&
        config.ai &&
        s.quota > 0
      ) {
        const previous = s.aiUsage ?? 0;
        if (previous < s.quota) {
          if (!generated) {
            try {
              if (action === "generate")
                generated = {
                  ...(await teacherDraft(config.ai, b.lesson)),
                  model: true,
                };
              else {
                const a = s.attempts.find((x) => x.id === b.id)!;
                const w = s.assignments.find((x) => x.id === a.aid)!;
                generated = {
                  index: await lessonHint(
                    config.ai,
                    w.lesson,
                    b.lang === "kk" ? "kk" : "ru",
                    a.errors,
                    b.kind,
                    a.hints,
                  ),
                  model: true,
                };
              }
            } catch {
              generated = { ...result, model: false };
            }
          }
          result = generated;
          s.aiUsage = previous + 1;
        }
      }
      if (event) {
        events.push({ user: u.id, key: event, action, result });
        if (events.length > 2000) events.shift();
      }
      const changed = await db.write(
        "UPDATE schools SET data=?,version=version+1 WHERE id=? AND version=?",
        JSON.stringify(s),
        session.school,
        row.version,
      );
      if (changed) return response({ result, state: snapshot(s, u) });
      await new Promise((resolve) =>
        setTimeout(resolve, Math.random() * 35 + 8),
      );
    }
    throw new Problem(409, "conflict");
  } catch (e) {
    const known = e instanceof Problem;
    return response(
      { error: known ? e.key : "server", requestId: uid() },
      known ? e.status : 500,
    );
  }
}
