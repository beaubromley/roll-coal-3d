/** The data van's monitors (and the company man's trailer's), drawn like the screens in the drilling game's cabin: dark, gridded, big numbers.
 *  Two treatment charts (one per side), the zipper manifold's valve line-up, and HoleTruth's job page. Pure canvas drawing. */
import { drawBelt } from "../hours.ts";

export const VAN_W = 640, VAN_H = 360;
export const VAN_TITLES = ["SIDE A TREATMENT", "SIDE B TREATMENT", "ZIPPER MANIFOLD", "HOLETRUTH JOB", "PUMPING HOURS PER DAY"];

export interface VanSide { name: string; well: string; color: string; psi: number; rate: number; sand: number; history: { t: number; p: number; q: number; s: number }[] }
export interface VanData {
  sides: VanSide[] | null;
  /** wells being pumped right now (or lined up to be) */
  fracing: string[];
  pumping: boolean;
  /** this shift's stage, and how many a shift has */
  shiftStage: number; shiftStages: number;
  /** trouble money from each stage pair you have pumped */
  troubles: number[];
  /** what the pumping hours computer is claiming right now */
  claim: { hours: number; method: string };
  board: { name: string; hours: number; you: boolean }[];
}

// ---------------- the job ----------------
export const WELLS = ["1H", "2H", "3H", "4H"];
export const STAGE_FT = 200, WELL_STAGES = 50, PAD_STAGES = WELLS.length * WELL_STAGES;
/** stages already pumped when Floyd walked on location, and what they took */
export const STAGE_DAYS = 1 / 17;
const BEFORE = 62, STAGE_COST = 58_000, MOB_COST = 650_000;

export interface JobPoint { stages: number; feet: number; days: number; cost: number }
/** the pad's history: one point per stage. The first 62 are the crew's before you; the rest are yours. */
export function jobHistory(troubles: number[]): JobPoint[] {
  const out: JobPoint[] = [{ stages: 0, feet: 0, days: 0, cost: MOB_COST }];
  const add = (days: number, cost: number) => { const p = out[out.length - 1]; out.push({ stages: p.stages + 1, feet: p.feet + STAGE_FT, days: p.days + days, cost: p.cost + cost }); };
  for (let i = 0; i < BEFORE; i++) add(STAGE_DAYS * (1 + 0.5 * Math.max(0, Math.sin(i * 0.7)) + (i === 31 ? 8 : 0)), STAGE_COST * (1 + 0.18 * Math.sin(i * 1.3)) + (i === 31 ? 240_000 : 0));   // stage 32 was a bad night
  for (const t of troubles) for (let i = 0; i < 2; i++) add(STAGE_DAYS + t / 2 / 1_400_000, STAGE_COST + t / 2);   // a pair of stages at a time, one per side
  return out;
}
export const planAt = (stages: number) => ({ days: stages * STAGE_DAYS, cost: MOB_COST + stages * STAGE_COST });

// ---------------- drawing ----------------
const BG = "#0b0e12", HEAD = "#14181e", LINE = "#252c35", GRID = "#1a2028", TX = "#e6ebf0", DIM = "#8d98a5", RD = "#ff6a7a", CY = "#2fd0d0", GR = "#3ddc84", AM = "#e8d34a";
type C = CanvasRenderingContext2D;
const money = (n: number) => (n >= 1e6 ? "$" + (n / 1e6).toFixed(2) + "M" : "$" + Math.round(n / 1000) + "k");
const num = (n: number) => Math.round(n).toLocaleString("en-US");
function text(c: C, s: string, x: number, y: number, size: number, col: string, align: CanvasTextAlign = "left", bold = true) {
  c.font = `${bold ? "bold " : ""}${size}px monospace`; c.fillStyle = col; c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, x, y);
}
function frame(c: C, title: string, right: string) {
  c.fillStyle = BG; c.fillRect(0, 0, VAN_W, VAN_H);
  c.fillStyle = HEAD; c.fillRect(0, 0, VAN_W, 30); c.fillStyle = "#2a313a"; c.fillRect(0, 30, VAN_W, 1);
  text(c, title, 10, 15, 15, TX); text(c, right, VAN_W - 62, 15, 12, DIM, "right", false);
  c.fillStyle = Math.floor(performance.now() / 650) % 2 ? GR : "#1b5a38"; c.beginPath(); c.arc(VAN_W - 46, 15, 3.5, 0, 6.3); c.fill();
  text(c, "LIVE", VAN_W - 8, 15, 11, GR, "right");
}
function box(c: C, x: number, y: number, w: number, h: number) { c.fillStyle = "#0e1217"; c.fillRect(x, y, w, h); c.strokeStyle = LINE; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }

