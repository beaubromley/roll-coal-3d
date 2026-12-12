/** HoleTruth's treatment plot: every channel for one flow path on one chart, on shared axes.
 *  Left: slurry rate (0-140 bpm) and treating pressure (0-14,000 psi). Right: concentrations (0-10). */
import type { StageWell } from "./sim/stage.ts";
import { KICKOUT } from "./sim/well.ts";

export interface PlotView { isipZoom: boolean; pick: number | null; tint: string; label: string }
type Row = StageWell["history"][number];

export const CHANNELS = [
  { key: "p", name: "Treating pressure", short: "Pressure", unit: "psi", color: "#e11d1d", max: 14000, width: 2, noise: 85, digits: 0 },
  { key: "q", name: "Slurry rate", short: "Slurry", unit: "bpm", color: "#2f7fc1", max: 140, width: 2, noise: 0.7, digits: 1 },
  { key: "s", name: "Blender prop conc", short: "Blender", unit: "ppg", color: "#4caf50", max: 10, width: 1.5, noise: 0, digits: 2 },
  { key: "b", name: "Calc bottomhole sand (at the perfs)", short: "Calc BH sand", unit: "ppa", color: "#ec4899", max: 10, width: 1.5, noise: 0, digits: 2 },
  { key: "inline", name: "Inline prop conc", short: "Inline", unit: "ppg", color: "#047857", max: 10, width: 1.5, noise: 0.12, digits: 2 },
  { key: "fr", name: "FR concentration", short: "FR", unit: "gpt", color: "#06b6d4", max: 10, width: 1.5, noise: 0.03, digits: 2 },
] as const;

/** what a gauge would read: the model's value with a little jitter, the same every time it is redrawn */
export function reading(h: Row, key: (typeof CHANNELS)[number]["key"], noise: number) {
  const v = h[key];
  if (!noise || v <= 0 || h.q <= 0) return v;
  // fast jitter, a slower wobble, and more of both while sand is going through the pump and the iron
  const rough = 1 + Math.min(0.9, h.inline * 0.45 + (key === "p" ? h.q / 220 : 0));
  const n = Math.sin(h.t * 91.7 + key.length * 13) * 0.45 + Math.sin(h.t * 33.1 + key.charCodeAt(0)) * 0.3 + Math.sin(h.t * 177.3 + key.length) * 0.25 + Math.sin(h.t * 7.3 + key.length * 5) * 0.3;
  return Math.max(0, v + n * noise * rough);
}

/** what the vertical axis shows while the player is picking the shut-in pressure */
export function zoomRange(w: StageWell): [number, number] {
  const mid = Math.round((w.isipTrue ?? w.well.pressure) / 250) * 250;
  return [mid - 900, mid + 900];
}

export const PLOT_LEFT = 46, PLOT_RIGHT = 18, PLOT_TOP = 15, PLOT_BOTTOM = 13;
const clockAt = (min: number) => { const m = Math.round(360 + min); return `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")}`; };

export function draw(cv: HTMLCanvasElement, w: StageWell, t: number, view: PlotView) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
  if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const c = cv.getContext("2d")!;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
  const zoom = view.isipZoom && w.shutAt !== null;
  // the time axis starts just before the pumps do, so the time spent walking around before the job does not take up the chart
  const firstPump = w.history.find((h) => h.q > 0.5)?.t, base = firstPump === undefined ? 0 : Math.max(0, firstPump - 3);
  const t0 = zoom ? w.shutAt! - 1.5 : base, t1 = zoom ? Math.max(w.shutAt! + 7, t) : base + Math.max(firstPump === undefined ? 30 : 20, (t - base) * 1.04);
  const [lo, hi] = zoom ? zoomRange(w) : [0, 14000];
  const x0 = PLOT_LEFT, x1 = W - PLOT_RIGHT, y0 = PLOT_TOP, y1 = H - PLOT_BOTTOM;
  const X = (m: number) => x0 + ((m - t0) / (t1 - t0)) * (x1 - x0);
  const Y = (v: number, a: number, b: number) => y1 - ((v - a) / (b - a)) * (y1 - y0);

  // stage bar and tint
  const end = Math.min(x1, X(w.shutAt ?? t));
  c.fillStyle = view.tint + "14"; c.fillRect(x0, y0, Math.max(0, end - x0), y1 - y0);
  c.fillStyle = view.tint; c.fillRect(x0, 2, Math.max(60, end - x0), 11);
  c.fillStyle = view.tint === "#eab308" ? "#111827" : "#fff"; c.font = "bold 9px system-ui"; c.textBaseline = "middle"; c.textAlign = "center"; c.fillText(view.label, x0 + Math.max(60, end - x0) / 2, 8);

  // grid and axes
  c.font = "9px system-ui"; c.strokeStyle = "#e6e9ee"; c.lineWidth = 1;
  if (zoom) {
    for (let v = Math.ceil(lo / 250) * 250; v <= hi; v += 250) { const y = Y(v, lo, hi); c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); c.fillStyle = "#e11d1d"; c.textAlign = "right"; c.fillText(v.toLocaleString("en-US"), x0 - 3, y); }
  } else {
    for (let i = 0; i <= 7; i++) {
      const y = y1 - (i / 7) * (y1 - y0);
      c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
      c.textAlign = "right";
      c.fillStyle = "#2f7fc1"; c.fillText(String(i * 20), 18, y);
      c.fillStyle = "#e11d1d"; c.fillText(i ? `${i * 2}k` : "0", x0 - 3, y);
    }
    c.fillStyle = "#7e22ce"; c.textAlign = "left";
    for (let v = 0; v <= 10; v += 2) c.fillText(String(v), x1 + 3, Y(v, 0, 10));
    c.strokeStyle = "#e11d1d"; c.setLineDash([4, 4]); c.beginPath(); const ky = Y(KICKOUT, 0, 14000); c.moveTo(x0, ky); c.lineTo(x1, ky); c.stroke(); c.setLineDash([]);
  }
  const every = zoom ? 2 : [2, 5, 10, 20, 30, 60, 120, 240].find((m) => (t1 - t0) / m <= 5) ?? 480;
  c.fillStyle = "#64748b"; c.textAlign = "center"; c.textBaseline = "alphabetic";
  for (let m = Math.ceil(t0 / every) * every; m <= t1; m += every) { const x = X(m); if (x > x0 + 12 && x < x1 - 10) c.fillText(clockAt(m), x, H - 3); }

  c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip();
  // pressure last, so it sits on top
  for (const ch of [...CHANNELS].reverse()) {
    if (zoom && ch.key !== "p") continue;
    c.strokeStyle = ch.color; c.lineWidth = ch.width; c.lineJoin = "round"; c.beginPath(); let pen = false;
    for (const h of w.history) {
      if (h.t < t0) continue;
      const x = X(h.t), y = Y(reading(h, ch.key, zoom ? 0 : ch.noise), zoom ? lo : 0, zoom ? hi : ch.max);
      if (pen) c.lineTo(x, y); else c.moveTo(x, y); pen = true;
    }
    c.stroke();
  }
  if (zoom && view.pick !== null) {
    const y = Y(view.pick, lo, hi);
    c.strokeStyle = "#b45309"; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
    c.fillStyle = "#b45309"; c.font = "bold 13px system-ui"; c.textAlign = "right"; c.fillText(`${view.pick.toLocaleString("en-US")} psi`, x1 - 4, y - 4);
  }
  c.restore();
}
