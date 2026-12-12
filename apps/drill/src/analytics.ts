/** HoleTruth: the (entirely made-up) drilling analytics platform on the company man's computer and phone.
 *  Everything is drawn on one 900 x 620 canvas so both places show the same thing, and everything in it comes from the game. */
import { WELL, poreAt, fracAt, ecdAt } from "./sim";
import { drawEdr, type ScreenData } from "./screens";

/** one sample of the well: [minutes, hole depth, bit depth, cost, what was going on, mud weight ppg (not in older saves)] */
export type Trend = [number, number, number, number, number, number?];
export const DRILLING = 0, TRIPPING = 1, TROUBLE = 2, CASING = 3, WAITING = 4;

export interface Analytics {
  trend: Trend[]; t: number; depth: number; bit: number; cost: number; mode: string; casing: string;
  mw: number; flow: number; rop: number; kicks: number; trips: number; connections: number; incidents: number;
}

export const AN_VIEWS = [["edr", "EDR"], ["dvd", "Days vs Depth"], ["cost", "Cost"], ["charts", "Charts"], ["wells", "Well Info"]] as const;
export type AnView = (typeof AN_VIEWS)[number][0];
export const nextView = (v: AnView): AnView => AN_VIEWS[(AN_VIEWS.findIndex((x) => x[0] === v) + 1) % AN_VIEWS.length][0];
export const tabsHtml = (v: AnView) => AN_VIEWS.map(([id, name]) => `<button class="antab${id === v ? " on" : ""}" data-v="${id}">${name}</button>`).join("");

const COST0 = 2_050_000, SPREAD = 80_000, CASING_COST = 625_000;
/** the plan: spud to TD in 4 days, then 0.6 of a day to run pipe */
const PLAN_TD = 4, PLAN_END = 4.6;
const planDepth: [number, number][] = [[0, WELL.startDepth], [PLAN_TD, WELL.td], [PLAN_END, WELL.td]];
const planCost: [number, number][] = [[COST0, WELL.startDepth], [COST0 + PLAN_TD * SPREAD, WELL.td], [COST0 + PLAN_END * SPREAD + CASING_COST, WELL.td]];

const BG = "#0f1226", CARD = "#181c38", LINE = "#2b3160", TX = "#eef0ff", DIM = "#8f95c4", VIOLET = "#9d7bff", AMBER = "#ffb54a", TEAL = "#3fe0c5", PINK = "#ff5fa8";
const n0 = (v: number) => Math.round(v).toLocaleString("en-US");
const money = (v: number) => "$" + (v / 1e6).toFixed(2) + "M";
type C2 = CanvasRenderingContext2D;

