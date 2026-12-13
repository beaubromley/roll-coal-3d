/** ORIENTED PERFORATIONS: job 1, wireline (open /wireline.html). You ride up the wellbore; the dots are the perf points coming at you on the casing wall. Fire the clock position as each one reaches you. */
import { LANES, WirelineRun, WELL_STAGES, STAGES } from "./sim.ts";
import { playJob, type JobStats } from "../shell.ts";
import { FX } from "../sound.ts";

/** Mount the perf game on a canvas. `onNext` (optional) adds "N: next job" to the end screen. Returns a function that removes it again. */
export function mountWireline(cv: HTMLCanvasElement, onNext: (() => void) | null, nextLabel = "NEXT JOB", minStage = 0, onReach?: () => void, stats?: JobStats, straightIn = false): () => void {

  const c = cv.getContext("2d")!;
  const COLORS = ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#ec4899"];
  // the keys sit like the ring: Q W E across the top (10, 12, 2 o'clock), A S D across the bottom (8, 6, 4). The numpad 7 8 9 / 4 5 6 works the same way.
const KEYS: Record<string, number> = { KeyW: 0, KeyE: 1, KeyD: 2, KeyS: 3, KeyA: 4, KeyQ: 5, Numpad8: 0, Numpad9: 1, Numpad6: 2, Numpad5: 3, Numpad4: 4, Numpad7: 5 };
  const KEYLABEL = ["W", "E", "D", "S", "A", "Q"];
  let run: WirelineRun | null = null, flash: { lane: number; t: number; color: string }[] = [], toast = { text: "", t: 0, color: "#fff" }, seed = 1;
  const WELLS = ["1H", "2H", "3H", "4H"];
  const F1 = "'Titan One', 'Bowlby One', 'Arial Black', sans-serif";

  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  function resize() { cv.width = innerWidth * dpr(); cv.height = innerHeight * dpr(); }
  addEventListener("resize", resize); resize();

  // ?stage=44 starts at that stage; &bot=1 lets a perfect bot play it so you can watch
  const q = new URLSearchParams(location.search), stageParam = Number(q.get("stage")) || 0, bot = q.get("bot") === "1";
  let heard = { misses: 0, stage: 0, over: false };
  let popped = 0, popT = 0, poppedRun: WirelineRun | null = null;   // the big STAGE number that shows for a moment as each stage starts
  let reached = 0, notified = false;   // best stage reached; you can only move on once it is at least minStage
  let travel = 0;   // distance up the hole: never resets, so the tunnel does not jump when a stage changes
  // the holes you have shot: fixed to the casing, so they slide past as you travel up the hole
  let holes: { lane: number; at: number; born: number; good: boolean }[] = [], shake = 0;
  function start() { run = new WirelineRun(seed++); if (stageParam) run.jumpTo(stageParam); if (straightIn) { run.t = -2.5; holdBack(run, 2); } flash = []; holes = []; toast.t = 0; }   // GET READY, then a good stretch before the first shot reaches the ring
  /** push every shot of the opening stage `secs` later */
  function holdBack(r: WirelineRun, secs: number) { for (const cl of r.pattern.clusters) { cl.t += secs; for (const sh of cl.shots) sh.t += secs; } r.pattern.duration += secs; }
  function fire(lane: number) {
    if (!run) { start(); return; }
    if (run.over || run.t < -0.3) return;
    // where the perf point was when you fired (a hair ahead or behind the ring), so the hole lands where the dot was
    let off = 0, near = 0.14;
    for (const cl of run.pattern.clusters) for (const sh of cl.shots) if (sh.lane === lane && sh.hit === null && Math.abs(sh.t - run.t) <= near) { near = Math.abs(sh.t - run.t); off = sh.t - run.t; }
    const r = run.press(lane);
    FX.shot(); if (r.judge === "perfect") FX.perfect(); else if (r.judge === "great" || r.judge === "ok") FX.good(); else FX.bad();
    holes.push({ lane, at: travel + off, born: travel, good: r.judge === "perfect" || r.judge === "great" || r.judge === "ok" }); shake = 0.12;
    const color = { perfect: "#ffe36a", great: "#7fe3ff", ok: "#cfd6df", wrong: "#ff8a5a", spam: "#9aa4ad", miss: "#ff5a5a" }[r.judge];
    toast = { text: r.judge.toUpperCase() + (r.points ? " +" + r.points : ""), t: 0.6, color }; flash.push({ lane, t: 0.25, color });
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.repeat || cv.dataset.paused || e.code === "KeyP" || e.code === "Escape") return;
    if (run?.over) { if (e.code === "Enter") start(); else if (e.code === "KeyN" && onNext && reached >= minStage) onNext(); return; }
    if (e.code in KEYS) fire(KEYS[e.code]); else if (!run) start();
  };
  addEventListener("keydown", onKey);
  cv.addEventListener("pointerdown", (e) => {
    const x = (e.clientX - innerWidth / 2), y = (e.clientY - innerHeight * 0.56);
    if (!run || run.over) { if (!run || Math.hypot(x, y) < 1e6) start(); return; }
    const a = (Math.atan2(y, x) * 180) / Math.PI + 90, lane = Math.round(((a + 360) % 360) / 60) % LANES; fire(lane);
  });

  let last = performance.now(), alive = true;
  function frame(now: number) {
    if (!alive) return;
    let dt = cv.dataset.paused ? 0 : Math.min(0.05, (now - last) / 1000); last = now;
    if (run) {   // sounds for what the clock does: a missed point, a new stage, the end
      const misses = run.pattern.clusters.reduce((n, cl) => n + cl.shots.filter((sh) => sh.hit === "miss").length, 0);
      if (misses > heard.misses) FX.bad();
      if (run.stage > heard.stage && heard.stage) FX.stage();
      if (run.over && !heard.over) FX.over();
      heard = { misses, stage: run.stage, over: run.over };
    }
    if (run && stats) { stats.score = Math.max(stats.score, run.score); stats.stage = Math.max(stats.stage, run.stage); stats.streak = Math.max(stats.streak, run.best); }
    if (run) { reached = Math.max(reached, run.stage); if (!notified && reached >= minStage) { notified = true; onReach?.(); } }
    if (!run || !run.over) travel += dt;
    if (run && !run.over) for (let acc = 0; acc < dt - 1e-9; acc += 0.01) {
      run.step(Math.min(0.01, dt - acc));
      if (bot && !run.over) for (const cl of run.pattern.clusters) for (const sh of cl.shots) if (sh.hit === null && Math.abs(sh.t - run.t) < 0.012) fire(sh.lane);
    }
    draw(dt); requestAnimationFrame(frame);
  }
  if (straightIn) start();
  requestAnimationFrame(frame);

  function text(s: string, x: number, y: number, size: number, color: string, font = F1, align: CanvasTextAlign = "center") {
    c.font = `${size}px ${font}`; c.textAlign = align; c.textBaseline = "alphabetic"; c.lineJoin = "round"; c.lineWidth = Math.max(2, size / 5); c.strokeStyle = "#0b0f1c"; c.strokeText(s, x, y); c.fillStyle = color; c.fillText(s, x, y);
  }
  const persp = (d: number) => 1 / (1 + Math.max(-0.2, d) * 2.4);   // 1 at the hit plane, smaller the further up the hole
  function ball(x: number, y: number, r: number, color: string, alpha = 1) {
    c.globalAlpha = alpha; const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, "#ffffff"); g.addColorStop(0.35, color); g.addColorStop(1, "#1a1030");
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.lineWidth = Math.max(1.5, r * 0.12); c.strokeStyle = "rgba(255,255,255,.85)"; c.stroke(); c.globalAlpha = 1;
  }
  function draw(dt: number) {
    const D = dpr(); c.setTransform(D, 0, 0, D, 0, 0);
    const W = innerWidth, H = innerHeight, R = Math.min(W * 0.4, H * 0.31), T0 = travel, look = run ? run.pattern.lookahead : 2;
    shake = Math.max(0, shake - dt);
    const cx = W / 2 + (Math.random() - 0.5) * shake * 50, cy = H * 0.56 + (Math.random() - 0.5) * shake * 50;   // the gun kicks
    const ang = (i: number) => ((-90 + 60 * i) * Math.PI) / 180;
    c.fillStyle = "#05080f"; c.fillRect(0, 0, W, H);
    // the wellbore: a steel tube seen from inside, receding to a dark point
    const tube = c.createRadialGradient(cx, cy, R * 0.03, cx, cy, R * 2.1); tube.addColorStop(0, "#02040a"); tube.addColorStop(0.19, "#101a2c"); tube.addColorStop(0.43, "#3a4656"); tube.addColorStop(0.54, "#6b7785"); tube.addColorStop(0.75, "#2c3644"); tube.addColorStop(1, "#05080f");
    c.fillStyle = tube; c.beginPath(); c.arc(cx, cy, R * 2.1, 0, 7); c.fill();
    // casing joints streaming toward you, with a collar every few rings
    const spacing = 0.22, off = T0 % (spacing * 4);
    for (let k = 14; k >= -1; k--) {
      const d = k * spacing - off, s = persp(d); if (s <= 0.03 || d < -0.45) continue;
      const collar = ((Math.round((k * spacing - off + T0) / spacing) % 4) + 4) % 4 === 0;
      c.lineWidth = Math.max(1, R * s * (collar ? 0.07 : 0.018)); c.strokeStyle = collar ? "rgba(200,215,230," + Math.min(0.85, 0.15 + s) + ")" : "rgba(15,22,34," + Math.min(0.8, 0.25 + s * 0.6) + ")";
      c.beginPath(); c.arc(cx, cy, R * s, 0, 7); c.stroke();
    }
    // faint lane rails along the wall
    for (let i = 0; i < LANES; i++) { c.strokeStyle = COLORS[i] + "30"; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + Math.cos(ang(i)) * R * persp(look), cy + Math.sin(ang(i)) * R * persp(look)); c.lineTo(cx + Math.cos(ang(i)) * R, cy + Math.sin(ang(i)) * R); c.stroke(); }
    // perf points coming up the hole
    if (run) {
      const p = run.pattern, list: { s: number; lane: number; hit: string | null; d: number }[] = [];
      for (const cl of p.clusters) for (const sh of cl.shots) { const d = sh.t - run.t; if (run.t < 0 || d > look * 1.15 || d < -0.25 || (sh.hit && sh.hit !== "miss")) continue; list.push({ s: persp(d), lane: sh.lane, hit: sh.hit, d }); }
      list.sort((a, b) => a.s - b.s);
      for (const n of list) { const rr = R * n.s, fade = Math.min(1, run.t / 0.25) * n.d > look ? Math.max(0, 1 - (n.d - look) / (look * 0.15)) : n.d < 0 ? Math.max(0, 1 + n.d / 0.25) : 1; ball(cx + Math.cos(ang(n.lane)) * rr, cy + Math.sin(ang(n.lane)) * rr, Math.max(3, R * 0.11 * n.s), COLORS[n.lane], (n.hit === "miss" ? 0.35 : 1) * fade); }
    }
    // the hit ring: where perf points arrive, with the six lanes keyed on it
    c.lineWidth = R * 0.07; c.strokeStyle = "#aab4c0"; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
    c.lineWidth = R * 0.02; c.strokeStyle = "#e9eef3"; c.beginPath(); c.arc(cx, cy, R * 0.965, 0, 7); c.stroke();
    for (const f of flash) { f.t -= dt; const a = Math.max(0, f.t * 4), x = cx + Math.cos(ang(f.lane)) * R, y = cy + Math.sin(ang(f.lane)) * R; c.globalAlpha = a; c.fillStyle = f.color; c.beginPath(); c.arc(x, y, R * (0.1 + (0.25 - f.t) * 1.2), 0, 7); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 3; for (let k = 0; k < 8; k++) { const t = (k / 8) * 6.28; c.beginPath(); c.moveTo(x + Math.cos(t) * R * 0.1, y + Math.sin(t) * R * 0.1); c.lineTo(x + Math.cos(t) * R * (0.16 + (0.25 - f.t)), y + Math.sin(t) * R * (0.16 + (0.25 - f.t))); c.stroke(); } c.globalAlpha = 1; }
    flash = flash.filter((f) => f.t > 0);
    for (let i = 0; i < LANES; i++) {
      const x = cx + Math.cos(ang(i)) * R, y = cy + Math.sin(ang(i)) * R, r = R * 0.115;
      c.fillStyle = COLORS[i]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = "#0b0f1c"; c.stroke();
      text(KEYLABEL[i], x, y + r * 0.38, r * 1.1, "#ffffff");
    }
    // the perforating gun, with a charge facing each lane
    c.fillStyle = "#1b222d"; c.beginPath(); c.arc(cx, cy, R * 0.15, 0, 7); c.fill(); c.lineWidth = R * 0.025; c.strokeStyle = "#8a96a6"; c.stroke();
    for (let i = 0; i < LANES; i++) { c.fillStyle = COLORS[i]; c.beginPath(); c.arc(cx + Math.cos(ang(i)) * R * 0.1, cy + Math.sin(ang(i)) * R * 0.1, R * 0.025, 0, 7); c.fill(); }
    // the shot: a jet from that charge out to the casing wall
    for (const f of flash) {
      const a = ang(f.lane), k = Math.max(0, Math.min(1, f.t * 5)), px = Math.cos(a + Math.PI / 2), py = Math.sin(a + Math.PI / 2);
      const x0 = cx + Math.cos(a) * R * 0.13, y0 = cy + Math.sin(a) * R * 0.13, x1 = cx + Math.cos(a) * R * 1.02, y1 = cy + Math.sin(a) * R * 1.02;
      for (const [w, col] of [[0.11, "#ff7a18"], [0.065, "#ffd24a"], [0.026, "#ffffff"]] as [number, string][]) { c.globalAlpha = k; c.fillStyle = col; c.beginPath(); c.moveTo(x0 + px * R * w, y0 + py * R * w); c.lineTo(x1, y1); c.lineTo(x0 - px * R * w, y0 - py * R * w); c.closePath(); c.fill(); }
      c.beginPath(); c.fillStyle = "#fff4c2"; c.arc(x0, y0, R * 0.08 * k, 0, 7); c.fill(); c.globalAlpha = 1;
    }
    // perf holes: torn steel around a black center, glowing while they are fresh, sliding past you
    for (const h of holes) {
      const d = h.at - travel, sc = d >= 0 ? persp(d) : 1 - d * 0.95, age = travel - h.born, hr = R * 0.085 * Math.sqrt(sc);
      const x = cx + Math.cos(ang(h.lane)) * R * sc, y = cy + Math.sin(ang(h.lane)) * R * sc;
      if (age < 0.35) { c.globalAlpha = 1 - age / 0.35; c.fillStyle = "#ff9a1c"; c.beginPath(); c.arc(x, y, hr * 2.1, 0, 7); c.fill(); c.globalAlpha = 1; }
      c.fillStyle = h.good ? "#dfe6ee" : "#c2553f"; c.beginPath();
      for (let k = 0; k < 18; k++) { const a = (k / 18) * 6.2832 + h.lane, rr = hr * (k % 2 ? 0.95 : 1.45 + ((k * 7 + h.lane * 3) % 5) * 0.08); if (k) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      c.closePath(); c.fill();
      c.fillStyle = "#05070b"; c.beginPath(); c.arc(x, y, hr * 0.85, 0, 7); c.fill(); c.lineWidth = Math.max(1.5, hr * 0.18); c.strokeStyle = age < 0.5 ? "#ffb347" : "#4a525b"; c.stroke();
    }
    holes = holes.filter((h) => h.at - travel > -1.6);
    const small = Math.max(13, Math.min(22, W * 0.03));
    if (run) {
      const p = run.pattern, well = WELLS[Math.min(3, Math.floor((run.stage - 1) / WELL_STAGES))];
      text("ORIENTED PERFORATIONS", cx, H * 0.055, small * 1.2, "#ffd24a");
      const info = `STAGE ${run.stage} / ${STAGES}  ·  ${well}  ·  DESIGN: ${p.name.toUpperCase()}`, infoY = H * 0.055 + small * 1.5;
      text(info, cx, infoY, small * 0.8, "#cfd6df");
      const bw = Math.min(W * 0.7, 560), bx = cx - bw / 2, by = H * 0.135;
      c.fillStyle = "#0b0f1c"; c.fillRect(bx - 4, by - 4, bw + 8, 26); c.fillStyle = run.approval > 35 ? "#4ade80" : run.approval > 15 ? "#fbbf24" : "#ef4444"; c.fillRect(bx, by, bw * run.approval / 100, 18);
      text("APPROVAL", bx, by - 8, small * 0.7, "#cfd6df", F1, "left");
      text(`SCORE ${run.score}`, 14, H * 0.055, small, "#fff", F1, "left");
      text(`x${run.multiplier}`, 14, H - small * 1.8, small * 2.2, run.multiplier > 1 ? "#ffd24a" : "#7d8791", F1, "left");
      text(`STREAK ${run.streak}`, 14, H - small * 0.7, small * 0.85, "#cfd6df", F1, "left");
      if (toast.t > 0) {   // the call on your last shot sits beside the design name, or under the approval bar on a narrow screen
        toast.t -= dt;
        c.font = `${small * 0.8}px ${F1}`; const after = cx + c.measureText(info).width / 2 + 16;
        c.font = `${small * 1.1}px ${F1}`;
        if (after + c.measureText(toast.text).width < W - 180) text(toast.text, after, infoY, small * 1.1, toast.color, F1, "left");
        else text(toast.text, cx, H * 0.135 + 24 + small * 1.5, small * 1.1, toast.color);
      }
      if (run !== poppedRun || run.stage !== popped) { poppedRun = run; popped = run.stage; popT = 1.2; }
      // the first stage counts you in; every later one is announced on an empty hole before anything starts up it
      if (run.t < 0 && !run.over && run.stage > 1) { popT = 0.8; text(`STAGE ${Math.min(run.stage, STAGES)}`, cx, cy + small, Math.min(R * 0.34, W / 9), "#ffd24a"); }
      else if (run.t < 0 && !run.over) text("GET READY", cx, cy + small, Math.min(R * 0.3, W / 10), "#7fe3ff");
      else if (popT > 0 && !run.over) {
        popT -= dt;
        const grow = 1 + Math.max(0, popT - 1) * 2;
        c.globalAlpha = Math.max(0, Math.min(1, popT / 0.4)); text(`STAGE ${Math.min(run.stage, STAGES)}`, cx, cy + small, Math.min(R * 0.34, W / 9) * grow, "#ffd24a"); c.globalAlpha = 1;
      }
      if (run.over) {
        c.fillStyle = "rgba(5,7,12,.84)"; c.fillRect(0, 0, W, H);
        const short = reached < minStage;
      text(run.cleared ? "ALL 200 STAGES" : short ? "NOT YET." : "YOU'RE NOT GONNA CUT IT", cx, H * 0.33, small * 1.5, "#ffd24a");
      if (!run.cleared) { if (!short) text("ON WIRELINE.", cx, H * 0.33 + small * 1.7, small * 1.5, "#ffd24a"); text(short ? `Buck: "Nobody leaves wireline before stage ${minStage}. Get back in there."` : "Buck: \"Get outta here. Go work the zipper manifold.\"", cx, H * 0.33 + small * (short ? 2 : 3.6), small * 0.85, "#cfd6df"); }
      text(`You made it to stage ${Math.min(run.stage, STAGES)}. Score ${run.score}. Best streak ${run.best}.`, cx, H * 0.56, small, "#fff");
        text(onNext && reached >= minStage ? `ENTER OR TAP: AGAIN   ·   N: ${nextLabel}` : "ENTER OR TAP TO GO AGAIN", cx, H * 0.64, small, "#7fe3ff");
      }
    } else {
      const ts = Math.max(24, Math.min(W * 0.06, H * 0.05));
      text("ORIENTED", cx, H * 0.045 + ts * 0.8, ts, "#ffd24a"); text("PERFORATIONS", cx, H * 0.045 + ts * 1.75, ts, "#ffd24a");
      c.fillStyle = "rgba(5,7,12,.88)"; c.fillRect(0, H * 0.34, W, H * 0.34);
      const how = Math.max(16, Math.min(28, W / 30));
      ["Perf points come up the hole at you.", "Fire each one as it reaches the ring.", minStage ? `Reach stage ${minStage}.` : "Go as far as you can."].forEach((l, i) => text(l, cx, H * 0.43 + i * how * 2, how, i === 2 ? "#ffd24a" : "#ffffff"));
      text("PRESS ANY KEY TO START", cx, H - small * 2.5, small, "#fff");
      text("Q W E over A S D, laid out like the ring   ·   or tap or click a lane", cx, H - small * 1.0, small * 0.72, "#9fb3c8");
    }
  }

  return () => { alive = false; removeEventListener("keydown", onKey); removeEventListener("resize", resize); };
}

/** The job as an overlay on the game: FINISH once `minStage` is reached, QUIT TO PAD at any time. */
export function playWireline(done: (r: JobStats) => void, quit: (r: JobStats) => void, minStage = 0) {
  playJob((cv, next, onReach, stats) => mountWireline(cv, next, "FINISH JOB", minStage, onReach, stats, true), minStage, done, quit, "wireline");
}
