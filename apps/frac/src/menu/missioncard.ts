/** The card that introduces a mission: a pixel scene, what the job is, and ACTIVATE or LATER.
 *  The scenes are drawn to the same standard as the drilling game's cards: 192x108 pixels, a graded sky, layers of depth, scanlines. */
import { MISSIONS, type Mission, type MissionId } from "../missions.ts";

import { W, H, R, rnd, mix, sky, ground, disc, line, glow, cloud, hills, stars, finish, type C } from "@rcmh2/ui/pixelart";
interface Who { shirt: string; pants: string; hat?: string | null; skin?: string; overalls?: boolean; glasses?: boolean; hair?: string; arm?: "down" | "up" | "point" | "hold" | "wave"; flip?: boolean }
/** a person, feet at (x, y), about 30 pixels tall at scale 1 */
function person(c: C, x: number, y: number, o: Who, s = 1) {
  const skin = o.skin ?? "#dda57c", f = o.flip ? -1 : 1;
  const P = (col: string, dx: number, top: number, w: number, h: number) => R(c, col, x + (f < 0 ? -dx - w : dx) * s, y - top * s, w * s, h * s);
  P("#2a1c12", -5, 3, 4, 3); P("#2a1c12", 1, 3, 4, 3);
  P(o.pants, -5, 15, 4, 12); P(o.pants, 1, 15, 4, 12);
  P(o.shirt, -6, 28, 12, 13);
  if (o.overalls) { P(o.pants, -5, 22, 10, 8); P(o.pants, -4, 28, 2, 6); P(o.pants, 2, 28, 2, 6); P("#d9b13a", -4, 23, 1, 1); P("#d9b13a", 3, 23, 1, 1); P(mix(o.pants, "#000000", 0.25), -2, 21, 4, 3); }
  const arm = o.arm ?? "down";
  if (arm === "down") { P(o.shirt, -8, 27, 2, 11); P(o.shirt, 6, 27, 2, 11); P(skin, -8, 17, 2, 2); P(skin, 6, 17, 2, 2); }
  else if (arm === "up") { P(o.shirt, -8, 27, 2, 11); P(skin, -8, 17, 2, 2); P(o.shirt, 6, 36, 2, 10); P(skin, 6, 38, 2, 3); }
  else if (arm === "point") { P(o.shirt, -8, 27, 2, 11); P(skin, -8, 17, 2, 2); P(o.shirt, 6, 26, 9, 2); P(skin, 15, 26, 2, 2); }
  else if (arm === "wave") { P(o.shirt, -8, 27, 2, 11); P(skin, -8, 17, 2, 2); P(o.shirt, 6, 31, 2, 7); P(o.shirt, 8, 34, 2, 3); P(skin, 8, 38, 3, 3); }
  else { P(o.shirt, -8, 26, 3, 8); P(o.shirt, 5, 26, 3, 8); P(skin, -5, 20, 3, 2); P(skin, 3, 20, 3, 2); }
  P(skin, -4, 36, 8, 8);
  if (o.hat) { P(o.hat, -5, 41, 10, 5); P(mix(o.hat, "#000000", 0.18), -6, 37, 12, 2); P(mix(o.hat, "#ffffff", 0.45), -2, 40, 3, 1); } else P(o.hair ?? "#3a281a", -4, 38, 8, 3);
  if (o.glasses) { P("#1c2530", -4, 34, 3, 2); P("#1c2530", 1, 34, 3, 2); P("#1c2530", -1, 33, 2, 1); } else { P("#1a1008", -2, 33, 1, 1); P("#1a1008", 1, 33, 1, 1); }
  P("#8a4a3a", -1, 30, 2, 1);
}
/** Floyd: cream shirt, blue bib overalls, white hard hat, round glasses */
const FLOYD: Who = { shirt: "#e6dfc8", pants: "#2f5f95", hat: "#f4f4f4", overalls: true, glasses: true };
const hand = (shirt: string, hat: string | null, o: Partial<Who> = {}): Who => ({ shirt, pants: "#27384a", hat, ...o });

