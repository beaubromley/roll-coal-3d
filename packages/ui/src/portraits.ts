/** Character portraits, painted in code: every person in the cast gets their own face, hair, hat and clothes (no shared pictures, and no stand-ins).
 *  Each game registers its own cast with addPortraits(); portraitUrl(key) gives a picture (a data URL, painted once). */
export type Style = "short" | "bald" | "slick" | "curly" | "long" | "buzz" | "side" | "crop" | "wavy" | "bun";
export type Beard = "full" | "goatee" | "stubble" | "mustache" | "chops";
export type Hat = "hard" | "cowboy" | "cap" | "fur" | "chef" | "bandana" | "straw" | "hairnet";
export type Glasses = "round" | "rect" | "shades" | "aviator" | "safety";
export type Outfit = "suit" | "vest" | "apron" | "labcoat" | "coverall" | "cardigan" | "polo" | "plaid" | "uniform";
export interface Spec {
  skin: string; hair?: string; style?: Style; beard?: string; beardStyle?: Beard; hat?: Hat; hatCol?: string; hatCol2?: string; glasses?: Glasses;
  shirt: string; outfit?: Outfit; tie?: string; headset?: boolean; bg: [string, string]; w?: number; female?: boolean; earrings?: boolean; pearls?: boolean; robot?: boolean; age?: number; smile?: number; brow?: number; lanyard?: boolean; patch?: string;
}

const SPECS: Record<string, Spec> = {};
/** add people to the cast */
export function addPortraits(more: Record<string, Spec>) { Object.assign(SPECS, more); }

/** the picture is drawn on a grid this many pixels square, then blown up with hard edges */
const GRID = 32, SCALE = 4;

const cache = new Map<string, string>();
export function portraitUrl(who: string): string {
  const hit = cache.get(who); if (hit) return hit;
  const sp = SPECS[who] ?? SPECS.me ?? Object.values(SPECS)[0];
  const cv = document.createElement("canvas"); cv.width = cv.height = GRID * SCALE;
  try { compose(cv.getContext("2d")!, sp); } catch { /* a blank picture beats a crash */ }
  const url = cv.toDataURL("image/png"); cache.set(who, url); return url;
}

function shade(hex: string, k: number): string { const n = parseInt(hex.slice(1), 16), f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))); return "#" + [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, "0")).join(""); }

/** the background, then the person with a one-pixel dark line round them, then the lot scaled up */
function compose(out: CanvasRenderingContext2D, s: Spec) {
  const layer = () => { const c = document.createElement("canvas"); c.width = c.height = GRID; return c; };
  const fig = layer(), small = layer(), f = fig.getContext("2d")!, c = small.getContext("2d")!;
  paint(f, s);
  c.fillStyle = s.bg[0]; c.fillRect(0, 0, GRID, GRID);
  c.fillStyle = s.bg[1]; c.fillRect(0, 18, GRID, GRID - 18);
  for (let x = 0; x < GRID; x++) { if (x % 2 === 0) c.fillRect(x, 16, 1, 1); if (x % 2 === 1) c.fillRect(x, 17, 1, 1); }
  const a = f.getImageData(0, 0, GRID, GRID).data, on = (x: number, y: number) => x >= 0 && y >= 0 && x < GRID && y < GRID && a[(y * GRID + x) * 4 + 3] > 0;
  c.fillStyle = "#1a1210";
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) c.fillRect(x, y, 1, 1);
  c.drawImage(fig, 0, 0);
  out.imageSmoothingEnabled = false; out.drawImage(small, 0, 0, GRID * SCALE, GRID * SCALE);
}

