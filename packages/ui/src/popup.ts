/** The animated how-to pop-up both games use: a little animation on a loop, with the steps listed under it. */
export type C = CanvasRenderingContext2D;
/** one step of the animation: `u` runs 0 to 1 while the step is on screen */
export interface Step { say: string; draw: (c: C, w: number, h: number, u: number, t: number) => void }
export const F = "'Titan One', 'Bowlby One', 'Arial Black', sans-serif";
export const word = (c: C, s: string, x: number, y: number, size: number, color: string) => { c.font = `${size}px ${F}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = color; c.fillText(s, x, y); };
/** a pointing finger (a white arrow) whose tip is at (x, y); `press` 0..1 rings the tap */
export function finger(c: C, x: number, y: number, press: number) {
  if (press > 0 && press < 1) { c.strokeStyle = `rgba(255,226,120,${(1 - press).toFixed(2)})`; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 6 + press * 26, 0, 7); c.stroke(); }
  c.fillStyle = "#fff"; c.strokeStyle = "#0b0f1c"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6, y + 24); c.lineTo(x + 11, y + 16); c.lineTo(x + 22, y + 14); c.closePath(); c.fill(); c.stroke();
}
export const lerp = (a: number, b: number, k: number) => a + (b - a) * Math.max(0, Math.min(1, k));

const SECS = 3.6;

/** Show a pop-up over everything. `done` runs when it is closed. */
export function showPopup(title: string, steps: Step[], done: () => void) {
  const wrap = document.createElement("div");
  wrap.id = "howto";
  wrap.style.cssText = "position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;background:rgba(4,6,12,.86);padding:10px;touch-action:none";
  wrap.innerHTML = `<div style="width:min(96vw,780px);max-height:97vh;overflow:auto;background:#141b26;border:4px solid #ffd24a;border-radius:12px;padding:14px;text-align:center;font-family:${F.replace(/'/g, "&#39;")};color:#fff">
    <div style="font-size:clamp(19px,3.4vw,30px);color:#ffd24a;margin-bottom:12px">${title}</div>
    <canvas style="display:block;width:100%;height:min(440px,46vh);background:#0b0f18;border-radius:8px"></canvas>
    <ol style="list-style:none;margin:10px 0;padding:0;text-align:left;font-size:clamp(13px,2.1vw,18px);line-height:1.35">${steps.map((s, i) => `<li data-i="${i}" style="padding:5px 10px;border-radius:6px;cursor:pointer">${i + 1}. ${s.say}</li>`).join("")}</ol>
    <button type="button" style="font-family:inherit;font-size:clamp(16px,2.6vw,23px);padding:12px 48px;background:linear-gradient(#a9dc6a,#6fae3a);color:#0b1a05;border:3px solid #0b1a05;border-radius:8px;cursor:pointer">GOT IT</button></div>`;
  document.body.appendChild(wrap);
  const cv = wrap.querySelector("canvas")!, c = cv.getContext("2d")!, items = [...wrap.querySelectorAll<HTMLElement>("li")];
  let t0 = performance.now(), first = 0, alive = true;
  const frame = (now: number) => {
    if (!alive) return;
    const t = Math.max(0, now - t0) / 1000, i = (first + Math.floor(t / SECS)) % steps.length, u = (t % SECS) / SECS;
    const D = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * D)) { cv.width = Math.round(w * D); cv.height = Math.round(h * D); }
    const k = Math.min(w / 400, h / 240);
    c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, w, h); c.translate((w - 400 * k) / 2, (h - 240 * k) / 2); c.scale(k, k); steps[i].draw(c, 400, 240, u, t);
    items.forEach((el, k) => { el.style.background = k === i ? "#2a3650" : "transparent"; el.style.color = k === i ? "#fff" : "#8b98ab"; });
    requestAnimationFrame(frame);
  };
  const close = () => { if (!alive) return; alive = false; removeEventListener("keydown", key, true); wrap.remove(); done(); };
  // the game underneath must not hear the keys while this is up
  const key = (e: KeyboardEvent) => { e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat && (e.code === "Enter" || e.code === "Space" || e.code === "Escape")) close(); };
  addEventListener("keydown", key, true);
  items.forEach((el, k) => el.addEventListener("click", () => { first = k; t0 = performance.now(); }));
  wrap.querySelector("button")!.addEventListener("click", close);
  for (const ev of ["pointerdown", "mousedown"]) wrap.addEventListener(ev, (e) => e.stopPropagation());
  requestAnimationFrame(frame);
}
