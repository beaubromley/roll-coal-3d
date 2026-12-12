import { derrickScene, fracTruckScene, drawScene, cometSky } from "@rcmh2/ui/pixelart";
import { saves } from "@rcmh2/ui/saves";
import { readyPair, spendCampaign } from "@rcmh2/ui/campaign";
import { profile, gearItem, GAME_NAME } from "@rcmh2/ui/gear";
import { hatIcon, beltIcon } from "@rcmh2/ui/haticons";
import { overlay, esc } from "@rcmh2/ui/overlay";
import { renderBoard } from "@rcmh2/ui/board";
import { openFeedback } from "@rcmh2/ui/feedback";

/** The hub: two cards, Drilling and Completions. Keys 1 and 2 (or the arrows and Enter) pick one. */
/** One span per letter so each can flicker on its own, like the Drilling title screen. */
for (const id of ["l1", "l2"]) {
  const el = document.getElementById(id)!, text = el.textContent ?? "";
  el.textContent = "";
  [...text].forEach((ch) => { const sp = document.createElement("span"); sp.className = "lt"; sp.textContent = ch === " " ? "\u00a0" : ch; el.appendChild(sp); });
}
type GameId = "drill" | "frac";
type BoardId = GameId | "both";
const origin = location.origin, LAST = "rcmh2.lastgame";
const idOf = (c: HTMLElement): GameId => (c.classList.contains("frac") ? "frac" : "drill");
const frames = new Map<GameId, HTMLIFrameElement>(), ready = new Set<GameId>();
let active: GameId | null = null;
const label = (id: GameId, text: string) => { const go = document.querySelector<HTMLElement>(".card." + id + " .go"); if (go) go.textContent = text; };

/** Load a game in the background: its page is opened in a hidden frame that sits still once it is ready. */
function startLoading(id: GameId) {
  if (frames.has(id)) return;
  const f = document.createElement("iframe");
  f.className = "gameframe"; f.title = id === "drill" ? "Drilling" : "Completions"; f.allow = "fullscreen; autoplay"; f.setAttribute("allowfullscreen", "");
  f.src = (id === "drill" ? "/drill/" : "/frac/") + location.search;
  document.body.appendChild(f); frames.set(id, f); label(id, "LOADING");
}
/** Show a game. If it is still loading, its own loading screen is what you see. */
function openGame(id: GameId) {
  startLoading(id);
  const f = frames.get(id)!; active = id;
  try { localStorage.setItem(LAST, id); } catch { /* private mode */ }
  document.body.classList.add("ingame"); f.classList.add("on");
  if (ready.has(id)) f.contentWindow?.postMessage({ type: "rcmh2:wake" }, origin);
  f.contentWindow?.focus();
}
function backToHub() {
  const f = active && frames.get(active); if (!f) return;
  f.classList.remove("on"); f.contentWindow?.postMessage({ type: "rcmh2:sleep" }, origin);
  document.body.classList.remove("ingame"); document.querySelector<HTMLElement>(".card." + active)?.focus(); active = null; refresh();
}
addEventListener("message", (e) => {
  if (e.origin !== origin) return;
  const d = e.data as { type?: string; game?: GameId } | null; if (!d?.game) return;
  if (d.type === "rcmh2:ready") {
    ready.add(d.game); label(d.game, "PLAY");
    if (active === d.game) { frames.get(d.game)?.contentWindow?.postMessage({ type: "rcmh2:wake" }, origin); }   // it was opened before it finished loading
    else if (!coarse) setTimeout(() => startLoading(d.game === "drill" ? "frac" : "drill"), 800);          // then the other one, quietly
  } else if (d.type === "rcmh2:hub" && active === d.game) backToHub();
  else if (d.type === "rcmh2:switch" && active === d.game) { const other: GameId = d.game === "drill" ? "frac" : "drill"; backToHub(); openGame(other); }   // "play the other half" from a pause menu or an end screen
});

// ---- what to load, and when ----
const coarse = matchMedia("(pointer: coarse)").matches;
const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
const frugal = !!nav.connection?.saveData || (nav.deviceMemory !== undefined && nav.deviceMemory <= 2);
let first: GameId = "drill"; try { if (localStorage.getItem(LAST) === "frac") first = "frac"; } catch { /* private mode */ }
// when the browser has a moment: the game you played last (on a phone, only that one; a desktop goes on to the other)
if (!frugal) { const go = () => startLoading(first); "requestIdleCallback" in window ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 1200); }

