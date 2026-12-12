import { esc } from "@rcmh2/ui/overlay";
import { derrickScene, fracTruckScene, drawScene, cometSky } from "@rcmh2/ui/pixelart";
import { saves } from "@rcmh2/ui/saves";
import { readyPair } from "@rcmh2/ui/campaign";
import { openBoards, postCombined } from "@rcmh2/ui/boards";
import { profile, gearItem, GAME_NAME } from "@rcmh2/ui/gear";
import { hatIcon, beltIcon } from "@rcmh2/ui/haticons";
import { openFeedback } from "@rcmh2/ui/feedback";

/** The hub: two cards, Drilling and Completions. Keys 1 and 2 (or the arrows and Enter) pick one. */
/** One span per letter so each can flicker on its own, like the Drilling title screen. */
for (const id of ["l1", "l2"]) {
  const el = document.getElementById(id)!, text = el.textContent ?? "";
  el.textContent = "";
  [...text].forEach((ch) => { const sp = document.createElement("span"); sp.className = "lt"; sp.textContent = ch === " " ? "\u00a0" : ch; el.appendChild(sp); });
}
type GameId = "drill" | "frac";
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
  if (pair) { bb.textContent = "POST COMBINED SCORE"; bb.onclick = () => postCombined(refresh); }
  // the shared character
  const p = profile.read(), item = gearItem(p.head), parts: string[] = [];
  const icon = item?.hat ? hatIcon(item.hat, item.style) : "";
  if (item) parts.push(item.name);
  if (p.belt) parts.push("Championship Belt");
  document.getElementById("badge")!.innerHTML = icon + (p.belt ? beltIcon : "") + "<span>" + (p.name ? "<b>" + esc(p.name) + "</b> \u00b7 " : "") + esc(parts.join(" + ")) + "</span>";
}
refresh();
addEventListener("pageshow", refresh);

document.getElementById("scoresBtn")!.addEventListener("click", () => openBoards("drill"));
/** feedback from the hub goes to the Drilling table, marked as coming from the hub */
document.getElementById("fbBtn")!.addEventListener("click", () => openFeedback({ endpoint: "/api/drill/feedback", version: "rcmh2-hub", backupKey: "rcmh2.feedback" }));
