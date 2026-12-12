/** The off-location side jobs, as small arcade games on an 800 by 500 board. Each is plain state with update/draw and input,
 *  so they can be run without a browser. A game sets `over` to a closing line when it ends. (The drone job is flown in the 3D world instead.) */
export const W = 800, H = 500;
export interface Game {
  score: number;
  over: string | null;
  update(dt: number): void;
  draw(c: CanvasRenderingContext2D): void;
  down?(x: number, y: number): void;
  move?(x: number, y: number): void;
  up?(): void;
  key?(code: string): void;
}
export type Sound = "good" | "perfect" | "bad" | "click" | "done";
export type Play = (s: Sound) => void;

type C = CanvasRenderingContext2D;
const TITLE = "'Bowlby One','Arial Black',sans-serif";
const rect = (c: C, x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const dot = (c: C, x: number, y: number, r: number, col: string) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill(); };
const say = (c: C, s: string, x: number, y: number, size = 18, col = "#fff", align: CanvasTextAlign = "center") => {
  c.font = `${size}px ${TITLE}`; c.textAlign = align; c.textBaseline = "middle"; c.lineWidth = Math.max(3, size / 5); c.strokeStyle = "#14100c"; c.lineJoin = "round";
  c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y);
};
const hud = (c: C, left: string, right: string) => { say(c, left, 16, 24, 18, "#ffd24a", "left"); say(c, right, W - 16, 24, 18, "#fff", "right"); };
const sky = (c: C, top: string, ground: string, horizon = 190) => { const g = c.createLinearGradient(0, 0, 0, horizon); g.addColorStop(0, top); g.addColorStop(1, "#f2d3a0"); c.fillStyle = g; c.fillRect(0, 0, W, horizon); rect(c, 0, horizon, W, H - horizon, ground); };

// ---------------- Zero-ish: count the extension cords while Sterling is not looking ----------------
export function cords(play: Play, rnd = Math.random): Game {
  let t = 45, found = 0, strikes = 0, look = 0, next = 3.5, note = "";
  const spot = () => ({ x: 60 + rnd() * 520, y: 220 + rnd() * 230, gen: rnd() < 0.3, id: rnd() });
  const items = [spot(), spot(), spot(), spot()];
  const g: Game = {
    score: 0, over: null,
    update(dt) {
      if (g.over) return;
      t -= dt; next -= dt;
      if (next <= 0) { look = look === 0 ? 1.1 + rnd() * 1.2 : 0; next = look ? look : 1.8 + rnd() * 2.6; if (!look) note = ""; }
      if (t <= 0) g.over = `You counted ${found} things plugged into diesel. Sterling calls it grid-adjacent.`;
    },
    down(x, y) {
      if (g.over) return;
      const i = items.findIndex((s) => Math.hypot(s.x - x, s.y - y) < 36);
      if (i < 0) return;
      if (look > 0 && next < look - 0.25) { strikes++; note = "STERLING SAW YOU COUNTING"; play("bad"); look = 0; next = 2.4; if (strikes >= 3) g.over = `Escorted off the arc frac after counting ${found}.`; return; }
      g.score += items[i].gen ? 200 : 100; found++; play(items[i].gen ? "perfect" : "good"); items[i] = spot();
    },
    draw(c) {
      sky(c, "#6ea8dc", "#b98d5a");
      for (let i = 0; i < 7; i++) { const x = 40 + i * 88; dot(c, x, 188, 42, "#d9b64e"); dot(c, x, 188, 26, "#c9a23e"); dot(c, x, 188, 10, "#d9b64e"); }
      for (const s of items) {
        if (s.gen) { rect(c, s.x - 30, s.y - 20, 60, 38, "#1f8a4c"); rect(c, s.x - 22, s.y - 12, 26, 14, "#0f3d22"); rect(c, s.x + 14, s.y - 36, 8, 18, "#222"); dot(c, s.x + 18, s.y - 44, 7, "rgba(60,60,60,.6)"); say(c, "SOLAR", s.x, s.y + 9, 9); }
        else { c.strokeStyle = "#ff7a1a"; c.lineWidth = 7; c.beginPath(); c.moveTo(s.x - 34, s.y + 10); c.bezierCurveTo(s.x - 10, s.y - 34 * s.id, s.x + 8, s.y + 30, s.x + 30, s.y - 6); c.stroke(); rect(c, s.x + 26, s.y - 14, 16, 14, "#222"); }
      }
      const looking = look > 0;
      rect(c, 690, 250, 56, 96, "#e9ecef"); dot(c, 718, 226, 28, "#e0b48f"); rect(c, 696, 346, 18, 60, "#2c3e50"); rect(c, 722, 346, 18, 60, "#2c3e50");
      if (looking) { dot(c, 704, 222, 5, "#111"); dot(c, 722, 222, 5, "#111"); say(c, "LOOKING", 718, 172, 18, "#ff5a3d"); } else { rect(c, 726, 220, 12, 4, "#111"); say(c, "busy pitching", 718, 172, 12, "#fff"); }
      hud(c, `COUNTED ${found}`, `${Math.ceil(t)}s   STRIKES ${strikes}/3`);
      say(c, note || "Tap cords and generators. Not while Sterling looks.", W / 2, 478, 15, note ? "#ff5a3d" : "#fff");
    },
  };
  return g;
}

