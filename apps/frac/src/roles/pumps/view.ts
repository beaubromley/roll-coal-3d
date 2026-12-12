/** PUMP ROW: pick a tool, tap the pump that needs it. */
import { PumpRun, TOOLS, FIX, STAGES, SECOND_AT, THIRD_AT } from "./sim.ts";
import { playJob, type JobStats } from "../shell.ts";
import { FX } from "../sound.ts";
import { drawPump, drawTool, drawGuy } from "./art.ts";

const F1 = "'Titan One', 'Bowlby One', 'Arial Black', sans-serif";
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
/** what the mechanics say while they work, and when they are done */
const WORKING = ["I watched a video about this. Part of it.", "I know this pump. We have history.", "Percussive maintenance. Stand back.", "I have three certifications. None for this.", "Torqued to spec. The spec is 'tight'.", "If I die, it was already leaking.", "The AI says replace it. The AI can lift it.", "That's not a leak. That's a feature.", "Who tightened this? Oh. Me.", "I'm not lost. The wrench is lost.", "Manual says don't. Boss says now.", "My other truck is also broken."];
const DONE = ["Fixed. Do not ask how.", "It's running. Nobody look at it.", "Only two bolts left over. Great sign.", "Zip tie. It was always the zip tie.", "Good as new. New was also bad.", "If it breaks again, I was at lunch.", "Eh, it'll frac.", "Warranty starts when I walk away. Walking.", "Night shift's problem now.", "That's a ten out of maybe."];
const JOINS: Record<number, string> = { 2: "Second mechanic on location. He brought his own wrench and opinions.", 3: "Third mechanic. He is the trainee. Nobody tell the pumps." };
const TC = ["#f59e0b", "#a16207", "#38bdf8", "#a855f7", "#ef4444", "#22c55e"];

