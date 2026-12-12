/** Pixel-art drawing helpers shared by the games and the hub: 192x108 scenes drawn with fillRect, a graded sky, hills, glow, scanlines.
 *  Draw on a canvas with width 192 and height 108 and scale it up with image-rendering: pixelated. */
export const W = 192, H = 108;
export type C = CanvasRenderingContext2D;
export const R = (c: C, col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
export const rnd = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function mix(a: string, b: string, t: number) {
  const p = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const A = p(a), B = p(b), k = Math.max(0, Math.min(1, t));
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join("");
}
export const sky = (c: C, top: string, bot: string, to = 74) => { for (let y = 0; y < to; y += 2) R(c, mix(top, bot, y / to), 0, y, W, 2); };
export const ground = (c: C, col: string, y = 74, dark?: string) => { R(c, col, 0, y, W, H - y); if (dark) for (let x = 0; x < W; x += 6) R(c, dark, x, y + 2 + ((x * 7) % 11), 3, 1); };
export const disc = (c: C, col: string, cx: number, cy: number, r: number) => { for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); R(c, col, cx - w, cy + dy, w * 2 + 1, 1); } };
export const line = (c: C, col: string, x0: number, y0: number, x1: number, y1: number, th = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) R(c, col, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, th, th); };
/** a soft glow: a few translucent discs */
export const glow = (c: C, x: number, y: number, r: number, col: string) => { c.save(); for (let k = 4; k >= 1; k--) { c.globalAlpha = 0.11 * (5 - k); disc(c, col, x, y, Math.round((r * k) / 4)); } c.restore(); };
export const cloud = (c: C, x: number, y: number, w: number, col = "#ffffff", a = 0.85) => { c.save(); c.globalAlpha = a; R(c, col, x, y, w, 4); R(c, col, x + w * 0.15, y - 3, w * 0.5, 4); R(c, col, x + w * 0.45, y - 2, w * 0.4, 3); c.restore(); };
/** a ridge of low hills */
export const hills = (c: C, col: string, base: number, amp: number, seed: number, step = 4) => { const r = rnd(seed); let h = amp * 0.5; for (let x = 0; x < W; x += step) { h = Math.max(amp * 0.2, Math.min(amp, h + (r() - 0.5) * amp * 0.6)); R(c, col, x, base - h, step, h + 1); } };
export const stars = (c: C, n: number, maxY: number, seed = 5) => { const r = rnd(seed); for (let i = 0; i < n; i++) R(c, r() < 0.2 ? "#ffd8a0" : "#ffffff", r() * W, r() * maxY, 1, 1); };
export const finish = (c: C) => { for (let y = 0; y < H; y += 2) { c.fillStyle = "rgba(0,0,0,0.10)"; c.fillRect(0, y, W, 1); } };