/** a frac pump trailer facing right: engine box, fluid end, tractor cab, a stack with smoke */
function pumper(c: C, x: number, y: number, o: { body?: string; cab?: string; alarm?: boolean; smoke?: boolean } = {}) {
  const body = o.body ?? "#2457b8", cab = o.cab ?? "#eef1f4";
  R(c, "#22262c", x, y - 8, 66, 4);
  R(c, "#3a3f46", x + 4, y - 11, 34, 3); R(c, body, x + 2, y - 24, 36, 14); R(c, mix(body, "#ffffff", 0.25), x + 2, y - 24, 36, 2); R(c, "#e9eef3", x + 2, y - 17, 36, 1);
  R(c, "#a8b2bd", x + 40, y - 20, 12, 10); R(c, "#6b7480", x + 40, y - 20, 12, 2); for (const vx of [42, 46, 50]) R(c, "#c4231c", x + vx, y - 23, 2, 4);
  R(c, cab, x + 54, y - 22, 14, 14); R(c, mix(cab, "#000000", 0.15), x + 54, y - 10, 14, 2); R(c, "#9fd3e8", x + 60, y - 20, 7, 6); R(c, "#22262c", x + 66, y - 12, 3, 4);
  R(c, "#1b1e23", x + 12, y - 33, 3, 10); R(c, "#555d66", x + 11, y - 34, 5, 2);
  for (const wx of [8, 20, 58]) { disc(c, "#0d0d0f", x + wx, y - 4, 5); disc(c, "#8a929c", x + wx, y - 4, 2); }
  if (o.smoke) { glow(c, x + 14, y - 42, 8, "#aab4be"); disc(c, "#cfd4d8", x + 17, y - 46, 4); disc(c, "#9aa4ad", x + 22, y - 53, 5); }
  if (o.alarm) { disc(c, "#ff3a2a", x + 30, y - 28, 3); glow(c, x + 30, y - 28, 9, "#ff5a4a"); }
}
/** a sand truck facing right: a round pneumatic tank with cone hoppers under it */
function sander(c: C, x: number, y: number, o: { body?: string } = {}) {
  const body = o.body ?? "#2457b8";
  R(c, "#22262c", x, y - 8, 64, 2);
  for (const hx of [9, 19, 29]) for (let k = 0; k < 7; k++) R(c, "#a8b2bd", x + hx + k * 0.7, y - 13 + k, 10 - k * 1.4, 1);
  R(c, "#cfd7df", x + 4, y - 26, 36, 13); R(c, "#cfd7df", x + 2, y - 24, 40, 9); R(c, "#f4f7fa", x + 4, y - 24, 36, 2); R(c, "#98a2ad", x + 4, y - 15, 36, 2);
  for (const sx of [13, 23, 33]) R(c, "#98a2ad", x + sx, y - 26, 1, 13);
  for (const hx of [10, 20, 30]) R(c, "#6b7480", x + hx, y - 28, 4, 2);
  line(c, "#6b7480", x, y - 6, x + 4, y - 26, 1); line(c, "#6b7480", x + 3, y - 6, x + 6, y - 24, 1);
  R(c, body, x + 44, y - 20, 16, 13); R(c, "#9fd3e8", x + 52, y - 18, 7, 6); R(c, "#22262c", x + 59, y - 11, 4, 4); R(c, "#aab4be", x + 43, y - 27, 2, 8);
  for (const wx of [6, 15, 44, 56]) { disc(c, "#0d0d0f", x + wx, y - 4, 4); disc(c, "#8a929c", x + wx, y - 4, 1); }
}
/** a frac tree: stacked valves with a colored cap, base at (x, y) */
function tree(c: C, x: number, y: number, col: string, h = 28) {
  R(c, "#4a525b", x - 6, y - 2, 12, 2); R(c, "#d6641a", x - 2, y - h, 4, h - 2);
  for (const k of [0.3, 0.6]) { const hy = y - h * k; R(c, "#d6641a", x - 4, hy - 3, 8, 6); R(c, "#9aa4ad", x - 8, hy - 1, 16, 2); disc(c, col, x - 9, hy, 2); disc(c, col, x + 9, hy, 2); }
  R(c, col, x - 4, y - h - 4, 8, 4);
}
function silo(c: C, x: number, y: number, h: number, w = 12) {
  R(c, "#e9eef3", x, y - h, w, h - 8); R(c, "#b8c2cc", x + w - 3, y - h, 3, h - 8); R(c, "#cfd7df", x - 1, y - h, w + 2, 2);
  for (let k = 0; k < 8; k++) R(c, "#c5ced8", x + k * (w / 8), y - h + 2, 1, h - 10);
  for (let k = 0; k < 8; k++) R(c, "#e9eef3", x + k * (w / 8) + 1, y - 8 - k * 1, Math.max(1, w - 2 - k * (w / 4)), 1);
  R(c, "#6b7480", x + w / 2 - 1, y - 6, 2, 6);
}
function wellhead(c: C, x: number, y: number) { R(c, "#4a525b", x - 8, y - 2, 16, 2); R(c, "#d6641a", x - 3, y - 18, 6, 16); R(c, "#9aa4ad", x - 8, y - 12, 16, 3); R(c, "#c4231c", x - 5, y - 21, 10, 4); R(c, "#9aa4ad", x - 8, y - 6, 16, 3); }
function derrick(c: C, x: number, base: number, h: number, col = "#2a2f38", hi = "#e8a21c") {
  for (let i = 0; i < h; i++) { const hw = 2 + (h - i) * 0.26; R(c, col, x - hw, base - i, 2, 1); R(c, col, x + hw - 1, base - i, 2, 1); if (i % 9 === 0) R(c, col, x - hw, base - i, hw * 2, 1); }
  R(c, hi, x - 3, base - h - 3, 6, 3); R(c, "#ff4a3a", x - 1, base - h - 6, 2, 3);
}
const flamingo = (c: C, x: number, y: number) => { R(c, "#ff6fae", x, y - 10, 3, 9); R(c, "#ff6fae", x - 3, y - 16, 8, 6); R(c, "#ff6fae", x + 3, y - 22, 2, 8); disc(c, "#ff6fae", x + 4, y - 23, 2); R(c, "#1a1008", x + 5, y - 24, 1, 1); R(c, "#ffd24a", x + 6, y - 22, 3, 1); R(c, "#ff6fae", x + 1, y - 1, 1, 8); R(c, "#ff6fae", x - 2, y - 14, 5, 2); };
const text = (c: C, s: string, x: number, y: number, col: string, px = 7) => { c.fillStyle = col; c.font = `${px}px "Press Start 2P", monospace`; c.textBaseline = "top"; c.fillText(s, Math.round(x), Math.round(y)); };

