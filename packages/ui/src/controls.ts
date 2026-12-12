/** The basic controls, shown at the start of every new game: an animated pop-up, drawn for keyboard and mouse or for a phone. */
import { showPopup, word, finger, lerp, type C, type Step } from "./popup";

/** a little guy seen from the front; `step` swings the legs, `lift` raises him off the ground */
function guy(c: C, x: number, y: number, step: number, lift = 0) {
  const s = Math.sin(step) * 7, b = y - lift;
  c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(x, y + 2, 16, 4, 0, 0, 7); c.fill();
  c.strokeStyle = "#2b3a55"; c.lineWidth = 7; c.beginPath(); c.moveTo(x - 5, b - 24); c.lineTo(x - 5 - s, b); c.moveTo(x + 5, b - 24); c.lineTo(x + 5 + s, b); c.stroke();
  c.fillStyle = "#c8501e"; c.fillRect(x - 11, b - 46, 22, 24); c.fillStyle = "#e0b48f"; c.beginPath(); c.arc(x, b - 54, 9, 0, 7); c.fill();
  c.fillStyle = "#e8b923"; c.beginPath(); c.arc(x, b - 57, 11, Math.PI, 0); c.fill(); c.fillRect(x - 13, b - 58, 26, 3);
}
const ground = (c: C, y: number, shift: number) => { c.fillStyle = "#6a5238"; c.fillRect(0, y, 400, 3); c.fillStyle = "#8a6c48"; for (let i = 0; i < 12; i++) c.fillRect((((i * 40 - shift) % 480) + 480) % 480 - 40, y + 8, 18, 3); };
function key(c: C, x: number, y: number, w: number, name: string, on: boolean) {
  c.fillStyle = on ? "#ffd24a" : "#2a3650"; c.fillRect(x, y + (on ? 3 : 0), w, 32); c.strokeStyle = on ? "#fff" : "#8b98ab"; c.lineWidth = 2; c.strokeRect(x, y + (on ? 3 : 0), w, 32);
  word(c, name, x + w / 2, y + 17 + (on ? 3 : 0), name.length > 1 ? 13 : 18, on ? "#14100c" : "#fff");
}
/** the view as you look around: sky, a horizon, the gate shack and a derrick sliding past */
function view(c: C, x: number, y: number, w: number, h: number, pan: number) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = "#6fb1e4"; c.fillRect(x, y, w, h); c.fillStyle = "#b08555"; c.fillRect(x, y + h * 0.62, w, h * 0.38);
  const base = y + h * 0.66, sx = x + w / 2 - pan;
  c.fillStyle = "#d8dce0"; c.fillRect(sx - 30, base - 30, 60, 30); c.fillStyle = "#b3231c"; c.fillRect(sx - 34, base - 38, 68, 10);
  c.strokeStyle = "#3a4048"; c.lineWidth = 4; const dx = sx + 120; c.beginPath(); c.moveTo(dx - 22, base); c.lineTo(dx, base - 78); c.lineTo(dx + 22, base); c.moveTo(dx - 14, base - 28); c.lineTo(dx + 14, base - 28); c.stroke();
  c.restore(); c.strokeStyle = "#0b0f1c"; c.lineWidth = 3; c.strokeRect(x, y, w, h);
}
/** the gold pin and a job card: where to go next */
function pin(c: C, u: number, t: number) {
  ground(c, 190, u * 220);
  c.fillStyle = "rgba(10,16,24,.9)"; c.fillRect(12, 16, 140, 52); c.strokeStyle = "#ffd24a"; c.lineWidth = 2; c.strokeRect(12, 16, 140, 52); word(c, "YOUR JOB", 82, 31, 13, "#ffd24a"); word(c, "Go sign in", 82, 52, 14, "#fff");
  const px = 310, py = 96 + Math.sin(t * 4) * 5;
  c.fillStyle = "#ffd24a"; c.beginPath(); c.arc(px, py, 17, Math.PI * 0.75, Math.PI * 2.25); c.lineTo(px, py + 30); c.closePath(); c.fill(); c.fillStyle = "#14100c"; c.beginPath(); c.arc(px, py, 6, 0, 7); c.fill();
  guy(c, lerp(70, 285, u * 1.15), 190, t * 9);
}
const prompt = (c: C, words: string, y: number, on: boolean) => { c.fillStyle = on ? "#ffd24a" : "rgba(10,16,24,.9)"; c.fillRect(130, y, 140, 30); c.strokeStyle = "#ffd24a"; c.lineWidth = 2; c.strokeRect(130, y, 140, 30); word(c, words, 200, y + 16, 14, on ? "#14100c" : "#ffd24a"); };