/** a drilling rig at dusk: lattice derrick with racked pipe, crown light, the floor and doghouse, pipe racks, mud tanks, a light tower */
export function derrickScene(c: C) {
  sky(c, "#241f5e", "#f29a62", 72); stars(c, 26, 36, 3);
  disc(c, "#ffd88a", 156, 56, 9); glow(c, 156, 56, 30, "#ffb86a");
  hills(c, "#4a3a66", 72, 14, 12, 6); hills(c, "#33263f", 77, 8, 19, 5);
  ground(c, "#5a4430", 77, "#6a5440"); R(c, "#46362a", 0, 92, W, 16); for (let x = 0; x < W; x += 10) R(c, "#5a4a3a", x, 96 + ((x * 3) % 7), 5, 1);
  // light tower on the left
  R(c, "#2a2f38", 19, 40, 2, 38); R(c, "#2a2f38", 13, 38, 14, 2); for (let k = 0; k < 4; k++) R(c, "#fff6c8", 14 + k * 3, 36, 2, 2); glow(c, 20, 38, 16, "#fff0a0");
  // the substructure and the rig floor
  R(c, "#262a32", 58, 66, 76, 12); R(c, "#e8a21c", 58, 66, 76, 2); for (let x = 62; x < 132; x += 9) { R(c, "#14171c", x, 68, 2, 10); line(c, "#14171c", x, 68, x + 8, 77); }
  R(c, "#3a4048", 56, 62, 80, 4); R(c, "#e8a21c", 56, 56, 80, 1); for (let x = 58; x < 136; x += 10) R(c, "#e8a21c", x, 56, 1, 6);
  // the derrick: tapered legs, a tie and an X brace in every bay
  const half = (y: number) => 22 - (17 * (64 - y)) / 54;
  for (let y = 64; y >= 12; y--) { const hw = half(y); R(c, "#2c323b", 96 - hw, y, 2, 1); R(c, "#2c323b", 96 + hw - 2, y, 2, 1); }
  for (let y = 64; y > 14; y -= 9) { const hw = half(y), hw2 = half(y - 9); R(c, "#2c323b", 96 - hw, y, hw * 2, 1); line(c, "#3d444e", 96 - hw, y, 96 + hw2, y - 9); line(c, "#3d444e", 96 + hw, y, 96 - hw2, y - 9); }
  for (let k = 0; k < 6; k++) R(c, k % 2 ? "#8a929c" : "#a8b2bd", 85 + k * 4.5, 30, 2, 31);          // racked stands
  R(c, "#4a525b", 82, 28, 28, 2); R(c, "#4a525b", 84, 24, 24, 1);                                       // the monkey board
  R(c, "#e8a21c", 89, 7, 14, 5); R(c, "#555d66", 92, 3, 8, 4); R(c, "#ff4a3a", 95, 0, 2, 3); glow(c, 96, 2, 10, "#ff5a4a");   // crown block and beacon
  line(c, "#d8dce0", 96, 12, 96, 44); R(c, "#c4231c", 92, 44, 8, 6); R(c, "#e8a21c", 93, 50, 6, 3);       // drill line, traveling block, top drive
  line(c, "#9aa4ad", 96, 53, 96, 64); R(c, "#14171c", 90, 62, 12, 3);                                    // the string going down
  // the doghouse with its window lit
  R(c, "#5a6270", 136, 50, 28, 28); R(c, "#3a4250", 134, 47, 32, 4); R(c, "#ffe9a8", 140, 56, 10, 8); R(c, "#9fd3e8", 141, 57, 8, 6); R(c, "#e8a21c", 154, 58, 7, 20); glow(c, 145, 60, 16, "#ffd88a");
  // pipe racks and the catwalk in front, mud tanks behind them
  R(c, "#4a525b", 140, 78, 44, 10); R(c, "#6b7480", 140, 78, 44, 3); for (let k = 0; k < 5; k++) R(c, "#3a4048", 144 + k * 8, 81, 1, 7);
  R(c, "#2a2f38", 10, 90, 118, 3); for (let r = 0; r < 4; r++) for (let k = 0; k < 11; k++) R(c, (k + r) % 2 ? "#9aa4ad" : "#b8c2cc", 12 + k * 10, 80 + r * 2.5, 9, 2);
  // sparks of flare on the horizon and a truck light
  R(c, "#ffb02e", 184, 46, 2, 4); R(c, "#ff7a1a", 183, 49, 4, 3); glow(c, 185, 48, 8, "#ff9a30");
  finish(c);
}