const SCENES: Record<MissionId, (c: C) => void> = {
  // Bernice at the gate shack, a striped gate arm, and Floyd signing the sheet
  sign: (c) => {
    sky(c, "#3a3f78", "#f29a62"); disc(c, "#ffd88a", 168, 52, 10); glow(c, 168, 52, 26, "#ffb86a"); stars(c, 26, 30, 7);
    hills(c, "#5a4a6e", 74, 12, 3, 6); derrick(c, 150, 74, 34, "#1c2030"); glow(c, 150, 38, 6, "#ff8a30");
    ground(c, "#7a5a40", 74, "#8a6a4c"); R(c, "#9a7a58", 0, 92, W, 16);
    R(c, "#5a6270", 14, 44, 58, 36); R(c, "#3a4250", 10, 40, 66, 6); R(c, "#4a5260", 14, 44, 58, 2);
    R(c, "#ffe9a8", 22, 52, 18, 12); R(c, "#9fd3e8", 24, 54, 14, 8); R(c, "#e8a21c", 46, 56, 16, 24); R(c, "#c9870c", 46, 56, 16, 2);
    glow(c, 31, 58, 14, "#ffd88a");
    R(c, "#e8a21c", 78, 36, 4, 44); for (let i = 0; i < 8; i++) R(c, i % 2 ? "#1b1e23" : "#e8a21c", 82 + i * 6, 38, 6, 4);
    R(c, "#e9eef3", 14, 36, 24, 4); R(c, "#c4231c", 14, 36, 4, 4);
    person(c, 52, 84, hand("#7a3b8a", "#eef1f4", { glasses: true, arm: "point" }), 0.95);
    person(c, 112, 94, { ...FLOYD, arm: "hold" }, 1.05);
    R(c, "#c9a46a", 98, 72, 16, 13); R(c, "#f4efe0", 100, 74, 12, 10); line(c, "#2457b8", 101, 80, 110, 78); R(c, "#2457b8", 102, 82, 5, 1);
    R(c, "#2a2f38", 150, 80, 22, 4); disc(c, "#17191d", 156, 88, 5); disc(c, "#17191d", 168, 88, 5); R(c, "#b3231c", 150, 70, 22, 10); R(c, "#9fd3e8", 162, 72, 8, 5);
  },
  // up the wellbore: a cutaway of the earth, the casing, the gun and its perf flashes
  wireline: (c) => {
    sky(c, "#4a6ea8", "#cfe0ee", 26); cloud(c, 22, 10, 28); cloud(c, 120, 8, 34); ground(c, "#a08a58", 26);
    const r = rnd(8);
    for (let y = 30; y < H; y++) { const band = Math.floor((y - 30) / 11), col = ["#8a6446", "#6a5036", "#a08a5c", "#4a3a2c", "#7a6a4a", "#5a4630", "#3a2e26"][band % 7]; R(c, col, 0, y, W, 1); }
    for (let i = 0; i < 160; i++) R(c, i % 3 ? "#00000033" : "#ffffff22", r() * W, 30 + r() * 78, 2, 1);
    R(c, "#6a727c", 84, 26, 24, 82); R(c, "#9aa4ad", 86, 26, 3, 82); R(c, "#1a2230", 92, 26, 12, 82); R(c, "#2b3646", 94, 26, 2, 82);
    for (let y = 40; y < H; y += 14) R(c, "#8f98a2", 84, y, 24, 2);
    R(c, "#d8dce0", 97, 26, 2, 52);   // the cable
    R(c, "#bfc6ce", 90, 78, 16, 22); R(c, "#7d8791", 90, 78, 16, 3); for (let k = 0; k < 5; k++) { R(c, "#444b54", 91, 82 + k * 4, 14, 1); }
    for (const [px, dy, dir] of [[84, 82, -1], [84, 90, -1], [108, 86, 1], [108, 94, 1]] as number[][]) { for (let k = 0; k < 14; k++) R(c, k < 4 ? "#fff6c8" : k < 8 ? "#ffb02e" : "#ff6a14", px + dir * k * 2 - (dir < 0 ? 1 : 0), dy + Math.sin(k) * (k > 6 ? 1 : 0), 2, 2); glow(c, px + dir * 4, dy, 8, "#ffd070"); }
    R(c, "#e9eef3", 12, 8, 34, 16); R(c, "#2457b8", 12, 8, 34, 5); R(c, "#9fd3e8", 36, 12, 8, 6); disc(c, "#0d0d0f", 20, 25, 4); disc(c, "#0d0d0f", 38, 25, 4); disc(c, "#cfd4d8", 56, 14, 5); line(c, "#d8dce0", 56, 14, 97, 26);
    person(c, 160, 28, hand("#3a3a3a", "#e8b923", { arm: "wave" }), 0.9);
  },
  // four wells, four colors, six levers each
  manifold: (c) => {
    sky(c, "#1d2a52", "#e8905a", 60); stars(c, 20, 28, 11); hills(c, "#3a2f4a", 58, 10, 5);
    ground(c, "#6a5238", 58, "#7a6246"); R(c, "#4a4038", 0, 84, W, 24);
    const cols = ["#ef4444", "#22c55e", "#3b82f6", "#eab308"];
    cols.forEach((col, i) => { const x = 22 + i * 44; tree(c, x, 62, col, 26); line(c, col, x, 62, x, 70, 2); });
    R(c, "#3b4350", 6, 78, 180, 8); R(c, "#7d8791", 6, 78, 180, 2); R(c, "#252b33", 6, 85, 180, 2);
    cols.forEach((col, i) => {
      const x = 22 + i * 44; R(c, "#3b4350", x - 3, 66, 6, 14); R(c, "#7d8791", x - 4, 76, 8, 3);
      R(c, col, x - 8, 86, 16, 3); R(c, "#d8dce0", x - 1, 86, 2, 10); disc(c, col, x, 98, 6); disc(c, "#1a1008", x, 98, 3); R(c, "#e9eef3", x - 1, 92, 2, 12); R(c, "#e9eef3", x - 6, 97, 12, 2);
      disc(c, "#e9eef3", x + 14, 72, 5); disc(c, "#101a2c", x + 14, 72, 4); line(c, col, x + 14, 72, x + 17, 69);
    });
    person(c, 176, 106, hand("#b3231c", "#e8b923", { arm: "point", flip: true }), 0.9);
  },
  // a row of pumps, one on fire, one steaming, Gears with a wrench
  pumprow: (c) => {
    sky(c, "#3a2c3e", "#d0805a"); disc(c, "#ffb86a", 150, 50, 12); glow(c, 150, 50, 30, "#ff9a50"); hills(c, "#5a3a4a", 74, 10, 21);
    ground(c, "#6a4a34", 74, "#7a5a44"); R(c, "#5a4030", 0, 92, W, 16);
    pumper(c, -14, 90, { smoke: true }); pumper(c, 54, 96, { alarm: true, body: "#2a62c8" }); pumper(c, 124, 90, { body: "#1f4a98" });
    for (let k = 0; k < 8; k++) R(c, "#cfd4d8", 66 + (k % 3) * 2, 48 - k * 4, 3, 3);
    person(c, 34, 108, hand("#3a3a3a", "#e8b923", { arm: "up" }), 0.95); R(c, "#9aa4ad", 44, 74, 2, 9); R(c, "#9aa4ad", 42, 72, 6, 3);
    for (const [x, y] of [[88, 70], [104, 72]]) { R(c, "#ffb02e", x, y, 2, 2); }
  },
  // sand trucks: one stuck, one asleep, one flat, silos full of the stuff behind
  sandtrucks: (c) => {
    sky(c, "#6aa8d8", "#f0dca0", 74); disc(c, "#fff6c8", 24, 22, 8); glow(c, 24, 22, 26, "#fff0a0"); cloud(c, 96, 18, 36); cloud(c, 150, 30, 24);
    for (const [x, w, h] of [[140, 56, 30], [100, 40, 20]] as number[][]) for (let dy = 0; dy < h; dy++) R(c, "#d8bd7e", x - (w * (h - dy)) / (2 * h), 72 - dy, (w * (h - dy)) / h, 1);
    for (const [i, h] of [[0, 46], [1, 52], [2, 40]] as number[][]) silo(c, 12 + i * 16, 76, h);
    ground(c, "#d0b274", 74, "#e0c484"); R(c, "#a88a56", 0, 88, W, 20); for (let x = 0; x < W; x += 12) R(c, "#c4a468", x, 96, 6, 1);
    sander(c, 98, 92); c.save(); c.translate(28, 100); sander(c, -10, 0); c.restore();
    R(c, "#ef4444", 112, 38, 4, 10); R(c, "#ef4444", 112, 52, 4, 4);
    person(c, 168, 104, hand("#a88a42", "#c9a24a", { arm: "wave", flip: true }), 0.9);
    text(c, "Z", 160, 60, "#ffffff", 7); text(c, "Z", 168, 52, "#ffffff", 6); text(c, "Z", 174, 46, "#ffffff", 5);
    disc(c, "#0d0d0f", 6, 100, 5); line(c, "#f4c04a", 100, 100, 64, 94, 1);
  },
  // the data van at night: the screens wall, HoleTruth, Preston and Floyd
  pump: (c) => {
    R(c, "#0e131b", 0, 0, W, H); R(c, "#171f2b", 0, 0, W, 62); for (let y = 0; y < 62; y += 2) R(c, mix("#1b2636", "#0e131b", y / 62), 0, y, W, 2);
    const screen = (x: number, y: number, w: number, h: number, kind: number) => {
      R(c, "#06090d", x - 2, y - 2, w + 4, h + 4); R(c, "#0b1420", x, y, w, h);
      if (kind === 0) { for (const [col, base, amp] of [["#ef4444", 0.3, 4], ["#3b82f6", 0.5, 3], ["#eab308", 0.7, 5]] as [string, number, number][]) for (let px = 0; px < w; px += 2) R(c, col, x + px, y + h * base + Math.sin(px / 6 + base * 9) * amp + (px > w * 0.7 ? (px - w * 0.7) / 6 : 0), 2, 2); }
      else if (kind === 1) { for (let k = 0; k < 14; k++) { const bh = 4 + ((k * 7) % 14); R(c, k % 3 ? "#6ff08c" : "#4ad8ff", x + 3 + k * 4, y + h - 3 - bh, 3, bh); } }
      else { disc(c, "#1f2c3a", x + w / 2, y + h / 2, h / 2 - 2); disc(c, "#06090d", x + w / 2, y + h / 2, h / 2 - 4); line(c, "#ffd24a", x + w / 2, y + h / 2, x + w / 2 + 6, y + h / 2 - 7, 2); }
      glow(c, x + w / 2, y + h / 2, w * 0.7, "#2a6aa8");
    };
    screen(10, 10, 70, 40, 0); screen(84, 10, 46, 40, 1); screen(134, 10, 48, 40, 2);
    R(c, "#2a3340", 0, 66, W, 8); R(c, "#4a5565", 0, 66, W, 2); R(c, "#10151c", 0, 74, W, 34);
    R(c, "#1f2733", 20, 70, 110, 5); for (let k = 0; k < 18; k++) R(c, "#3a4656", 24 + k * 6, 71, 4, 2);
    R(c, "#3a2a1c", 148, 86, 14, 10); R(c, "#f4efe0", 150, 84, 10, 2); disc(c, "#b9c2cc", 154, 80, 2); R(c, "#d8dce0", 153, 82, 2, 4);
    R(c, "#1a1e25", 78, 66, 36, 26); R(c, "#252b35", 76, 88, 40, 5); R(c, "#10151c", 92, 92, 8, 16);
    person(c, 96, 106, { ...FLOYD, arm: "hold" }, 1.15);
    person(c, 164, 108, hand("#2b4a66", null, { glasses: true, arm: "point", flip: true, hair: "#2a1c10" }), 1.05);
    for (let k = 0; k < 40; k++) R(c, "rgba(120,190,255,.10)", (k * 29) % W, 66 + ((k * 13) % 40), 1, 1);
  },
};

