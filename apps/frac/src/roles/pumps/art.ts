/** The pump row's drawing: a frac pump trailer with the trouble shown on it, the six tool icons, and the little crew guy. Plain canvas, no assets. */
import type { Problem } from "./sim.ts";
type C = CanvasRenderingContext2D;

const rr = (c: C, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const metal = (c: C, x: number, y: number, w: number, h: number, a: string, b: string) => { const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, a); g.addColorStop(0.5, b); g.addColorStop(1, a); return g; };

/** A pump unit in a 120 by 64 box: fluid end on the left, power end, engine and stack, the tractor on the right. `t` is seconds, for the moving parts. */
export function drawPump(c: C, x: number, y: number, w: number, h: number, problem: Problem | null, urgent: boolean, t: number) {
  const s = Math.min(w / 120, h / 64), ox = x + (w - 120 * s) / 2, oy = y + (h - 64 * s) / 2, dead = problem === "dead", run = !problem;
  const P = (ux: number, uy: number) => [ox + ux * s, oy + uy * s] as const;
  c.save(); c.translate(ox, oy); c.scale(s, s);
  // ground shadow
  c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(60, 61, 56, 3.2, 0, 0, 7); c.fill();
  // trailer deck and frame
  c.fillStyle = "#23282f"; c.fillRect(6, 44, 92, 5); c.fillStyle = "#3a414b"; c.fillRect(6, 44, 92, 1.6);
  // fifth wheel and the tractor
  c.fillStyle = "#1c2128"; c.fillRect(92, 42, 8, 7);
  c.fillStyle = dead ? "#4a5058" : "#e9edf2"; rr(c, 98, 24, 20, 24, 2.5); c.fill(); c.fillStyle = dead ? "#2c333b" : "#2f66c9"; c.fillRect(98, 38, 20, 6);
  c.fillStyle = "#16202c"; rr(c, 106, 27, 10, 9, 1.5); c.fill(); c.fillStyle = "rgba(160,200,235,.5)"; c.fillRect(107.5, 28.5, 3, 2.5);
  c.fillStyle = "#cfd6dd"; c.fillRect(116, 42, 4, 5); c.fillStyle = "#fff3b0"; c.fillRect(117.5, 38, 2.5, 3);
  c.fillStyle = "#2a2f36"; c.fillRect(100, 18, 2.4, 10); c.fillStyle = "#cfd6dd"; c.fillRect(99.4, 16.5, 3.6, 2);   // the tractor's stack
  // engine and transmission
  c.fillStyle = metal(c, 0, 24, 0, 20, dead ? "#40454c" : "#1d4fa8", dead ? "#565c64" : "#2f6fd8"); rr(c, 48, 24, 46, 20, 2); c.fill();
  c.strokeStyle = "rgba(0,0,0,.45)"; c.lineWidth = 0.8; c.stroke();
  c.fillStyle = dead ? "#5a2020" : "#b3231c"; for (let k = 0; k < 4; k++) rr(c, 52 + k * 9.5, 19.5, 7.5, 5, 1), c.fill();   // valve covers
  c.fillStyle = "#cfd6dd"; for (let k = 0; k < 4; k++) c.fillRect(54 + k * 9.5, 17.8, 3.5, 2);
  c.fillStyle = "#d7dde4"; c.fillRect(48, 33, 46, 1.2); c.fillStyle = "rgba(0,0,0,.28)"; c.fillRect(48, 38, 46, 6);
  c.fillStyle = "#2a2f36"; rr(c, 80, 30, 12, 12, 1.5); c.fill(); c.fillStyle = "#ffd24a"; c.fillRect(82, 32, 8, 1.6); c.fillRect(82, 35, 8, 1.6);   // radiator grille
  // exhaust stack
  c.fillStyle = "#9aa4af"; c.fillRect(72, 5, 3.4, 13); c.fillStyle = "#cfd6dd"; c.fillRect(71.2, 3.6, 5, 2.4);
  // power end with its vents
  c.fillStyle = metal(c, 0, 26, 0, 18, "#2e353d", "#4a525c"); rr(c, 26, 26, 22, 18, 2); c.fill(); c.strokeStyle = "rgba(0,0,0,.5)"; c.stroke();
  c.fillStyle = "rgba(0,0,0,.4)"; for (let k = 0; k < 4; k++) c.fillRect(29, 30 + k * 3.4, 16, 1.4);
  c.fillStyle = "#5b6470"; for (const bx of [28, 45]) for (const by of [28, 41]) { c.beginPath(); c.arc(bx, by, 0.9, 0, 7); c.fill(); }
  // fluid end: the block, three plungers that move when it runs, the discharge iron up top
  c.fillStyle = metal(c, 0, 28, 0, 16, "#8a95a3", "#dfe6ee"); rr(c, 8, 28, 18, 16, 2); c.fill(); c.strokeStyle = "rgba(0,0,0,.5)"; c.lineWidth = 0.9; c.stroke();
  for (let k = 0; k < 3; k++) {
    const cy = 31.5 + k * 5, off = run ? Math.sin(t * 9 + k * 2.1) * 1.4 : 0;
    c.fillStyle = "#586270"; c.fillRect(24, cy - 1.6, 4, 3.2); c.fillStyle = "#d7dde4"; c.fillRect(25 + off + 1.2, cy - 0.9, 5, 1.8);
    c.fillStyle = "#3c4450"; c.beginPath(); c.arc(11, cy, 1.9, 0, 7); c.fill(); c.fillStyle = "#aab4c0"; c.beginPath(); c.arc(11, cy, 1, 0, 7); c.fill();
  }
  c.fillStyle = "#b3231c"; c.fillRect(13, 12, 5, 17); c.fillStyle = "#e8b923"; c.fillRect(11.6, 21, 7.8, 2.2); c.fillStyle = "#7d1812"; c.fillRect(13, 12, 1.3, 17);
  c.fillStyle = "#e8edf2"; c.beginPath(); c.arc(15.5, 9, 4.6, 0, 7); c.fill(); c.strokeStyle = "#1c2128"; c.lineWidth = 1; c.stroke();   // the pressure gauge
  const gauge = problem === "fuel" || problem === "oil" ? -2.2 : dead ? -2.4 : -0.6 + Math.sin(t * 5) * (run ? 0.15 : 0.04);
  c.strokeStyle = "#c81e1e"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(15.5, 9); c.lineTo(15.5 + Math.cos(gauge - 1.2) * 3.4, 9 + Math.sin(gauge - 1.2) * 3.4); c.stroke();
  // wheels: a steer axle under the tractor, tandems under the trailer
  for (const wx of [30, 40, 50, 107]) {
    c.fillStyle = "#101214"; c.beginPath(); c.arc(wx, 52, 6.2, 0, 7); c.fill(); c.fillStyle = "#6b7480"; c.beginPath(); c.arc(wx, 52, 2.8, 0, 7); c.fill();
    c.fillStyle = "#2a2f36"; c.beginPath(); c.arc(wx, 52, 1, 0, 7); c.fill();
  }
  c.fillStyle = "#101214"; c.fillRect(8, 49, 22, 1.4);
  // the lamp on top of the engine: green when running, amber and flashing when something is wrong
  const lamp = dead ? "#ff3030" : problem ? (urgent && Math.floor(t * 5) % 2 ? "#ffffff" : "#ffb21a") : "#33e07a";
  c.fillStyle = "#14181d"; c.fillRect(60, 14, 8, 3); c.fillStyle = lamp; c.shadowColor = lamp; c.shadowBlur = 6; c.beginPath(); c.arc(64, 12.5, 3.2, 0, 7); c.fill(); c.shadowBlur = 0;

  // what is wrong, shown on the pump
  const ph = problem;
  if (run) {   // exhaust puffs, drifting up
    for (let k = 0; k < 4; k++) { const f = ((t * 0.9 + k * 0.25) % 1), a = 0.5 * (1 - f); c.fillStyle = `rgba(190,196,204,${a.toFixed(2)})`; c.beginPath(); c.arc(73.7 + Math.sin(f * 6 + k) * 2.5 + f * 5, 4 - f * 20, 2 + f * 4.5, 0, 7); c.fill(); }
  }
  if (ph === "packing") {   // drips from the fluid end, and a puddle
    c.fillStyle = "rgba(105,86,50,.7)"; c.beginPath(); c.ellipse(15, 58, 9 + ((t * 2) % 3), 1.8, 0, 0, 7); c.fill();
    for (let k = 0; k < 3; k++) { const f = (t * 1.6 + k / 3) % 1; c.fillStyle = "#b99a58"; c.beginPath(); c.ellipse(11 + k * 4, 44 + f * 13, 1, 1.7, 0, 0, 7); c.fill(); }
  } else if (ph === "oil") {   // a dark streak down the engine, a puddle, and the oil light
    c.fillStyle = "rgba(15,12,8,.75)"; c.beginPath(); c.moveTo(60, 38); c.lineTo(65, 38); c.lineTo(63, 56); c.lineTo(58, 56); c.closePath(); c.fill(); c.beginPath(); c.ellipse(62, 58.5, 9 + ((t * 1.5) % 3), 1.8, 0, 0, 7); c.fill();
    c.fillStyle = "#e5483b"; c.beginPath(); c.arc(52, 29, 2.6, 0, 7); c.fill(); c.fillStyle = "#fff"; c.fillRect(51.2, 27.6, 1.6, 2.8);
  } else if (ph === "heat") {   // a red glow, heat shimmer and steam
    const g = c.createRadialGradient(70, 34, 2, 70, 34, 34); g.addColorStop(0, "rgba(255,90,30,.5)"); g.addColorStop(1, "rgba(255,90,30,0)"); c.fillStyle = g; c.fillRect(30, 4, 80, 56);
    for (let k = 0; k < 5; k++) { const f = (t * 0.8 + k * 0.2) % 1; c.fillStyle = `rgba(245,248,250,${(0.6 * (1 - f)).toFixed(2)})`; c.beginPath(); c.arc(58 + k * 7 + Math.sin(f * 7 + k) * 2, 20 - f * 18, 2.4 + f * 4, 0, 7); c.fill(); }
  } else if (ph === "fault") {   // sparks and a code
    c.strokeStyle = "#ffe14a"; c.lineWidth = 1.4; for (let k = 0; k < 3; k++) { const q = Math.floor(t * 8 + k) % 3, bx = 58 + k * 12 + q; c.beginPath(); c.moveTo(bx, 24); c.lineTo(bx - 3, 30); c.lineTo(bx + 1, 31); c.lineTo(bx - 3, 38); c.stroke(); }
    c.fillStyle = "#14181d"; c.fillRect(82, 20, 11, 6); c.fillStyle = "#ff5a3d"; c.font = "bold 5px monospace"; c.textAlign = "center"; c.fillText("E-14", 87.5, 24.6);
  } else if (ph === "fuel") {   // an empty fuel gauge
    c.fillStyle = "#e8edf2"; c.beginPath(); c.arc(86, 29, 4.5, 0, 7); c.fill(); c.strokeStyle = "#1c2128"; c.lineWidth = 1; c.stroke();
    c.strokeStyle = "#c81e1e"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(86, 29); c.lineTo(82.6, 31.6); c.stroke(); c.fillStyle = "#1c2128"; c.font = "bold 4px sans-serif"; c.textAlign = "center"; c.fillText("E", 83, 26.8); c.fillText("F", 89.3, 26.8);
  } else if (ph === "dead") {   // everything off, a dead lamp, a haze
    c.fillStyle = "rgba(20,0,0,.35)"; c.fillRect(0, 0, 120, 64);
    c.strokeStyle = "#ff3030"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(56, 2); c.lineTo(72, 18); c.moveTo(72, 2); c.lineTo(56, 18); c.stroke();
  }
  c.restore();
  void P;
}

