/** Story cards: 8-bit art. The drawings are laid out on a 960 x 540 grid, painted down to 384 x 216 real pixels and scaled up with hard edges. */
const W = 960, H = 540, PW = 384, PH = 216;
type Ctx = CanvasRenderingContext2D;
type Pt = [number, number];
const R = (c: Ctx, col: string | CanvasGradient, x: number, y: number, w: number, h: number, _rad = 0) => { c.fillStyle = col; c.fillRect(x, y, w, h); };   // square corners only: no rounded rectangles
const O = (c: Ctx, col: string, x: number, y: number, r: number) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
const P = (c: Ctx, col: string, pts: Pt[]) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const L = (c: Ctx, col: string, w: number, pts: Pt[]) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const T = (c: Ctx, s: string, x: number, y: number, col: string, px: number, align: CanvasTextAlign = "center", font = "'Arial Black', Arial, sans-serif") => { c.fillStyle = col; c.font = `900 ${px}px ${font}`; c.textAlign = align; c.textBaseline = "alphabetic"; c.fillText(s, x, y); };
const grad = (c: Ctx, y0: number, y1: number, cols: string[]) => { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col)); return g; };
const rnd = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** a person, feet at (x, y), about 220 tall at scale 1 */
function person(c: Ctx, x: number, y: number, s: number, shirt: string, hat: string | null, o: { skin?: string; brow?: number; mouth?: "flat" | "open" | "grin"; glasses?: boolean; tie?: boolean } = {}) {
  const skin = o.skin ?? "#dda57c";
  c.save(); c.translate(x, y); c.scale(s, s);
  for (const k of [-1, 1]) { R(c, "#27384a", k * 20 - 14, -88, 28, 80, 8); R(c, "#17120e", k * 20 - 17, -14, 36, 16, 7); }
  R(c, shirt, -42, -168, 84, 90, 22);
  for (const k of [-1, 1]) { L(c, shirt, 24, [[k * 38, -150], [k * 56, -104]]); O(c, skin, k * 59, -94, 12); }
  if (o.tie) { P(c, "#eef1f4", [[-16, -168], [16, -168], [0, -140]]); P(c, "#b3231c", [[-6, -164], [6, -164], [10, -118], [0, -106], [-10, -118]]); }
  R(c, skin, -12, -182, 24, 20); O(c, skin, 0, -204, 32);
  if (hat) { c.fillStyle = hat; c.beginPath(); c.arc(0, -214, 33, Math.PI, 0); c.fill(); R(c, hat, -43, -218, 86, 9, 4); R(c, "rgba(0,0,0,.15)", -4, -247, 8, 30, 4); }
  else { c.fillStyle = "#3a281a"; c.beginPath(); c.arc(0, -210, 33, Math.PI * 1.02, -0.06); c.fill(); }
  for (const k of [-1, 1]) { O(c, "#20160f", k * 11, -202, 3.6); L(c, "#3a281a", 3.5, [[k * 5, -212 + (o.brow ?? 0)], [k * 19, -212 - (o.brow ?? 0)]]); }
  if (o.glasses) { c.strokeStyle = "#1c2530"; c.lineWidth = 3; for (const k of [-1, 1]) { c.strokeRect(k * 12 - 10, -209, 20, 14); } L(c, "#1c2530", 3, [[-2, -203], [2, -203]]); }
  if (o.mouth === "open") O(c, "#5a2a22", 0, -186, 7); else if (o.mouth === "grin") { c.fillStyle = "#fff"; c.beginPath(); c.arc(0, -190, 11, 0, Math.PI); c.fill(); } else L(c, "#7a4636", 3.5, [[-9, -186], [9, -187]]);
  c.restore();
}
/** a frac tree, base at (x, y) */
function tree(c: Ctx, x: number, y: number, s: number, col: string, name: string) {
  c.save(); c.translate(x, y); c.scale(s, s);
  R(c, "#4a525b", -34, -10, 68, 10); R(c, "#e2661a", -12, -150, 24, 142);
  for (const h of [-52, -100]) { R(c, "#e2661a", -22, h - 18, 44, 36, 5); R(c, "#9aa4ad", -42, h - 5, 84, 10); for (const k of [-1, 1]) { O(c, col, k * 44, h, 15); O(c, "#14171c", k * 44, h, 4); } R(c, "#3a3f45", -18, h - 25, 36, 7); }
  R(c, "#e2661a", -17, -174, 34, 28, 6); R(c, col, -22, -184, 44, 11, 4);
  R(c, col, -24, -220, 48, 28, 6); T(c, name, 0, -199, col === "#eab308" ? "#111" : "#fff", 19);
  c.restore();
}

