// High scores: a tiny Vercel function in front of a Turso table, as in the drilling game. Highest total wins.
// Needs TURSO_DATABASE_URL and TURSO_AUTH_TOKEN on the Vercel project.
import { createClient } from "@libsql/client";

const SCHEMA = `CREATE TABLE IF NOT EXISTS floyd_scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  total INTEGER NOT NULL,
  stages INTEGER,
  cost INTEGER,
  signature TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
)`;

let db: ReturnType<typeof createClient> | null = null;
let ready: Promise<unknown> | null = null;
function client() {
  const url = process.env.TURSO_DATABASE_URL, authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url) throw new Error("not configured");
  if (!db) db = createClient({ url, authToken });
  if (!ready) ready = db.execute(SCHEMA);
  return db;
}
const num = (v: unknown, hi: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(0, n)) : 0; };
const sigOk = (s: unknown) => typeof s === "string" && s.length < 60000 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s);

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  try {
    const d = client(); await ready;
    if (req.method === "GET") {
      const r = await d.execute("SELECT name, total, stages, cost, signature FROM floyd_scores ORDER BY total DESC, id ASC LIMIT 20");
      res.status(200).json({ scores: r.rows.map((x: any) => ({ name: x.name, total: Number(x.total), stages: Number(x.stages), cost: Number(x.cost), sig: x.signature ?? "" })) });
      return;
    }
    if (req.method === "POST") {
      const b = typeof req.body === "string" ? JSON.parse(req.body) : req.body ?? {};
      const name = String(b.name ?? "").replace(/[^\w .'-]/g, "").trim().slice(0, 14);
      if (!name) { res.status(400).json({ error: "name required" }); return; }
      await d.execute({ sql: "INSERT INTO floyd_scores (name, total, stages, cost, signature) VALUES (?, ?, ?, ?, ?)",
        args: [name, num(b.total, 1e9), num(b.stages, 1000), num(b.cost, 1e10), sigOk(b.sig) ? b.sig : null] });
      res.status(200).json({ ok: true });
      return;
    }
    res.status(405).json({ error: "method not allowed" });
  } catch (e: any) {
    res.status(e?.message === "not configured" ? 503 : 500).json({ error: "scores unavailable" });
  }
}