function text(c: C2, s: string, x: number, y: number, size = 14, col = TX, align: CanvasTextAlign = "left", bold = false) {
  c.font = (bold ? "700 " : "400 ") + size + "px system-ui, Segoe UI, sans-serif"; c.fillStyle = col; c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, x, y);
}
function card(c: C2, x: number, y: number, w: number, h: number, title = "") {
  c.fillStyle = CARD; c.beginPath(); c.roundRect(x, y, w, h, 10); c.fill(); c.strokeStyle = LINE; c.lineWidth = 1; c.stroke();
  if (title) text(c, title, x + 14, y + 18, 14, TX, "left", true);
}
/** a made-up logo: a violet hexagon with a teal drill bit in it */
function logo(c: C2, x: number, y: number) {
  c.fillStyle = VIOLET; c.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; c[i ? "lineTo" : "moveTo"](x + Math.cos(a) * 15, y + Math.sin(a) * 15); } c.closePath(); c.fill();
  c.fillStyle = TEAL; c.beginPath(); c.moveTo(x - 4, y - 9); c.lineTo(x + 4, y - 9); c.lineTo(x + 4, y + 1); c.lineTo(x + 8, y + 3); c.lineTo(x, y + 11); c.lineTo(x - 8, y + 3); c.lineTo(x - 4, y + 1); c.closePath(); c.fill();
}
function status(d: Analytics): string {
  if (d.casing === "done" || d.mode === "done") return "CEMENTED. RIG RELEASED";
  if (d.mode === "casing") return d.casing === "pooh" ? "TRIPPING OUT TO RUN CASING" : d.casing === "run" ? "RUNNING 9⅝″ CASING" : "PUMPING CEMENT";
  return ({ drilling: "DRILLING AHEAD", connection: "MAKING A CONNECTION", tripping: "TRIPPING FOR A BIT", shutin: "WELL SHUT IN", killing: "CIRCULATING OUT A KICK", idle: "ON BOTTOM, WAITING" } as Record<string, string>)[d.mode] ?? d.mode.toUpperCase();
}
function forecast(d: Analytics): string {
  if (d.mode === "done") return "MOVE THE RIG. NOBODY HAS THE TRUCKS";
  if (d.mode === "casing" || d.depth >= WELL.td - 0.5) return "RUN PIPE, CEMENT, GO HOME";
  if (d.mode === "shutin" || d.mode === "killing") return "KILL IT. THEN EXPLAIN IT";
  const days = d.t / 1440, rate = days > 0.15 ? (d.depth - WELL.startDepth) / days : (WELL.td - WELL.startDepth) / PLAN_TD;
  return rate > 100 ? `TD IN ${((WELL.td - d.depth) / rate).toFixed(1)} DAYS AT THIS PACE` : "TD DATE: ASK AGAIN LATER";
}
/** the assistant: it has opinions */
function bot(d: Analytics): string {
  if (d.mode === "shutin" || d.mode === "killing") return "I have detected a kick. So did everyone else. Eyes on the choke.";
  if (d.incidents > 2) return "Incident count is trending. Houston has opened a second spreadsheet.";
  if (d.cost > WELL.afe) return "You are over AFE. I have made the number red so you feel it.";
  const plan = at(planDepth, d.t / 1440);
  if (d.depth < plan - 600) return `You are ${n0(plan - d.depth)} ft behind plan. The plan was written by someone who has never been here.`;
  if (d.depth > plan + 600) return `You are ${n0(d.depth - plan)} ft ahead of plan. Do not mention it, or the next plan will assume it.`;
  return "On plan. I find this suspicious and will keep watching.";
}
const at = (pts: [number, number][], x: number) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + ((x - x0) / (x1 - x0 || 1)) * (y1 - y0); } return pts[pts.length - 1][1]; };

interface Plot { x: number; y: number; w: number; h: number; xmin: number; xmax: number }
const PX = (p: Plot, v: number) => p.x + ((v - p.xmin) / (p.xmax - p.xmin)) * p.w;
const PY = (p: Plot, d: number) => p.y + (d / (WELL.td + 500)) * p.h;   // depth runs down the page
function grid(c: C2, p: Plot, step: number, fmt: (v: number) => string) {
  c.lineWidth = 1; c.strokeStyle = LINE;
  for (let d = 0; d <= WELL.td; d += 2000) { const y = PY(p, d); c.beginPath(); c.moveTo(p.x, y); c.lineTo(p.x + p.w, y); c.stroke(); text(c, n0(d), p.x - 8, y, 12, DIM, "right"); }
  for (let v = p.xmin; v <= p.xmax + step * 0.01; v += step) { const x = PX(p, v); c.beginPath(); c.moveTo(x, p.y); c.lineTo(x, p.y + p.h); c.stroke(); text(c, fmt(v), x, p.y + p.h + 14, 12, DIM, "center"); }
}
function line(c: C2, p: Plot, pts: [number, number][], col: string, width = 2, dash: number[] = []) {
  if (!pts.length) return;
  c.strokeStyle = col; c.lineWidth = width; c.setLineDash(dash); c.lineJoin = "round"; c.beginPath();
  pts.forEach(([x, d], i) => c[i ? "lineTo" : "moveTo"](PX(p, x), PY(p, d))); c.stroke(); c.setLineDash([]);
}
function legend(c: C2, x: number, y: number, items: [string, string, number[]?][]) {
  for (const [name, col, dash] of items) { c.strokeStyle = col; c.lineWidth = 3; c.setLineDash(dash ?? []); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 20, y); c.stroke(); c.setLineDash([]); text(c, name, x + 26, y, 12, DIM); x += 44 + c.measureText(name).width; }
}