// ---------------- keyboard and mouse ----------------
function mouse(c: C, x: number, y: number) {
  c.fillStyle = "#e9eef3"; c.strokeStyle = "#0b0f1c"; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 20, 29, 0, 0, 7); c.fill(); c.stroke();
  c.lineWidth = 2; c.beginPath(); c.moveTo(x - 19, y - 8); c.lineTo(x + 19, y - 8); c.moveTo(x, y - 28); c.lineTo(x, y - 8); c.stroke();
}
const keys = (c: C, on: string) => { key(c, 66, 160, 34, "W", on === "W"); key(c, 28, 198, 34, "A", on === "A"); key(c, 66, 198, 34, "S", on === "S"); key(c, 104, 198, 34, "D", on === "D"); };
const DESKTOP: Step[] = [
  { say: "LOOK: click the game, then move the mouse. Press ALT to get your cursor back.", draw: (c, _w, _h, _u, t) => { const s = Math.sin(t * 1.8); view(c, 70, 14, 260, 140, s * 90); mouse(c, 200 + s * 60, 196); word(c, "<", 100, 196, 24, "#8b98ab"); word(c, ">", 300, 196, 24, "#8b98ab"); } },
  { say: "WALK: W A S D.", draw: (c, _w, _h, u, t) => { const k = u < 0.25 ? "W" : u < 0.5 ? "A" : u < 0.75 ? "S" : "D", x = k === "A" ? lerp(290, 220, (u - 0.25) * 4) : k === "D" ? lerp(220, 290, (u - 0.75) * 4) : u < 0.25 ? 290 : 220; ground(c, 130, 0); guy(c, x, 130, t * 9); keys(c, k); } },
  { say: "RUN: hold SHIFT while you walk. SPACE jumps.", draw: (c, _w, _h, u, t) => { const jump = u > 0.66; ground(c, 120, t * (jump ? 90 : 230)); guy(c, 200, 120, t * (jump ? 3 : 17), jump ? Math.sin(Math.min(1, (u - 0.66) / 0.3) * Math.PI) * 46 : 0); keys(c, "W"); key(c, 170, 198, 80, "SHIFT", !jump); key(c, 262, 198, 110, "SPACE", jump); } },
  { say: "USE: press E when a gold prompt shows up. V switches the camera.", draw: (c, _w, _h, u) => { ground(c, 150, 0); guy(c, lerp(80, 180, u / 0.4), 150, u < 0.4 ? u * 30 : 0); c.fillStyle = "#d8dce0"; c.fillRect(214, 100, 60, 50); c.fillStyle = "#b3231c"; c.fillRect(210, 92, 68, 10); if (u > 0.4) prompt(c, "E  SIGN IN", 40, u > 0.65); key(c, 183, 180, 34, "E", u > 0.65); key(c, 318, 180, 34, "V", false); } },
  { say: "Your job is top left. Follow the gold pin. ESC or P pauses.", draw: (c, _w, _h, u, t) => pin(c, u, t) },
];

// ---------------- phone ----------------
function phone(c: C) { c.fillStyle = "#0b0f1c"; c.fillRect(20, 8, 360, 224); c.strokeStyle = "#8b98ab"; c.lineWidth = 4; c.strokeRect(20, 8, 360, 224); view(c, 34, 20, 332, 200, 0); }
function button(c: C, x: number, y: number, r: number, name: string, on: boolean, gold = false) {
  c.fillStyle = on ? "#ffd24a" : gold ? "rgba(255,210,74,.85)" : "rgba(10,16,24,.75)"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = on ? "#fff" : "#cfd6df"; c.lineWidth = 2; c.stroke(); word(c, name, x, y + 1, r * 0.52, on || gold ? "#14100c" : "#fff");
}
function stick(c: C, dx: number, dy: number) { c.fillStyle = "rgba(10,16,24,.55)"; c.beginPath(); c.arc(90, 172, 36, 0, 7); c.fill(); c.strokeStyle = "#cfd6df"; c.lineWidth = 2; c.stroke(); c.fillStyle = "#e9eef3"; c.beginPath(); c.arc(90 + dx, 172 + dy, 16, 0, 7); c.fill(); }
const PHONE: Step[] = [
  { say: "LOOK: drag your finger on the right side of the screen.", draw: (c, _w, _h, _u, t) => { const s = Math.sin(t * 1.8); phone(c); view(c, 34, 20, 332, 200, s * 90); stick(c, 0, 0); finger(c, 270 + s * 55, 130, 0); c.strokeStyle = "rgba(255,226,120,.8)"; c.lineWidth = 3; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(215, 130); c.lineTo(325, 130); c.stroke(); c.setLineDash([]); } },
  { say: "WALK: hold the left thumb stick and push where you want to go.", draw: (c, _w, _h, u, t) => { const a = -Math.PI / 2 + Math.max(0, u - 0.35) * 5, dx = Math.cos(a) * 20, dy = Math.sin(a) * 20; phone(c); guy(c, 200 + Math.sin(a + Math.PI / 2) * 40, 178, t * 9); stick(c, dx, dy); finger(c, 90 + dx, 172 + dy, 0); } },
  { say: "RUN: tap RUN, it stays lit while on. JUMP does what it says.", draw: (c, _w, _h, u, t) => { const run = u > 0.2, jump = u > 0.72; phone(c); guy(c, 200, 178, t * (run ? 17 : 9), jump ? Math.sin(Math.min(1, (u - 0.72) / 0.25) * Math.PI) * 44 : 0); stick(c, 0, -20); button(c, 330, 188, 24, "RUN", run); button(c, 272, 196, 22, "JUMP", jump); if (jump) finger(c, 272, 196, (u - 0.72) / 0.2); else finger(c, lerp(360, 330, u / 0.18), lerp(150, 188, u / 0.18), (u - 0.2) / 0.22); } },
  { say: "USE: tap the gold USE button when it glows. CAM switches the view.", draw: (c, _w, _h, u) => { phone(c); guy(c, lerp(110, 180, u / 0.4), 176, u < 0.4 ? u * 30 : 0); c.fillStyle = "#d8dce0"; c.fillRect(216, 126, 60, 50); c.fillStyle = "#b3231c"; c.fillRect(212, 118, 68, 10); if (u > 0.4) prompt(c, "SIGN IN", 70, u > 0.65); button(c, 330, 46, 18, "CAM", false); button(c, 322, 180, 28, "USE", u > 0.65, u > 0.4); if (u > 0.5) finger(c, 322, 180, (u - 0.65) / 0.25); } },
  { say: "Your job is top left. Follow the gold pin. The || button pauses.", draw: (c, _w, _h, u, t) => pin(c, u, t) },
];

export function showControls(touch: boolean, done: () => void) {
  showPopup("HOW TO GET AROUND", touch ? PHONE : DESKTOP, done);
}
