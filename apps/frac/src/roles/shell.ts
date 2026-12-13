import { showHowTo, howToSeen, type JobId } from "./howto.ts";
import { goalsHTML } from "../missions.ts";
/** The frame every station job shares: a full-screen overlay with PAUSE and BACK TO PAD, which finishes the job once the target stage is reached.
 *  While paused the canvas carries data-paused, and each job stops its clock and ignores its keys. */
export interface JobStats { score: number; stage: number; streak: number }
export type Mount = (cv: HTMLCanvasElement, onNext: () => void, onReach: () => void, stats: JobStats) => () => void;

const BTN = "font:14px 'Bowlby One','Arial Black',sans-serif;padding:10px 14px;border:3px solid #0b1a05;border-radius:6px;cursor:pointer;min-width:150px";

export function playJob(mount: Mount, minStage: number, done: (r: JobStats) => void, quit: (r: JobStats) => void, howto?: JobId) {
  const stats: JobStats = { score: 0, stage: 0, streak: 0 };
  const wrap = document.createElement("div"); wrap.style.cssText = "position:fixed;inset:0;z-index:60;background:#05080f";
  const cv = document.createElement("canvas"); cv.style.cssText = "display:block;width:100vw;height:100vh;touch-action:none;user-select:none"; wrap.appendChild(cv);
  const bar = document.createElement("div"); bar.style.cssText = "position:absolute;right:10px;top:10px;display:flex;flex-direction:column;gap:8px;align-items:stretch";
  // one way out: BACK TO PAD. Once you have reached the target stage it counts as finishing the job; before that the job stays where it was
  const out = document.createElement("button"); let reached = false;
  const ready = () => { reached = true; out.innerHTML = "BACK TO PAD<br><small style=\"font-size:10px\">JOB DONE</small>"; out.style.cssText = BTN + ";background:linear-gradient(#a9dc6a,#6fae3a);color:#0b1a05"; };
  if (minStage > 0) { out.innerHTML = `BACK TO PAD<br><small style="font-size:10px">STAGE ${minStage} FINISHES THE JOB</small>`; out.style.cssText = BTN + ";background:#8a96a6;color:#0b1016"; } else ready();
  const pause = document.createElement("button"); pause.textContent = "PAUSE"; pause.style.cssText = BTN + ";background:#ffd24a;color:#111";
  const veil = document.createElement("div"); veil.style.cssText = "position:absolute;inset:0;display:none;place-items:center;background:rgba(4,6,12,.82);color:#ffd24a;font:44px 'Titan One','Arial Black',sans-serif;text-align:center";
  veil.innerHTML = `<div>PAUSED<div style="font:15px 'Bowlby One','Arial Black',sans-serif;color:#cfd6df;margin-top:12px">Press P or Escape, or the RESUME button</div></div>`;
  const toggle = () => { const on = !cv.dataset.paused; if (on) cv.dataset.paused = "1"; else delete cv.dataset.paused; veil.style.display = on ? "grid" : "none"; pause.textContent = on ? "RESUME" : "PAUSE"; };
  const hidden = () => { if (document.hidden && !cv.dataset.paused) toggle(); };
  // the how-to: the job waits (paused, without the veil) until it is closed
  let explaining = false;
  const explain = () => { if (!howto || explaining) return; if (cv.dataset.paused) toggle(); explaining = true; cv.dataset.paused = "1"; showHowTo(howto, () => { explaining = false; delete cv.dataset.paused; }); };
  document.addEventListener("visibilitychange", hidden);
  wrap.appendChild(veil);
  bar.append(pause, out);
  if (howto) { const help = document.createElement("button"); help.textContent = "?"; help.title = "How to play"; help.setAttribute("aria-label", "How to play"); help.style.cssText = BTN + ";min-width:0;width:44px;padding:10px 0;background:#7fe3ff;color:#111"; help.onpointerdown = (e) => e.stopPropagation(); help.onclick = (e) => { e.stopPropagation(); help.blur(); explain(); };
    const top = document.createElement("div"); top.style.cssText = "display:flex;gap:8px"; pause.style.minWidth = "0"; pause.style.flex = "1"; top.append(help, pause); bar.prepend(top); }   // beside PAUSE, so the buttons do not grow down over the job
  const goals = document.createElement("div"); goals.style.cssText = "position:absolute;left:10px;top:46px;max-width:min(160px,22vw);pointer-events:none"; goals.innerHTML = howto ? goalsHTML(howto) : ""; wrap.appendChild(goals);
  wrap.appendChild(bar); document.body.appendChild(wrap);
  let stop: () => void = () => {}, closed = false;
  const close = (then: (r: JobStats) => void) => { if (closed) return; closed = true; removeEventListener("keydown", esc); document.removeEventListener("visibilitychange", hidden); stop(); wrap.remove(); then(stats); };
  const finish = () => close(done), leave = () => close(quit);
  const esc = (e: KeyboardEvent) => { if (!e.repeat && (e.code === "Escape" || e.code === "KeyP")) { e.preventDefault(); toggle(); } };
  addEventListener("keydown", esc);
  for (const b of [pause, out]) b.onpointerdown = (e) => e.stopPropagation();
  pause.onclick = (e) => { e.stopPropagation(); pause.blur(); toggle(); };
  out.onclick = (e) => { e.stopPropagation(); if (reached) finish(); else leave(); };
  stop = mount(cv, finish, ready, stats);
  if (howto && !howToSeen(howto)) explain();
}