/** a treatment chart: three tracks side by side in time, with the live number under each */
function chart(c: C, d: VanData, i: number) {
  const s = d.sides?.[i];
  frame(c, `SIDE ${i ? "B" : "A"}${s ? " · " + s.well : ""}`, s ? `STAGE ${d.shiftStage} OF ${d.shiftStages}` : "IDLE");
  if (s) { c.fillStyle = s.color; c.fillRect(0, 30, VAN_W, 4); }
  const tracks: [string, string, string, (r: VanSide["history"][number]) => number, number, number, number][] = [
    ["PRESSURE", "psi", RD, (r) => r.p, 14000, s?.psi ?? 0, 0],
    ["SLURRY RATE", "bpm", CY, (r) => r.q, 140, s?.rate ?? 0, 0],
    ["PROPPANT", "ppa", GR, (r) => r.s, 5, s?.sand ?? 0, 2],
  ];
  const h = s?.history ?? [], t0 = h.length ? h[0].t : 0, span = Math.max(20, h.length ? h[h.length - 1].t - t0 : 0);
  tracks.forEach(([name, unit, col, get, max, now, digits], k) => {
    const y = 40 + k * 106, x = 8, w = 476, ph = 100;
    box(c, x, y, w, ph);
    c.strokeStyle = GRID; c.lineWidth = 1;
    for (let g = 1; g < 4; g++) { c.beginPath(); c.moveTo(x, y + (g * ph) / 4 + 0.5); c.lineTo(x + w, y + (g * ph) / 4 + 0.5); c.stroke(); }
    for (let g = 1; g < 8; g++) { c.beginPath(); c.moveTo(x + (g * w) / 8 + 0.5, y); c.lineTo(x + (g * w) / 8 + 0.5, y + ph); c.stroke(); }
    if (h.length > 1) { c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); h.forEach((r, n) => { const px = x + 3 + ((r.t - t0) / span) * (w - 6), py = y + ph - 3 - Math.min(1, get(r) / max) * (ph - 6); if (n) c.lineTo(px, py); else c.moveTo(px, py); }); c.stroke(); }
    text(c, num(max), x + 5, y + 10, 10, DIM, "left", false);
    c.fillStyle = "#12171d"; c.fillRect(492, y, 140, ph); c.fillStyle = col; c.fillRect(492, y, 3, ph);
    text(c, name, 566, y + 18, 12, col, "center"); text(c, digits ? now.toFixed(digits) : num(now), 566, y + 54, 34, col, "center"); text(c, unit, 566, y + 84, 12, DIM, "center", false);
  });
}