// ---------------- the frac pond: reel in anything but a fish ----------------
export const CATCHES = ["a hard hat", "one glove", "a hammer union", "a company man's receipt", "a frac ball, unused", "a tumbleweed", "the flamingo's other flamingo", "a wireline weight", "a burrito, still warm", "a pop-off valve"];
export function fishing(play: Play, rnd = Math.random): Game {
  type S = "ready" | "wait" | "bite" | "reel";
  let state: S = "ready", wait = 0, casts = 5, tension = 0.5, progress = 0, held = false, drift = 0, caught: string[] = [], line = "Tap or press SPACE to cast.", t = 0;
  const lose = (why: string) => { state = "ready"; line = why; play("bad"); if (casts <= 0) end(); };
  const end = () => { g.over = caught.length ? `Hauled out ${caught.length}: ${caught.join(", ")}. Not one fish.` : "Nothing. The pond keeps what it keeps."; };
  const press = () => {
    if (g.over) return;
    held = true;
    if (state === "ready") { casts--; state = "wait"; wait = 1.2 + rnd() * 2.6; line = "Wait for it..."; play("click"); }
    else if (state === "wait") lose("Too eager. It was only thinking about it.");
    else if (state === "bite") { state = "reel"; tension = 0.5; progress = 0.15; line = "Hold to pull, let go to ease. Stay in the green."; play("good"); }
  };
  const g: Game = {
    score: 0, over: null,
    update(dt) {
      if (g.over) return;
      t += dt;
      if (state === "wait" && (wait -= dt) <= 0) { state = "bite"; wait = 0.8; line = "NOW!"; play("click"); }
      else if (state === "bite" && (wait -= dt) <= 0) lose("Gone. It had a head start.");
      else if (state === "reel") {
        drift = Math.sin(t * 2.7) * 0.22 + Math.sin(t * 1.3) * 0.14;
        tension += ((held ? 0.62 : -0.55) + drift) * dt;
        progress += (tension > 0.35 && tension < 0.75 ? 0.34 : -0.16) * dt;
        if (tension >= 1) lose("The line snapped. Somewhere, a fish laughs.");
        else if (tension <= 0 || progress <= 0) lose("It slipped off.");
        else if (progress >= 1) { const what = CATCHES[(rnd() * CATCHES.length) | 0]; caught.push(what); g.score += 500; line = `You caught ${what}.`; play("perfect"); state = "ready"; if (casts <= 0) end(); }
      }
    },
    down: press, up() { held = false; },
    key(code) { if (code === "Space") press(); else if (code === "SpaceUp") held = false; },
    draw(c) {
      sky(c, "#f08a55", "#2f6f73", 170);
      c.strokeStyle = "rgba(255,255,255,.18)"; c.lineWidth = 2; for (let i = 0; i < 9; i++) { const y = 200 + i * 32; c.beginPath(); c.moveTo((i * 137 + t * 20) % W, y); c.lineTo(((i * 137 + t * 20) % W) + 70, y); c.stroke(); }
      // the flamingo you are sitting on
      c.strokeStyle = "#ff6fae"; c.lineWidth = 34; c.beginPath(); c.ellipse(130, 400, 80, 26, 0, 0, 6.3); c.stroke(); c.lineWidth = 18; c.beginPath(); c.moveTo(60, 390); c.quadraticCurveTo(20, 300, 74, 280); c.stroke(); dot(c, 82, 280, 22, "#ff6fae"); dot(c, 90, 274, 4, "#111");
      rect(c, 132, 320, 40, 66, "#2457b8"); dot(c, 152, 302, 22, "#c68b63"); rect(c, 128, 278, 48, 12, "#e8b923");
      c.strokeStyle = "#5a3a1a"; c.lineWidth = 6; c.beginPath(); c.moveTo(168, 350); c.lineTo(300, 220); c.stroke();
      if (state !== "ready") {
        const bx = 520, by = 300 + (state === "bite" ? 16 : Math.sin(t * 3) * 4) + (state === "reel" ? Math.sin(t * 17) * 8 : 0);
        c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(300, 220); c.quadraticCurveTo(420, 230, bx, by); c.stroke();
        dot(c, bx, by, 14, "#e5483b"); dot(c, bx, by - 6, 8, "#fff");
        if (state === "bite") say(c, "!", bx, by - 52, 52, "#ffd24a");
      }
      if (state === "reel") {
        rect(c, 690, 90, 40, 330, "#14100c"); rect(c, 694, 90 + 330 * 0.25, 32, 330 * 0.4, "#3ddc84"); rect(c, 686, 90 + 326 * (1 - tension), 48, 6, "#fff"); say(c, "LINE", 710, 440, 13);
        rect(c, 240, 130, 320, 20, "#14100c"); rect(c, 243, 133, 314 * Math.max(0, progress), 14, "#ffd24a");
      }
      hud(c, `JUNK ${caught.length}`, `CASTS LEFT ${casts}`);
      say(c, line, W / 2, 472, 17);
    },
  };
  return g;
}