const cards = [...document.querySelectorAll<HTMLAnchorElement>(".card")];
addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const hit = cards.find((c) => c.dataset.key === e.key);
  if (hit) { openGame(idOf(hit)); return; }
  if (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "ArrowDown" || e.key === "ArrowUp") {
    const i = cards.indexOf(document.activeElement as HTMLAnchorElement);
    cards[(i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + cards.length) % cards.length].focus();
    e.preventDefault();
  }
});
for (const c of cards) {
  const id = idOf(c);
  c.addEventListener("click", (e) => { if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); openGame(id); });
  for (const t of ["pointerenter", "focus", "pointerdown"]) c.addEventListener(t, () => { if (!frugal) startLoading(id); }, { passive: true });
}
cards[0].focus({ preventScroll: true });

/** the card pictures are pixel art, drawn in code like the story and job cards */
drawScene(document.getElementById("artDrill") as HTMLCanvasElement, derrickScene);
drawScene(document.getElementById("artFrac") as HTMLCanvasElement, fracTruckScene);

/** the night sky behind everything: low resolution (one pixel is four screen pixels), redrawn a few times a second so the stars twinkle */
{
  const cv = document.getElementById("sky") as HTMLCanvasElement, c = cv.getContext("2d")!, PX = 4, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const size = () => { cv.width = Math.ceil(innerWidth / PX); cv.height = Math.ceil(innerHeight / PX); };
  const draw = (t: number) => cometSky(c, cv.width, cv.height, t);
  size(); draw(0);
  addEventListener("resize", () => { size(); draw(0); });
  if (!still) { const t0 = performance.now(); const tick = () => { if (!document.hidden && !document.body.classList.contains("ingame")) draw((performance.now() - t0) / 1000); setTimeout(tick, 110); }; tick(); }
}


// ---- what is saved, Continue, the character badge, high scores and feedback ----
const dateOf = (at: number) => (at ? new Date(at).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "");
function refresh() {
  for (const id of ["drill", "frac"] as GameId[]) {
    const s = saves(id)[0], el = document.getElementById(id === "drill" ? "saveDrill" : "saveFrac")!;
    el.textContent = s ? s.line + (s.at ? " \u00b7 " + dateOf(s.at) : "") : "New game";
  }
  // both halves finished: offer the combined score
  const pair = readyPair(), bb = document.getElementById("bothBtn") as HTMLButtonElement;
  bb.hidden = !pair;
  if (pair) { bb.textContent = "POST COMBINED SCORE"; bb.onclick = () => postBoth(); }
  // the shared character
  const p = profile.read(), item = gearItem(p.head), parts: string[] = [];
  const icon = item?.hat ? hatIcon(item.hat, item.style) : "";
  if (item) parts.push(item.name);
  if (p.belt) parts.push("Championship Belt");
  document.getElementById("badge")!.innerHTML = icon + (p.belt ? beltIcon : "") + "<span>" + (p.name ? "<b>" + esc(p.name) + "</b> \u00b7 " : "") + esc(parts.join(" + ")) + "</span>";
}
refresh();
addEventListener("pageshow", refresh);