/** the finale's card: Mount Pettibone is waking up */
function drawFinale(c: C) {
  sky(c, "#10040a", "#8a2a14", 70); const r = rnd(4); for (let i = 0; i < 40; i++) R(c, "#ffd8a0", r() * W, r() * 24, 1, 1);
  for (let k = 0; k < 6; k++) { glow(c, 70 + k * 12, 18 + (k % 3) * 4, 22 + k * 3, k % 2 ? "#6a2a20" : "#4a1a18"); }
  for (let i = 0; i < 60; i++) R(c, "#3a2220", 54 + r() * 80, 4 + r() * 26, 2 + r() * 8, 2);
  hills(c, "#2a1410", 78, 14, 9, 6);
  for (let y = 36; y < 92; y++) { const w = 10 + (y - 36) * 1.3; R(c, y < 54 ? "#3a2a24" : y < 74 ? "#4a362c" : "#2e211b", 96 - w, y, w * 2, 1); }
  R(c, "#ff9a2a", 84, 32, 24, 5); R(c, "#ffd060", 88, 32, 16, 3); glow(c, 96, 33, 20, "#ff7a1a");
  for (const [x, y, h, w] of [[92, 37, 34, 3], [102, 37, 44, 3], [84, 46, 36, 2], [110, 48, 30, 3], [96, 50, 38, 2]] as number[][]) { R(c, "#ff5a10", x, y, w, h); R(c, "#ffb02e", x + 1, y, 1, h - 8); glow(c, x + 1, y + h, 5, "#ff6a14"); }
  for (let k = 0; k < 50; k++) R(c, k % 3 ? "#ff8a2a" : "#ffd060", 60 + ((k * 37) % 76), 6 + ((k * 53) % 40), 2, 2);
  line(c, "#cfe6ff", 140, 4, 128, 22); line(c, "#cfe6ff", 128, 22, 136, 24); line(c, "#cfe6ff", 136, 24, 124, 44); glow(c, 126, 44, 10, "#9fd0ff");
  ground(c, "#1a1410", 92, "#2a2018"); R(c, "#4a4038", 0, 96, W, 12);
  pumper(c, 10, 100, { body: "#1f4a98" }); disc(c, "#1a1008", 168, 88, 0);
  person(c, 160, 104, { ...FLOYD, arm: "up" }, 0.95);
  R(c, "#1b1e23", 134, 72, 14, 3); R(c, "#e8ecef", 130, 71, 6, 1); R(c, "#e8ecef", 146, 71, 6, 1); disc(c, "#ff3a2a", 141, 76, 1);
}

