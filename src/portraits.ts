/** Character portraits, painted in code: every person in the cast gets their own face, hair, hat and clothes (no shared pictures, and no stand-ins). */
type Style = "short" | "bald" | "slick" | "curly" | "long" | "buzz" | "side" | "crop" | "wavy" | "bun";
type Beard = "full" | "goatee" | "stubble" | "mustache" | "chops";
type Hat = "hard" | "cowboy" | "cap" | "fur" | "chef" | "bandana" | "straw" | "hairnet";
type Glasses = "round" | "rect" | "shades" | "aviator" | "safety";
type Outfit = "suit" | "vest" | "apron" | "labcoat" | "coverall" | "cardigan" | "polo" | "plaid" | "uniform";
interface Spec {
  skin: string; hair?: string; style?: Style; beard?: string; beardStyle?: Beard; hat?: Hat; hatCol?: string; hatCol2?: string; glasses?: Glasses;
  shirt: string; outfit?: Outfit; tie?: string; headset?: boolean; bg: [string, string]; w?: number; female?: boolean; earrings?: boolean; pearls?: boolean; robot?: boolean; age?: number; smile?: number; brow?: number; lanyard?: boolean; patch?: string;
}

const SPECS: Record<string, Spec> = {
  me:        { skin: "#e0b48f", hair: "#3a2a1a", style: "short", hat: "hard", hatCol: "#f4f4f4", glasses: "safety", shirt: "#2f5f8f", outfit: "coverall", bg: ["#6fa3d8", "#e8c98a"], smile: 0.3 },
  aj:        { skin: "#e6b995", hair: "#6a4a2a", style: "short", shirt: "#e07010", outfit: "coverall", patch: "#c4231c", bg: ["#1b2a4a", "#55698f"], smile: 0.5 },
  dale:      { skin: "#d9a07a", hair: "#a8541f", style: "short", beard: "#a8541f", beardStyle: "full", hat: "hard", hatCol: "#ffd21a", shirt: "#8a2a1a", outfit: "coverall", bg: ["#3a2a20", "#a8744a"], w: 1.15, smile: 0.2 },
  earl:      { skin: "#d8a888", hair: "#bdbdbd", style: "crop", beard: "#bdbdbd", beardStyle: "mustache", hat: "hard", hatCol: "#ffffff", shirt: "#2a4a7a", outfit: "vest", bg: ["#7a8a99", "#d8c9a8"], age: 1, smile: 0 },
  marcus:    { skin: "#8a5a3a", hair: "#15110e", style: "buzz", glasses: "rect", hat: "hard", hatCol: "#e8e8ea", shirt: "#e8ecef", outfit: "polo", lanyard: true, bg: ["#2a5a6a", "#9ac8cf"], smile: 0.4 },
  tex:       { skin: "#c58f64", hair: "#3a2a1a", style: "short", beard: "#4a3422", beardStyle: "mustache", hat: "cowboy", hatCol: "#8a5a32", shirt: "#b8421f", outfit: "plaid", bg: ["#b8742f", "#f0c27a"], age: 1, smile: 0.1 },
  jimbo:     { skin: "#e8bd98", hair: "#6a4a22", style: "short", beard: "#6a4a22", beardStyle: "stubble", hat: "hard", hatCol: "#f26a1a", shirt: "#3a3f46", outfit: "coverall", bg: ["#44556b", "#a7b6c8"], smile: 0.7, w: 0.95 },
  brent:     { skin: "#e6bd9a", hair: "#3b2a1c", style: "side", shirt: "#f2f4f6", outfit: "suit", tie: "#2a4a8a", headset: true, bg: ["#8a9bb0", "#d6dde6"], smile: 0.2 },
  chad:      { skin: "#eac09a", hair: "#2a1d12", style: "slick", shirt: "#f7f9fb", outfit: "suit", tie: "#c4231c", bg: ["#16233b", "#4a6ca3"], smile: 1, w: 1.05 },
  tyler:     { skin: "#f0c8a5", hair: "#8a4a1f", style: "curly", glasses: "round", shirt: "#7ac0e0", outfit: "polo", lanyard: true, bg: ["#8fc8a8", "#e8e3b0"], smile: 0.6, w: 0.92 },
  nasa:      { skin: "#d9a982", hair: "#2a2a2e", style: "buzz", shirt: "#f2f4f6", outfit: "polo", headset: true, patch: "#2a5bd7", bg: ["#0b1530", "#355a9a"], smile: 0.1 },
  geo:       { skin: "#e0b898", hair: "#c9c9c9", style: "bald", beard: "#c9c9c9", beardStyle: "goatee", glasses: "round", shirt: "#f4f4f4", outfit: "labcoat", bg: ["#5a6a4a", "#c8d4a8"], age: 1, smile: 0.1 },
  roy:       { skin: "#d3a07c", hair: "#5a4a3a", style: "short", beard: "#5a4a3a", beardStyle: "mustache", hat: "cap", hatCol: "#3a4a3a", shirt: "#8a7a4a", outfit: "uniform", bg: ["#5a4a30", "#c9a864"], age: 1, smile: 0, w: 1.05 },
  president: { skin: "#e3b995", hair: "#b5b5b5", style: "side", shirt: "#f4f6f8", outfit: "suit", tie: "#6a1a2a", bg: ["#1a2a5a", "#6a7fb8"], age: 1, smile: 0.1, patch: "#d4a017" },
  harry:     { skin: "#dfa886", hair: "#8a7a66", style: "buzz", beard: "#7a6a5a", beardStyle: "stubble", shirt: "#e07010", outfit: "coverall", patch: "#2a5bd7", bg: ["#3a2418", "#b86a2a"], age: 1, smile: -0.1, brow: 1 },
  chick:     { skin: "#d9a584", hair: "#1a1410", style: "slick", beard: "#2a2018", beardStyle: "chops", glasses: "aviator", shirt: "#7a2a1a", outfit: "coverall", bg: ["#2a2f3a", "#8a96a8"], smile: 0.4 },
  bear:      { skin: "#d8a57e", hair: "#2a1d12", style: "short", beard: "#2a1d12", beardStyle: "full", hat: "bandana", hatCol: "#c4231c", shirt: "#e07010", outfit: "coverall", bg: ["#3a2a1a", "#a8743a"], w: 1.25, smile: 0.2 },
  rockhound: { skin: "#e0b08a", hair: "#2a1a10", style: "wavy", shirt: "#e07010", outfit: "coverall", bg: ["#5a2a4a", "#d89ab8"], smile: 0.9 },
  max:       { skin: "#efc9a6", hair: "#d8b86a", style: "short", beard: "#c9a85a", beardStyle: "goatee", shirt: "#e07010", outfit: "coverall", bg: ["#2a4a6a", "#8ac0e0"], smile: 0.6, w: 0.95 },
  ben:       { skin: "#e6bc98", hair: "#2a1e16", style: "side", shirt: "#1a2a4a", outfit: "polo", patch: "#2a5bd7", bg: ["#0b1530", "#4a78c8"], smile: 0.1, w: 1.08 },
  lev:       { skin: "#dcb090", hair: "#6a6a6a", style: "crop", beard: "#7a7a7a", beardStyle: "stubble", hat: "fur", hatCol: "#6a5a4a", shirt: "#2a4a8a", outfit: "coverall", patch: "#d4a017", bg: ["#0b1030", "#2a3a7a"], age: 1, smile: -0.2 },
  hank:      { skin: "#d8a888", hair: "#d8d8d8", style: "crop", beard: "#e4e4e4", beardStyle: "full", hat: "straw", hatCol: "#d9b86a", shirt: "#3a6aa0", outfit: "plaid", bg: ["#8a6a3a", "#e8d098"], age: 1, smile: -0.2, w: 1.05 },
  super:     { skin: "#d4a07c", hair: "#4a3a2a", style: "short", beard: "#4a3a2a", beardStyle: "mustache", hat: "hard", hatCol: "#ffffff", shirt: "#4a6a3a", outfit: "plaid", bg: ["#4a5a6a", "#b8c8d8"], age: 1, smile: 0.1 },
  rusty:     { skin: "#d39a74", hair: "#7a4a2a", style: "short", beard: "#7a4a2a", beardStyle: "chops", hat: "cap", hatCol: "#c4331c", shirt: "#3a4a62", outfit: "uniform", bg: ["#3a2f20", "#c9923a"], age: 1, smile: 0.5, w: 1.12 },
  wanda:     { skin: "#e2ae88", hair: "#8a3a1a", style: "bun", hat: "cap", hatCol: "#1d6fb5", shirt: "#2f9ab8", outfit: "plaid", female: true, earrings: true, bg: ["#1d5a7a", "#9ad8e8"], age: 1, smile: 0.8 },
  boone:     { skin: "#c9946c", hair: "#2a1d12", style: "short", beard: "#2a1d12", beardStyle: "goatee", hat: "hard", hatCol: "#e8b923", glasses: "safety", shirt: "#c4561a", outfit: "coverall", bg: ["#4a7ab0", "#c8dcee"], smile: 0.4 },
  mom:       { skin: "#edc7a8", hair: "#a86a3a", style: "wavy", shirt: "#c26a8a", outfit: "cardigan", pearls: true, earrings: true, female: true, bg: ["#f2c8b8", "#fbe8d8"], smile: 1, age: 1 },
  taco:      { skin: "#c58a62", hair: "#15110e", style: "bun", hat: "hairnet", hatCol: "#e8e8ea", shirt: "#c4331c", outfit: "apron", female: true, earrings: true, bg: ["#c4331c", "#f2b33a"], smile: 1 },
  rival:     { skin: "#b9c4d0", shirt: "#e6eef6", outfit: "suit", tie: "#2ee6ff", robot: true, bg: ["#05101c", "#12486a"], smile: 0 },
};