/** a frac pump truck in the afternoon sun: engine hood with louvers, silver fluid end with red valve caps, a tractor with a sleeper, hanging iron, a frac tree */
export function fracTruckScene(c: C) {
  sky(c, "#3a2c5e", "#f6a05a", 68); disc(c, "#fff0b0", 30, 44, 10); glow(c, 30, 44, 34, "#ffd890"); cloud(c, 112, 16, 36, "#ffd8c0", 0.6); cloud(c, 150, 30, 24, "#ffd8c0", 0.5);
  hills(c, "#7a4a58", 70, 12, 21, 6); ground(c, "#7a5a40", 70, "#8a6a4c"); R(c, "#6a4a34", 0, 98, W, 10); for (let x = 0; x < W; x += 9) R(c, "#8a6a4c", x, 100 + ((x * 5) % 6), 5, 1);
  // the frac tree at the right with its hose
  const tx = 174, ty = 90;
  R(c, "#4a525b", tx - 9, ty - 2, 18, 3); R(c, "#d6641a", tx - 3, ty - 40, 6, 38);
  for (const h of [0.35, 0.7]) { const hy = ty - 40 * h; R(c, "#d6641a", tx - 5, hy - 4, 10, 8); R(c, "#9aa4ad", tx - 10, hy - 1, 20, 2); disc(c, "#ef4444", tx - 11, hy, 3); disc(c, "#3b82f6", tx + 11, hy, 3); }
  R(c, "#c4231c", tx - 5, ty - 46, 10, 6); R(c, "#9aa4ad", tx - 2, ty - 52, 4, 6);
  // the truck: chassis and tires first, then the deck, the engine, the fluid end and the tractor
  const x = 4, y = 98;
  R(c, "#1b1e23", x + 2, y - 15, 148, 5);
  const wheel = (wx: number) => { disc(c, "#0d0d0f", x + wx, y - 6, 9); disc(c, "#2a2f38", x + wx, y - 6, 6); disc(c, "#a8b2bd", x + wx, y - 6, 3); R(c, "#d8dce0", x + wx - 1, y - 15, 2, 4); };
  for (const wx of [18, 32, 62, 100, 114, 140]) wheel(wx);
  R(c, "#2457b8", x + 6, y - 52, 70, 38); R(c, "#4a82e8", x + 6, y - 52, 70, 3); R(c, "#173f8a", x + 6, y - 19, 70, 5);                 // engine box
  for (let r = 0; r < 5; r++) R(c, "#173f8a", x + 12, y - 46 + r * 6, 44, 2);                                                           // louvers
  R(c, "#e9eef3", x + 6, y - 31, 70, 2); R(c, "#e5483b", x + 6, y - 28, 70, 3);                                                         // the stripes
  R(c, "#1b1e23", x + 6, y - 50, 6, 32); for (let r = 0; r < 6; r++) R(c, "#3a4048", x + 7, y - 48 + r * 5, 4, 2);                        // radiator
  R(c, "#1b1e23", x + 20, y - 66, 4, 16); R(c, "#555d66", x + 18, y - 68, 8, 3); R(c, "#1b1e23", x + 30, y - 62, 3, 12); R(c, "#555d66", x + 28, y - 64, 7, 3);   // stacks
  R(c, "#b8c2cc", x + 78, y - 50, 36, 34); R(c, "#8f98a2", x + 78, y - 50, 36, 3); R(c, "#d8dee6", x + 80, y - 47, 3, 28);               // the fluid end
  for (const px of [84, 94, 104]) { R(c, "#6b7480", x + px, y - 46, 7, 26); R(c, "#555d66", x + px, y - 46, 7, 3); R(c, "#c4231c", x + px + 1, y - 50, 5, 4); }
  R(c, "#e8c828", x + 108, y - 58, 5, 20); for (let k = 0; k < 4; k++) R(c, "#1b1e23", x + 108, y - 56 + k * 5, 5, 2);                    // yellow discharge iron
  line(c, "#e8c828", x + 110, y - 58, x + 148, y - 68, 2); line(c, "#1b1e23", x + 112, y - 58, x + 150, y - 68, 1);
  line(c, "#d8dce0", x + 150, y - 68, tx - 4, ty - 36, 1);                                                                                 // the iron to the tree
  R(c, "#d8dce0", x + 114, y - 54, 30, 40);                                                                                                // the tractor
  R(c, "#eef1f4", x + 116, y - 52, 26, 36); R(c, "#cfd4d8", x + 116, y - 22, 26, 6);
  R(c, "#9fd3e8", x + 132, y - 48, 10, 12); R(c, "#7fb3cc", x + 132, y - 38, 10, 2); R(c, "#2457b8", x + 116, y - 52, 14, 14);          // glass and sleeper
  R(c, "#e5483b", x + 116, y - 30, 26, 3); R(c, "#22262c", x + 142, y - 22, 6, 7); R(c, "#ffe9a8", x + 146, y - 30, 3, 5); glow(c, x + 150, y - 28, 10, "#fff0a0");
  R(c, "#c4231c", x + 116, y - 17, 3, 3); R(c, "#ffb02e", x + 8, y - 54, 3, 2); R(c, "#ffb02e", x + 30, y - 54, 3, 2); R(c, "#ffb02e", x + 52, y - 54, 3, 2);  // marker lights
  // exhaust smoke leaning away from the sun
  for (const [sx, sy, sr] of [[24, 68, 3], [28, 61, 4], [34, 54, 5], [41, 46, 6], [49, 38, 6]]) { c.save(); c.globalAlpha = 0.55; disc(c, "#cfd4d8", sx, sy + 2, sr); c.restore(); }
  finish(c);
}