/** the wellbore, drawn from what is actually in the ground */
function schematic(c: C2, d: Analytics, x: number, y: number, h: number) {
  const Y = (ft: number) => y + (ft / (WELL.td + 500)) * h, cx = x + 50;
  const pipe = (half: number, to: number, col: string, label: string) => {
    c.strokeStyle = col; c.lineWidth = 3; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx + s * half, y); c.lineTo(cx + s * half, Y(to)); c.stroke(); c.beginPath(); c.moveTo(cx + s * half, Y(to)); c.lineTo(cx + s * (half + 6), Y(to)); c.stroke(); }
    text(c, label, cx + half + 12, Math.max(y + 10, Y(to) - 8), 12, col);
  };
  c.fillStyle = "#4b3d32"; c.fillRect(cx - 16, y, 32, Y(d.depth) - y);
  pipe(26, WELL.startDepth, DIM, "13⅜″");
  const csg = d.casing === "run" ? d.bit : d.casing === "cement" || d.casing === "done" ? WELL.td : 0;
  if (csg > 100) pipe(12, csg, TEAL, "9⅝″");
  if (d.casing === "none" || d.casing === "pooh") { c.fillStyle = AMBER; c.fillRect(cx - 2, y, 4, Y(d.bit) - y); c.beginPath(); c.moveTo(cx - 8, Y(d.bit) - 8); c.lineTo(cx + 8, Y(d.bit) - 8); c.lineTo(cx, Y(d.bit) + 4); c.fill(); }
  text(c, `BIT ${n0(d.bit)} ft`, cx, y + h + 14, 12, AMBER, "center", true);
  text(c, `${d.mw.toFixed(2)} ppg mud`, cx, y + h + 32, 12, DIM, "center");
}

function daysVsDepth(c: C2, d: Analytics) {
  const days = d.t / 1440, last24 = d.trend.find((s) => s[0] >= d.t - 1440) ?? d.trend[0];
  const boxes: [string, string][] = [["LAST 24 HR", `DRILLED ${n0(d.depth - (last24 ? last24[1] : d.depth))} FT`], ["RIG STATUS NOW", status(d)], ["FORECAST", forecast(d)]];
  boxes.forEach(([k, v], i) => { const x = 14 + i * 293; card(c, x, 56, 286, 52); text(c, k, x + 12, 71, 11, DIM); text(c, v, x + 12, 91, 13, TX, "left", true); });
  card(c, 14, 116, 160, 436, "Wellbore"); schematic(c, d, 34, 146, 360);
  card(c, 184, 116, 702, 436, "Days vs Depth");
  const xmax = Math.max(5, Math.ceil(days + 0.5)), p: Plot = { x: 248, y: 152, w: 618, h: 336, xmin: 0, xmax };
  grid(c, p, xmax > 10 ? 2 : 1, (v) => String(Math.round(v)));
  text(c, "DAYS", p.x + p.w / 2, p.y + p.h + 32, 11, DIM, "center");
  const scaled = (k: number) => planDepth.map(([x, y]) => [x * k, y] as [number, number]);
  line(c, p, scaled(0.8), "#2f8f80", 1.5, [6, 6]); line(c, p, scaled(0.9), "#8a6f3a", 1.5, [6, 6]); line(c, p, scaled(1), VIOLET, 2.5, [9, 6]);
  const now: Trend = [d.t, d.depth, d.bit, d.cost, DRILLING], all = [...d.trend, now];
  line(c, p, all.map((s) => [s[0] / 1440, s[2]]), AMBER, 1.5, [2, 4]);
  line(c, p, all.map((s) => [s[0] / 1440, s[1]]), TEAL, 3.5);
  let prev = DRILLING;
  for (const s of d.trend) {
    if (s[4] !== prev && (s[4] === TROUBLE || s[4] === TRIPPING)) {
      const x = PX(p, s[0] / 1440), y = PY(p, s[1]), bad = s[4] === TROUBLE;
      c.fillStyle = bad ? PINK : AMBER; c.beginPath(); c.arc(x, y, 7, 0, 6.3); c.fill(); text(c, bad ? "!" : "T", x, y + 0.5, 11, BG, "center", true);
    }
    prev = s[4];
  }
  legend(c, 248, 538, [["Actual", TEAL], ["Plan", VIOLET, [9, 6]], ["10% better", "#8a6f3a", [6, 6]], ["20% better", "#2f8f80", [6, 6]], ["Bit depth", AMBER, [2, 4]]]);
  text(c, "!  trouble     T  bit trip", 868, 134, 12, DIM, "right");
}