/** the valve line-up: one frac valve and one wireline (pump-down) valve per well */
function valves(c: C, d: VanData) {
  frame(c, "ZIPPER MANIFOLD", d.pumping ? "SIMULFRAC · PUMPING" : "SIMULFRAC · STANDING BY");
  const valve = (x: number, y: number, open: boolean, flat: boolean) => {
    c.fillStyle = open ? GR : "#a8323c"; c.strokeStyle = TX; c.lineWidth = 1.5; c.beginPath();
    if (flat) { c.moveTo(x - 13, y - 9); c.lineTo(x + 13, y + 9); c.lineTo(x + 13, y - 9); c.lineTo(x - 13, y + 9); }
    else { c.moveTo(x - 9, y - 13); c.lineTo(x + 9, y + 13); c.lineTo(x - 9, y + 13); c.lineTo(x + 9, y - 13); }
    c.closePath(); c.fill(); c.stroke();
  };
  const pipe = (pts: [number, number][], on: boolean, col: string) => { c.strokeStyle = on ? col : "#39424e"; c.lineWidth = on ? 7 : 5; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
  const flow = d.pumping, fracAny = d.fracing.length > 0;
  // frac iron across the top, pump-down iron across the bottom
  pipe([[60, 74], [590, 74]], flow, CY); text(c, "FROM FRAC PUMPS", 14, 52, 12, CY);
  pipe([[60, 292], [590, 292]], fracAny, AM); text(c, "FROM PUMP-DOWN / WIRELINE", 14, 316, 12, AM);
  WELLS.forEach((id, i) => {
    const x = 105 + i * 143, frac = d.fracing.includes(id), wl = fracAny && !frac;
    pipe([[x, 74], [x, 150]], frac && flow, CY); pipe([[x, 216], [x, 292]], wl, AM);
    valve(x, 112, frac, false); valve(x, 254, wl, false);
    text(c, "FRAC", x + 18, 104, 10, DIM, "left", false); text(c, frac ? "OPEN" : "SHUT", x + 18, 118, 11, frac ? GR : RD);
    text(c, "WL", x + 18, 246, 10, DIM, "left", false); text(c, wl ? "OPEN" : "SHUT", x + 18, 260, 11, wl ? GR : RD);
    box(c, x - 48, 150, 96, 66); c.fillStyle = frac ? CY : wl ? AM : "#4a525b"; c.fillRect(x - 48, 150, 96, 5);
    text(c, id, x, 174, 22, TX, "center"); text(c, frac ? (flow ? "FRACING" : "LINED UP") : wl ? "WIRELINE" : "SHUT IN", x, 200, 12, frac ? CY : wl ? AM : DIM, "center");
  });
  text(c, "GREEN OPEN · RED SHUT", VAN_W - 12, 344, 11, DIM, "right", false);
}

/** HoleTruth: where the job stands, and how it is tracking against plan */
function job(c: C, d: VanData) {
  const h = jobHistory(d.troubles), now = h[h.length - 1], total = PAD_STAGES * STAGE_FT, plan = planAt(now.stages);
  frame(c, "HOLETRUTH · JOB", "4-WELL PAD");
  const tile = (i: number, label: string, big: string, small: string, col: string) => { const x = 8 + i * 157; box(c, x, 38, 153, 62); text(c, label, x + 8, 50, 10, DIM, "left", false); text(c, big, x + 8, 71, 20, col); text(c, small, x + 8, 90, 10, DIM, "left", false); };
  tile(0, "PAD STAGE", `${now.stages}/${PAD_STAGES}`, `shift stage ${d.shiftStage} of ${d.shiftStages}`, TX);
  tile(1, "LATERAL COMPLETED", num(now.feet) + " ft", `of ${num(total)} ft`, CY);
  tile(2, "COST TO DATE", money(now.cost), `${money(Math.abs(now.cost - plan.cost))} ${now.cost > plan.cost ? "over" : "under"} plan`, now.cost > plan.cost ? RD : GR);
  tile(3, "DAYS ON LOCATION", now.days.toFixed(1), `${Math.abs(now.days - plan.days).toFixed(1)} ${now.days > plan.days ? "behind" : "ahead of"} plan`, now.days > plan.days ? AM : GR);
  // completed lateral bar
  box(c, 8, 106, 624, 14); c.fillStyle = CY; c.fillRect(10, 108, (620 * now.feet) / total, 10); text(c, Math.round((100 * now.feet) / total) + "%", 626, 113, 10, TX, "right");
  // days and cost against footage: footage grows downward, as on a drilling days-vs-depth plot
  const curve = (x: number, title: string, get: (p: JobPoint) => number, planned: (s: number) => number, fmt: (v: number) => string, col: string) => {
    const y = 128, w = 308, ph = 224, px = x + 40, py = y + 24, pw = w - 50, hh = ph - 42;
    box(c, x, y, w, ph); text(c, title, x + 8, y + 12, 12, TX);
    const max = Math.max(planned(PAD_STAGES), (get(now) / now.stages) * PAD_STAGES);
    const X = (v: number) => px + (v / max) * pw, Y = (ft: number) => py + (ft / total) * hh;
    c.strokeStyle = GRID; c.lineWidth = 1;
    for (let k = 0; k <= 4; k++) { c.beginPath(); c.moveTo(px, py + (k * hh) / 4 + 0.5); c.lineTo(px + pw, py + (k * hh) / 4 + 0.5); c.stroke(); text(c, `${(total * k) / 4 / 1000}k`, px - 4, py + (k * hh) / 4, 9, DIM, "right", false); c.beginPath(); c.moveTo(px + (k * pw) / 4 + 0.5, py); c.lineTo(px + (k * pw) / 4 + 0.5, py + hh); c.stroke(); }
    text(c, fmt(0), px, py + hh + 10, 9, DIM, "left", false); text(c, fmt(max), px + pw, py + hh + 10, 9, DIM, "right", false);
    c.strokeStyle = DIM; c.lineWidth = 1.5; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(X(planned(0)), Y(0)); c.lineTo(X(planned(PAD_STAGES)), Y(total)); c.stroke(); c.setLineDash([]);
    c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); h.forEach((p, n) => (n ? c.lineTo(X(get(p)), Y(p.feet)) : c.moveTo(X(get(p)), Y(p.feet)))); c.stroke();
    c.fillStyle = col; c.beginPath(); c.arc(X(get(now)), Y(now.feet), 4, 0, 6.3); c.fill();
    text(c, "actual", x + w - 116, y + 12, 10, col); text(c, "plan - -", x + w - 8, y + 12, 10, DIM, "right", false);
  };
  curve(8, "DAYS vs FOOTAGE", (p) => p.days, (s) => planAt(s).days, (v) => v.toFixed(0) + " d", AM);
  curve(324, "COST vs FOOTAGE", (p) => p.cost, (s) => planAt(s).cost, money, GR);
}