/** draw one of the scenes onto a canvas element */
export function drawScene(cv: HTMLCanvasElement, scene: (c: C) => void) {
  cv.width = W; cv.height = H;
  const c = cv.getContext("2d")!; c.imageSmoothingEnabled = false; c.clearRect(0, 0, W, H);
  scene(c);
}

/** A night sky with a comet burning in from the upper left, drawn at any size (the hub backdrop). Pass a time in seconds to twinkle the stars and flicker the sparks. */
export function cometSky(c: C, w: number, h: number, t: number) {
  c.imageSmoothingEnabled = false;
  for (let y = 0; y < h; y += 2) R2(c, mix("#02030b", "#1a1236", Math.pow(y / h, 1.3)), 0, y, w, 2);
  for (let y = Math.floor(h * 0.72); y < h; y += 2) { c.fillStyle = "rgba(190,70,30," + (((y - h * 0.72) / (h * 0.28)) * 0.22).toFixed(3) + ")"; c.fillRect(0, y, w, 2); }   // a hot glow along the horizon
  // stars: a fixed scatter that twinkles
  const rs = rnd(7), n = Math.round((w * h) / 520);
  for (let i = 0; i < n; i++) {
    const x = rs() * w, y = rs() * h * 0.85, big = rs() < 0.08, warm = rs() < 0.25, ph = rs() * 6.28, sp = 0.6 + rs() * 1.6;
    c.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * sp + ph));
    R2(c, warm ? "#ffd8a0" : "#ffffff", x, y, big ? 2 : 1, big ? 2 : 1);
  }
  c.globalAlpha = 1;
  volcano(c, w, h, t);
  // the comet: head up on the left, the tail streaming away up and to the left
  const hx = w * 0.13, hy = h * 0.44, ang = Math.atan2(-0.5, -0.87), dx = Math.cos(ang), dy = Math.sin(ang), L = Math.max(w, h) * 0.55, rad = Math.max(5, Math.min(w, h) * 0.028);
  const rt = rnd(3), count = Math.round(Math.min(1600, (w * h) / 90));
  for (let i = 0; i < count; i++) {
    // each fleck streams away from the head and starts over at the rock, so the tail flows and ripples like the volcano's ash
    const ph = rt(), lat = rt() - 0.5, a = (ph + t * 0.06) % 1, d = Math.pow(a, 0.75) * L, spread = lat * (rad * 0.9 + d * 0.28) + Math.sin(t * 1.6 + i * 0.7 + d * 0.05) * d * 0.035, u = d / L;
    const col = u < 0.1 ? "#fff6d0" : u < 0.26 ? "#ffd070" : u < 0.5 ? "#ff9a30" : u < 0.78 ? "#e5481a" : "#7a2a1a";
    c.globalAlpha = Math.max(0.12, 1 - u * 0.85);
    R2(c, col, hx + dx * d - dy * spread, hy + dy * d + dx * spread, rt() < 0.35 ? 2 : 1, 1);
  }
  c.globalAlpha = 1;
  for (const [k, col] of [[7, "#fff0b0"], [5, "#ffb040"], [3, "#e5481a"]] as [number, string][]) for (let j = -2; j <= 2; j++) { c.globalAlpha = 0.5; line2(c, col, hx, hy + j * 1.6, hx + dx * L * (0.35 + k * 0.05), hy + dy * L * (0.35 + k * 0.05) + j * 2.4); }
  c.globalAlpha = 1;
  // the glow round the head and the rock itself
  for (const [m, col] of [[4.2, "rgba(255,90,20,0.10)"], [3.2, "rgba(255,130,30,0.16)"], [2.4, "rgba(255,180,60,0.24)"], [1.7, "rgba(255,226,140,0.34)"]] as [number, string][]) { c.fillStyle = col; for (let yy = -rad * m; yy <= rad * m; yy++) { const ww = Math.round(Math.sqrt(Math.max(0, (rad * m) ** 2 - yy * yy))); c.fillRect(hx - ww, hy + yy, ww * 2 + 1, 1); } }
  const nz = rnd(17), jag: number[] = []; for (let i = 0; i < 24; i++) jag.push(0.78 + nz() * 0.42);
  const rockR = (a: number) => { const f = ((a + Math.PI) / (Math.PI * 2)) * 24, i0 = Math.floor(f) % 24, i1 = (i0 + 1) % 24, k = f - Math.floor(f); return rad * (jag[i0] * (1 - k) + jag[i1] * k); };
  for (let yy = -rad * 1.5; yy <= rad * 1.5; yy++) for (let xx = -rad * 1.5; xx <= rad * 1.5; xx++) {
    const d = Math.hypot(xx, yy); if (d > rockR(Math.atan2(yy, xx))) continue;
    const l = Math.max(0, Math.min(1, 0.5 + 0.5 * ((xx * dx + yy * dy) / (d + 3)) * -1));
    R2(c, l > 0.78 ? "#ffcf70" : l > 0.62 ? "#e8802a" : l > 0.45 ? "#8a5236" : l > 0.3 ? "#5a3a2c" : "#2c1c1a", hx + xx, hy + yy, 1, 1);
  }
  // sparks and burning fragments breaking off, flickering
  const sr = rnd(23); for (let i = 0; i < 34; i++) { const d = rad * 1.5 + sr() * L * 0.3, an = ang + (sr() - 0.5) * 1.3; c.globalAlpha = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 5 + i * 1.7)); R2(c, sr() < 0.5 ? "#ffd070" : "#ff6a20", hx + Math.cos(an) * d, hy + Math.sin(an) * d, 1 + (sr() < 0.3 ? 1 : 0), 1); }
  c.globalAlpha = 1;
}
const R2 = (c: C, col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
const line2 = (c: C, col: string, x0: number, y0: number, x1: number, y1: number) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) R2(c, col, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 1, 1); };