/** Floyd: bib overalls over a cream work shirt, rolled cuffs, brass buttons. feet at (x, y), about 220 tall at scale 1 */
function floyd(c: Ctx, x: number, y: number, s: number, o: { hat?: "cap" | "hard" | null; mouth?: "flat" | "open" | "grin"; brow?: number; glasses?: boolean; arm?: "up" | "down" } = {}) {
  const skin = "#dda57c", denim = "#2f5f95", denimD = "#244b78", shirt = "#e6dfc8";
  c.save(); c.translate(x, y); c.scale(s, s);
  for (const k of [-1, 1]) { R(c, denim, k * 20 - 14, -88, 28, 80, 8); R(c, "#6b9ad0", k * 20 - 15, -26, 30, 9); R(c, "#3a2a1c", k * 20 - 17, -14, 36, 16, 7); }
  R(c, shirt, -42, -168, 84, 90, 22);
  for (const k of [-1, 1]) { const up = o.arm === "up" && k === 1; L(c, shirt, 24, up ? [[k * 38, -150], [k * 70, -200]] : [[k * 38, -150], [k * 56, -104]]); O(c, skin, k * (up ? 72 : 59), up ? -208 : -94, 12); }
  R(c, denim, -40, -122, 80, 48, 10); R(c, denim, -25, -164, 50, 48, 4); R(c, denimD, -12, -150, 24, 17, 2);
  for (const k of [-1, 1]) { L(c, denim, 10, [[k * 18, -160], [k * 25, -180]]); O(c, "#c9a227", k * 18, -157, 3.5); }
  R(c, skin, -12, -182, 24, 20); O(c, skin, 0, -204, 32);
  c.fillStyle = "#3a281a"; c.beginPath(); c.arc(0, -210, 33, Math.PI * 1.02, -0.06); c.fill();
  if (o.hat === "cap") { c.fillStyle = "#6b5a46"; c.beginPath(); c.arc(0, -214, 34, Math.PI, 0); c.fill(); R(c, "#6b5a46", -34, -219, 78, 9, 4); R(c, "#54463a", -2, -246, 5, 18, 2); }
  if (o.hat === "hard") { c.fillStyle = "#f4f4f4"; c.beginPath(); c.arc(0, -214, 37, Math.PI, 0); c.fill(); R(c, "#f4f4f4", -49, -219, 98, 10, 5); R(c, "#d6dadf", -5, -250, 10, 34, 4); R(c, "#2fb37a", 14, -238, 14, 12, 2); }
  for (const k of [-1, 1]) { O(c, "#20160f", k * 11, -202, 3.6); L(c, "#3a281a", 3.5, [[k * 5, -212 + (o.brow ?? 0)], [k * 19, -212 - (o.brow ?? 0)]]); }
  if (o.glasses) { c.strokeStyle = "#1c2530"; c.lineWidth = 3; for (const k of [-1, 1]) { c.strokeRect(k * 12 - 10, -209, 20, 14); } L(c, "#1c2530", 3, [[-2, -203], [2, -203]]); }
  if (o.mouth === "open") O(c, "#5a2a22", 0, -186, 7); else if (o.mouth === "grin") { c.fillStyle = "#fff"; c.beginPath(); c.arc(0, -190, 11, 0, Math.PI); c.fill(); } else L(c, "#7a4636", 3.5, [[-9, -186], [9, -187]]);
  c.restore();
}
const caption = (c: Ctx, s: string, y = 520) => { T(c, s, 480, y, "rgba(255,244,214,.85)", 13); };