// ---------------- the sand mine: screen it into the right bins ----------------
export const BINS = ["100 MESH", "40/70", "30/50", "TOSS IT"];
export function sorter(play: Play, rnd = Math.random): Game {
  let t = 60, speed = 90, gap = 0, misses = 0, done = 0, flash = "";
  const belt: { x: number; kind: number; junk: number }[] = [];
  const sort = (bin: number) => {
    if (g.over) return;
    const it = belt[0];
    if (!it) return;
    belt.shift();
    if (it.kind === bin) { done++; g.score += 100; speed += 3.5; flash = ""; play("good"); }
    else { misses++; flash = `That was ${BINS[it.kind]}`; play("bad"); if (misses >= 4) g.over = `Sandy shut the belt down after ${done} good loads. "It's damp."`; }
  };
  const g: Game = {
    score: 0, over: null,
    update(dt) {
      if (g.over) return;
      t -= dt; gap -= speed * dt;
      if (gap <= 0) { const kind = rnd() < 0.22 ? 3 : (rnd() * 3) | 0; belt.push({ x: 30, kind, junk: (rnd() * 3) | 0 }); gap = 190; }
      for (const it of belt) it.x += speed * dt;
      if (belt[0] && belt[0].x > W - 70) { belt.shift(); misses++; flash = "It went in the blender"; play("bad"); if (misses >= 4) g.over = `Sandy shut the belt down after ${done} good loads. "It's damp."`; }
      if (t <= 0 && !g.over) g.over = `${done} loads screened. The trucks are leaving before anyone checks.`;
    },
    down(x, y) { if (y > 380) sort(Math.max(0, Math.min(3, Math.floor(x / (W / 4))))); },
    key(code) { const n = ["Digit1", "Digit2", "Digit3", "Digit4"].indexOf(code), m = ["Numpad1", "Numpad2", "Numpad3", "Numpad4"].indexOf(code); if (n >= 0 || m >= 0) sort(Math.max(n, m)); },
    draw(c) {
      sky(c, "#8fc0e8", "#c9a86a", 150);
      rect(c, 0, 280, W, 40, "#2a2f36"); for (let x = (performance.now() / 12) % 40; x < W; x += 40) rect(c, x, 284, 8, 32, "#444c56");
      belt.forEach((it, i) => {
        const x = it.x, y = 274;
        if (it.kind < 3) {
          const r = [2, 4.4, 7.4][it.kind];
          let k = 0; for (let row = 0; row * r * 1.7 < 54; row++) { const half = 54 - row * r * 1.5; for (let dx = -half; dx <= half; dx += r * 2.1) dot(c, x + dx + (row % 2) * r, y - row * r * 1.7, r, ["#e8cf94", "#d4b06a", "#b8914a"][(k++) % 3]); }
        } else if (it.junk === 0) { c.fillStyle = "#6b6f76"; c.beginPath(); c.moveTo(x - 46, y + 6); c.lineTo(x - 30, y - 40); c.lineTo(x + 8, y - 54); c.lineTo(x + 44, y - 22); c.lineTo(x + 36, y + 6); c.fill(); say(c, "ROCK", x, y - 20, 12); }
        else if (it.junk === 1) { rect(c, x - 34, y - 38, 68, 42, "#b3231c"); rect(c, x - 14, y - 52, 28, 16, "#8a1a14"); say(c, "LUNCH", x, y - 17, 12); }
        else { rect(c, x - 22, y - 34, 40, 38, "#e8b923"); for (let f = 0; f < 4; f++) rect(c, x - 22 + f * 10, y - 54, 8, 22, "#e8b923"); say(c, "GLOVE", x, y - 14, 11); }
        if (i === 0) say(c, "NEXT", x, y - 82, 13, "#ffd24a");
      });
      BINS.forEach((b, i) => { const x = i * (W / 4) + 8; rect(c, x, 384, W / 4 - 16, 90, i === 3 ? "#8a1f1a" : "#33506e"); say(c, b, x + W / 8 - 8, 418, 20); say(c, `KEY ${i + 1}`, x + W / 8 - 8, 452, 12, "#ffd24a");
        if (i < 3) { const r = [2, 4.4, 7.4][i]; for (let k = 0; k < 6; k++) dot(c, x + W / 8 - 8 + (k - 2.5) * (r * 2.4), 366, r, "#e8cf94"); } });
      hud(c, `LOADS ${done}`, `${Math.ceil(t)}s   MISSES ${misses}/4`);
      if (flash) say(c, flash, W / 2, 80, 20, "#ff5a3d");
    },
  };
  return g;
}

