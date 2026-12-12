/** ZIPPER MANIFOLD, the memory game: four valve skid panels of six levers. Watch, remember, line it up. */
import { ManifoldRun, LEVERS, WELLS, COLORS, STAGES } from "./sim.ts";
import { playJob, type JobStats } from "../shell.ts";
import { FX, tone } from "../sound.ts";

const F1 = "'Titan One', 'Bowlby One', 'Arial Black', sans-serif";
export interface ManifoldOpts { nextLabel?: string; minStage?: number; onReach?: () => void; stats?: JobStats; straightIn?: boolean }
interface Box { x: number; y: number; w: number; h: number }
const inside = (b: Box, x: number, y: number) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];
/** what the crew says over the radio about the lineup, the plans and how you are doing */
const DEAL = ["Man, this engineer's well pairings are ridiculous.", "Who drew up this lineup? Preston, probably.", "Opening the crown on the red and the swab on the blue. Sure. Why not.", "The model says this is optimal. The model has never held a wrench.", "Somebody got paid real money to pair these wells.", "I have seen better lineups at a church potluck.", "Every well on this pad is sharing a zipper and nobody is happy about it.", "This pairing looks like it was drawn on a napkin. A damp napkin.", "Wait, the low zipper on the yellow too? Bold.", "Two wells fracking at once, one valve open on each. It's called engineering."];
const CHANGE = ["Of course the plan changed.", "Preston changed the design again. During the job.", "New plan. Same crew. Same coffee.", "Somebody update the napkin.", "That's why we write the lineup in pencil."];
const WIN = ["Not bad for a guy from 1947.", "Valves lined up. Buck is suspicious.", "Textbook. Not the wireline kind.", "That one will not be on the incident report.", "Clean. I'm telling the night crew.", "Floyd, you do this in your sleep? Please don't."];
const LOSE = ["That's why we have a second shift.", "Wrong valve. Right attitude.", "The frac will find another way. It always does.", "It's fine. Nobody's looking at that gauge.", "We'll call that a learning opportunity.", "Valves are just suggestions at this point."];
const note = (cell: number) => 220 * 2 ** (((cell % 6) * 2 + Math.floor(cell / 6) * 5) / 12);

