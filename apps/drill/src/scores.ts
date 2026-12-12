import { profile } from "@rcmh2/ui/gear";
import { openBoards, postCombined } from "@rcmh2/ui/boards";
import { readyPair } from "@rcmh2/ui/campaign";
// The high-score board: talks to /api/scores (a Vercel function backed by a small Turso table). If that is not set up (local dev, or no database yet) the board just stays hidden.
export interface ScoreRow { name: string; score: number; grade: string; depth: number; hours: number; cost: number; sig?: string | null }
export interface ScorePost { score: number; grade: string; depth: number; hours: number; cost: number; approval: number; incidents: number; signature?: string }

/** where the last board came from: the online table, or this browser's own list (used whenever the online one is not reachable, e.g. in local dev) */
export let scoresAreLocal = false;
const LOCAL_KEY = "rcmh2.localscores";
const readLocal = (): ScoreRow[] => { try { const j = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "[]"); return Array.isArray(j) ? j : []; } catch { return []; } };
const sortRows = (rows: ScoreRow[]) => rows.sort((x, y) => x.cost - y.cost);   // cheapest well wins

export async function fetchScores(): Promise<ScoreRow[] | null> {
  try { const r = await fetch("/api/drill/scores", { cache: "no-store" }); if (r.ok) { const j = await r.json(); if (Array.isArray(j.scores)) { scoresAreLocal = false; return j.scores; } } } catch { /* fall through to the local list */ }
  scoresAreLocal = true; return sortRows(readLocal()).slice(0, 10);
}
export async function postScore(name: string, s: ScorePost): Promise<number | null> {
  try { const r = await fetch("/api/drill/scores", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, ...s }) }); if (r.ok) { const j = await r.json(); if (typeof j.rank === "number") return j.rank; } } catch { /* fall through to the local list */ }
  // not reachable: keep it in this browser instead (wipe localStorage key "rcmh2.localscores" to clear them)
  const rows = readLocal(); rows.push({ name, score: s.score, grade: s.grade, depth: s.depth, hours: s.hours, cost: s.cost, sig: s.signature ?? null });
  const all = sortRows(rows).slice(0, 50); try { localStorage.setItem(LOCAL_KEY, JSON.stringify(all)); } catch { /* ignore */ }
  scoresAreLocal = true; return all.findIndex((x) => x.name === name && x.cost === s.cost) + 1 || all.length;
}
import { renderBoard } from "@rcmh2/ui/board";
export function renderScores(el: HTMLElement, rows: ScoreRow[], mine?: number) {
  const days = (r: ScoreRow) => r.hours / 24, money = (n: number) => n >= 1e6 ? "$" + (n / 1e6).toFixed(2) + "M" : "$" + Math.round(n / 1000) + "k";
  renderBoard(el, { title: "TOP HANDS · LOWEST COST WINS", rows, mine, columns: [
    { head: "DAYS", cell: (r) => (days(r) > 0 ? days(r).toFixed(1) : "-") },
    { head: "COST", cell: (r) => money(r.cost) },
    { head: "FT/DAY", cell: (r) => (days(r) > 0 ? Math.round(r.depth / days(r)).toLocaleString("en-US") : "-") },
    { head: "$/FT", cell: (r) => (r.depth > 0 ? "$" + Math.round(r.cost / r.depth).toLocaleString("en-US") : "-") },
  ] });
}
/** the end screen: show the board, and let the player post this run under a name */
export async function setupBoard(run: ScorePost) {
  const box = document.getElementById("endboard"), top = document.getElementById("endtop"), form = document.getElementById("endsubmit"), name = document.getElementById("endname") as HTMLInputElement | null, send = document.getElementById("endsend") as HTMLButtonElement | null;
  if (!box || !top || !form || !name || !send) return;
  // another hitch reloads the page, so an unposted score is gone: say so first
  let posted = false;
  const el = (id: string) => document.getElementById(id) as HTMLElement, wrap = el("againwrap"), warn = el("againwarn");
  const ask = (on: boolean) => { warn.style.display = on ? "block" : "none"; wrap.style.display = on ? "none" : ""; if (on) warn.scrollIntoView({ block: "nearest" }); };
  // every board from the end screen, and the combined score once both a well and a shift are in
  el("allboards").onclick = () => openBoards("drill");
  const both = el("bothpost"); both.hidden = !readyPair(); both.onclick = () => postCombined(() => { both.hidden = true; });
  let leave = () => location.reload();   // where "Leave anyway" goes
  el("again").onclick = () => { leave = () => location.reload(); if (posted) leave(); else ask(true); };
  el("againswitch").onclick = () => { leave = () => { location.href = "../frac/"; }; if (posted) leave(); else ask(true); };
  el("againgo").onclick = () => leave();
  el("againback").onclick = () => { ask(false); form.scrollIntoView({ block: "center" }); if (name.value.trim()) send.click(); else name.focus(); };   // no name yet: put them in the box
  const rows = await fetchScores(); if (!rows) return;   // not set up: no board
  box.style.display = "block"; renderScores(top, rows);
  if (run.signature) form.insertAdjacentHTML("afterbegin", `<img class="sig mine" src="${run.signature}" alt="your signature" title="your signature, from the sign-in sheet"/>`);
  try { name.value = (profile.linked() && profile.read().name) || (localStorage.getItem("rcmh2.name") ?? ""); } catch { /* ignore */ }
  send.onclick = async () => {
    const n = name.value.trim(); if (!n) { name.focus(); return; }
    send.disabled = true; send.textContent = "Posting…";
    try { localStorage.setItem("rcmh2.name", n); if (profile.linked()) profile.write({ name: n }); } catch { /* ignore */ }
    const rank = await postScore(n, run);
    if (rank === null) { send.disabled = false; send.textContent = "Try again"; return; }
    posted = true; ask(false); form.style.display = "none"; const fresh = await fetchScores(); renderScores(top, fresh ?? rows, rank <= 10 ? rank : undefined);
    if (rank > 10) top.insertAdjacentHTML("beforeend", `<div class="sbr"><b>You placed #${rank}</b></div>`);
  };
}