// ---------------- the solar farm: wipe the panels while it keeps blowing ----------------
export function panels(play: Play, rnd = Math.random): Game {
  let t = 45, gust = 4, wiping = false, calls = 0, wind = 0;
  const cells: { x: number; y: number; d: number }[] = [];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) cells.push({ x: 70 + i * 172, y: 90 + r * 122, d: 0.75 });
  const watts = () => cells.reduce((a, p) => a + (1 - p.d), 0);
  let rang = false, banked = 0, last: [number, number] | null = null;
  const g: Game = {
    score: 0, over: null,
    update(dt) {
      if (g.over) return;
      t -= dt; gust -= dt; wind = Math.max(0, wind - dt);
      for (const p of cells) p.d = Math.min(1, p.d + 0.022 * dt);
      if (gust <= 0) { gust = 5 + rnd() * 4; wind = 1.4; const col = (rnd() * 4) | 0; cells.forEach((p, i) => { if (i % 4 === col || i % 4 === (col + 1) % 4) p.d = Math.min(1, p.d + 0.4); }); play("click"); }
      banked += watts() * dt * 10; g.score = Math.round(banked);
      if (watts() > 6 && !rang) { rang = true; calls++; play("perfect"); } else if (watts() < 5) rang = false;
      if (t <= 0) g.over = `Peak performance: the investors called ${calls} time${calls === 1 ? "" : "s"}. The diesel backup is doing great.`;
    },
    down(x, y) { wiping = true; last = [x, y]; },
    move(x, y) {
      if (!wiping || g.over) return;
      const far = last ? Math.min(60, Math.hypot(x - last[0], y - last[1])) : 0; last = [x, y];
      for (const p of cells) if (x > p.x - 10 && x < p.x + 160 && y > p.y - 10 && y < p.y + 105) p.d = Math.max(0, p.d - far * 0.0045);
    },
    up() { wiping = false; },
    draw(c) {
      sky(c, "#c98a4a", "#a8783f", 80);
      for (const p of cells) {
        rect(c, p.x - 4, p.y - 4, 158, 103, "#cfd4d8"); rect(c, p.x, p.y, 150, 95, "#14336e");
        c.strokeStyle = "#5a7fc4"; c.lineWidth = 1; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(p.x + i * 30, p.y); c.lineTo(p.x + i * 30, p.y + 95); c.stroke(); } c.beginPath(); c.moveTo(p.x, p.y + 47); c.lineTo(p.x + 150, p.y + 47); c.stroke();
        rect(c, p.x, p.y, 150, 95, `rgba(184,140,84,${(p.d * 0.86).toFixed(3)})`);
      }
      if (wind > 0) for (let i = 0; i < 60; i++) rect(c, (i * 97 + (1.4 - wind) * 900) % W, (i * 53) % H, 26, 3, "rgba(230,200,150,.8)");
      hud(c, `${watts().toFixed(1)} WATTS`, `${Math.ceil(t)}s`);
      say(c, watts() > 6 ? "SIX WATTS! THE INVESTORS ARE CALLING" : "Hold and scrub the panels", W / 2, 478, 16, watts() > 6 ? "#3dff6a" : "#fff");
    },
  };
  return g;
}