export function mountPumps(cv: HTMLCanvasElement, onNext: (() => void) | null, minStage = 0, onReach?: () => void, stats?: JobStats, straightIn = false): () => void {
  const c = cv.getContext("2d")!, q = new URLSearchParams(location.search), stageParam = Number(q.get("stage")) || 0;
  let run: PumpRun | null = null, seed = 1, tool = 0, alive = true, last = performance.now(), reached = 0, notified = false;
  let guys = new Map<number, { text: string; done: boolean; t: number; skin: string; hat: string }>(), working = new Set<number>(), join = { text: "", t: 0 }, crewSeen = 1;
  let heard = { dead: 0, streak: 0, stage: 0, over: false };
  let tools: { x: number; y: number; w: number; h: number; i: number }[] = [], cells: typeof tools = [];
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  const resize = () => { cv.width = innerWidth * dpr(); cv.height = innerHeight * dpr(); };
  addEventListener("resize", resize); resize();
  let wait = 0;   // the moment before the first pump can break
  const start = () => { if (straightIn) wait = 2; run = new PumpRun(seed++); if (stageParam) run.jumpTo(stageParam); guys.clear(); working.clear(); crewSeen = 1; join.t = 0; };
  const onKey = (e: KeyboardEvent) => {
    if (e.repeat || cv.dataset.paused || e.code === "KeyP" || e.code === "Escape") return;
    if (!run) { start(); return; }
    if (run.over) { if (e.code === "Enter") start(); else if (e.code === "KeyN" && onNext && reached >= minStage) onNext(); return; }
    if (/^Digit[1-6]$/.test(e.code)) { tool = Number(e.code.slice(5)) - 1; FX.click(); }
  };
  addEventListener("keydown", onKey);
  cv.addEventListener("pointerdown", (e) => {
    if (!run || run.over) { start(); return; }
    const hit = (r: (typeof tools)[number]) => e.clientX >= r.x && e.clientX <= r.x + r.w && e.clientY >= r.y && e.clientY <= r.y + r.h;
    const t = tools.find(hit); if (t) { tool = t.i; FX.click(); return; }
    const p = cells.find(hit); if (p) { const r = run.use(p.i, tool); if (r === "ok") FX.work(); else if (r !== "busy") FX.bad(); }
  });
  function frame(now: number) {
    if (!alive) return;
    const dt = cv.dataset.paused ? 0 : Math.min(0.05, (now - last) / 1000); last = now;
    if (wait > 0) wait -= dt; else if (run && !run.over) for (let acc = 0; acc < dt - 1e-9; acc += 0.02) run.step(Math.min(0.02, dt - acc));
    if (run) {
      // a mechanic comes out for each job, and stays a moment to say how it went
      for (const j of run.jobs) if (!working.has(j.pump)) { working.add(j.pump); guys.set(j.pump, { text: pick(WORKING), done: false, t: 0, skin: pick(["#c68b63", "#e0b48f", "#8d5a3a"]), hat: pick(["#f4f4f4", "#e8b923", "#2457b8", "#ef7d1a"]) }); }
      for (const i of [...working]) if (!run.jobs.some((j) => j.pump === i)) { working.delete(i); const g = guys.get(i); if (g) { g.done = true; g.text = pick(DONE); g.t = 2.6; } }
      if (run.crew > crewSeen) { crewSeen = run.crew; join = { text: JOINS[run.crew], t: 4.5 }; FX.stage(); }
      join.t = Math.max(0, join.t - dt);
      for (const [k, g] of guys) { if (g.done) { g.t -= dt; if (g.t <= 0) guys.delete(k); } }
      const dead = run.pumps.filter((p) => p.problem === "dead").length;
      if (dead > heard.dead) FX.alarm();
      if (run.streak > heard.streak) FX.done();
      if (run.stage > heard.stage && heard.stage) FX.stage();
      if (run.over && !heard.over) FX.over();
      heard = { dead, streak: run.streak, stage: run.stage, over: run.over };
      reached = Math.max(reached, run.stage);
      if (stats) { stats.score = Math.max(stats.score, run.score); stats.stage = Math.max(stats.stage, run.stage); stats.streak = Math.max(stats.streak, run.best); }
      if (!notified && reached >= minStage) { notified = true; onReach?.(); }
    }
    draw(); requestAnimationFrame(frame);
  }
  if (straightIn) start();
  requestAnimationFrame(frame);
  function text(s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "center") {
    c.font = `${size}px ${F1}`; c.textAlign = align; c.lineJoin = "round"; c.lineWidth = Math.max(2, size / 5); c.strokeStyle = "#0b0f1c"; c.strokeText(s, x, y); c.fillStyle = color; c.fillText(s, x, y);
  }
  /** the little guy at the pump, with a speech bubble over the cell */
  function crew(small: number, x: number, y: number, pw: number, ph: number, g: { text: string; done: boolean; skin: string; hat: string }) {
    const t = performance.now() / 1000, head = drawGuy(c, x, y + 12, pw, ph - 34, g.skin, g.hat, t, g.done);
    const size = Math.max(11, Math.min(14, pw * 0.072)); c.font = `${size}px ${F1}`;
    const lines: string[] = [""];
    for (const word of g.text.split(" ")) { const next = lines[lines.length - 1] ? lines[lines.length - 1] + " " + word : word; if (c.measureText(next).width > pw - 20 && lines[lines.length - 1]) lines.push(word); else lines[lines.length - 1] = next; }
    const tw = Math.min(pw - 6, Math.max(...lines.map((l) => c.measureText(l).width)) + 14), bx = x + 3, by = y + 3, bh = lines.length * size * 1.2 + 8;
    c.fillStyle = "#fffdf4"; rrect(bx, by, tw, bh, 5); c.fill(); c.lineWidth = 2; c.strokeStyle = "#14100c"; c.stroke();
    c.beginPath(); c.moveTo(head.headX - 5, by + bh); c.lineTo(head.headX + 3, by + bh); c.lineTo(head.headX - 1, Math.max(by + bh + 4, head.headY - 3)); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#14100c"; c.textAlign = "center"; c.textBaseline = "middle"; lines.forEach((l, i) => c.fillText(l, bx + tw / 2, by + 5 + size * 0.6 + i * size * 1.2, tw - 8)); c.textBaseline = "alphabetic";
  }
  function rrect(x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function draw() {
    const D = dpr(); c.setTransform(D, 0, 0, D, 0, 0);
    const W = innerWidth, H = innerHeight, small = Math.max(11, Math.min(20, W * 0.026));
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#252b33"); g.addColorStop(1, "#0d1014"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = "rgba(255,255,255,.035)"; c.lineWidth = 1; for (let gx = 0; gx < W; gx += 40) { c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, H); c.stroke(); } for (let gy = 0; gy < H; gy += 40) { c.beginPath(); c.moveTo(0, gy); c.lineTo(W, gy); c.stroke(); }
    tools = []; cells = [];
    if (!run) {
      const big = Math.max(15, Math.min(28, W / 30, H / 28)), line = big * 1.65;
      let y = H * 0.12;
      const say = (l: string, color: string, size = big) => { text(l, W / 2, y, size, color); y += line; };
      say("PUMP ROW", "#ffd24a", Math.max(30, Math.min(64, W * 0.06))); y += big * 0.6;
      say("Pumps start having problems.", "#ffffff"); say(`One mechanic. More at stage ${SECOND_AT} and ${THIRD_AT}. It gets faster.`, "#ffffff"); say("Pick the matching tool, then tap the pump.", "#ffffff"); y += big * 0.5;
      ([["Packing", 0], ["Low oil", 1], ["Hot", 2], ["Fault", 3], ["Fuel", 4], ["Tripped", 5]] as [string, number][]).forEach(([what, i]) => say(`${what}: ${TOOLS[i]}`, i === 1 ? "#e0b15a" : TC[i]));
      y += big * 0.5;
      say("Keep enough pumps running to make rate.", "#ffffff"); say(minStage ? `Reach stage ${minStage}.` : "Go as far as you can.", "#ffd24a");
      say("Tap to start. Keys 1 to 6 pick tools.", "#7fe3ff");
      return;
    }
    const left = Math.min(W - 190, W * 0.5);
    text("PUMP ROW", left, H * 0.05, small * 1.2, "#ffd24a");
    text(`STAGE ${run.stage} / ${STAGES}   SCORE ${run.score}   x${run.multiplier}`, left, H * 0.05 + small * 1.35, small * 0.75, "#cfd6df");
    const bw = Math.min(W * 0.55, 520), bx = Math.max(12, left - bw / 2);
    const bar = (y: number, frac: number, color: string, label: string) => { c.fillStyle = "#0b0f1c"; c.fillRect(bx - 3, y - 3, bw + 6, 20); c.fillStyle = color; c.fillRect(bx, y, bw * Math.max(0, Math.min(1, frac)), 14); text(label, bx + 4, y + 12, 11, "#fff", "left"); };
    bar(H * 0.125, run.approval / 100, run.approval > 35 ? "#22c55e" : run.approval > 15 ? "#d97706" : "#dc2626", "APPROVAL");
    bar(H * 0.125 + 24, run.working / run.pumps.length, run.working >= run.need ? "#2563eb" : "#dc2626", `RATE: ${run.working} PUMPS RUNNING, NEED ${run.need}`);
    text(`MECHANICS ${run.crew - run.jobs.length} FREE OF ${run.crew}`, left, H * 0.125 + 58, Math.max(12, small * 0.75), run.jobs.length < run.crew ? "#86efac" : "#ffb4a2");
    // tools
    const portrait = W / H < 1.1, per = portrait ? 3 : 6, tw = (W - 8 * (per + 1)) / per, th = Math.min(56, H * 0.07), ty = Math.max(H * 0.22, H * 0.125 + 70);
    TOOLS.forEach((name, i) => {
      const x = 8 + (i % per) * (tw + 8), y = ty + Math.floor(i / per) * (th + 8), on = i === tool;
      const tg = c.createLinearGradient(0, y, 0, y + th); tg.addColorStop(0, on ? TC[i] : "#303843"); tg.addColorStop(1, on ? "#1b222b" : "#1a2028");
      c.fillStyle = tg; rrect(x, y, tw, th, 7); c.fill(); c.lineWidth = on ? 4 : 2.5; c.strokeStyle = on ? "#ffffff" : TC[i]; c.stroke();
      if (on) { c.shadowColor = TC[i]; c.shadowBlur = 12; c.strokeStyle = TC[i]; c.lineWidth = 2; rrect(x, y, tw, th, 7); c.stroke(); c.shadowBlur = 0; }
      drawTool(c, i, x + th * 0.62, y + th / 2, th * 0.78, TC[i]);
      c.textAlign = "left"; text(`${i + 1}`, x + th * 1.15, y + th * 0.36, Math.min(small * 0.7, th * 0.3), on ? "#14100c" : "#9fb3c8", "left");
      text(`${name}${i === 5 ? " (" + run!.spares + ")" : ""}`, x + th * 1.15, y + th * 0.78, Math.min(small * 0.95, (tw - th * 1.3) / 5.5, th * 0.38), on ? "#ffffff" : "#e9eef3", "left");
      tools.push({ x, y, w: tw, h: th, i });
    });
    // pumps
    const top = ty + (th + 8) * Math.ceil(6 / per) + 6, n = run.pumps.length, cols = portrait ? (n > 12 ? 4 : 3) : n > 12 ? 5 : n > 8 ? 4 : 3, rows = Math.ceil(n / cols);
    const pw = (W - 8 * (cols + 1)) / cols, ph = Math.min(190, (H - top - 8 * rows) / rows);
    run.pumps.forEach((p, i) => {
      const x = 8 + (i % cols) * (pw + 8), y = top + Math.floor(i / cols) * (ph + 8), job = run!.jobs.find((j) => j.pump === i) ?? null;
      const hot = !!p.problem && p.problem !== "dead" && p.left < 4, tNow = performance.now() / 1000;
      const edge = p.problem === "dead" ? "#ef4444" : p.problem ? (hot ? "#fb923c" : "#fbbf24") : "#22c55e";
      const pg = c.createLinearGradient(0, y, 0, y + ph); pg.addColorStop(0, p.problem === "dead" ? "#3a1a1a" : p.problem ? (hot ? "#4a2a1a" : "#3d3418") : "#1d2a28"); pg.addColorStop(1, "#10151a");
      c.fillStyle = pg; rrect(x, y, pw, ph, 8); c.fill(); c.lineWidth = 3; c.strokeStyle = edge; c.stroke();
      c.fillStyle = "rgba(255,255,255,.18)"; for (const [bx, by] of [[x + 6, y + 6], [x + pw - 6, y + 6], [x + 6, y + ph - 6], [x + pw - 6, y + ph - 6]]) { c.beginPath(); c.arc(bx, by, 1.6, 0, 7); c.fill(); }
      const titleH = Math.max(15, Math.min(20, ph * 0.16)), hint = !!p.problem && run!.stage < 16, labelH = Math.max(hint ? 34 : 20, Math.min(hint ? 46 : 28, ph * (hint ? 0.34 : 0.22)));
      drawPump(c, x + 4, y + titleH + 2, pw - 8, Math.max(20, ph - titleH - labelH - 10), p.problem, hot, tNow);
      // words go on solid plates, so they read over any pump
      const plate = (yy: number, hh: number, fill: string, words: string, color: string, size: number) => {
        c.fillStyle = fill; c.fillRect(x + 3, yy, pw - 6, hh); c.fillStyle = color; c.textAlign = "center"; c.textBaseline = "middle";
        let s = size; c.font = `${s}px ${F1}`; const wide = c.measureText(words).width; if (wide > pw - 12) { s = Math.max(9, (s * (pw - 12)) / wide); c.font = `${s}px ${F1}`; }
        c.fillText(words, x + pw / 2, yy + hh / 2 + 1, pw - 10); c.textBaseline = "alphabetic";
      };
      plate(y + 3, titleH, "#0b0f16", `PUMP ${i + 1}`, "#dbe6f2", Math.min(13, titleH * 0.72));
      const ly = y + ph - labelH - 7;
      if (p.problem) {
        const h1 = hint ? labelH * 0.55 : labelH;
        plate(ly, h1, edge, FIX[p.problem].label, "#14100c", Math.max(11, Math.min(17, h1 * 0.68)));
        if (hint) plate(ly + h1, labelH - h1, "#0b0f16", "USE " + TOOLS[FIX[p.problem].tool], "#ffffff", Math.max(10, Math.min(13, (labelH - h1) * 0.75)));
      } else plate(ly, labelH, "#0f2b1c", "RUNNING", "#86efac", Math.max(10, Math.min(14, labelH * 0.55)));
      if (p.problem && p.problem !== "dead" && !job) { c.fillStyle = "#fbbf24"; c.fillRect(x + 5, y + ph - 5, (pw - 10) * Math.min(1, p.left / 14), 3); }
      if (job) { c.fillStyle = "rgba(10,18,28,.6)"; c.fillRect(x + 5, y + ph - 12, pw - 10, 9); c.fillStyle = "#7fe3ff"; c.fillRect(x + 6, y + ph - 11, (pw - 12) * (1 - job.left / job.total), 7); }
      const gy = guys.get(i); if (gy) crew(small, x, y, pw, ph, gy);
      cells.push({ x, y, w: pw, h: ph, i });
    });
    if (join.t > 0) { c.globalAlpha = Math.min(1, join.t / 0.5); const s = Math.max(12, Math.min(18, W * 0.018)); c.font = `${s}px ${F1}`; const tw = Math.min(W - 20, c.measureText(join.text).width + 32); c.fillStyle = "#ffd24a"; rrect(W / 2 - tw / 2, H * 0.5, tw, s * 2.6, 8); c.fill(); c.lineWidth = 3; c.strokeStyle = "#14100c"; c.stroke(); c.fillStyle = "#14100c"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(join.text, W / 2, H * 0.5 + s * 1.3, tw - 20); c.textBaseline = "alphabetic"; c.globalAlpha = 1; }
    if (wait > 0) text("GET READY", W / 2, H * 0.5, Math.min(64, W * 0.08), "#7fe3ff");
    if (run.note) text(run.note, W / 2, top - 2, small * 0.8, "#ffb4a2");
    if (run.over) {
      c.fillStyle = "rgba(5,7,12,.86)"; c.fillRect(0, 0, W, H);
      const short = reached < minStage;
      text(run.cleared ? "ALL 200 STAGES" : short ? "NOT YET." : "THAT'S ENOUGH PUMPS", W / 2, H * 0.34, small * 1.6, "#ffd24a");
      if (!run.cleared) text(short ? `Gears: "Nobody leaves my pump row before stage ${minStage}."` : 'Gears: "You did what you could. Pump 7 did not notice."', W / 2, H * 0.34 + small * 2.2, small * 0.85, "#cfd6df");
      text(`Stage ${run.stage}. Score ${run.score}. Best streak ${run.best}.`, W / 2, H * 0.54, small, "#fff");
      text(onNext && !short ? "ENTER OR TAP: AGAIN.   N: FINISH JOB" : "ENTER OR TAP TO GO AGAIN", W / 2, H * 0.62, small, "#7fe3ff");
    }
  }
  return () => { alive = false; removeEventListener("keydown", onKey); removeEventListener("resize", resize); };
}

export function playPumps(done: (r: JobStats) => void, quit: (r: JobStats) => void, minStage = 0) {
  playJob((cv, next, onReach, stats) => mountPumps(cv, next, minStage, onReach, stats, true), minStage, done, quit, "pumps");
}