/** an erupting volcano on the right: a dark cone, lava running down it, a crater glow, fountains of burning rock and a column of ash lit from below */
function volcano(c: C, w: number, h: number, t: number) {
  const px = w * 0.87, py = h * 0.56, bw = Math.max(w * 0.26, 44), rim = bw * 0.16;
  const half = (y: number) => bw * (0.16 + 0.84 * Math.pow((y - py) / (h - py), 0.72));
  // the glow the crater throws on the sky
  const fl = 0.85 + 0.15 * Math.sin(t * 7) + 0.05 * Math.sin(t * 13.3);
  for (const [m, a] of [[2.6, 0.05], [1.9, 0.08], [1.3, 0.12], [0.8, 0.18]] as [number, number][]) { c.fillStyle = "rgba(255,110,30," + (a * fl).toFixed(3) + ")"; const r = bw * m; for (let yy = -r; yy <= r * 0.5; yy++) { const ww = Math.round(Math.sqrt(Math.max(0, r * r - yy * yy))); c.fillRect(px - ww, py + yy, ww * 2 + 1, 1); } }
  // the ash column: puffs rising from the crater, spreading and cooling as they climb, looping
  const n = 150;
  for (let i = 0; i < n; i++) {
    const a = (t * 0.045 + i / n) % 1, sw = Math.sin(i * 12.9898) * 0.5 + Math.sin(i * 4.1) * 0.5, y = py - a * (py - h * 0.04), spread = rim * 0.5 + a * bw * 0.95, x = px + sw * spread + Math.sin(t * 0.3 + i) * a * 4;
    const r = 2 + a * bw * 0.2, hot = Math.max(0, 1 - a * 2.4);
    c.globalAlpha = Math.max(0, 0.62 * (1 - a * a));
    c.fillStyle = hot > 0.1 ? "rgb(" + Math.round(70 + 185 * hot) + "," + Math.round(34 + 60 * hot) + "," + Math.round(36 - 10 * hot) + ")" : "#2c1c20";
    for (let yy = -r; yy <= r; yy += 1) { const ww = Math.round(Math.sqrt(Math.max(0, r * r - yy * yy))); c.fillRect(Math.round(x - ww), Math.round(y + yy), ww * 2 + 1, 1); }
  }
  c.globalAlpha = 1;
  // the cone, with its two rims catching the glow
  for (let y = Math.floor(py); y < h; y++) {
    const hw = half(y); c.fillStyle = "#0b0608"; c.fillRect(Math.round(px - hw), y, Math.round(hw * 2), 1);
    c.fillStyle = "rgba(255,110,40," + (0.5 * fl * Math.max(0, 1 - (y - py) / (h * 0.25))).toFixed(3) + ")"; c.fillRect(Math.round(px - hw), y, 1, 1); c.fillRect(Math.round(px + hw) - 1, y, 1, 1);
  }
  // lava running down the slopes
  for (const [k, sd] of [[-0.6, 1], [0.15, 2], [0.7, 3]] as [number, number][]) {
    for (let y = Math.floor(py); y < py + (h - py) * (0.55 + sd * 0.1); y++) {
      const u = (y - py) / (h - py), x = px + k * half(y) + Math.sin(y * 0.35 + sd) * 1.6;
      c.globalAlpha = (0.55 + 0.45 * Math.sin(t * 3 + y * 0.2 + sd)) * (1 - u * 0.9);
      R2(c, u < 0.2 ? "#ffd070" : u < 0.45 ? "#ff8a2a" : "#d63a10", x, y, 1 + (u < 0.15 ? 1 : 0), 1);
    }
  }
  c.globalAlpha = 1;
  // fountains of burning rock thrown up and falling back
  for (let i = 0; i < 46; i++) {
    const per = 2.4 + (i % 5) * 0.3, tau = ((t + i * 0.37) % per) / per, vx = (Math.sin(i * 7.7) * 0.5) * bw * 0.9, vy = (0.55 + (i % 7) * 0.07) * h * 0.5;
    const x = px + vx * tau, y = py - vy * tau + vy * 1.9 * tau * tau * 0.55;
    c.globalAlpha = Math.max(0, 1 - tau * 0.85);
    R2(c, tau < 0.3 ? "#fff0b0" : tau < 0.65 ? "#ffa030" : "#e5481a", x, y, tau < 0.4 ? 2 : 1, tau < 0.4 ? 2 : 1);
  }
  c.globalAlpha = 1;
  // now and then lightning in the ash
  if (Math.sin(t * 1.3 + 2) > 0.985 || Math.sin(t * 2.1) > 0.992) { let x = px + (Math.sin(t * 40) * 0.3) * bw, y = py - h * 0.18; for (let s = 0; s < 8; s++) { const nx = x + Math.sin(s * 3.1 + t * 90) * 4, ny = y - 4; c.globalAlpha = 0.9; line2(c, "#dfeaff", x, y, nx, ny); x = nx; y = ny; } c.globalAlpha = 1; }
}