export function mountManifold(cv: HTMLCanvasElement, onNext: (() => void) | null, o: ManifoldOpts = {}): () => void {
  const c = cv.getContext("2d")!, minStage = o.minStage ?? 0, stageParam = Number(new URLSearchParams(location.search).get("stage")) || 0;
  let run: ManifoldRun | null = null, seed = (Date.now() % 9973) + 1, alive = true, last = performance.now(), reached = 0, notified = false, wasOver = false, lastLit = "", changed = "", splash = 0, remark = { text: "", t: 0 }, lastShow: object | null = null, judged: object | null = null, said: object | null = null;
  let cells: Box[] = [], readyBtn: Box | null = null;
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);
  const resize = () => { cv.width = innerWidth * dpr(); cv.height = innerHeight * dpr(); };
  addEventListener("resize", resize); resize();

  let wait = 0;   // the moment before the first lineup lights up
  const start = () => { run = new ManifoldRun(seed++); if (stageParam) run.jumpTo(stageParam); if (o.straightIn) wait = 2.2; };
  const pull = (cell: number) => { if (!run || run.over || cv.dataset.paused) return; run.tap(cell); };
  cv.addEventListener("pointerdown", (e) => {
    if (!run || run.over) { start(); return; }
    if (cv.dataset.paused || wait > 0) return;
    if (readyBtn && inside(readyBtn, e.clientX, e.clientY)) { run.ready(); return; }
    const i = cells.findIndex((b) => inside(b, e.clientX, e.clientY)); if (i >= 0) pull(i);
  });

  function frame(now: number) {
    if (!alive) return;
    const dt = cv.dataset.paused ? 0 : Math.min(0.05, (now - last) / 1000); last = now;
    if (wait > 0) wait -= dt; else if (run && !run.over) run.step(dt);
    if (run) {
      reached = Math.max(reached, run.stage);
      if (o.stats) { o.stats.score = Math.max(o.stats.score, run.score); o.stats.stage = Math.max(o.stats.stage, run.stage); o.stats.streak = Math.max(o.stats.streak, run.best); }
      if (!notified && reached >= minStage) { notified = true; o.onReach?.(); }
      const lit = run.mode === "order" ? run.lit().join() : "";
      if (lit && lit !== lastLit) tone(note(Number(lit)), 0.22);          // each lever has its own note, so the order can be heard
      lastLit = lit;
      const ch = run.phase === "recall" && run.change ? `${run.stage}:${run.change}` : "";
      if (run.show !== lastShow) { lastShow = run.show; if (run.stage > 1 && Math.random() < 0.7) remark = { text: pick(DEAL), t: 5 }; }
      remark.t = Math.max(0, remark.t - dt);
      if (ch && ch !== changed) { splash = 1.8; FX.alarm(); remark = { text: pick(CHANGE), t: 5 }; }          // the plans changed: make sure nobody misses it
      changed = ch; splash = Math.max(0, splash - dt);
      if (run.last && run.last !== judged) { judged = run.last; if (run.last.ok) tone(note(run.last.cell), 0.18); else FX.bad(); }
      if (run.result && run.result !== said) { said = run.result; if (Math.random() < 0.65) remark = { text: pick(run.result.ok ? WIN : LOSE), t: 4.5 }; if (run.result.ok) FX.stage(); else FX.alarm(); }
      if (run.over && !wasOver) FX.over();
      wasOver = run.over;
    }
    draw(); requestAnimationFrame(frame);
  }
  if (o.straightIn) start();
  requestAnimationFrame(frame);

  function text(s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "center") {
    c.font = `${size}px ${F1}`; c.textAlign = align; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = Math.max(2, size / 5); c.strokeStyle = "#0b0f1c"; c.strokeText(s, x, y); c.fillStyle = color; c.fillText(s, x, y);
  }
  /** CHANGE OF PLANS: a yellow box with a flashing red edge, so it cannot be missed */
  function banner(x: number, y: number, w: number, h: number) {
    const flash = Math.floor(performance.now() / 250) % 2 === 0, what = run!.change!.replace(/^Change of plans:\s*/, "").toUpperCase();
    c.fillStyle = "#ffd24a"; c.fillRect(x - w / 2, y - h / 2, w, h);
    c.lineWidth = Math.max(5, h * 0.07); c.strokeStyle = flash ? "#e01b1b" : "#14100c"; c.strokeRect(x - w / 2, y - h / 2, w, h);
    const fit = (str: string, size: number) => { c.font = `${size}px ${F1}`; return Math.min(size, (size * (w - 28)) / c.measureText(str).width); };
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillStyle = "#b31212"; c.font = `${fit("CHANGE OF PLANS", h * 0.27)}px ${F1}`; c.fillText("CHANGE OF PLANS", x, y - h * 0.2);
    c.fillStyle = "#14100c"; c.font = `${fit(what, h * 0.32)}px ${F1}`; c.fillText(what, x, y + h * 0.2);
  }
  /** one lever: a slot with the handle up (open) or down (shut) */
  function lever(b: Box, label: string, state: "shut" | "open" | "wrong" | "missed", mark: string) {
    const fill = state === "open" ? "#16803a" : state === "wrong" ? "#a81c1c" : state === "missed" ? "#a86a08" : "#222a36";
    c.fillStyle = fill; c.fillRect(b.x, b.y, b.w, b.h);
    c.lineWidth = 2; c.strokeStyle = state === "shut" ? "#46536a" : "#ffffff"; c.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
    const cx = b.x + b.w / 2, top = b.y + b.h * 0.14, bottom = b.y + b.h * 0.58, up = state === "open" || state === "missed";
    c.fillStyle = "#0b0f1c"; c.fillRect(cx - 3, top, 6, bottom - top);
    c.strokeStyle = "#cfd6df"; c.lineWidth = Math.max(4, b.h * 0.07); c.lineCap = "round"; c.beginPath(); c.moveTo(cx, (top + bottom) / 2); c.lineTo(cx, up ? top : bottom); c.stroke(); c.lineCap = "butt";
    c.fillStyle = up ? "#7dff9a" : "#e9eef3"; c.beginPath(); c.arc(cx, up ? top : bottom, Math.max(5, b.h * 0.1), 0, 7); c.fill();
    text(label, cx, b.y + b.h * 0.82, Math.min(b.h * 0.19, b.w / 5.2), "#ffffff");
    if (mark) text(mark, b.x + b.w * 0.16, b.y + b.h * 0.24, b.h * 0.28, "#ffd24a");
  }
  function draw() {
    const D = dpr(); c.setTransform(D, 0, 0, D, 0, 0);
    const W = innerWidth, H = innerHeight, small = Math.max(12, Math.min(22, W * 0.028)), portrait = W / H < 1.1, shift = portrait ? 56 : 0;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#1a2233"); g.addColorStop(1, "#0b1016"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    cells = []; readyBtn = null;
    if (!run) {
      text("ZIPPER MANIFOLD", W / 2, H * 0.2, Math.max(26, Math.min(64, W * 0.06)), "#ffd24a");
      ["Study which levers are open. Then the board closes.", "Open them again from memory.", "Every fourth stage the radio calls them one at a time: same order back.", "Tap the levers. Hit GOT IT when you have seen enough."]
        .forEach((l, i) => text(l, W / 2, H * 0.34 + i * small * 2.2, Math.min(small * 1.15, W / 32), "#ffffff"));
      text("TAP TO START", W / 2, H * 0.72, small, "#7fe3ff");
      return;
    }
    text("ZIPPER MANIFOLD", W / 2 - shift, 24, small * 1.1, "#ffd24a");
    text(`STAGE ${run.stage} / ${STAGES}   SCORE ${run.score}   x${run.multiplier}`, W / 2 - shift, 24 + small * 1.4, small * 0.72, "#cfd6df");
    const bw = Math.min(W * 0.45, 440), bx = W / 2 - bw / 2 - shift, by = 28 + small * 2.5;
    c.fillStyle = "#0b0f1c"; c.fillRect(bx - 3, by - 3, bw + 6, 18); c.fillStyle = run.approval > 35 ? "#22c55e" : run.approval > 15 ? "#d97706" : "#dc2626"; c.fillRect(bx, by, bw * run.approval / 100, 12);

    // what to do right now
    const paused = !!cv.dataset.paused, headY = Math.max(by + 44, H * (portrait ? 0.2 : 0.22));
    const head = run.phase === "study" ? (run.mode === "order" ? "LISTEN: CALL ORDER" : "REMEMBER THE LINEUP") : run.phase === "recall" ? (run.mode === "order" ? `SAME ORDER BACK  ${run.got.length}/${run.answer.length}` : `LINE IT UP  ${run.got.length}/${run.answer.length}`) : run.result!.text;
    const changing = !!run.change && run.phase === "recall";
    if (changing) banner(W / 2, headY + small * 0.5, Math.min(W - 24, 640), small * 4.2);
    else text(head, W / 2, headY, Math.min(small * 1.5, W / 20), run.phase === "result" ? (run.result!.ok ? "#86efac" : "#ff7a6a") : run.phase === "study" ? "#7fe3ff" : "#ffffff");
    if (run.phase !== "result") {
      const left = Math.max(0, 1 - run.t / (run.phase === "study" ? run.studyTime : run.recallTime));
      c.fillStyle = "#0b0f1c"; c.fillRect(W * 0.2, headY + small * 2.7, W * 0.6, 8); c.fillStyle = run.phase === "study" ? "#38bdf8" : left > 0.3 ? "#cfd6df" : "#ff5a5a"; c.fillRect(W * 0.2, headY + small * 2.7, W * 0.6 * left, 8);
    }

    // the four panels
    const cols = portrait ? 2 : 4, rows = portrait ? 2 : 1, gap = Math.max(8, W * 0.012), top = headY + small * 3.5, foot = 110;
    const pw = (W - gap * (cols + 1)) / cols, ph = (H - top - foot - gap * (rows - 1)) / rows;
    const lit = paused ? [] : run.lit();
    for (let w = 0; w < 4; w++) {
      const x = gap + (w % cols) * (pw + gap), y = top + Math.floor(w / cols) * (ph + gap), title = Math.min(30, ph * 0.12);
      c.fillStyle = "#2f3744"; c.fillRect(x, y, pw, ph);
      c.lineWidth = Math.max(4, pw * 0.018); c.strokeStyle = COLORS[w]; c.strokeRect(x, y, pw, ph);
      text(WELLS[w], x + pw / 2, y + title * 0.75, title * 0.8, COLORS[w]);
      const ig = Math.max(4, pw * 0.025), lw = (pw - ig * 3) / 2, lh = (ph - title * 1.4 - ig * 3) / 3;
      LEVERS.forEach((label, k) => {
        const cell = w * 6 + k, b = { x: x + ig + (k % 2) * (lw + ig), y: y + title * 1.4 + Math.floor(k / 2) * (lh + ig), w: lw, h: lh };
        cells[cell] = b;
        const wrong = run!.last && !run!.last.ok && run!.last.cell === cell && (run!.phase === "result" || run!.t - run!.last.at < 0.6);
        const state = wrong ? "wrong" : lit.includes(cell) || run!.got.includes(cell) ? "open" : run!.phase === "result" && !run!.result!.ok && run!.answer.includes(cell) ? "missed" : "shut";
        const order = run!.mode === "order" && run!.got.includes(cell) ? String(run!.got.indexOf(cell) + 1) : run!.mode === "order" && run!.phase === "result" && run!.answer.includes(cell) ? String(run!.answer.indexOf(cell) + 1) : "";
        lever(b, label, state, order);
      });
    }
    if (remark.t > 0) {
      const msg = "\u201C" + remark.text + "\u201D", size = Math.min(small * 0.95, W / 40); c.font = `${size}px ${F1}`;
      const tw = Math.min(W - 24, c.measureText(msg).width + 36), bh = size * 2, bx2 = W / 2 - tw / 2, by2 = H - 100;
      c.globalAlpha = Math.min(1, remark.t / 0.5); c.fillStyle = "#f3ecd9"; c.fillRect(bx2, by2, tw, bh); c.lineWidth = 3; c.strokeStyle = "#14100c"; c.strokeRect(bx2, by2, tw, bh);
      c.fillStyle = "#14100c"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(msg, W / 2, by2 + bh / 2, tw - 20); c.globalAlpha = 1;
    }
    if (run.phase === "study" && run.mode === "lineup") {
      readyBtn = { x: W / 2 - 100, y: H - 54, w: 200, h: 44 };
      c.fillStyle = "#ffd24a"; c.fillRect(readyBtn.x, readyBtn.y, readyBtn.w, readyBtn.h); c.lineWidth = 3; c.strokeStyle = "#14100c"; c.strokeRect(readyBtn.x, readyBtn.y, readyBtn.w, readyBtn.h);
      c.font = `20px ${F1}`; c.fillStyle = "#14100c"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("GOT IT", W / 2, readyBtn.y + 23);
    }

    if (wait > 0) text("GET READY", W / 2, H * 0.5, Math.min(64, W * 0.08), "#7fe3ff");
    if (splash > 0 && changing) { c.globalAlpha = Math.min(1, splash / 0.4); banner(W / 2, H * 0.6, Math.min(W - 16, 900), Math.max(120, H * 0.22)); c.globalAlpha = 1; }
    if (run.over) {
      c.fillStyle = "rgba(5,7,12,.9)"; c.fillRect(0, 0, W, H);
      const short = reached < minStage;
      text(run.cleared ? "ALL 200 STAGES" : short ? "NOT YET." : "THAT'S ENOUGH AT THE MANIFOLD", W / 2, H * 0.34, Math.min(small * 1.6, W / 20), "#ffd24a");
      if (!run.cleared) text(short ? `Buck: "Nobody leaves the manifold before stage ${minStage}."` : 'Buck: "Good enough. Get off my valves."', W / 2, H * 0.34 + small * 2.2, Math.min(small * 0.85, W / 32), "#cfd6df");
      text(`Stage ${run.stage}. Score ${run.score}. Best streak ${run.best}.`, W / 2, H * 0.54, Math.min(small, W / 26), "#fff");
      text("TAP TO GO AGAIN", W / 2, H * 0.62, Math.min(small, W / 28), "#7fe3ff");
    }
  }
  return () => { alive = false; removeEventListener("resize", resize); };
}

/** The job as an overlay on the game: FINISH once `minStage` is reached, QUIT TO PAD at any time. */
export function playManifold(done: (r: JobStats) => void, quit: (r: JobStats) => void, minStage = 0) {
  playJob((cv, next, onReach, stats) => mountManifold(cv, next, { minStage, onReach, stats, straightIn: true }), minStage, done, quit, "manifold");
}