/** the side missions */
const SIDE_SCENES: Record<string, (c: C) => void> = {
  // a whiteboard of arithmetic that does not add up, and Floyd explaining it
  hours: (c) => {
    R(c, "#3a4452", 0, 0, W, H); R(c, "#8a6446", 0, 92, W, 20);
    R(c, "#9aa4ad", 20, 10, 118, 72); R(c, "#f4f7fa", 23, 13, 112, 66);
    text(c, "22 HRS", 30, 20, "#1f3f8f", 7); text(c, "+ WEATHER", 30, 33, "#1b7f3a", 6); text(c, "+ VIBES", 30, 45, "#c62828", 6); line(c, "#14100c", 28, 56, 108, 56, 1); text(c, "= 24.4", 30, 62, "#14100c", 9);
    line(c, "#c62828", 100, 40, 124, 22, 2); line(c, "#c62828", 124, 22, 118, 23, 2); line(c, "#c62828", 124, 22, 123, 28, 2);
    person(c, 164, 106, { ...FLOYD, arm: "point" }, 1.1);
  },
  // all-electric and it works: white fleet, capacitor banks half hidden behind a hay bale, and Floyd with a camera
  arc: (c) => {
    sky(c, "#4a5a9a", "#f2b080"); stars(c, 14, 24, 2); hills(c, "#6a5a6e", 66, 8, 6); ground(c, "#9a8a6a", 66, "#aa9a7a");
    R(c, "#e9ecef", 74, 4, 8, 56); disc(c, "#7fefff", 78, 4, 7); glow(c, 78, 6, 18, "#7fefff");
    for (let i = 0; i < 3; i++) { R(c, "#f4f7fa", 8 + i * 28, 42, 24, 22); R(c, "#7fefff", 8 + i * 28, 42, 24, 3); R(c, "#2a3340", 12 + i * 28, 50, 8, 6); disc(c, "#0d0d0f", 14 + i * 28, 66, 4); disc(c, "#0d0d0f", 24 + i * 28, 66, 4); }
    R(c, "#9aa4ad", 0, 74, W, 34); R(c, "#7d8791", 0, 74, W, 2);
    for (let i = 0; i < 3; i++) { const x = 112 + i * 24; R(c, "#f4f7fa", x, 56, 20, 16); R(c, "#7ad86a", x, 66, 20, 2); for (let k = 0; k < 2; k++) { R(c, "#9aa4ad", x + 3 + k * 9, 46, 6, 10); R(c, "#c8763a", x + 4 + k * 9, 43, 4, 3); } glow(c, x + 10, 42, 9, "#7fefff"); }
    const r = rnd(12); for (let k = 0; k < 18; k++) { const x0 = 16 + r() * 100, y0 = 70 + r() * 6; line(c, k % 3 ? "#ff7a1a" : "#f4c04a", x0, y0, 118 + r() * 60, 66 + r() * 8, 1); }
    R(c, "#c9a24a", 90, 66, 22, 16); R(c, "#e8c868", 90, 66, 22, 3); for (let k = 0; k < 8; k++) R(c, "#a8832e", 92 + k * 2, 70, 1, 12);
    person(c, 164, 106, { ...FLOYD, arm: "hold" }, 1.1); R(c, "#8a6446", 154, 88, 10, 12); R(c, "#2a2f36", 154, 86, 12, 8); disc(c, "#7fefff", 160, 90, 2);
  },
  // the frac pond, a flamingo and something on the hook that is not a fish
  pond: (c) => {
    sky(c, "#f08a55", "#f6c488", 52); disc(c, "#fff0b0", 150, 46, 11); glow(c, 150, 46, 28, "#ffd890"); hills(c, "#7a4a58", 52, 10, 31);
    for (let y = 52; y < 92; y += 2) R(c, mix("#7ad8c8", "#2f6f73", (y - 52) / 40), 0, y, W, 2);
    for (let k = 0; k < 24; k++) R(c, "#ffffff", 8 + k * 8 + ((k * 7) % 5), 54 + ((k * 11) % 36), 6, 1);
    R(c, "#3f6aa8", 10, 34, 26, 22); R(c, "#2a4a78", 10, 34, 26, 3); R(c, "#8ab0d8", 12, 38, 22, 2);
    R(c, "#8a6446", 0, 92, W, 16); R(c, "#6a4a30", 0, 92, W, 3); for (let x = 0; x < W; x += 8) R(c, "#9a7456", x, 98, 4, 1);
    flamingo(c, 138, 80); line(c, "#ff6fae", 138, 80, 141, 90, 1);
    person(c, 40, 104, { ...FLOYD, arm: "hold" }, 1.05); line(c, "#5a3a1a", 50, 82, 100, 56, 1); for (let k = 0; k < 40; k++) R(c, "#f4f7fa", 100 + k * 0.3, 56 + k * 0.7, 1, 1);
    R(c, "#e5483b", 102, 80, 3, 3); R(c, "#5a3a1a", 110, 84, 8, 5); R(c, "#2a1c12", 114, 80, 4, 6); R(c, "#2a1c12", 108, 88, 10, 2);
  },
  // the sand mine: dunes, a conveyor, three pile sizes
  mine: (c) => {
    sky(c, "#8fc0e8", "#e8f0f4", 90); cloud(c, 30, 14, 30); cloud(c, 130, 22, 22);
    for (const [x, w, h, col] of [[28, 70, 44, "#d8bd7e"], [100, 80, 58, "#e0c486"], [170, 52, 34, "#c9a86a"]] as [number, number, number, string][]) for (let dy = 0; dy < h; dy++) R(c, col, x - (w * (h - dy)) / (2 * h), 92 - dy, (w * (h - dy)) / h, 1);
    ground(c, "#c9a86a", 88, "#d8b87a");
    for (let i = 0; i < 3; i++) { for (let dy = 0; dy < 12 - i * 2; dy++) R(c, ["#c9a86a", "#b89858", "#a88848"][i], 20 + i * 30 - (10 - dy) * 0.9 - i * 0, 106 - dy, (10 - dy) * 1.8 + 4 + i, 1); }
    line(c, "#4a525b", 100, 90, 168, 28, 4); line(c, "#7d8791", 100, 88, 168, 26, 1); for (let k = 0; k < 8; k++) R(c, "#5a636d", 108 + k * 8, 82 - k * 7.5, 2, 5);
    R(c, "#e8b923", 160, 24, 14, 6); R(c, "#6b6f76", 156, 34, 22, 8); R(c, "#4a525b", 160, 40, 14, 2);
    disc(c, "#6b6f76", 128, 60, 3); R(c, "#e9d9ae", 140, 52, 6, 4);
    person(c, 70, 106, { ...FLOYD, arm: "hold" }, 1); R(c, "#9aa4ad", 78, 86, 14, 2); R(c, "#6b7480", 78, 86, 14, 1);
    R(c, "#b3231c", 150, 80, 22, 10); R(c, "#2a2f36", 156, 76, 12, 6); disc(c, "#0d0d0f", 156, 92, 4); disc(c, "#0d0d0f", 168, 92, 4);
  },
  // the solar farm under dust, with the dust cloud rolling in
  solar: (c) => {
    sky(c, "#c98a4a", "#f0c488", 60); disc(c, "#fff0b0", 40, 30, 9); glow(c, 40, 30, 26, "#ffe0a0"); ground(c, "#a8783f", 62, "#b88a4f");
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const x = 6 + i * 31 - r * 2, y = 58 + r * 13, dusty = (i + r * 2) % 3; R(c, "#cfd4d8", x, y, 28, 10); R(c, dusty ? "#a08a68" : "#1f3a6e", x + 1, y + 1, 26, 8); if (!dusty) for (let k = 0; k < 5; k++) R(c, "#3a5a98", x + 1 + k * 5, y + 1, 1, 8); R(c, "#4a525b", x + 12, y + 10, 3, 2); }
    for (let k = 0; k < 6; k++) { glow(c, 150 + k * 6, 34 + (k % 2) * 6, 34 - k * 2, "#c4944c"); }
    for (let i = 0; i < 60; i++) R(c, "#e6c896", 90 + ((i * 37) % 100), 14 + ((i * 13) % 60), 8, 1);
    person(c, 52, 106, { ...FLOYD, arm: "up" }, 1.1); R(c, "#d8dce0", 56, 64, 12, 4); R(c, "#e8ecef", 56, 62, 10, 2);
    R(c, "#10151c", 150, 86, 30, 14); R(c, "#6ff08c", 154, 90, 22, 6); text(c, "4W", 158, 91, "#10151c", 5);
  },
  // an offset pumpjack and its rods launched into the sky; goats look up; Mrs. Pettibone scores it
  jacks: (c) => {
    sky(c, "#79b4e6", "#d8e8f2", 66); cloud(c, 120, 20, 30); cloud(c, 20, 36, 26); ground(c, "#b08555", 66, "#c09565");
    R(c, "#33383f", 24, 56, 6, 18); R(c, "#2457b8", 8, 50, 44, 6); R(c, "#b3231c", 6, 52, 10, 12); disc(c, "#33383f", 40, 52, 5); line(c, "#33383f", 26, 74, 20, 90, 2); line(c, "#33383f", 28, 74, 38, 90, 2);
    for (let i = 0; i < 6; i++) { const x = 60 + i * 12, top = 4 + ((i * 17) % 22); R(c, "#c8d0da", x, top, 3, 36); R(c, "#9aa4ad", x + 2, top, 1, 36); for (let k = 0; k < 3; k++) R(c, "#dfe6ee", x - 1, top + 6 + k * 10, 5, 1); R(c, "#5a636d", x, top + 36, 3, 2); line(c, "#d8dce0", x + 1, top + 38, x + 1, top + 52, 1); }
    for (let i = 0; i < 3; i++) { const x = 100 + i * 20, y = 98 + (i % 2) * 4; R(c, "#e9e4d8", x, y - 8, 14, 8); R(c, "#e9e4d8", x + 11, y - 13, 5, 6); R(c, "#6b5a40", x + 13, y - 15, 1, 3); R(c, "#6b5a40", x + 15, y - 15, 1, 3); for (const lx of [1, 4, 10, 12]) R(c, "#6b5a40", x + lx, y, 1, 4); }
    person(c, 168, 106, hand("#7a3b8a", null, { arm: "up", hair: "#cfd4d8", glasses: true }), 1.1); R(c, "#f4efe0", 172, 62, 12, 9); text(c, "9", 175, 63, "#c4231c", 7);
    person(c, 26, 106, { ...FLOYD, arm: "point" }, 0.95);
  },
  // the drone: over the rim of Mount Pettibone, with something swimming in the lava
  drone: (c) => {
    sky(c, "#3a1c24", "#c0602c", 60); ground(c, "#4a2e26", 58, "#5a3a2c");
    const oval = (x: number, y: number, rx: number, ry: number, col: string) => { for (let dy = -ry; dy <= ry; dy++) { const w = rx * Math.sqrt(1 - (dy * dy) / (ry * ry)); R(c, col, x - w, y + dy, w * 2, 1); } };
    oval(100, 80, 92, 32, "#2a1a16"); oval(100, 80, 80, 25, "#ff5a14"); oval(100, 78, 56, 15, "#ff9a2a");
    for (let i = 0; i < 26; i++) R(c, "#ffd24a", 34 + ((i * 41) % 132), 66 + ((i * 17) % 28), 4, 1);
    const g = "#2f7d5b", l = "#c9d86a";
    for (const [x, rx, ry] of [[132, 13, 8], [154, 9, 6], [170, 5, 4]]) { oval(x, 80, rx + 3, 3, "#ffd24a"); oval(x, 78 - ry / 2, rx, ry, g); }
    oval(84, 86, 16, 4, "#ffd24a"); for (let k = 0; k < 12; k++) { const x = 84 - k * 2 - Math.sin(k / 4) * 6, y = 84 - k * 4.2; oval(x, y, 7 - k * 0.2, 5, g); oval(x - 3, y, 3, 4, l); }
    oval(55, 32, 15, 9, g); oval(42, 35, 10, 6, g); oval(43, 39, 9, 3, l);
    for (const x of [50, 62]) { oval(x, 29, 5, 4, "#0b0d10"); oval(x, 29, 3, 3, "#ffffff"); R(c, "#0b0d10", x - 2, 28, 2, 3); }
    oval(58, 20, 12, 7, "#f2c41c"); R(c, "#f2c41c", 42, 23, 32, 3); R(c, "#4a2e26", 0, 0, 0, 0);
    c.strokeStyle = "#6ff08c"; c.lineWidth = 1; for (const [x, y] of [[8, 6], [192, 6], [8, 104], [192, 104]]) { const sx = x < 90 ? 1 : -1, sy = y < 50 ? 1 : -1; c.beginPath(); c.moveTo(x, y + 14 * sy); c.lineTo(x, y); c.lineTo(x + 14 * sx, y); c.stroke(); }
    text(c, "BAT 3%", 146, 12, "#ff5a5a", 5); text(c, "REC", 24, 98, "#ffffff", 5); disc(c, "#ff3a2a", 17, 101, 2);
  },
  // the gas station: the roller grill, fourteen orders, and the truck to carry them
  store: (c) => {
    sky(c, "#4a5a9a", "#f0b078", 66); stars(c, 16, 26, 9); ground(c, "#8a6446", 66, "#9a7456"); R(c, "#6b6f76", 0, 88, W, 20); for (let x = 0; x < W; x += 16) R(c, "#f4c04a", x, 98, 8, 1);
    R(c, "#e9ecef", 24, 38, 100, 40); R(c, "#14253a", 22, 30, 104, 9); R(c, "#f4c04a", 30, 32, 88, 4); R(c, "#9fd3e8", 32, 46, 52, 22); R(c, "#6b4a2a", 98, 48, 22, 30);
    R(c, "#3a2a1c", 32, 62, 52, 3); for (let k = 0; k < 10; k++) { R(c, "#c98a4a", 34 + k * 5, 58, 4, 3); R(c, "#a8682e", 34 + k * 5, 61, 4, 1); } glow(c, 58, 58, 20, "#ffb060");
    R(c, "#b3231c", 140, 14, 5, 54); R(c, "#e5483b", 128, 10, 30, 14); R(c, "#ffd24a", 132, 14, 22, 3); R(c, "#ffd24a", 132, 19, 14, 2);
    person(c, 52, 78, hand("#8a5a3a", "#e8e4d4", { arm: "wave" }), 0.8);
    sander(c, 128, 102, { body: "#b3231c" }); R(c, "#8a929c", 130, 79, 38, 12);
    for (let i = 0; i < 14; i++) R(c, i % 2 ? "#e9d9ae" : "#d8c690", 132 + (i % 7) * 5, 74 - Math.floor(i / 7) * 5, 4, 4);
    person(c, 20, 106, { ...FLOYD, arm: "hold" }, 1);
  },
};

