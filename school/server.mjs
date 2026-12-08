import { createServer } from "node:http";
import { readFile, mkdir, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { build } from "esbuild";
import postgres from "postgres";
import { DatabaseSync } from "node:sqlite";
import { handle } from "../lib/api.ts";
import { seed } from "../lib/school.ts";
import { journal, pump } from "./sheets.mjs";
const root = fileURLToPath(new URL("../", import.meta.url)),
  out = path.join(root, ".sites-runtime", "school-ui");
const e = process.env,
  school = e.QUEST_SCHOOL || "",
  port = Number(e.PORT || 4173),
  host = e.HOST || "127.0.0.1";
const config = {
  ai:
    school && e.OPENAI_API_KEY && e.QUEST_AI_MODEL
      ? { key: e.OPENAI_API_KEY, model: e.QUEST_AI_MODEL }
      : undefined,
  school,
  supabase: e.SUPABASE_URL,
  anon: e.SUPABASE_ANON_KEY,
  origin: e.QUEST_ORIGIN || "http://127.0.0.1:" + port,
  sheets: !!(
    school &&
    e.GOOGLE_CLIENT_ID &&
    e.GOOGLE_CLIENT_SECRET &&
    e.QUEST_TOKEN_KEY
  ),
};
await mkdir(out, { recursive: true });
await build({
  entryPoints: [path.join(root, "school/client.tsx")],
  bundle: true,
  platform: "browser",
  jsx: "automatic",
  outfile: path.join(out, "client.js"),
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
});
const html =
  '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>AI EDU QUEST</title><link rel="icon" href="/brand.svg"><link rel="stylesheet" href="/client.css"></head><body><main id="quest"></main><script type="module" src="/client.js"></script></body></html>';
let db, sql;
if (school) {
  if (
    !e.DATABASE_URL ||
    !config.origin.startsWith("https://") ||
    !config.supabase ||
    !config.anon
  )
    throw Error(
      "Set DATABASE_URL, SUPABASE_URL, SUPABASE_ANON_KEY and HTTPS QUEST_ORIGIN for school mode.",
    );
  sql = postgres(e.DATABASE_URL, {
    connection: {
      application_name: "quest",
      options: "-c quest.school=" + school,
    },
    max: 10,
  });
  if (!/^[a-z0-9_-]{1,64}$/i.test(school)) throw Error("Invalid school key");
  if (process.argv.includes("--init")) {
    await sql.unsafe(
      await readFile(path.join(root, "school/migration.sql"), "utf8"),
    );
    if (!/^[0-9a-f-]{36}$/i.test(e.QUEST_ADMIN_UID || ""))
      throw Error("Set the verified QUEST_ADMIN_UID.");
    const s = seed(false);
    s.name = e.QUEST_SCHOOL_NAME || school;
    s.users.push({
      id: e.QUEST_ADMIN_UID,
      role: "admin",
      active: true,
      name: "Администратор",
      classes: [],
    });
    await sql`insert into schools(id,version,data) values(${school},0,${JSON.stringify(s)}) on conflict(id) do nothing`;
    await sql.end();
    process.exit(0);
  }
  const mapped = (q) => {
    let n = 0;
    return q.replace(/\buser\b/g, '"user"').replace(/\?/g, () => "$" + ++n);
  };
  db = {
    one: async (q, ...v) => (await sql.unsafe(mapped(q), v))[0],
    write: async (q, ...v) => (await sql.unsafe(mapped(q), v)).count,
  };
} else {
  const sqlite = new DatabaseSync(
    path.join(root, ".sites-runtime", "demo.sqlite"),
  );
  sqlite.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;");
  for (const f of (await readdir(path.join(root, "drizzle")))
    .filter((x) => x.endsWith(".sql"))
    .sort()) {
    sqlite.exec(
      (await readFile(path.join(root, "drizzle", f), "utf8")).replace(
        /CREATE TABLE /g,
        "CREATE TABLE IF NOT EXISTS ",
      ),
    );
  }
  db = {
    one: async (q, ...p) => sqlite.prepare(q).get(...p),
    write: async (q, ...p) => Number(sqlite.prepare(q).run(...p).changes),
  };
}
const server = createServer(async (req, res) => {
  try {
    const u = new URL(req.url, config.origin);
    if (u.pathname.startsWith("/api/")) {
      let chunks = [],
        length = 0;
      for await (const b of req) {
        length += b.length;
        if (length > 16000) {
          res.writeHead(413);
          res.end();
          return;
        }
        chunks.push(b);
      }
      const wr = new Request(u, {
        method: req.method,
        headers: req.headers,
        body: ["POST", "PUT"].includes(req.method)
          ? Buffer.concat(chunks)
          : undefined,
      });
      const jr =
        sql && u.pathname.startsWith("/api/sheets-")
          ? await journal(wr, sql, config)
          : null;
      const response = jr || (await handle(wr, db, config));
      res.statusCode = response.status;
      for (const [k, v] of response.headers)
        if (k !== "set-cookie") res.setHeader(k, v);
      const cookies = response.headers.getSetCookie();
      if (cookies.length) res.setHeader("Set-Cookie", cookies);
      res.end(await response.text());
      return;
    }
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    if (u.pathname === "/") {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(html);
      return;
    }
    const asset =
      /^\/art\/(hero|lesson-[1-5])\.webp$/.test(u.pathname) ||
      u.pathname === "/brand.svg";
    const built = ["/client.js", "/client.css"].includes(u.pathname);
    if (!asset && !built) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.setHeader(
      "Content-Type",
      {
        ".js": "text/javascript",
        ".css": "text/css",
        ".svg": "image/svg+xml",
        ".webp": "image/webp",
      }[path.extname(u.pathname)],
    );
    res.end(
      await readFile(
        path.join(asset ? path.join(root, "public") : out, u.pathname.slice(1)),
      ),
    );
  } catch {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: "server" }));
  }
});
if (config.sheets) {
  let running = false;
  setInterval(async () => {
    if (running) return;
    running = true;
    try {
      await pump(sql, config);
    } catch {
      console.error("Sheet queue unavailable");
    } finally {
      running = false;
    }
  }, 10000).unref();
}
server.listen(port, host, () => console.log("AI EDU QUEST " + config.origin));