function costView(c: C2, d: Analytics) {
  const days = d.t / 1440, drilled = d.depth - WELL.startDepth, perFt = drilled > 50 ? (d.cost - COST0) / drilled : 0;
  const planNow = at(planCost.map(([cost, depth]) => [depth, cost] as [number, number]), d.depth), diff = d.cost - planNow;
  const tiles: [string, string, string][] = [["COST TO DATE", money(d.cost), d.cost > WELL.afe ? PINK : TX], ["AFE", money(WELL.afe), TX], ["VS PLAN AT THIS DEPTH", (diff >= 0 ? "+" : "−") + "$" + n0(Math.abs(diff) / 1000) + "k", diff > 0 ? PINK : TEAL], ["$ / FT THIS SECTION", perFt ? "$" + n0(perFt) : "—", TX], ["FT / DAY", days > 0.15 ? n0(drilled / days) : "—", TX]];
  tiles.forEach(([k, v, col], i) => { const x = 14 + i * 175; card(c, x, 56, 168, 62); text(c, k, x + 12, 73, 11, DIM); text(c, v, x + 12, 99, 22, col, "left", true); });
  card(c, 14, 128, 872, 424, "Cost vs Depth");
  const max = Math.max(3_800_000, Math.ceil((d.cost + 100_000) / 400_000) * 400_000), p: Plot = { x: 80, y: 164, w: 786, h: 324, xmin: 2_000_000, xmax: max };
  grid(c, p, 400_000, (v) => money(v));
  line(c, p, planCost, VIOLET, 2.5, [9, 6]);
  line(c, p, [...d.trend.map((s) => [s[3], s[1]] as [number, number]), [d.cost, d.depth]], TEAL, 3.5);
  c.strokeStyle = PINK; c.lineWidth = 1.5; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(PX(p, WELL.afe), p.y); c.lineTo(PX(p, WELL.afe), p.y + p.h); c.stroke(); c.setLineDash([]); text(c, "AFE", PX(p, WELL.afe) + 6, p.y + 12, 12, PINK);
  legend(c, 80, 538, [["Actual", TEAL], ["Plan", VIOLET, [9, 6]], ["AFE", PINK, [4, 4]]]);
}