/** both games' boards in one pop-up, with a tab for each */
interface Row { name: string; sig?: string | null; [k: string]: any }
async function board(game: BoardId): Promise<Row[] | null> {
  try { const r = await fetch("/api/" + game + "/scores", { cache: "no-store" }); if (!r.ok) return null; const j = await r.json(); return Array.isArray(j.scores) ? j.scores : null; } catch { return null; }
}
document.getElementById("scoresBtn")!.addEventListener("click", () => {
  const d = overlay(`<div class="ttitle">HIGH SCORES</div><div class="ttabs"><button class="ttab on" data-g="drill">DRILLING</button><button class="ttab" data-g="frac">COMPLETIONS</button><button class="ttab" data-g="both">BOTH</button></div><div id="hubboard" class="sboard"></div><div class="trow2"><button class="tbtn2 alt" id="hbx">CLOSE</button></div>`);
  d.querySelector<HTMLElement>("#hbx")!.onclick = () => d.remove();
  const el = d.querySelector<HTMLElement>("#hubboard")!;
  const show = async (g: BoardId) => {
    el.innerHTML = '<div class="thint">Loading the board...</div>';
    const rows = await board(g);
    if (!rows) { el.innerHTML = '<div class="thint">The online board is not reachable right now.</div>'; return; }
    if (g === "drill") {
      const days = (r: Row) => r.hours / 24, money = (n: number) => n >= 1e6 ? "$" + (n / 1e6).toFixed(2) + "M" : "$" + Math.round(n / 1000) + "k";
      renderBoard(el, { title: "TOP HANDS \u00b7 LOWEST COST WINS", rows, columns: [
        { head: "DAYS", cell: (r) => (days(r) > 0 ? days(r).toFixed(1) : "-") }, { head: "COST", cell: (r) => money(r.cost) },
        { head: "FT/DAY", cell: (r) => (days(r) > 0 ? Math.round(r.depth / days(r)).toLocaleString("en-US") : "-") }, { head: "$/FT", cell: (r) => (r.depth > 0 ? "$" + Math.round(r.cost / r.depth).toLocaleString("en-US") : "-") },
      ] });
    } else if (g === "both") {
      renderBoard(el, { title: "BOTH HALVES \u00b7 HIGHEST COMBINED SCORE WINS", empty: "No combined scores yet. Finish a well and a shift, then post them together.", rows, columns: [
        { head: "DRILL", cell: (r) => "top " + Math.max(1, 100 - Math.round(r.drill)) + "%" }, { head: "COMPL.", cell: (r) => "top " + Math.max(1, 100 - Math.round(r.frac)) + "%" },
        { head: "TOTAL", key: true, cell: (r) => Math.round(r.total).toLocaleString("en-US") + " / 1,000" },
      ] });
    } else {
      renderBoard(el, { title: "TOP HANDS \u00b7 HIGHEST SCORE WINS", rows, columns: [
        { head: "STAGES", cell: (r) => String(r.stages) },
        { head: "SCORE", key: true, cell: (r) => (r.total !== undefined ? Math.round(r.total).toLocaleString("en-US") + " pts" : "$" + Math.round(r.cost).toLocaleString("en-US")) },
      ] });
    }
  };
  d.querySelectorAll<HTMLButtonElement>(".ttab").forEach((b) => b.onclick = () => { d.querySelectorAll(".ttab").forEach((x) => x.classList.toggle("on", x === b)); void show(b.dataset.g as BoardId); });
  void show("drill");
});
/** feedback from the hub goes to the Drilling table, marked as coming from the hub */
document.getElementById("fbBtn")!.addEventListener("click", () => openFeedback({ endpoint: "/api/drill/feedback", version: "rcmh2-hub", backupKey: "rcmh2.feedback" }));

/** the combined score: the finished Drilling well plus the finished Completions shift, posted together under the shared character's name. It uses both runs up. */
function postBoth() {
  const pair = readyPair(); if (!pair) return;
  const d = overlay(`<div class="ttitle">COMBINED SCORE</div><div class="thint">Your well: $${Math.round(pair.drill.cost / 1000).toLocaleString("en-US")}k, grade ${esc(pair.drill.grade)}. Your shift: ${pair.frac.total.toLocaleString("en-US")} pts. Each is ranked against its own game's board, and the two ranks make your score out of 1,000. Posting uses up both runs: the next combined score needs a new well and a new shift.</div><input id="bn" maxlength="14" placeholder="Your name" autocomplete="off" value="${esc(profile.read().name)}"/><div class="thint" id="bs"></div><div class="trow2"><button class="tbtn2" id="bgo">POST</button><button class="tbtn2 alt" id="bx">CLOSE</button></div>`);
  d.querySelector<HTMLElement>("#bx")!.onclick = () => d.remove();
  const name = d.querySelector<HTMLInputElement>("#bn")!, st = d.querySelector<HTMLElement>("#bs")!, go = d.querySelector<HTMLButtonElement>("#bgo")!; name.focus();
  go.onclick = async () => {
    const n = name.value.trim(); if (!n) { st.textContent = "Type a name first."; name.focus(); return; }
    go.disabled = true; st.textContent = "Posting...";
    try {
      const r = await fetch("/api/both/scores", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: n, drillCost: pair.drill.cost, fracTotal: pair.frac.total, grade: pair.drill.grade }) });
      if (!r.ok) throw new Error("rejected");
      profile.write({ name: n }); spendCampaign(); d.remove(); refresh();
      document.getElementById("scoresBtn")!.click(); (document.querySelector('.ttab[data-g="both"]') as HTMLElement | null)?.click();
    } catch { go.disabled = false; st.textContent = "The online board is not reachable right now. Your two runs are kept; try again later."; }
  };
}
