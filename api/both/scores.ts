// Combined high scores: one finished Drilling well plus one finished Completions shift by the same character, posted together from the hub.
// The two games score differently, so each half is ranked against that game's own board at the moment of posting: the share of existing runs it
// beats (Drilling: lowest cost wins; Completions: highest points win). The combined score is the two shares added, scaled to 0-1,000.
// Needs TURSO_DATABASE_URL and TURSO_AUTH_TOKEN on the Vercel project (the same database as the other two boards).
import { createClient } from "@libsql/client";

const SCHEMA = `CREATE TABLE IF NOT EXISTS rcmh_both_scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  total INTEGER NOT NULL,
  drill_pct INTEGER,
  frac_pct INTEGER,
  drill_cost INTEGER,
  frac_total INTEGER,
  drill_grade TEXT,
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
/** the share (0-100) of a board's runs that this one beats; a board nobody has posted to yet counts as beaten outright */
async function share(d: ReturnType<typeof client>, table: string, worse: string, arg: number): Promise<number> {
  try {
    const n = Number((await d.execute(`SELECT COUNT(*) AS n FROM ${table}`)).rows[0]?.n ?? 0); if (!n) return 100;
    const w = Number((await d.execute({ sql: `SELECT COUNT(*) AS n FROM ${table} WHERE ${worse}`, args: [arg] })).rows[0]?.n ?? 0);
    return Math.round((w / n) * 100);
  } catch { return 100; }   // that board's table does not exist yet
}

export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");
  try {
    const d = client(); await ready;
    if (req.method === "GET") {
      const r = await d.execute("SELECT name, total, drill_pct, frac_pct, drill_grade FROM rcmh_both_scores ORDER BY total DESC, id ASC LIMIT 20");
      res.status(200).json({ scores: r.rows.map((x: any) => ({ name: x.name, total: Number(x.total), drill: Number(x.drill_pct), frac: Number(x.frac_pct), grade: x.drill_grade ?? "" })) });
      return;
    }
    if (req.method === "POST") {
      const b = typeof req.body === "string" ? JSON.parse(req.body) : req.body ?? {};
      const name = String(b.name ?? "").replace(/[^\w .'-]/g, "").trim().slice(0, 14);
      if (!name) { res.status(400).json({ error: "name required" }); return; }
      const cost = num(b.drillCost, 1e10), total = num(b.fracTotal, 1e9);
      const dp = await share(d, "roll_coal_scores", "cost > ?", cost), fp = await share(d, "floyd_scores", "total < ?", total);
      const score = (dp + fp) * 5;   // the client sends the two raw results, never a score
      await d.execute({ sql: "INSERT INTO rcmh_both_scores (name, total, drill_pct, frac_pct, drill_cost, frac_total, drill_grade) VALUES (?, ?, ?, ?, ?, ?, ?)", args: [name, score, dp, fp, cost, total, String(b.grade ?? "").slice(0, 2)] });
      res.status(200).json({ ok: true, total: score, drill: dp, frac: fp });
      return;
    }
    res.status(405).json({ error: "method not allowed" });
  } catch (e: any) {
    res.status(e?.message === "not configured" ? 503 : 500).json({ error: "scores unavailable" });
  }
}