/** a set of axes for the small charts: returns functions from value to pixel */
function axes(c: C2, x: number, y: number, w: number, h: number, xmax: number, ymax: number, xt: string[], yt: string[]) {
  c.strokeStyle = LINE; c.lineWidth = 1;
  yt.forEach((t, i) => { const yy = y + h - (i / (yt.length - 1)) * h; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); text(c, t, x - 6, yy, 11, DIM, "right"); });
  xt.forEach((t, i) => text(c, t, x + (i / Math.max(1, xt.length - 1)) * w, y + h + 12, 11, DIM, "center"));
  return { X: (v: number) => x + (v / xmax) * w, Y: (v: number) => y + h - (v / ymax) * h };
}
function charts(c: C2, d: Analytics) {
  const all: Trend[] = [...d.trend, [d.t, d.depth, d.bit, d.cost, DRILLING]];
  // 1. ROP against depth
  card(c, 14, 56, 432, 244, "ROP vs Depth (ft/hr)");
  const rop: [number, number][] = [];
  for (let i = 1; i < all.length; i++) { const a = all[i - 1], b = all[i], dt = b[0] - a[0], df = b[1] - a[1]; if (dt > 4 && df > 1 && a[4] === DRILLING) rop.push([b[1], (df / dt) * 60]); }
  const rmax = Math.max(200, Math.ceil(Math.max(0, ...rop.map((r) => r[1])) / 100) * 100);
  let a = axes(c, 62, 90, 366, 180, WELL.td, rmax, ["0", "2k", "4k", "6k", "8.5k"].slice(0, 5), ["0", n0(rmax / 2), n0(rmax)]);
  c.fillStyle = TEAL; for (const [depth, v] of rop) c.fillRect(a.X(depth) - 1.5, a.Y(Math.min(v, rmax)) - 1.5, 3, 3);
  c.strokeStyle = AMBER; c.lineWidth = 2; c.beginPath();
  rop.forEach(([depth], i) => { const near = rop.slice(Math.max(0, i - 6), i + 1), avg = near.reduce((s, r) => s + r[1], 0) / near.length; c[i ? "lineTo" : "moveTo"](a.X(depth), a.Y(Math.min(avg, rmax))); }); c.stroke();
  if (!rop.length) text(c, "no drilling on record yet", 245, 180, 13, DIM, "center");
  // 2. footage each day, against the plan's rate
  card(c, 454, 56, 432, 244, "Footage per Day (ft)");
  const dayCount = Math.max(1, Math.floor(d.t / 1440) + 1), per: number[] = Array(dayCount).fill(0);
  for (let i = 1; i < all.length; i++) per[Math.min(dayCount - 1, Math.floor(all[i][0] / 1440))] += Math.max(0, all[i][1] - all[i - 1][1]);
  const shown = per.slice(-8), first = dayCount - shown.length, plan = (WELL.td - WELL.startDepth) / PLAN_TD, fmax = Math.max(2500, Math.ceil(Math.max(...shown) / 1000) * 1000);
  a = axes(c, 502, 90, 366, 180, 1, fmax, [], ["0", n0(fmax / 2), n0(fmax)]);
  const bw = 366 / shown.length;
  shown.forEach((v, i) => { const x = 502 + i * bw + bw * 0.18, w = bw * 0.64; c.fillStyle = v >= plan ? TEAL : VIOLET; c.fillRect(x, a.Y(v), w, a.Y(0) - a.Y(v)); text(c, n0(v), x + w / 2, a.Y(v) - 8, 11, TX, "center"); text(c, "Day " + (first + i + 1), x + w / 2, 282, 11, DIM, "center"); });
  c.strokeStyle = AMBER; c.setLineDash([6, 5]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(502, a.Y(plan)); c.lineTo(868, a.Y(plan)); c.stroke(); c.setLineDash([]); text(c, "plan", 866, a.Y(plan) - 9, 11, AMBER, "right");
  // 3. where the time went
  card(c, 14, 308, 432, 244, "Where the Time Went");
  const hours = [0, 0, 0, 0, 0];
  for (let i = 1; i < all.length; i++) hours[all[i - 1][4]] += (all[i][0] - all[i - 1][0]) / 60;
  const total = Math.max(0.01, hours.reduce((s, v) => s + v, 0)), kinds: [string, string][] = [["Drilling", TEAL], ["Tripping", AMBER], ["Trouble", PINK], ["Casing", VIOLET], ["Waiting", DIM]];
  let ang = -Math.PI / 2;
  hours.forEach((v, i) => { const next = ang + (v / total) * Math.PI * 2; c.beginPath(); c.arc(130, 438, 82, ang, next); c.arc(130, 438, 50, next, ang, true); c.closePath(); c.fillStyle = kinds[i][1]; c.fill(); ang = next; });
  text(c, total.toFixed(0), 130, 430, 28, TX, "center", true); text(c, "hours", 130, 454, 12, DIM, "center");
  kinds.forEach(([name, col], i) => { const y = 366 + i * 36; c.fillStyle = col; c.fillRect(246, y - 7, 14, 14); text(c, name, 268, y, 13); text(c, `${hours[i].toFixed(1)} h  ·  ${Math.round((hours[i] / total) * 100)}%`, 428, y, 13, DIM, "right"); });
  // 4. the mud weight window: stay between the two lines
  card(c, 454, 308, 432, 244, "Mud Weight Window (ppg)");
  const gx = 508, gy = 344, gw = 360, gh = 170, X = (ppg: number) => gx + ((ppg - 8) / 8) * gw, Y = (ft: number) => gy + (ft / WELL.td) * gh;
  for (let p = 8; p <= 16; p += 2) { c.strokeStyle = LINE; c.lineWidth = 1; c.beginPath(); c.moveTo(X(p), gy); c.lineTo(X(p), gy + gh); c.stroke(); text(c, String(p), X(p), gy + gh + 12, 11, DIM, "center"); }
  for (let ft = 0; ft <= 8000; ft += 4000) text(c, n0(ft), gx - 6, Y(ft), 11, DIM, "right");
  const curve = (f: (ft: number) => number, col: string) => { c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); for (let ft = WELL.startDepth; ft <= WELL.td; ft += 20) c[ft > WELL.startDepth ? "lineTo" : "moveTo"](X(f(ft)), Y(ft)); c.stroke(); };
  curve(poreAt, AMBER); curve(fracAt, PINK);
  // the mud weight actually in the hole at each depth, from the record
  const was = d.trend.filter((s) => s[5] !== undefined).map((s) => [s[5] as number, s[1]] as [number, number]); was.push([d.mw, d.depth]);
  c.strokeStyle = "#ffffff"; c.lineWidth = 2.5; c.lineJoin = "round"; c.beginPath(); was.forEach(([ppg, ft], k) => c[k ? "lineTo" : "moveTo"](X(Math.min(16, ppg)), Y(ft))); c.stroke();
  const emw = d.mw + ecdAt(d.flow, d.depth);
  c.strokeStyle = TEAL; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(X(emw), gy); c.lineTo(X(emw), Y(d.depth)); c.stroke(); c.setLineDash([]);
  c.fillStyle = TEAL; c.beginPath(); c.arc(X(emw), Y(d.depth), 5, 0, 6.3); c.fill();
  legend(c, 466, 540, [["Pore", AMBER], ["Frac", PINK], [`MW ${d.mw.toFixed(2)}`, "#ffffff"], [`Pumping ${emw.toFixed(2)}`, TEAL, [5, 4]]]);
}