const cache = new Map<string, string>();
export function portraitUrl(who: string): string {
  const hit = cache.get(who); if (hit) return hit;
  const sp = SPECS[who] ?? SPECS.me;
  const cv = document.createElement("canvas"); cv.width = 160; cv.height = 160;
  try { paint(cv.getContext("2d")!, sp); } catch { /* a blank picture beats a crash */ }
  const url = cv.toDataURL("image/png"); cache.set(who, url); return url;
}

function shade(hex: string, k: number): string { const n = parseInt(hex.slice(1), 16), f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))); return "#" + [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, "0")).join(""); }

function paint(c: CanvasRenderingContext2D, s: Spec) {
  const W = 160, cx = 80, cy = 74, hw = 31 * (s.w ?? 1), hh = 38;
  const ell = (x: number, y: number, rx: number, ry: number, col: string, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.fill(); };
  const poly = (pts: number[][], col: string) => { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); };
  const line = (x0: number, y0: number, x1: number, y1: number, col: string, w: number) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  const bg = c.createLinearGradient(0, 0, 0, W); bg.addColorStop(0, s.bg[0]); bg.addColorStop(1, s.bg[1]); c.fillStyle = bg; c.fillRect(0, 0, W, W);
  for (let i = 0; i < 6; i++) { c.fillStyle = "rgba(255,255,255,0.05)"; c.beginPath(); c.arc(20 + i * 28, 20 + (i % 2) * 18, 26, 0, 6.3); c.fill(); }
  const skin = s.skin, dark = shade(skin, 0.78), hair = s.hair ?? "#222", rob = !!s.robot;
  // hair behind the head
  if (!rob) {
    if (s.style === "long" || s.style === "wavy") { ell(cx, cy + 6, hw + 11, hh + 4, hair); poly([[cx - hw - 10, cy], [cx - hw - 6, 132], [cx + hw + 6, 132], [cx + hw + 10, cy]], hair); }
    if (s.style === "bun") ell(cx, cy - hh - 6, 15, 13, hair);
    if (s.style === "curly") { for (let i = 0; i < 11; i++) { const a = Math.PI + (i / 10) * Math.PI; ell(cx + Math.cos(a) * (hw + 5), cy - 6 + Math.sin(a) * (hh + 2), 11, 11, hair); } }
  }
  // body
  const sh = s.shirt, o = s.outfit ?? "polo";
  ell(cx, 176, 74, 58, sh);
  if (o === "suit") { poly([[cx - 20, 118], [cx - 46, 160], [cx - 8, 160]], shade(sh, 0.9)); poly([[cx + 20, 118], [cx + 46, 160], [cx + 8, 160]], shade(sh, 0.9)); ell(cx, 176, 74, 58, "rgba(20,25,40,0.0)"); poly([[cx - 74, 150], [cx - 24, 118], [cx - 12, 160], [cx - 60, 160]], "#222a38"); poly([[cx + 74, 150], [cx + 24, 118], [cx + 12, 160], [cx + 60, 160]], "#222a38"); poly([[cx - 12, 118], [cx + 12, 118], [cx, 160]], "#f4f6f8"); }
  if (o === "vest") { poly([[cx - 40, 120], [cx - 14, 160], [cx - 52, 160]], "#ff9a1a"); poly([[cx + 40, 120], [cx + 14, 160], [cx + 52, 160]], "#ff9a1a"); line(cx - 38, 140, cx - 20, 152, "#e8e8d0", 4); line(cx + 38, 140, cx + 20, 152, "#e8e8d0", 4); }
  if (o === "apron") { poly([[cx - 26, 122], [cx + 26, 122], [cx + 36, 160], [cx - 36, 160]], "#ffffff"); line(cx - 26, 122, cx - 40, 150, "#ffffff", 3); line(cx + 26, 122, cx + 40, 150, "#ffffff", 3); ell(cx, 148, 10, 6, "#f2b33a"); }
  if (o === "labcoat") { poly([[cx - 74, 150], [cx - 24, 118], [cx - 12, 160], [cx - 60, 160]], "#f4f6f8"); poly([[cx + 74, 150], [cx + 24, 118], [cx + 12, 160], [cx + 60, 160]], "#f4f6f8"); poly([[cx - 22, 118], [cx + 22, 118], [cx, 160]], "#7a9ac0"); }
  if (o === "cardigan") { poly([[cx - 74, 150], [cx - 20, 120], [cx - 12, 160], [cx - 60, 160]], shade(sh, 0.92)); poly([[cx + 74, 150], [cx + 20, 120], [cx + 12, 160], [cx + 60, 160]], shade(sh, 0.92)); poly([[cx - 20, 120], [cx + 20, 120], [cx, 160]], "#f4efe6"); }
  if (o === "plaid") { c.strokeStyle = shade(sh, 0.6); c.lineWidth = 3; for (let i = -60; i <= 60; i += 14) { c.beginPath(); c.moveTo(cx + i, 125); c.lineTo(cx + i * 1.2, 160); c.stroke(); } for (let y = 128; y < 160; y += 11) { c.beginPath(); c.moveTo(cx - 70, y); c.lineTo(cx + 70, y); c.stroke(); } }
  if (o === "coverall" || o === "uniform") { line(cx, 122, cx, 160, shade(sh, 0.7), 3); ell(cx - 34, 146, 9, 6, shade(sh, 1.15)); if (s.patch) ell(cx + 36, 142, 8, 8, s.patch); }
  if (o === "polo") { poly([[cx - 16, 118], [cx - 4, 134], [cx - 24, 132]], shade(sh, 0.88)); poly([[cx + 16, 118], [cx + 4, 134], [cx + 24, 132]], shade(sh, 0.88)); if (s.patch) ell(cx + 36, 142, 8, 8, s.patch); }
  if (s.tie) { poly([[cx - 6, 120], [cx + 6, 120], [cx + 4, 130], [cx - 4, 130]], s.tie); poly([[cx - 4, 130], [cx + 4, 130], [cx + 7, 158], [cx, 164], [cx - 7, 158]], s.tie); }
  if (s.lanyard) { line(cx - 14, 120, cx - 4, 160, "#2a2a30", 3); line(cx + 14, 120, cx + 4, 160, "#2a2a30", 3); poly([[cx - 8, 150], [cx + 8, 150], [cx + 8, 164], [cx - 8, 164]], "#f4f4f4"); }
  if (s.pearls) for (let i = 0; i < 9; i++) { const a = Math.PI * (0.15 + i * 0.09); ell(cx + Math.cos(a) * 20, 119 + Math.sin(a) * 14, 2.4, 2.4, "#f6f1e6"); }
  // neck and ears
  c.fillStyle = dark; c.fillRect(cx - 12, cy + hh - 8, 24, 36);
  if (!rob) { ell(cx - hw - 1, cy + 4, 6, 9, skin); ell(cx + hw + 1, cy + 4, 6, 9, skin); ell(cx - hw - 1, cy + 4, 3, 5, dark); ell(cx + hw + 1, cy + 4, 3, 5, dark); }
  if (s.earrings) { ell(cx - hw - 1, cy + 16, 2.2, 3, "#f2c230"); ell(cx + hw + 1, cy + 16, 2.2, 3, "#f2c230"); }
  // head
  if (rob) {
    ell(cx, cy, hw, hh, "#b9c4d0"); ell(cx - 8, cy - 14, hw * 0.6, hh * 0.45, "rgba(255,255,255,0.35)"); c.fillStyle = "#0a1018"; c.fillRect(cx - 24, cy - 8, 48, 16); ell(cx, cy, 6, 6, "#2ee6ff"); ell(cx, cy, 11, 11, "rgba(46,230,255,0.25)"); line(cx, cy - hh, cx, cy - hh - 16, "#8a96a6", 3); ell(cx, cy - hh - 18, 4, 4, "#ff3ad6"); line(cx - 14, cy + 22, cx + 14, cy + 22, "#6a7480", 3); for (let i = -2; i <= 2; i++) line(cx + i * 6, cy + 20, cx + i * 6, cy + 25, "#6a7480", 2);
    return;
  }
  ell(cx, cy, hw, hh, skin);
  ell(cx, cy + 14, hw - 2, hh - 10, skin);
  // cheeks and shading
  ell(cx - hw * 0.55, cy + 16, 8, 5, "rgba(220,90,90,0.18)"); ell(cx + hw * 0.55, cy + 16, 8, 5, "rgba(220,90,90,0.18)");
  c.fillStyle = "rgba(0,0,0,0.07)"; c.beginPath(); c.ellipse(cx + hw * 0.55, cy + 4, hw * 0.45, hh * 0.9, 0, -1.3, 1.3); c.fill();
  // beard (behind the mouth)
  const bc = s.beard;
  if (bc && s.beardStyle === "full") { c.fillStyle = bc; c.beginPath(); c.moveTo(cx - hw, cy + 6); c.quadraticCurveTo(cx - hw - 2, cy + hh + 14, cx, cy + hh + 12); c.quadraticCurveTo(cx + hw + 2, cy + hh + 14, cx + hw, cy + 6); c.quadraticCurveTo(cx + hw * 0.6, cy + 18, cx, cy + 20); c.quadraticCurveTo(cx - hw * 0.6, cy + 18, cx - hw, cy + 6); c.fill(); }
  if (bc && s.beardStyle === "goatee") { ell(cx, cy + 32, 9, 9, bc); }
  if (bc && s.beardStyle === "chops") { ell(cx - hw + 3, cy + 10, 5, 14, bc); ell(cx + hw - 3, cy + 10, 5, 14, bc); }
  if (bc && s.beardStyle === "stubble") { c.fillStyle = "rgba(40,30,25,0.22)"; c.beginPath(); c.ellipse(cx, cy + 22, hw - 3, 22, 0, 0, Math.PI); c.fill(); }
  // mouth
  const sm = s.smile ?? 0, my = cy + 25;
  c.strokeStyle = "#7a3a30"; c.lineWidth = 2.4; c.lineCap = "round"; c.beginPath(); c.moveTo(cx - 10, my - sm * 1); c.quadraticCurveTo(cx, my + sm * 7, cx + 10, my - sm * 1); c.stroke();
  if (sm > 0.7) { c.fillStyle = "#fbfbf6"; c.beginPath(); c.moveTo(cx - 9, my + 0.5); c.quadraticCurveTo(cx, my + 8, cx + 9, my + 0.5); c.quadraticCurveTo(cx, my + 3, cx - 9, my + 0.5); c.fill(); }
  if (s.female) { c.fillStyle = "rgba(200,60,80,0.55)"; c.beginPath(); c.ellipse(cx, my + 1, 8, 3.2, 0, 0, Math.PI * 2); c.fill(); }
  if (bc && s.beardStyle === "mustache") { c.fillStyle = bc; c.beginPath(); c.moveTo(cx, my - 5); c.quadraticCurveTo(cx - 14, my - 9, cx - 17, my + 1); c.quadraticCurveTo(cx - 7, my - 2, cx, my - 2); c.quadraticCurveTo(cx + 7, my - 2, cx + 17, my + 1); c.quadraticCurveTo(cx + 14, my - 9, cx, my - 5); c.fill(); }
  // nose
  c.strokeStyle = dark; c.lineWidth = 2.4; c.beginPath(); c.moveTo(cx + 1, cy + 2); c.quadraticCurveTo(cx + 5, cy + 14, cx - 1, cy + 16); c.stroke(); ell(cx - 3, cy + 16, 2.2, 1.6, dark); ell(cx + 4, cy + 16, 2.2, 1.6, dark);
  // eyes and brows
  const ex = 13 * (s.w ?? 1) ** 0.5, ey = cy - 2;
  for (const sx of [-1, 1]) { ell(cx + sx * ex, ey, 6.2, 4.6, "#fbfbf8"); ell(cx + sx * ex + 0.5, ey + 0.4, 3.1, 3.1, "#3a2a1a"); ell(cx + sx * ex + 0.5, ey + 0.4, 1.4, 1.4, "#0a0806"); ell(cx + sx * ex + 1.8, ey - 1, 1, 1, "#fff"); c.strokeStyle = shade(skin, 0.65); c.lineWidth = 1.2; c.beginPath(); c.ellipse(cx + sx * ex, ey - 1, 6.4, 4.2, 0, Math.PI, 0); c.stroke(); line(cx + sx * (ex - 7), ey - 8 - (s.brow ?? 0) * (sx > 0 ? 2.5 : -0.5) + (sm < 0 ? 2 : 0), cx + sx * (ex + 7), ey - 10 + (sm < 0 ? -1 : 0) - (s.brow ?? 0) * (sx > 0 ? -1.5 : 1.5), s.hair && s.style !== "bald" ? hair : "#555", 3.2); }
  if (s.age) { c.strokeStyle = "rgba(0,0,0,0.18)"; c.lineWidth = 1.2; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(cx + sx * (ex + 8), ey + 2); c.quadraticCurveTo(cx + sx * (ex + 11), ey + 6, cx + sx * (ex + 8), ey + 10); c.stroke(); } c.beginPath(); c.moveTo(cx - 18, cy - hh + 12); c.lineTo(cx + 18, cy - hh + 12); c.stroke(); }
  // glasses
  const gl = s.glasses;
  if (gl === "round" || gl === "rect") { c.strokeStyle = gl === "round" ? "#2a2a30" : "#222"; c.lineWidth = 2.6; for (const sx of [-1, 1]) { c.beginPath(); if (gl === "round") c.ellipse(cx + sx * ex, ey, 10, 9, 0, 0, 6.3); else c.rect(cx + sx * ex - 10, ey - 7, 20, 14); c.stroke(); c.fillStyle = "rgba(180,220,255,0.18)"; c.fill(); } line(cx - ex + 10, ey, cx + ex - 10, ey, "#222", 2.4); line(cx - ex - 10, ey, cx - hw - 3, ey - 2, "#222", 2); line(cx + ex + 10, ey, cx + hw + 3, ey - 2, "#222", 2); }
  if (gl === "aviator") { for (const sx of [-1, 1]) { c.fillStyle = "rgba(60,50,40,0.78)"; c.beginPath(); c.moveTo(cx + sx * (ex - 11), ey - 7); c.lineTo(cx + sx * (ex + 11), ey - 7); c.quadraticCurveTo(cx + sx * (ex + 11), ey + 13, cx + sx * ex, ey + 12); c.quadraticCurveTo(cx + sx * (ex - 11), ey + 12, cx + sx * (ex - 11), ey - 7); c.fill(); c.strokeStyle = "#caa84a"; c.lineWidth = 1.6; c.stroke(); } line(cx - ex + 11, ey - 5, cx + ex - 11, ey - 5, "#caa84a", 1.8); }
  if (gl === "safety") { c.fillStyle = "rgba(160,205,230,0.35)"; c.strokeStyle = "#2a2f36"; c.lineWidth = 2; c.beginPath(); c.roundRect(cx - 27, ey - 8, 54, 17, 7); c.fill(); c.stroke(); }
  if (gl === "shades") { c.fillStyle = "#101216"; c.fillRect(cx - 25, ey - 7, 50, 14); }
  // hair on top
  if (s.style && s.style !== "bald" && s.style !== "long" && s.style !== "bun") {
    c.fillStyle = hair; c.beginPath();
    if (s.style === "buzz") { c.moveTo(cx - hw + 2, cy - 8); c.quadraticCurveTo(cx - hw, cy - hh - 1, cx, cy - hh - 2); c.quadraticCurveTo(cx + hw, cy - hh - 1, cx + hw - 2, cy - 8); c.quadraticCurveTo(cx, cy - hh + 8, cx - hw + 2, cy - 8); c.globalAlpha = 0.85; }
    else if (s.style === "crop") { c.moveTo(cx - hw, cy - 6); c.quadraticCurveTo(cx - hw - 2, cy - hh - 6, cx, cy - hh - 6); c.quadraticCurveTo(cx + hw + 2, cy - hh - 6, cx + hw, cy - 6); c.quadraticCurveTo(cx + hw - 6, cy - hh + 10, cx, cy - hh + 9); c.quadraticCurveTo(cx - hw + 6, cy - hh + 10, cx - hw, cy - 6); }
    else if (s.style === "slick") { c.moveTo(cx - hw, cy - 4); c.quadraticCurveTo(cx - hw - 2, cy - hh - 10, cx + 4, cy - hh - 9); c.quadraticCurveTo(cx + hw + 4, cy - hh - 6, cx + hw, cy - 4); c.quadraticCurveTo(cx + hw - 4, cy - hh + 6, cx - 4, cy - hh + 12); c.quadraticCurveTo(cx - hw + 6, cy - hh + 12, cx - hw, cy - 4); }
    else if (s.style === "side") { c.moveTo(cx - hw, cy - 2); c.quadraticCurveTo(cx - hw - 3, cy - hh - 8, cx, cy - hh - 8); c.quadraticCurveTo(cx + hw + 3, cy - hh - 8, cx + hw, cy - 2); c.quadraticCurveTo(cx + hw - 4, cy - hh + 8, cx + 4, cy - hh + 10); c.quadraticCurveTo(cx - 10, cy - hh + 22, cx - hw + 6, cy - hh + 22); c.quadraticCurveTo(cx - hw, cy - 12, cx - hw, cy - 2); }
    else if (s.style === "curly") { c.arc(cx, cy - 10, hw + 4, Math.PI, 0); c.fill(); for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; ell(cx + Math.cos(a) * (hw + 2), cy - 8 + Math.sin(a) * (hh - 2), 8, 8, hair); } c.beginPath(); }
    else if (s.style === "wavy") { c.moveTo(cx - hw - 2, cy + 4); c.quadraticCurveTo(cx - hw - 4, cy - hh - 10, cx, cy - hh - 8); c.quadraticCurveTo(cx + hw + 4, cy - hh - 10, cx + hw + 2, cy + 4); c.quadraticCurveTo(cx + hw - 2, cy - hh + 14, cx + 8, cy - hh + 14); c.quadraticCurveTo(cx - 6, cy - hh + 24, cx - hw + 2, cy - 14); c.quadraticCurveTo(cx - hw - 2, cy - 2, cx - hw - 2, cy + 4); }
    else { c.moveTo(cx - hw, cy - 4); c.quadraticCurveTo(cx - hw - 2, cy - hh - 7, cx, cy - hh - 7); c.quadraticCurveTo(cx + hw + 2, cy - hh - 7, cx + hw, cy - 4); c.quadraticCurveTo(cx + hw - 4, cy - hh + 9, cx, cy - hh + 10); c.quadraticCurveTo(cx - hw + 4, cy - hh + 9, cx - hw, cy - 4); }
    c.fill(); c.globalAlpha = 1;
  }
  if (s.style === "long" || s.style === "bun") { c.fillStyle = hair; c.beginPath(); c.moveTo(cx - hw, cy - 2); c.quadraticCurveTo(cx - hw - 3, cy - hh - 8, cx, cy - hh - 8); c.quadraticCurveTo(cx + hw + 3, cy - hh - 8, cx + hw, cy - 2); c.quadraticCurveTo(cx + hw - 6, cy - hh + 12, cx, cy - hh + 12); c.quadraticCurveTo(cx - hw + 6, cy - hh + 12, cx - hw, cy - 2); c.fill(); }
  // hats
  const hc = s.hatCol ?? "#fff";
  if (s.hat === "hard") { c.fillStyle = hc; c.beginPath(); c.ellipse(cx, cy - hh + 6, hw + 6, 17, 0, Math.PI, 0); c.fill(); ell(cx, cy - hh + 8, hw + 14, 5, shade(hc, 0.86)); c.fillStyle = shade(hc, 1.0); c.fillRect(cx - 4, cy - hh - 11, 8, 14); c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(cx - hw + 2, cy - hh + 2, 8, 3); }
  if (s.hat === "cowboy") { ell(cx, cy - hh + 9, hw + 26, 8, shade(hc, 0.85)); c.fillStyle = hc; c.beginPath(); c.moveTo(cx - hw + 2, cy - hh + 8); c.quadraticCurveTo(cx - hw, cy - hh - 22, cx - 6, cy - hh - 20); c.quadraticCurveTo(cx, cy - hh - 12, cx + 6, cy - hh - 20); c.quadraticCurveTo(cx + hw, cy - hh - 22, cx + hw - 2, cy - hh + 8); c.fill(); c.fillStyle = shade(hc, 0.55); c.fillRect(cx - hw + 2, cy - hh - 2, hw * 2 - 4, 5); }
  if (s.hat === "straw") { ell(cx, cy - hh + 10, hw + 28, 8, shade(hc, 0.9)); c.fillStyle = hc; c.beginPath(); c.ellipse(cx, cy - hh + 4, hw - 2, 20, 0, Math.PI, 0); c.fill(); c.fillStyle = "#8a2a1a"; c.fillRect(cx - hw + 2, cy - hh + 2, hw * 2 - 4, 4); c.strokeStyle = "rgba(0,0,0,0.12)"; c.lineWidth = 1; for (let i = -hw; i < hw; i += 5) { c.beginPath(); c.moveTo(cx + i, cy - hh - 14); c.lineTo(cx + i + 3, cy - hh + 4); c.stroke(); } }
  if (s.hat === "cap") { c.fillStyle = hc; c.beginPath(); c.ellipse(cx, cy - hh + 8, hw + 2, 20, 0, Math.PI, 0); c.fill(); c.fillStyle = shade(hc, 0.8); c.beginPath(); c.ellipse(cx + 14, cy - hh + 10, 30, 6, 0.06, 0, Math.PI * 2); c.fill(); ell(cx - 4, cy - hh + 2, 8, 6, "#d4a017"); }
  if (s.hat === "fur") { ell(cx, cy - hh + 4, hw + 8, 18, hc); ell(cx - hw - 4, cy - 4, 10, 18, hc); ell(cx + hw + 4, cy - 4, 10, 18, hc); c.fillStyle = "rgba(255,255,255,0.12)"; for (let i = 0; i < 14; i++) c.fillRect(cx - hw + i * 5, cy - hh - 10 + (i % 3) * 4, 3, 8); ell(cx, cy - hh - 12, 5, 5, "#d4a017"); }
  if (s.hat === "bandana") { c.fillStyle = hc; c.beginPath(); c.moveTo(cx - hw - 2, cy - hh + 12); c.quadraticCurveTo(cx, cy - hh - 10, cx + hw + 2, cy - hh + 12); c.lineTo(cx + hw + 2, cy - hh + 22); c.quadraticCurveTo(cx, cy - hh + 10, cx - hw - 2, cy - hh + 22); c.fill(); poly([[cx + hw, cy - hh + 14], [cx + hw + 14, cy - hh + 26], [cx + hw + 4, cy - hh + 30]], hc); c.fillStyle = "rgba(255,255,255,0.7)"; for (let i = 0; i < 6; i++) ell(cx - 24 + i * 9, cy - hh + 11 + (i % 2) * 4, 1.6, 1.6, "#fff"); }
  if (s.hat === "hairnet") { c.fillStyle = "rgba(240,240,244,0.6)"; c.beginPath(); c.ellipse(cx, cy - 8, hw + 6, hh + 8, 0, Math.PI, 0); c.fill(); c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 1; for (let i = -hw; i <= hw; i += 7) { c.beginPath(); c.moveTo(cx + i, cy - hh - 6); c.lineTo(cx + i * 1.1, cy - 6); c.stroke(); } }
  if (s.hat === "chef") { ell(cx, cy - hh - 8, hw + 4, 16, "#fff"); }
  // headset
  if (s.headset) { c.strokeStyle = "#1a1d22"; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy - 2, hw + 6, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); ell(cx - hw - 6, cy + 2, 6, 10, "#1a1d22"); ell(cx + hw + 6, cy + 2, 6, 10, "#1a1d22"); c.beginPath(); c.moveTo(cx - hw - 6, cy + 10); c.quadraticCurveTo(cx - hw, cy + 30, cx - 10, cy + 34); c.stroke(); ell(cx - 10, cy + 34, 4, 3, "#1a1d22"); }
  // a little light on the face
  const hl = c.createRadialGradient(cx - 14, cy - 14, 4, cx - 14, cy - 14, 60); hl.addColorStop(0, "rgba(255,255,255,0.12)"); hl.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = hl; c.fillRect(0, 0, W, W);
}