// ---------------- the offset wells: catch the rod string before it reaches the goats ----------------
export function rods(play: Play, rnd = Math.random): Game {
  let t = 60, next = 1, x = 420, left = false, right = false, bonks = 0, capped = 0;
  const air: { x: number; y: number; vx: number; vy: number; a: number }[] = [];
  const g: Game = {
    score: 0, over: null,
    update(dt) {
      if (g.over) return;
      t -= dt; next -= dt;
      x = Math.max(250, Math.min(W - 60, x + ((right ? 1 : 0) - (left ? 1 : 0)) * 460 * dt));
      if (next <= 0) { next = Math.max(0.75, 2 - (60 - t) * 0.022); const land = 270 + rnd() * 480, up = 430 + rnd() * 90, air2 = (up + Math.sqrt(up * up + 2 * 420 * 60)) / 420; air.push({ x: 110, y: 370, vx: (land - 110) / air2, vy: -up, a: 0 }); play("click"); }
      for (let i = air.length - 1; i >= 0; i--) {
        const r = air[i]; r.vy += 420 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.a += dt * 7;
        if (r.vy > 0 && r.y > 385 && r.y < 425 && Math.abs(r.x - x) < 52) { air.splice(i, 1); capped++; g.score += 150; play("good"); }
        else if (r.y > 440) { air.splice(i, 1); bonks++; play("bad"); if (bonks >= 3) g.over = `A goat has filed a complaint. You capped ${capped}.`; }
      }
      if (t <= 0 && !g.over) g.over = `${capped} rods capped. Mrs. Pettibone gives the arc a B plus.`;
    },
    move(px) { x = Math.max(250, Math.min(W - 60, px)); },
    down(px) { x = Math.max(250, Math.min(W - 60, px)); },
    key(code) { const on = !code.endsWith("Up"), k = code.replace(/Up$/, ""); if (k === "ArrowLeft" || k === "KeyA") left = on; if (k === "ArrowRight" || k === "KeyD") right = on; },
    draw(c) {
      sky(c, "#79b4e6", "#b08555", 420);
      // the offended pumpjack
      c.strokeStyle = "#33383f"; c.lineWidth = 12; c.beginPath(); c.moveTo(60, 440); c.lineTo(110, 340); c.lineTo(150, 440); c.stroke(); c.beginPath(); c.moveTo(60, 330); c.lineTo(160, 352); c.stroke(); dot(c, 165, 356, 18, "#b3231c");
      for (const r of air) { c.save(); c.translate(r.x, r.y); c.rotate(r.a); rect(c, -34, -4, 68, 8, "#c8d0da"); rect(c, -40, -7, 10, 14, "#8d98a5"); rect(c, 30, -7, 10, 14, "#8d98a5"); c.restore(); }
      for (let i = 0; i < 4; i++) { const gx = 330 + i * 120; rect(c, gx - 24, 448, 46, 24, i < bonks ? "#ff8a7a" : "#e9e4d8"); dot(c, gx + 26, 444, 12, "#e9e4d8"); dot(c, gx + 30, 442, 2.5, "#111"); for (const l of [-18, -4, 8]) rect(c, gx + l, 470, 5, 14, "#6b6256"); }
      rect(c, x - 50, 394, 100, 14, "#e8b923"); rect(c, x - 40, 408, 80, 16, "#b8860b"); say(c, "CAP", x, 402, 12);
      hud(c, `CAPPED ${capped}`, `${Math.ceil(t)}s   GOATS BONKED ${bonks}/3`);
    },
  };
  return g;
}