function table(c: C2, x: number, y: number, cols: number[], rows: string[][], hi = -1) {
  rows.forEach((r, i) => {
    const yy = y + i * 28;
    if (i) { c.strokeStyle = LINE; c.lineWidth = 1; c.beginPath(); c.moveTo(x, yy - 14); c.lineTo(x + 840, yy - 14); c.stroke(); }
    r.forEach((v, k) => text(c, v, x + cols[k], yy, i ? 13 : 11, !i ? DIM : i === hi && k === 0 ? TEAL : TX, "left", i === hi && k === 0));
  });
}
function wellsView(c: C2, d: Analytics) {
  const days = Math.max(d.t / 1440, 0.01), drilled = d.depth - WELL.startDepth;
  card(c, 14, 56, 872, 197, "Pad Summary");
  table(c, 30, 100, [0, 250, 360, 450, 540, 640], [
    ["WELL", "DEPTH FT", "DAYS", "FT/DAY", "COST", "REMARKS"],
    ["COMPANY MAN 1H (this one)", n0(d.depth), (d.t / 1440).toFixed(2), d.t > 200 ? n0(drilled / days) : "—", money(d.cost), status(d).toLowerCase()],
    ["HANK STATE 2H", "8,500", "4.62", "1,677", "$3.31M", "landowner still upset"],
    ["OLD SIXTY UNIT 3H", "8,500", "5.90", "1,313", "$3.72M", "fished for six days. no fish"],
    ["BIG BUCK FED 4H", "8,500", "3.81", "2,034", "$2.98M", "suspiciously good"],
    ["MARFA LIGHTS 5H", "6,140", "9.10", "675", "$4.40M", "we do not discuss it"],
  ], 1);
  card(c, 14, 256, 872, 118, "Casing");
  const inter = d.casing === "done" || d.casing === "cement" ? "0 – 8,500 ft" : d.casing === "run" ? `running: ${n0(d.bit)} ft` : "on the racks";
  table(c, 30, 298, [0, 250, 360, 450, 540, 640], [
    ["STRING", "OD", "WEIGHT", "GRADE", "SET DEPTH", "NOTE"],
    ["SURFACE", "13⅜″", "54.5#", "J-55", `0 – ${n0(WELL.startDepth)} ft`, "set before you got here"],
    ["INTERMEDIATE", "9⅝″", "40#", "HCL-80", inter, "count the joints twice"],
  ]);
  card(c, 14, 384, 872, 80, "Bottom Hole Assembly");
  text(c, "8¾″ PDC bit  ·  bent-housing mud motor  ·  MWD  ·  agitator  ·  stabilizers  ·  6½″ drill collars", 30, 424, 13); text(c, `${d.trips} bit trips  ·  ${d.connections} connections  ·  ${d.kicks} kicks  ·  ${d.incidents} incidents`, 30, 448, 13, DIM);
}

export function drawAnalytics(c: C2, view: AnView, d: Analytics, screen: ScreenData | null | undefined) {
  const W = 900, H = 620;
  if (view === "edr") { if (screen) drawEdr(c, screen, W, H); return; }
  c.fillStyle = BG; c.fillRect(0, 0, W, H);
  logo(c, 30, 28); text(c, "HoleTruth", 52, 28, 22, TX, "left", true); c.font = "700 22px system-ui, Segoe UI, sans-serif"; text(c, "drilling analytics", 62 + c.measureText("HoleTruth").width, 30, 12, VIOLET);
  text(c, "ROADRUNNER 107 — COMPANY MAN 1H", 886, 20, 14, TX, "right", true); text(c, "DELAWARE BASIN", 886, 39, 11, DIM, "right");
  if (view === "dvd") daysVsDepth(c, d); else if (view === "cost") costView(c, d); else if (view === "charts") charts(c, d); else wellsView(c, d);
  card(c, 14, 560, 872, 48); text(c, "TruthBot", 30, 584, 13, VIOLET, "left", true); text(c, bot(d), 100, 584, 13, TX);
}