const wrap = (draw: (c: C) => void) => (cv: HTMLCanvasElement) => { cv.width = W; cv.height = H; const c = cv.getContext("2d")!; c.imageSmoothingEnabled = false; c.clearRect(0, 0, W, H); draw(c); finish(c); };
const mount = (html: string, side: boolean) => {
  document.getElementById("mcard")?.remove();
  const d = document.createElement("div"); d.id = "mcard"; if (side) d.className = "side";
  d.innerHTML = html; document.body.appendChild(d); return d;
};
/** Enter takes the first button, Escape puts it off */
function wire(d: HTMLElement, onGo: () => void, onLater: () => void) {
  const close = (then: () => void) => { removeEventListener("keydown", key, true); d.remove(); then(); };
  const key = (e: KeyboardEvent) => { e.stopPropagation(); if (e.repeat) return; if (e.code === "Enter") { e.preventDefault(); close(onGo); } else if (e.code === "Escape") { e.preventDefault(); close(onLater); } };
  addEventListener("keydown", key, true);
  d.addEventListener("mousedown", (e) => e.stopPropagation());
  d.querySelector<HTMLElement>(".mgo")!.onclick = () => close(onGo);
  d.querySelector<HTMLElement>(".mlater")!.onclick = () => close(onLater);
  d.querySelector<HTMLElement>(".mgo")!.focus();
}
const ENTER = `<div class="mnote">Press <b>ENTER</b> to activate, <b>ESC</b> to put it off.</div>`;