/** 5. 2026, the gate */
function gate(c: Ctx) {
  R(c, grad(c, 0, 330, ["#4a5a9a", "#c27aa0", "#f29a62", "#ffd08a"]), 0, 0, W, 330);
  O(c, "#fff1a8", 690, 300, 60);
  R(c, grad(c, 320, H, ["#b08560", "#8a6446"]), 0, 322, W, H - 322);
  // the pad behind
  for (let i = 0; i < 5; i++) { const x = 420 + i * 100; R(c, "#2457b8", x, 262, 70, 60, 8); R(c, "#9aa4ad", x + 70, 284, 22, 38); R(c, "#b3231c", x + 88, 270, 30, 52, 5); for (const k of [14, 52]) { O(c, "#111", x + k, 328, 14); O(c, "#7b8087", x + k, 328, 5); } }
  for (let i = 0; i < 5; i++) R(c, "#eef1f4", 90 + i * 46, 160, 38, 160, 4);
  R(c, "#4a525b", 780, 150, 8, 172); R(c, "#4a525b", 760, 146, 48, 12); for (const k of [-16, 0, 16]) R(c, "#fff6c0", 772 + k, 160, 12, 8);
  // the gate shack
  R(c, "#5a6270", 70, 296, 220, 128, 4); R(c, "#3a4250", 62, 286, 236, 14); R(c, "#9fd3e8", 92, 322, 66, 46); R(c, "#9fd3e8", 176, 322, 66, 46); R(c, "#e8dcc0", 94, 396, 170, 22, 3); T(c, "SIGN IN", 180, 413, "#241708", 15);
  R(c, "#e8a21c", 300, 300, 8, 130); for (let i = 0; i < 4; i++) R(c, i % 2 ? "#1b1e23" : "#e8a21c", 308 + i * 22, 300, 22, 8);
  // Bernice and the clipboard
  person(c, 400, 528, 1.35, "#7a3b8a", "#e9ecef", { mouth: "flat", brow: 0 }); c.save(); c.translate(470, 380); c.rotate(-0.15); R(c, "#7a5632", 0, 0, 56, 74, 4); R(c, "#f4efe1", 6, 10, 44, 56, 2); R(c, "#9aa4ad", 16, -4, 24, 12, 3); for (let y = 20; y < 60; y += 10) R(c, "#8a8a8a", 12, y, 32, 3); c.restore();
  floyd(c, 640, 540, 1.4, { hat: "hard", glasses: true, mouth: "flat", brow: -2 });
  R(c, "#f4efe1", 300, 150, 190, 54, 8); P(c, "#f4efe1", [[380, 204], [410, 204], [392, 236]]); T(c, "INITIAL HERE", 395, 186, "#241708", 20);
}

/** 6. The number */
function number(c: Ctx) {
  R(c, grad(c, 0, H, ["#0c1228", "#16224a"]), 0, 0, W, H); c.globalAlpha = 0.25; for (let x = 0; x < W; x += 40) L(c, "#2a3a70", 1, [[x, 0], [x, H]]); for (let y = 0; y < H; y += 40) L(c, "#2a3a70", 1, [[0, y], [W, y]]); c.globalAlpha = 1;
  T(c, "1947", 210, 70, "#f4d98a", 36); T(c, "2026", 700, 70, "#7fd7ff", 36);
  // one small tank truck load, as a jug
  R(c, "#6a737d", 130, 300, 160, 130, 30); R(c, "#9aa4ad", 130, 300, 160, 34, 16); R(c, "#4a525b", 190, 276, 40, 30, 6); T(c, "1,000", 210, 394, "#14171c", 34); T(c, "GALLONS", 210, 470, "#f4d98a", 22);
  floyd(c, 340, 500, 0.95, { hat: "cap", glasses: true, mouth: "flat", brow: -2 });
  // a wall of tanks
  for (let row = 0; row < 3; row++) for (let col = 0; col < 7; col++) { const x = 460 + col * 62, y = 190 + row * 100; R(c, "#8f9aa6", x, y, 56, 94, 8); R(c, "#b4bcc6", x + 6, y, 14, 94, 6); R(c, "#6a737d", x, y + 28, 56, 5); R(c, "#6a737d", x, y + 62, 56, 5); R(c, "#2a2f36", x + 14, y - 8, 28, 12, 4); }
  R(c, "#0c1228", 500, 404, 360, 100, 12); T(c, "378,000", 680, 448, "#ffd24a", 46); T(c, "GALLONS A STAGE", 680, 488, "#7fd7ff", 24);
  P(c, "#ff5a5a", [[330, 200], [330, 180], [410, 180], [410, 160], [450, 190], [410, 220], [410, 200]]);
  T(c, "200 STAGES  .  4 WELL ZIPPER", 480, 140, "#9ff5c8", 30);
}