/** one person, pixel by pixel. The face is symmetrical about the line between columns 15 and 16. */
function paint(c: CanvasRenderingContext2D, s: Spec) {
  const r = (x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const p = (x: number, y: number, col: string) => r(x, y, 1, 1, col);
  /** the same block on both sides */
  const both = (x: number, y: number, w: number, h: number, col: string) => { r(x, y, w, h, col); r(GRID - x - w, y, w, h, col); };
  /** a centered row, `half` pixels each side */
  const row = (y: number, half: number, col: string) => r(16 - half, y, half * 2, 1, col);
  const skin = s.skin, dark = shade(skin, 0.78), hair = s.hair ?? "#222222", hi = shade(hair, 1.35), wd = s.w ?? 1, rob = !!s.robot;
  // head rows, from the crown (y 6) to the chin (y 22)
  const HEAD = [4, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 6, 6, 5, 4, 3].map((h) => Math.round(h * wd));
  const half = (y: number) => HEAD[y - 6] ?? 0, edge = Math.round(7 * wd), L = 16 - edge;

  // ---- hair that hangs behind the head
  if (!rob) {
    if (s.style === "long" || s.style === "wavy") { const end = s.style === "long" ? 27 : 22; for (let y = 8; y <= end; y++) row(y, edge + (y > 11 && y < end - 1 ? 3 : 2), shade(hair, 0.85)); }
    if (s.style === "bun") { row(2, 2, hair); row(3, 3, hair); row(4, 3, hair); row(5, 2, hair); p(14, 3, hi); }
  }
  // ---- shoulders and clothes
  const sh = s.shirt, o = s.outfit ?? "polo", low = shade(sh, 0.72);
  r(13, 21, 6, 4, dark);                                    // neck
  [7, 10, 12, 13, 14, 14, 14, 14].forEach((h, i) => { row(24 + i, h, sh); });
  both(3, 29, 1, 3, low);                                   // where the arms start
  row(24, 3, skin);
  if (o === "polo") { both(12, 24, 2, 1, shade(sh, 1.2)); both(13, 25, 2, 1, shade(sh, 1.2)); r(15, 26, 2, 3, low); }
  if (o === "suit") { both(12, 24, 1, 2, "#222a38"); r(13, 24, 6, 1, "#f4f6f8"); r(14, 25, 4, 2, "#f4f6f8"); r(15, 27, 2, 2, "#f4f6f8"); both(11, 26, 3, 3, "#222a38"); both(12, 29, 3, 3, "#222a38"); }
  if (o === "vest") { both(5, 26, 7, 6, "#ff9a1a"); both(8, 25, 5, 1, "#ff9a1a"); both(5, 29, 7, 1, "#eef2c8"); }
  if (o === "apron") { both(10, 24, 1, 3, "#ffffff"); r(10, 27, 12, 5, "#ffffff"); r(14, 29, 4, 2, "#f2b33a"); }
  if (o === "labcoat") { r(12, 24, 8, 1, "#7a9ac0"); r(13, 25, 6, 2, "#7a9ac0"); r(15, 27, 2, 2, "#7a9ac0"); both(4, 26, 8, 6, "#f4f6f8"); both(12, 29, 3, 3, "#f4f6f8"); both(10, 25, 2, 1, "#f4f6f8"); }
  if (o === "cardigan") { r(13, 24, 6, 2, "#f4efe6"); r(14, 26, 4, 2, "#f4efe6"); r(15, 28, 2, 4, shade(sh, 0.6)); p(15, 29, "#e8e0c8"); p(15, 31, "#e8e0c8"); }
  if (o === "plaid") { for (let x = 4; x < 28; x += 4) r(x, 26, 1, 6, low); both(3, 28, 13, 1, shade(sh, 1.25)); both(5, 31, 11, 1, low); }
  if (o === "coverall" || o === "uniform") { r(15, 25, 2, 7, low); p(15, 26, "#e8e8e8"); both(12, 24, 2, 2, shade(sh, 1.2)); r(7, 28, 4, 3, shade(sh, 1.2)); r(7, 28, 4, 1, low); }
  if (s.patch) r(21, 27, 3, 3, s.patch);
  if (s.tie) { r(14, 24, 4, 1, s.tie); r(15, 25, 2, 5, s.tie); r(14, 30, 4, 2, s.tie); p(15, 25, shade(s.tie, 1.4)); }
  if (s.lanyard) { both(12, 25, 1, 3, "#2a2a30"); both(13, 28, 1, 1, "#2a2a30"); r(13, 29, 6, 3, "#f4f4f4"); r(14, 30, 4, 1, "#8a96a6"); }
  if (s.pearls) for (const [x, y] of [[12, 24], [13, 25], [14, 26], [16, 26], [18, 25], [19, 24]]) p(x, y, "#f6f1e6");

  if (rob) {
    for (let y = 6; y <= 22; y++) { row(y, half(y), "#b9c4d0"); p(15 + half(y), y, "#8a96a6"); }
    r(11, 8, 3, 2, "#e4ebf2"); r(L + 1, 12, edge * 2 - 2, 4, "#0a1018"); r(15, 13, 2, 2, "#2ee6ff"); both(13, 13, 1, 2, "#1a8aa0");
    r(12, 19, 8, 1, "#6a7480"); for (let x = 12; x < 20; x += 2) p(x, 20, "#6a7480");
    r(15, 2, 2, 4, "#8a96a6"); r(15, 1, 2, 2, "#ff3ad6");
    return;
  }

  // ---- ears and head
  both(L - 1, 13, 1, 3, skin); both(L - 1, 14, 1, 1, dark);
  if (s.earrings) both(L - 1, 17, 1, 2, "#f2c230");
  for (let y = 6; y <= 22; y++) { row(y, half(y), skin); p(15 + half(y), y, dark); }
  r(12, 8, 2, 2, shade(skin, 1.1));                          // a little light on the forehead
  // ---- beard goes on before the mouth
  const bc = s.beard, kind = s.beardStyle;
  if (bc && kind === "full") { for (let y = 17; y <= 24; y++) { const h = y <= 22 ? half(y) : y === 23 ? 4 : 2; if (y === 17) both(16 - h, y, 2, 1, bc); else row(y, h, bc); } r(13, 18, 6, 2, skin); }
  if (bc && kind === "goatee") { r(14, 20, 4, 3, bc); both(12, 18, 1, 3, bc); }
  if (bc && kind === "chops") both(L, 13, 2, 7, bc);
  if (bc && kind === "stubble") { const st = shade(skin, 0.72); for (let y = 17; y <= 22; y++) for (let x = 16 - half(y) + 1; x < 15 + half(y); x++) if ((x + y) % 2) p(x, y, st); }
  // ---- eyes, brows, nose, mouth
  const sm = s.smile ?? 0, brow = s.hair && s.style !== "bald" ? shade(hair, 0.8) : "#6a605a";
  both(11, 13, 2, 2, "#fbfbf8"); r(12, 13, 1, 2, "#1c130c"); r(19, 13, 1, 2, "#1c130c");
  const lift = s.brow ?? 0;
  r(11, 11, 3, 1, brow); r(18, lift > 0 ? 10 : 11, 3, 1, brow);
  if (sm < 0) { p(13, 12, brow); p(18, 12, brow); }
  r(16, 15, 1, 2, dark); r(15, 17, 2, 1, dark);
  if (!s.female) { /* no blush */ } else both(10, 17, 2, 1, "#e8928a");
  const lips = s.female ? "#b8384c" : "#7a3a30";
  if (sm > 0.7) { r(13, 19, 6, 1, "#fbfbf6"); both(12, 18, 1, 1, lips); r(13, 20, 6, 1, lips); }
  else if (sm > 0.2) { r(13, 20, 6, 1, lips); both(12, 19, 1, 1, lips); }
  else if (sm < 0) { r(13, 19, 6, 1, lips); both(12, 20, 1, 1, lips); }
  else r(13, 19, 6, 1, lips);
  if (bc && kind === "mustache") { r(12, 18, 8, 1, bc); both(11, 19, 2, 1, bc); }
  if (s.age) { const ln = shade(skin, 0.7); both(10, 15, 2, 1, ln); r(13, 9, 6, 1, ln); both(12, 18, 1, 1, bc && kind === "mustache" ? bc : ln); }
  // ---- glasses
  const gl = s.glasses;
  if (gl === "round" || gl === "rect") {
    const fr = "#22242a", cut = gl === "round" ? 1 : 0;
    both(10 + cut, 12, 5 - cut * 2, 1, fr); both(10 + cut, 15, 5 - cut * 2, 1, fr); both(10, 12 + cut, 1, 4 - cut * 2, fr); both(14, 12 + cut, 1, 4 - cut * 2, fr);
    r(15, 13, 2, 1, fr); both(L, 13, Math.max(0, 10 - L), 1, fr);
  }
  if (gl === "aviator") { both(10, 12, 5, 1, "#e0bc50"); both(10, 13, 5, 2, "#3a2c20"); both(11, 15, 3, 1, "#3a2c20"); both(11, 13, 1, 1, "#8a7a6a"); r(15, 12, 2, 1, "#e0bc50"); both(L, 13, Math.max(0, 10 - L), 1, "#e0bc50"); }
  if (gl === "safety") { r(9, 12, 14, 1, "#2a2f36"); c.globalAlpha = 0.45; r(10, 13, 12, 3, "#a0d8f0"); c.globalAlpha = 1; both(9, 13, 1, 3, "#2a2f36"); r(15, 14, 2, 2, skin); }
  if (gl === "shades") { r(9, 12, 14, 1, "#101216"); both(10, 13, 5, 2, "#101216"); both(11, 13, 1, 1, "#5a6270"); }

  // ---- hair on top
  const st = s.style;
  if (st && st !== "bald") {
    /** rows of hair from y0 to y1, a pixel wider than the head */
    const cap = (y0: number, y1: number, col = hair) => { for (let y = y0; y <= y1; y++) row(y, y < 6 ? edge - 3 + (y - y0) : Math.min(edge + 1, half(y) + 1), col); };
    if (st === "buzz") { for (let y = 6; y <= 8; y++) row(y, half(y), shade(hair, 1.1)); both(L, 9, 1, 3, hair); }
    else if (st === "crop") { cap(4, 8); both(L, 9, 1, 2, hair); }
    else if (st === "slick") { cap(4, 8); both(L - 1, 9, 2, 3, hair); r(12, 5, 8, 1, hi); r(18, 7, 4, 1, hi); }
    else if (st === "side") { cap(4, 8); r(L, 9, edge + 2, 1, hair); r(L, 10, 4, 1, hair); r(L, 11, 2, 2, hair); r(16 + edge - 2, 9, 2, 3, hair); r(13, 5, 6, 1, hi); }
    else if (st === "curly") { cap(5, 8); for (let i = 0; i <= 6; i++) { const x = L - 1 + Math.round((i * (edge * 2)) / 6), y = i === 0 || i === 6 ? 7 : i === 1 || i === 5 ? 4 : 3; r(x - 1, y, 3, 3, hair); p(x, y, hi); } both(L - 2, 10, 3, 4, hair); }
    else if (st === "wavy") { cap(4, 8); both(L - 1, 9, 2, 11, hair); r(L + 1, 9, 5, 1, hair); r(L + 1, 10, 2, 1, hair); r(17, 5, 4, 1, hi); p(L - 1, 14, hi); p(16 + edge, 17, hi); }
    else if (st === "long") { cap(4, 9); both(L - 1, 10, 2, 16, hair); r(13, 5, 6, 1, hi); }
    else if (st === "bun") { cap(5, 8); both(L, 9, 1, 3, hair); r(13, 6, 6, 1, hi); }
    else { cap(4, 8); both(L, 9, 1, 4, hair); r(13, 5, 6, 1, hi); }
  } else if (st === "bald") { both(L, 11, 1, 3, shade(s.hair ?? "#8a7a6a", 1)); r(12, 7, 3, 1, shade(skin, 1.18)); }

  // ---- hats
  const hc = s.hatCol ?? "#ffffff", hd = shade(hc, 0.72), hl = shade(hc, 1.25);
  if (s.hat === "hard") { row(2, 4, hc); row(3, 6, hc); row(4, 7, hc); for (let y = 5; y <= 7; y++) row(y, edge + 1, hc); row(8, edge + 3, hd); r(15, 1, 2, 7, hl); r(10, 4, 2, 2, hl); p(15 + edge, 6, hd); }
  if (s.hat === "cowboy") { both(11, 1, 3, 2, hc); row(3, 6, hc); row(4, 6, hc); row(5, 7, hc); row(6, 7, shade(hc, 0.5)); row(7, 14, hc); row(8, 12, hd); r(11, 2, 1, 3, hl); }
  if (s.hat === "straw") { row(2, 5, hc); row(3, 6, hc); row(4, 7, hc); row(5, 7, hc); row(6, 7, "#8a2a1a"); row(7, 14, hc); row(8, 12, hd); for (let x = 10; x < 22; x += 2) { p(x, 3, hd); p(x + 1, 5, hd); } for (let x = 3; x < 29; x += 3) p(x, 7, hd); }
  if (s.hat === "cap") { row(3, 5, hc); row(4, 7, hc); for (let y = 5; y <= 8; y++) row(y, edge + 1, hc); row(8, edge + 1, hd); r(16, 9, edge + 4, 1, hd); r(14, 5, 4, 3, "#f0c030"); r(11, 4, 2, 1, hl); }
  if (s.hat === "fur") { row(1, 5, hc); row(2, 7, hc); for (let y = 3; y <= 8; y++) row(y, edge + 2, y % 2 ? hc : hd); both(L - 3, 9, 3, 9, hc); both(L - 2, 10, 1, 7, hd); for (let x = 9; x < 23; x += 3) p(x, 2, hl); r(15, 4, 2, 2, "#f0c030"); }
  if (s.hat === "bandana") { row(4, 5, hc); row(5, 7, hc); for (let y = 6; y <= 9; y++) row(y, edge + 1, hc); for (let x = 16 - edge; x < 16 + edge; x += 3) p(x, 6 + (x % 2), "#ffffff"); r(16 + edge + 1, 9, 2, 2, hc); r(16 + edge + 2, 11, 2, 2, hd); }
  if (s.hat === "hairnet") { c.globalAlpha = 0.6; row(3, 5, "#f0f0f4"); row(4, 7, "#f0f0f4"); for (let y = 5; y <= 9; y++) row(y, edge + 1, "#f0f0f4"); c.globalAlpha = 1; for (let x = 16 - edge; x < 16 + edge; x += 3) { p(x, 5, "#ffffff"); p(x + 1, 7, "#ffffff"); } }
  if (s.hat === "chef") { row(0, 4, "#ffffff"); for (let y = 1; y <= 4; y++) row(y, edge + 1, "#ffffff"); for (let y = 5; y <= 8; y++) row(y, edge - 1, "#e8e8ea"); both(12, 2, 1, 6, "#d0d4da"); }

  if (s.headset) { const k = "#1a1d22"; row(3, 6, k); both(L - 1, 4, 3, 1, k); both(L - 2, 5, 2, 7, k); both(L - 3, 12, 3, 5, "#3a4250"); r(L - 2, 17, 1, 3, k); r(L - 1, 20, 3, 1, k); r(L + 2, 21, 3, 1, k); r(L + 4, 20, 2, 2, "#3a4250"); }
}