// ---------------- the gas station: remember who wanted what ----------------
export const BURRITOS: [string, string][] = [["BEAN", "#8a5a3a"], ["EGG", "#e8c94a"], ["CHORIZO", "#d9531f"], ["POTATO", "#c9b27a"], ["GREEN CHILE", "#3f9a4a"], ["STEAK-ISH", "#8a2f3a"]];
export function burritos(play: Play, rnd = Math.random): Game {
  let order: number[] = [], at = 0, show = 0, got = 0, wrong = 0, line = "", pause = 0;
  const deal = (n: number) => { order = Array.from({ length: n }, () => (rnd() * BURRITOS.length) | 0); at = 0; show = 1 + n * 0.75; line = "Memorize the order."; };
  let size = 3; deal(size);
  const pick = (k: number) => {
    if (g.over || show > 0 || pause > 0) return;
    if (k === order[at]) { at++; got++; g.score += 120; play("good"); }
    else { wrong++; line = `They wanted ${BURRITOS[order[at]][0]}.`; play("bad"); if (wrong >= 3) { g.over = `Three wrong burritos. You are walking back with ${got} and a lot of explaining.`; return; } pause = 1.2; return; }
    if (at >= order.length) {
      if (got >= 14) { g.score += 1000; g.over = `All fourteen delivered, with ${wrong} mistake${wrong === 1 ? "" : "s"}. The receipt says steak.`; play("perfect"); return; }
      size = Math.min(14 - got, size + 1); line = "Correct. Next bunch."; pause = 0.9; play("perfect");
    }
  };
  const g: Game = {
    score: 0, over: null,
    update(dt) {
      if (g.over) return;
      if (pause > 0) { pause -= dt; if (pause <= 0) deal(at >= order.length ? size : order.length); return; }
      if (show > 0) { show -= dt; if (show <= 0) line = "Now grab them in order."; }
    },
    down(x, y) { if (y > 300) { const col = Math.floor((x - 30) / 250), row = y > 392 ? 1 : 0; if (col >= 0 && col < 3) pick(row * 3 + col); } },
    key(code) { const n = Number(code.replace(/^(Digit|Numpad)/, "")); if (n >= 1 && n <= 6) pick(n - 1); },
    draw(c) {
      rect(c, 0, 0, W, H, "#3a2b22"); rect(c, 0, 290, W, 210, "#55606c"); for (let x = 20; x < W; x += 44) rect(c, x, 292, 20, 206, "#48525d");
      const wrap = (x: number, y: number, k: number | null, w = 86) => { c.fillStyle = "#e9d9ae"; c.beginPath(); c.ellipse(x, y, w / 2, w / 4.4, 0, 0, 6.3); c.fill(); if (k !== null) { c.fillStyle = BURRITOS[k][1]; c.beginPath(); c.ellipse(x + w / 2.6, y, w / 9, w / 5.4, 0, 0, 6.3); c.fill(); } };
      const n = order.length, step = Math.min(150, (W - 60) / n), x0 = W / 2 - (step * (n - 1)) / 2;
      order.forEach((k, i) => { const x = x0 + i * step, seen = show > 0 || i < at; wrap(x, 140, seen ? k : null, Math.min(90, step - 8)); say(c, seen ? BURRITOS[k][0] : "?", x, 184, Math.min(14, step / 7), "#fff"); say(c, String(i + 1), x, 100, 13, "#ffd24a"); });
      BURRITOS.forEach(([name], k) => { const x = 155 + (k % 3) * 250, y = 346 + Math.floor(k / 3) * 100; wrap(x, y, k, 130); say(c, `${k + 1}  ${name}`, x, y + 40, 15); });
      hud(c, `DELIVERED ${got} OF 14`, `WRONG ${wrong}/3`);
      say(c, show > 0 ? `${line}  ${Math.ceil(show)}` : line, W / 2, 252, 18, "#ffd24a");
    },
  };
  return g;
}

export const SIDE_GAMES: Record<string, { make: (play: Play) => Game; how: string }> = {
  arc: { make: cords, how: "Tap every extension cord and generator you see. Do not tap while Sterling is looking." },
  pond: { make: fishing, how: "Tap or SPACE to cast. Tap again when you see the !. Then hold to pull and let go to ease, keeping the line in the green." },
  mine: { make: sorter, how: "Send the NEXT load to the right bin by grain size: fine, medium, coarse. Rocks, lunches and gloves get tossed. Keys 1 to 4 or tap." },
  solar: { make: panels, how: "Hold and drag to scrub the dust off. It keeps blowing back. Get past six watts." },
  jacks: { make: rods, how: "The offset well is throwing rods. Slide the cap under each one before it reaches the goats. Mouse, drag or arrow keys." },
  store: { make: burritos, how: "Memorize who wanted what, then grab the burritos in order. Keys 1 to 6 or tap." },
};