/** the finale's card: Mount Pettibone is waking up */
export function showFinaleCard(onGo: () => void, onLater: () => void) {
  const d = mount(`<div class="mbox"><div class="meye">THE FINALE · Preston, frac engineer</div><canvas></canvas><h2>Mount Pettibone</h2><p>The mountain that has been sitting out there all week is a volcano, and it is going. Summit pressure is climbing. Frac water into the hot rock to cool it, pump a sand plug into the vent, and use a little diverter to open a safe release. Do not let it reach 100 percent.</p><div class="mnote">FIRST: Get to the data van and sit down at HoleTruth. The drone feed shows what your frac is doing.</div>${ENTER}<div class="mrow"><button class="mgo">GO</button><button class="mlater">LATER</button></div></div>`, false);
  wrap(drawFinale)(d.querySelector("canvas")!);
  wire(d, onGo, onLater);
}
/** the same card for a side mission: who called it in, where it is, and ACTIVATE or LATER */
export function showSideCard(m: { id: string; title: string; site: string; who: string; blurb: string }, onActivate: () => void, onLater: () => void) {
  const d = mount(`<div class="mbox"><div class="meye">SIDE JOB · OPTIONAL · ${m.who} · ${m.site}</div>${SIDE_SCENES[m.id] ? `<canvas></canvas>` : ""}<h2>${m.title}</h2><p>${m.blurb}</p>${ENTER}<div class="mrow"><button class="mgo">ACTIVATE</button><button class="mlater">LATER</button></div></div>`, true);
  const cv = d.querySelector("canvas"); if (cv) wrap(SIDE_SCENES[m.id])(cv);
  wire(d, onActivate, onLater);
}
export function showMissionCard(m: Mission, onActivate: () => void, onLater: () => void) {
  const d = mount(`<div class="mbox"><div class="meye">MAIN JOB ${m.n} OF ${MISSIONS.length} · ${m.who}</div><canvas></canvas><h2>${m.title}</h2><p>${m.brief}</p><div class="mnote">${m.n === 1 || m.id === "sandtrucks" || m.id === "pump" ? "FIRST" : "HOW"}: ${m.how}</div>${ENTER}<div class="mrow"><button class="mgo">ACTIVATE</button><button class="mlater">LATER</button></div></div>`, false);
  wrap(SCENES[m.id])(d.querySelector("canvas")!);
  wire(d, onActivate, onLater);
}