/** the six tools, drawn in a box of `size` centered on (cx, cy) */
export function drawTool(c: C, i: number, cx: number, cy: number, size: number, color: string) {
  c.save(); c.translate(cx, cy); const u = size / 40; c.scale(u, u); c.lineJoin = "round"; c.lineCap = "round";
  const edge = "#0b0f1c";
  if (i === 0) {   // wrench: a handle and an open jaw
    c.rotate(-0.78); c.fillStyle = "#c4ccd6"; rr(c, -3, -8, 6, 26, 3); c.fill(); c.strokeStyle = edge; c.lineWidth = 1.6; c.stroke();
    c.beginPath(); c.arc(0, -12, 8.5, 0, 7); c.fillStyle = "#d7dde4"; c.fill(); c.stroke(); c.fillStyle = "#14181d"; c.fillRect(-3.2, -22, 6.4, 11); c.fillStyle = "#d7dde4";
    c.beginPath(); c.arc(0, 15, 3.4, 0, 7); c.fillStyle = "#14181d"; c.fill();
  } else if (i === 1) {   // oil can: red body, long spout, a drop
    c.fillStyle = "#d9342a"; rr(c, -9, -3, 17, 17, 3); c.fill(); c.strokeStyle = edge; c.lineWidth = 1.6; c.stroke(); c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(-7, 0, 3, 11);
    c.strokeStyle = "#c4ccd6"; c.lineWidth = 3; c.beginPath(); c.moveTo(7, 0); c.lineTo(15, -10); c.stroke(); c.strokeStyle = edge; c.lineWidth = 1; c.beginPath(); c.moveTo(7, 0); c.lineTo(15, -10); c.stroke();
    c.strokeStyle = "#c4ccd6"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-8, -3); c.quadraticCurveTo(-14, -12, -3, -12); c.stroke();
    c.fillStyle = "#f0b400"; c.beginPath(); c.moveTo(15, -4); c.quadraticCurveTo(18, 1, 15, 4); c.quadraticCurveTo(12, 1, 15, -4); c.fill();
  } else if (i === 2) {   // a fan
    c.fillStyle = "#cdd6e0"; for (let k = 0; k < 4; k++) { c.save(); c.rotate(k * Math.PI / 2 + 0.5); c.beginPath(); c.ellipse(0, -9, 5.5, 9, 0, 0, 7); c.fill(); c.strokeStyle = edge; c.lineWidth = 1.2; c.stroke(); c.restore(); }
    c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fillStyle = "#4a5361"; c.fill(); c.stroke(); c.strokeStyle = "#7fd8ff"; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 17, 0.2, 5.8); c.stroke();
  } else if (i === 3) {   // reset: a round button with an arrow
    c.fillStyle = "#c93bd6"; c.beginPath(); c.arc(0, 0, 15, 0, 7); c.fill(); c.strokeStyle = edge; c.lineWidth = 1.8; c.stroke();
    c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.arc(0, 1, 7.5, -2.2, 3.6); c.stroke(); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(-9.5, -5.2); c.lineTo(-3.5, -8.6); c.lineTo(-3.5, -2); c.closePath(); c.fill();
  } else if (i === 4) {   // a jerry can
    c.fillStyle = "#e8452e"; rr(c, -11, -9, 22, 24, 3); c.fill(); c.strokeStyle = edge; c.lineWidth = 1.7; c.stroke();
    c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(-9, 0, 18, 2); c.fillRect(-9, 6, 18, 2); c.fillStyle = "#c4ccd6"; c.fillRect(-9, -13, 8, 5); c.strokeRect(-9, -13, 8, 5);
    c.strokeStyle = edge; c.lineWidth = 1.7; c.beginPath(); c.moveTo(3, -9); c.lineTo(3, -14); c.lineTo(10, -14); c.lineTo(10, -9); c.stroke(); c.fillStyle = "#ffd24a"; c.font = "bold 11px sans-serif"; c.textAlign = "center"; c.fillText("F", 0, 11);
  } else {   // a spare: a gear
    c.fillStyle = "#6fe08a"; for (let k = 0; k < 8; k++) { c.save(); c.rotate((k * Math.PI) / 4); c.fillRect(-3.2, -16, 6.4, 7); c.restore(); }
    c.beginPath(); c.arc(0, 0, 11.5, 0, 7); c.fill(); c.strokeStyle = edge; c.lineWidth = 1.5; c.stroke(); c.fillStyle = "#14181d"; c.beginPath(); c.arc(0, 0, 4.6, 0, 7); c.fill();
  }
  c.restore(); void color;
}

