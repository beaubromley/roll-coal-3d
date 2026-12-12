/** The pop-up before a station job: a short animation of what is about to happen, with the steps under it.
 *  It shows by itself the first time you take a job, and from the HOW TO button after that. */
import { LANES } from "./wireline/sim.ts";
import { drawPump, drawTool, drawGuy } from "./pumps/art.ts";
import { TOOLS } from "./pumps/sim.ts";

export type JobId = "wireline" | "manifold" | "pumps";
type C = CanvasRenderingContext2D;
/** one step of the animation: `u` runs 0 to 1 while the step is on screen */
interface Step { say: string; draw: (c: C, w: number, h: number, u: number, t: number) => void }
const F = "'Titan One', 'Bowlby One', 'Arial Black', sans-serif";
const LC = ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#ec4899"], KEY = ["W", "E", "D", "S", "A", "Q"];
const word = (c: C, s: string, x: number, y: number, size: number, color: string) => { c.font = `${size}px ${F}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = color; c.fillText(s, x, y); };
/** a pointing finger (a white arrow) whose tip is at (x, y); `press` 0..1 rings the tap */
function finger(c: C, x: number, y: number, press: number) {
  if (press > 0 && press < 1) { c.strokeStyle = `rgba(255,226,120,${(1 - press).toFixed(2)})`; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 6 + press * 26, 0, 7); c.stroke(); }
  c.fillStyle = "#fff"; c.strokeStyle = "#0b0f1c"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6, y + 24); c.lineTo(x + 11, y + 16); c.lineTo(x + 22, y + 14); c.closePath(); c.fill(); c.stroke();
}
const lerp = (a: number, b: number, k: number) => a + (b - a) * Math.max(0, Math.min(1, k));

// ---- wireline: dots come up the hole to the ring
function ring(c: C, w: number, h: number, dots: { lane: number; k: number }[], lit: number, burst: number) {
  const cx = w / 2, cy = h / 2, R = Math.min(w * 0.36, h * 0.4), ang = (i: number) => ((-90 + 60 * i) * Math.PI) / 180;
  for (let k = 4; k >= 1; k--) { c.strokeStyle = "rgba(170,190,215,.18)"; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, (R * k) / 5, 0, 7); c.stroke(); }
  c.strokeStyle = "#aab4c0"; c.lineWidth = 8; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
  for (let i = 0; i < LANES; i++) {
    const x = cx + Math.cos(ang(i)) * R, y = cy + Math.sin(ang(i)) * R, r = R * 0.16 * (lit === i ? 1.35 : 1);
    c.fillStyle = LC[i]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.lineWidth = lit === i ? 4 : 2; c.strokeStyle = lit === i ? "#fff" : "#0b0f1c"; c.stroke(); word(c, KEY[i], x, y + 1, r * 1.05, "#fff");
  }
  for (const d of dots) { if (d.k <= 0 || d.k > 1) continue; const s = 0.15 + 0.85 * d.k * d.k, x = cx + Math.cos(ang(d.lane)) * R * s, y = cy + Math.sin(ang(d.lane)) * R * s; c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y, R * 0.1 * s + 3, 0, 7); c.fill(); c.fillStyle = LC[d.lane]; c.beginPath(); c.arc(x, y, R * 0.075 * s + 2, 0, 7); c.fill(); }
  if (burst > 0 && burst < 1 && lit >= 0) { const x = cx + Math.cos(ang(lit)) * R, y = cy + Math.sin(ang(lit)) * R; c.strokeStyle = `rgba(255,210,74,${(1 - burst).toFixed(2)})`; c.lineWidth = 6; c.beginPath(); c.arc(x, y, R * 0.2 + burst * R * 0.4, 0, 7); c.stroke(); word(c, "PERFECT", cx, cy, R * 0.22, "#ffe36a"); }
}
const WIRELINE: Step[] = [
  { say: "Perf points come up the hole toward the ring.", draw: (c, w, h, u) => ring(c, w, h, [{ lane: 1, k: u * 1.3 }, { lane: 4, k: u * 1.3 - 0.35 }], -1, 0) },
  { say: "When one reaches the ring, hit that key (Q W E, A S D) or tap the lane.", draw: (c, w, h, u) => { const hit = u >= 0.55; ring(c, w, h, hit ? [] : [{ lane: 1, k: u / 0.55 }], hit ? 1 : -1, hit ? (u - 0.55) / 0.4 : 0); } },
  { say: "Two at once? Hit both. Misses and early shots cost approval.", draw: (c, w, h, u) => { const hit = u >= 0.55; ring(c, w, h, hit ? [] : [{ lane: 5, k: u / 0.55 }, { lane: 0, k: u / 0.55 }], hit ? 0 : -1, hit ? (u - 0.55) / 0.4 : 0); } },
];

// ---- manifold: remember which levers were open
function skid(c: C, w: number, h: number, open: number[], wrong: number, order: number[] = []) {
  const pw = Math.min(w * 0.7, 250), ph = Math.min(h - 12, 170), x0 = (w - pw) / 2, y0 = (h - ph) / 2, names = ["SWAB", "CROWN", "IN PD", "OUT PD", "UP ZIP", "LOW ZIP"];
  c.fillStyle = "#2f3744"; c.fillRect(x0, y0, pw, ph); c.lineWidth = 4; c.strokeStyle = "#ef4444"; c.strokeRect(x0, y0, pw, ph);
  const lw = (pw - 18) / 2, lh = (ph - 18) / 3, at = (i: number) => ({ x: x0 + 6 + (i % 2) * (lw + 6), y: y0 + 4.5 + Math.floor(i / 2) * (lh + 4.5) });
  names.forEach((n, i) => {
    const b = at(i), up = open.includes(i), bad = wrong === i;
    c.fillStyle = bad ? "#a81c1c" : up ? "#16803a" : "#222a36"; c.fillRect(b.x, b.y, lw, lh);
    const cx = b.x + 18, mid = b.y + lh / 2; c.strokeStyle = "#cfd6df"; c.lineWidth = 5; c.beginPath(); c.moveTo(cx, mid); c.lineTo(cx, up ? b.y + 9 : b.y + lh - 9); c.stroke(); c.fillStyle = up ? "#7dff9a" : "#e9eef3"; c.beginPath(); c.arc(cx, up ? b.y + 9 : b.y + lh - 9, 6, 0, 7); c.fill();
    word(c, n, b.x + lw / 2 + 12, mid, Math.min(13, lw / 6), "#fff");
    if (order.includes(i)) { c.fillStyle = "#ffd24a"; c.beginPath(); c.arc(b.x + lw - 14, b.y + 13, 11, 0, 7); c.fill(); word(c, String(order.indexOf(i) + 1), b.x + lw - 14, b.y + 14, 14, "#14100c"); }
  });
  return (i: number) => { const b = at(i); return { x: b.x + lw * 0.6, y: b.y + lh * 0.6 }; };
}
const MANIFOLD: Step[] = [
  { say: "Study which levers are open. Hit GOT IT when you have it.", draw: (c, w, h, u, t) => { skid(c, w, h, u > 0.15 ? [1, 4] : [], -1); if (u > 0.3 && Math.floor(t * 3) % 2) word(c, "REMEMBER", w / 2, 10, 14, "#7fe3ff"); } },
  { say: "The board closes.", draw: (c, w, h, u) => { skid(c, w, h, u < 0.35 ? [1, 4] : [], -1); } },
  { say: "Open the same ones again.", draw: (c, w, h, u) => {
    const open = [...(u > 0.4 ? [1] : []), ...(u > 0.75 ? [4] : [])], at = skid(c, w, h, open, -1), a = at(1), b = at(4);
    const x = u < 0.4 ? lerp(w * 0.85, a.x, u / 0.35) : lerp(a.x, b.x, (u - 0.45) / 0.25), y = u < 0.4 ? lerp(h * 0.95, a.y, u / 0.35) : lerp(a.y, b.y, (u - 0.45) / 0.25);
    finger(c, x, y, u > 0.4 && u < 0.55 ? (u - 0.4) / 0.15 : u > 0.75 ? (u - 0.75) / 0.2 : 0);
  } },
  { say: "Every fourth stage is CALL ORDER: they light one at a time. Remember the order.", draw: (c, w, h, u) => {
    const seq = [4, 1, 2], k = Math.floor((u - 0.08) / 0.3), lit = u > 0.08 && k < 3 && (u - 0.08) % 0.3 < 0.22 ? [seq[k]] : [];
    skid(c, w, h, lit, -1, lit.length ? seq.slice(0, k + 1).filter((x) => lit.includes(x)) : []); if (lit.length) word(c, "CALL " + (k + 1), w / 2, 12, 16, "#7fe3ff");
  } },
  { say: "Then throw them in that same order: first, second, third.", draw: (c, w, h, u) => {
    const seq = [4, 1, 2], done = u > 0.75 ? 3 : u > 0.5 ? 2 : u > 0.25 ? 1 : 0, at = skid(c, w, h, seq.slice(0, done), -1, seq.slice(0, done));
    const to = at(seq[Math.min(2, done)]), from = done ? at(seq[done - 1]) : { x: w * 0.88, y: h * 0.95 }, part = (u % 0.25) / 0.18;
    if (done < 3) finger(c, lerp(from.x, to.x, part), lerp(from.y, to.y, part), 0); else finger(c, at(2).x, at(2).y, (u - 0.75) / 0.2);
  } },
  { say: "Listen to the radio: CHANGE OF PLANS means one lever is different.", draw: (c, w, h, _u, t) => { skid(c, w, h, [], -1); const flash = Math.floor(t * 4) % 2; c.fillStyle = "#ffd24a"; c.fillRect(w / 2 - 120, h / 2 - 28, 240, 56); c.lineWidth = 5; c.strokeStyle = flash ? "#e01b1b" : "#14100c"; c.strokeRect(w / 2 - 120, h / 2 - 28, 240, 56); word(c, "CHANGE OF PLANS", w / 2, h / 2 - 10, 15, "#b31212"); word(c, "OPEN RED SWAB TOO", w / 2, h / 2 + 12, 13, "#14100c"); } },
];

// ---- pumps: the label, the tool, the pump, the mechanic
function unit(c: C, w: number, h: number, problem: "heat" | null, t: number) {
  const pw = Math.min(w * 0.7, 260), ph = pw * 0.53, x = (w - pw) / 2, y = 8;
  drawPump(c, x, y, pw, ph, problem, false, t);
  return { x, y, pw, ph };
}
function tools(c: C, w: number, h: number, on: number) {
  const s = Math.min(46, (w - 20) / 6 - 6), x0 = (w - 6 * (s + 6) + 6) / 2, y = h - s - 18;
  TOOLS.forEach((name, i) => { const x = x0 + i * (s + 6); c.fillStyle = on === i ? "#38bdf8" : "#222a36"; c.fillRect(x, y, s, s); c.lineWidth = on === i ? 4 : 2; c.strokeStyle = on === i ? "#fff" : "#46536a"; c.strokeRect(x, y, s, s); drawTool(c, i, x + s / 2, y + s / 2, s * 0.8, "#fff"); word(c, name, x + s / 2, y + s + 10, 9, "#cfd6df"); });
  return { x: x0 + 2 * (s + 6) + s * 0.6, y: y + s * 0.6 };
}
const label = (c: C, w: number, y: number, words: string, fill: string) => { c.fillStyle = fill; c.fillRect(w / 2 - 80, y, 160, 22); word(c, words, w / 2, y + 12, 13, "#14100c"); };
const PUMPS: Step[] = [
  { say: "A pump has a problem. The label says what.", draw: (c, w, h, u, t) => { const b = unit(c, w, h, u > 0.25 ? "heat" : null, t); if (u > 0.25) label(c, w, b.y + b.ph + 4, "RUNNING HOT", "#fbbf24"); tools(c, w, h, -1); } },
  { say: "Pick the matching tool (keys 1 to 6). Here: the fan.", draw: (c, w, h, u, t) => { const b = unit(c, w, h, "heat", t); label(c, w, b.y + b.ph + 4, "RUNNING HOT", "#fbbf24"); const at = tools(c, w, h, u > 0.55 ? 2 : -1); finger(c, lerp(w * 0.9, at.x, u / 0.5), lerp(h * 0.5, at.y, u / 0.5), (u - 0.55) / 0.3); } },
  { say: "Then tap the pump. A mechanic goes to work.", draw: (c, w, h, u, t) => { const b = unit(c, w, h, u < 0.85 ? "heat" : null, t); tools(c, w, h, 2); if (u < 0.3) finger(c, lerp(w * 0.9, b.x + b.pw * 0.5, u / 0.22), lerp(h * 0.9, b.y + b.ph * 0.6, u / 0.22), (u - 0.22) / 0.2); else { drawGuy(c, b.x, b.y, b.pw, b.ph, "#c68b63", "#e8b923", t, u >= 0.85); c.fillStyle = "#0b0f1c"; c.fillRect(b.x, b.y + b.ph + 6, b.pw, 9); c.fillStyle = "#7fe3ff"; c.fillRect(b.x, b.y + b.ph + 6, b.pw * Math.min(1, (u - 0.3) / 0.55), 9); } } },
  { say: "You start with one mechanic. A second and third join, and it gets much faster.", draw: (c, w, h, u, t) => { const n = 1 + Math.min(2, Math.floor(u * 3)), pw = w / 3 - 12; for (let i = 0; i < 3; i++) { const x = 6 + i * (w / 3); drawPump(c, x, h * 0.28, pw, pw * 0.53, i < n ? "heat" : null, false, t + i); if (i < n) drawGuy(c, x, h * 0.28, pw, pw * 0.53, "#e0b48f", ["#f4f4f4", "#e8b923", "#2457b8"][i], t + i, false); } word(c, n === 1 ? "1 MECHANIC" : n + " MECHANICS", w / 2, h - 22, 18, "#ffd24a"); } },
];

const JOBS: Record<JobId, { title: string; steps: Step[] }> = { wireline: { title: "WIRELINE: SHOOT THE PERFS", steps: WIRELINE }, manifold: { title: "MANIFOLD: LINE UP THE VALVES", steps: MANIFOLD }, pumps: { title: "PUMP ROW: KEEP THEM RUNNING", steps: PUMPS } };
const SECS = 3.6;
const seenKey = (id: JobId) => "pp.howto." + id;
export const howToSeen = (id: JobId) => { try { return localStorage.getItem(seenKey(id)) === "1"; } catch { return false; } };

/** Show the pop-up for a job over everything. `done` runs when it is closed. */
export function showHowTo(id: JobId, done: () => void) {
  const job = JOBS[id], wrap = document.createElement("div");
  wrap.id = "howto";
  wrap.style.cssText = "position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;background:rgba(4,6,12,.86);padding:10px;touch-action:none";
  wrap.innerHTML = `<div style="width:min(96vw,780px);max-height:97vh;overflow:auto;background:#141b26;border:4px solid #ffd24a;border-radius:12px;padding:14px;text-align:center;font-family:${F.replace(/'/g, "&#39;")};color:#fff">
    <div style="font-size:clamp(19px,3.4vw,30px);color:#ffd24a;margin-bottom:12px">${job.title}</div>
    <canvas style="display:block;width:100%;height:min(440px,46vh);background:#0b0f18;border-radius:8px"></canvas>
    <ol style="list-style:none;margin:10px 0;padding:0;text-align:left;font-size:clamp(13px,2.1vw,18px);line-height:1.35">${job.steps.map((s, i) => `<li data-i="${i}" style="padding:5px 10px;border-radius:6px;cursor:pointer">${i + 1}. ${s.say}</li>`).join("")}</ol>
    <button type="button" style="font-family:inherit;font-size:clamp(16px,2.6vw,23px);padding:12px 48px;background:linear-gradient(#a9dc6a,#6fae3a);color:#0b1a05;border:3px solid #0b1a05;border-radius:8px;cursor:pointer">GOT IT</button></div>`;
  document.body.appendChild(wrap);
  const cv = wrap.querySelector("canvas")!, c = cv.getContext("2d")!, items = [...wrap.querySelectorAll<HTMLElement>("li")];
  let t0 = performance.now(), first = 0, alive = true;
  const frame = (now: number) => {
    if (!alive) return;
    const t = Math.max(0, now - t0) / 1000, i = (first + Math.floor(t / SECS)) % job.steps.length, u = (t % SECS) / SECS;
    const D = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * D)) { cv.width = Math.round(w * D); cv.height = Math.round(h * D); }
    const k = Math.min(w / 400, h / 240);
    c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, w, h); c.translate((w - 400 * k) / 2, (h - 240 * k) / 2); c.scale(k, k); job.steps[i].draw(c, 400, 240, u, t);
    items.forEach((el, k) => { el.style.background = k === i ? "#2a3650" : "transparent"; el.style.color = k === i ? "#fff" : "#8b98ab"; });
    requestAnimationFrame(frame);
  };
  const close = () => { if (!alive) return; alive = false; removeEventListener("keydown", key, true); wrap.remove(); try { localStorage.setItem(seenKey(id), "1"); } catch { /* private mode */ } done(); };
  // the job underneath must not hear the keys while this is up
  const key = (e: KeyboardEvent) => { e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat && (e.code === "Enter" || e.code === "Space" || e.code === "Escape")) close(); };
  addEventListener("keydown", key, true);
  items.forEach((el, k) => el.addEventListener("click", () => { first = k; t0 = performance.now(); }));
  wrap.querySelector("button")!.addEventListener("click", close);
  for (const ev of ["pointerdown", "mousedown"]) wrap.addEventListener(ev, (e) => e.stopPropagation());
  requestAnimationFrame(frame);
}