/** 7. The hire: the frac supervisor's trailer */
function hire(c: Ctx) {
  R(c, "#4d5b66", 0, 0, W, H); for (let x = 0; x < W; x += 48) R(c, "#445260", x, 0, 4, 410);
  R(c, "#2a2f36", 0, 410, W, 130); R(c, "#3a4048", 0, 404, W, 10);
  // window onto the pad at dawn
  R(c, "#e8dcc0", 60, 50, 330, 230); R(c, grad(c, 66, 274, ["#6a5aa0", "#e0807a", "#ffc47a"]), 70, 56, 322, 218); R(c, "#7a5a40", 70, 214, 322, 60);
  for (let i = 0; i < 4; i++) { R(c, "#2457b8", 84 + i * 76, 190, 54, 40); R(c, "#b3231c", 134 + i * 76, 200, 18, 30); }
  for (let i = 0; i < 4; i++) R(c, "#eef1f4", 100 + i * 28, 140, 22, 90);
  R(c, "#e8dcc0", 226, 56, 8, 218); R(c, "#e8dcc0", 70, 160, 322, 8);
  // whiteboard
  R(c, "#d6dadf", 650, 50, 280, 210); R(c, "#f7f7f2", 658, 58, 264, 194); T(c, "THIS JOB", 790, 106, "#14253a", 24); T(c, "4 WELLS", 790, 160, "#b3231c", 38); T(c, "200 STAGES", 790, 212, "#1d4ed8", 32);
  R(c, "#9aa4ad", 658, 252, 264, 8);
  // desk, mug, nameplate
  R(c, "#6e4a28", 380, 400, 540, 36); R(c, "#4a3018", 410, 436, 26, 104); R(c, "#4a3018", 860, 436, 26, 104);
  R(c, "#f4efe1", 700, 388, 80, 14); R(c, "#e8e8ea", 810, 370, 26, 30); R(c, "#c9a15a", 460, 410, 130, 22); T(c, "BUCK", 525, 427, "#241708", 15);
  person(c, 520, 420, 1.3, "#b3231c", "#e9ecef", { mouth: "flat", brow: 0, glasses: false });
  R(c, "#6e4a28", 380, 400, 540, 36);
  floyd(c, 220, 540, 1.35, { hat: "hard", glasses: true, mouth: "flat", brow: -2 });
}

const SLIDES: { draw: (c: Ctx) => void; text: string }[] = [
  { draw: gate, text: "A pad in West Texas. A woman named Bernice hands you a hard hat. \"Sign here. Initial here. In the box, not near the box.\"" },
  { draw: number, text: "A stage is 378,000 gallons. There are 200 stages. \"Per stage? My zipper is what?\"" },
  { draw: hire, text: "Buck runs the frac. \"You know fracking?\" \"I invented it.\" \"...right. Start on wireline. Boomer will show you the truck.\"" },
];

/** snap every pixel to a short palette (which hardens the soft edges), then lay scanlines over it */
function chunk(c: Ctx) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  const img = c.getImageData(0, 0, PW, PH), d = img.data;
  for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, Math.round(d[i + k] / 20) * 20);
  c.putImageData(img, 0, 0);
  c.fillStyle = "rgba(0,0,0,0.10)"; for (let y = 0; y < PH; y += 2) c.fillRect(0, y, PW, 1);
}

export function playStory(done: () => void) {
  const $ = (id: string) => document.getElementById(id)!;
  const root = $("story"), cv = $("storyCv") as HTMLCanvasElement, cap = $("storyCap");
  let i = 0;
  cv.width = PW; cv.height = PH; root.hidden = false;
  const show = () => {
    const c = cv.getContext("2d", { willReadFrequently: true })!; c.setTransform(PW / W, 0, 0, PH / H, 0, 0); c.clearRect(0, 0, W, H); c.save(); SLIDES[i].draw(c); c.restore(); chunk(c);
    cv.classList.remove("in"); void cv.offsetWidth; cv.classList.add("in");
    cap.textContent = SLIDES[i].text;
    $("storyDots").innerHTML = SLIDES.map((_, n) => `<i class="${n === i ? "on" : ""}"></i>`).join("");
    $("storyNext").textContent = i === SLIDES.length - 1 ? "START SHIFT" : "NEXT";
  };
  const end = () => { window.removeEventListener("keydown", key); root.hidden = true; done(); };
  const next = () => { if (++i >= SLIDES.length) end(); else show(); };
  const key = (e: KeyboardEvent) => { if (e.repeat) return; if (e.code === "Escape") { e.preventDefault(); end(); } else if (["Enter", "Space", "ArrowRight"].includes(e.code)) { e.preventDefault(); next(); } };
  window.addEventListener("keydown", key);
  $("storyNext").onclick = next; $("storySkip").onclick = end;
  show();
}