/** the pumping hours monitor: your latest number, and who has the belt */
export function drawHours(c: C, d: VanData) {
  frame(c, "PUMPING HOURS PER DAY", "THE BELT STANDINGS");
  box(c, 8, 38, 300, 314);
  text(c, d.claim.hours.toFixed(1), 158, 104, 74, d.claim.hours >= 24 ? AM : TX, "center"); text(c, "HOURS TODAY", 158, 154, 14, DIM, "center", false);
  const words = d.claim.method.split(" "), lines: string[] = [""];
  for (const w of words) { const last = lines.length - 1; if ((lines[last] + " " + w).length > 30) lines.push(w); else lines[last] = (lines[last] + " " + w).trim(); }
  lines.forEach((l, i) => text(c, l, 158, 200 + i * 22, 14, CY, "center"));
  drawBelt(c, 158, 308, 190); text(c, "FLEET 7: 24.3 H, DAYLIGHT SAVINGS DAY", 158, 345, 10, DIM, "center", false);
  d.board.forEach((r, i) => { const y = 38 + i * 63; box(c, 316, y, 316, 58); if (r.you) { c.fillStyle = CY; c.fillRect(316, y, 4, 58); } text(c, String(i + 1), 336, y + 29, 20, i ? DIM : AM, "center"); text(c, r.name, 358, y + 20, 14, r.you ? CY : TX); text(c, i ? "chasing" : "HAS THE BELT", 358, y + 41, 11, i ? DIM : AM); text(c, r.hours.toFixed(1), 620, y + 29, 24, r.hours > 24 ? AM : TX, "right"); });
}

export function drawVan(i: number, c: C, d: VanData) { if (i < 2) chart(c, d, i); else if (i === 2) valves(c, d); else if (i === 4) drawHours(c, d); else job(c, d); }

/** the same four screens, big enough to read: a 2 by 2 wall, click one to fill the window */
export function openVanWall(data: () => VanData, done: () => void) {
  const wrap = document.createElement("div"); wrap.id = "vanwall";
  wrap.innerHTML = `<div class="grid">${VAN_TITLES.map((t) => `<canvas width="${VAN_W * 2}" height="${VAN_H * 2}" aria-label="${t}"></canvas>`).join("")}</div><button type="button">CLOSE SCREENS</button>`;
  document.body.appendChild(wrap);
  const grid = wrap.querySelector<HTMLElement>(".grid")!, all = [...wrap.querySelectorAll("canvas")];
  const paint = () => all.forEach((cv, i) => { const c = cv.getContext("2d")!; c.setTransform(2, 0, 0, 2, 0, 0); drawVan(i, c, data()); });
  all.forEach((cv) => (cv.onclick = () => { const on = !cv.classList.contains("big"); all.forEach((o) => o.classList.remove("big")); cv.classList.toggle("big", on); grid.classList.toggle("one", on); }));
  const timer = setInterval(paint, 300); paint();
  const close = () => { clearInterval(timer); removeEventListener("keydown", key, true); wrap.remove(); done(); };
  const key = (e: KeyboardEvent) => { if (e.code === "Escape" || e.code === "KeyE") { e.preventDefault(); e.stopPropagation(); close(); } };
  addEventListener("keydown", key, true);
  wrap.querySelector("button")!.onclick = close;
}
