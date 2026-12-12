import { esc } from "@rcmh2/ui/overlay";
import { derrickScene, fracTruckScene, drawScene, cometSky } from "@rcmh2/ui/pixelart";
import { saves } from "@rcmh2/ui/saves";
import { readyPair } from "@rcmh2/ui/campaign";
import { openBoards, postCombined } from "@rcmh2/ui/boards";
import { profile, gearItem, GAME_NAME } from "@rcmh2/ui/gear";
import { hatIcon, beltIcon, floatIcon } from "@rcmh2/ui/haticons";
import { openFeedback } from "@rcmh2/ui/feedback";

/** The hub: two cards, Drilling and Completions. Keys 1 and 2 (or the arrows and Enter) pick one. */
/** One span per letter so each can flicker on its own, like the Drilling title screen. */
for (const id of ["l1", "l2"]) {
  const el = document.getElementById(id)!, text = el.textContent ?? "";
  el.textContent = "";
  [...text].forEach((ch) => { const sp = document.createElement("span"); sp.className = "lt"; sp.textContent = ch === " " ? "\u00a0" : ch; el.appendChild(sp); });
}
type GameId = "drill" | "frac";
const LAST = "rcmh2.lastgame";
const idOf = (c: HTMLElement): GameId => (c.classList.contains("frac") ? "frac" : "drill");
const urlOf = (id: GameId) => (id === "drill" ? "/drill/" : "/frac/") + location.search;
const remember = (id: GameId) => { try { localStorage.setItem(LAST, id); } catch { /* private mode */ } };

/** A head start, and nothing more: ask the browser to fetch a game's files into its cache while you are on this page. Nothing runs and nothing
 *  waits on it. (The games used to be opened in hidden frames; two of them in one page ran out of memory and stuck on LOADING.) */
const warmed = new Set<GameId>();
const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
async function warm(id: GameId) {
  if (warmed.has(id) || nav.connection?.saveData) return; warmed.add(id);
  try {
    const html = await (await fetch(urlOf(id))).text();
    const files = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]);
    const base = "/" + id + "/models/";
    for (const href of [...files, base + "human_parts.glb", base + "trailer.glb", base + "pump.glb", base + "lighttower.glb", base + "chars/worker.glb"]) {
      const l = document.createElement("link"); l.rel = "prefetch"; l.href = href; document.head.appendChild(l);
    }
  } catch { /* no head start: the game loads when you open it */ }
}
let first: GameId = "drill"; try { if (localStorage.getItem(LAST) === "frac") first = "frac"; } catch { /* private mode */ }
{ const go = () => void warm(first); "requestIdleCallback" in window ? requestIdleCallback(go, { timeout: 3000 }) : setTimeout(go, 1500); }
function openGame(id: GameId) { remember(id); location.href = urlOf(id); }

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
  c.href = urlOf(id);
  c.addEventListener("click", () => remember(id));
  for (const ev of ["pointerenter", "focus"]) c.addEventListener(ev, () => void warm(id), { passive: true });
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
  if (!still) { const t0 = performance.now(); const tick = () => { if (!document.hidden) draw((performance.now() - t0) / 1000); setTimeout(tick, 110); }; tick(); }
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
  if (p.float) parts.push("Flamingo Float"); else if (p.belt) parts.push("Championship Belt");
  document.getElementById("badge")!.innerHTML = icon + (p.float ? floatIcon : p.belt ? beltIcon : "") + "<span>" + (p.name ? "<b>" + esc(p.name) + "</b> \u00b7 " : "") + esc(parts.join(" + ")) + "</span>";
}
refresh();
addEventListener("pageshow", refresh);

document.getElementById("scoresBtn")!.addEventListener("click", () => openBoards("drill"));
/** feedback from the hub goes to the Drilling table, marked as coming from the hub */
document.getElementById("fbBtn")!.addEventListener("click", () => openFeedback({ endpoint: "/api/drill/feedback", version: "rcmh2-hub", backupKey: "rcmh2.feedback" }));