/** a little guy at the pump: hard hat, vest, a short arm and a wrench that stays in his hand. It works the fluid end on the left of the unit it stands at. */
export function drawGuy(c: C, px: number, py: number, pw: number, ph: number, skin: string, hat: string, t: number, done: boolean) {
  const s = Math.min(pw / 120, ph / 64), gs = s * 1.4, gx = px + (pw - 120 * s) / 2 + 28 * s, gy = py + (ph - 64 * s) / 2 + 58 * s;   // feet, in front of the trailer's left end
  const X = (u: number) => gx + u * gs, Y = (u: number) => gy + u * gs;
  const R = (col: string, u: number, v: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(X(u), Y(v), w * gs, h * gs); };
  // legs and boots
  R("#27384a", -3.2, -9, 2.8, 9); R("#27384a", 0.4, -9, 2.8, 9); R("#1a1410", -3.6, -1.6, 3.6, 1.8); R("#1a1410", 0.2, -1.6, 3.6, 1.8);
  // vest over a shirt, with a reflective band
  R("#3a4a5a", -4.2, -19, 8.4, 11); R("#ef7d1a", -4, -19, 8, 10); R("#e9f06a", -4, -15.6, 8, 1.3); R("#e9f06a", -1.3, -19, 1.2, 10);
  // head, hard hat
  R(skin, -2.5, -24, 5, 5.2); R("#1a1410", -1.5, -22.2, 0.9, 0.9); R("#1a1410", 0.7, -22.2, 0.9, 0.9);
  R(hat, -3.7, -27, 7.4, 3.2); R(hat, -2.4, -28.6, 4.8, 2); R(hat, -4.6, -24.2, 9.2, 1);
  // the working arm: from the shoulder toward the fluid end; the wrench rocks a little in the hand and the arm follows a little
  const sx = X(-3.4), sy = Y(-17), tx = px + (pw - 120 * s) / 2 + 15 * s, ty = py + (ph - 64 * s) / 2 + 37 * s;
  const ang = Math.atan2(ty - sy, tx - sx), len = Math.min(10 * gs, Math.hypot(tx - sx, ty - sy)), rock = done ? Math.sin(t * 3) * 0.25 : Math.sin(t * 11) * 0.3;
  const hx = sx + Math.cos(ang + rock * 0.35) * len, hy = sy + Math.sin(ang + rock * 0.35) * len;
  c.strokeStyle = "#ef7d1a"; c.lineWidth = 3 * gs; c.lineCap = "round"; c.beginPath(); c.moveTo(sx, sy); c.lineTo(hx, hy); c.stroke();
  c.fillStyle = skin; c.beginPath(); c.arc(hx, hy, 1.7 * gs, 0, 7); c.fill();
  // the wrench: a short handle, a jaw at the end, swinging about the hand
  c.save(); c.translate(hx, hy); c.rotate(ang + rock); c.fillStyle = "#c4ccd6"; c.fillRect(-1 * gs, -1 * gs, 8 * gs, 2 * gs); c.fillStyle = "#e1e6ec"; c.beginPath(); c.arc(8.2 * gs, 0, 2.5 * gs, 0, 7); c.fill(); c.fillStyle = "#14181d"; c.fillRect(8.4 * gs, -1 * gs, 3 * gs, 2 * gs); c.restore();
  // the other arm, hanging
  c.strokeStyle = "#ef7d1a"; c.lineWidth = 3 * gs; c.beginPath(); c.moveTo(X(3.6), Y(-17)); c.lineTo(X(4.6), Y(-10)); c.stroke(); c.fillStyle = skin; c.beginPath(); c.arc(X(4.6), Y(-9), 1.5 * gs, 0, 7); c.fill();
  return { headX: X(0), headY: Y(-29) };
}
