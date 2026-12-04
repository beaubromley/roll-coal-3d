/** The asteroid's gas kick: Harry slams the BOP for you, and you choke the gas out while the rock does its best to stop you.
 *  No shut-in drill, no kill weight, no flow check: just the choke. */
import type { Game } from "./game";

const SECONDS = 45, BAND = 190, MAASP = 2300, NEED = 0.55;

export function startGasKill(g: Game) {
  const s = g.sim.s;
  s.mode = "shutin"; s.rop = 0; s.wob = 0;
  const p = g.openMini(`<div class="eyebrow">HARRY SLAMMED THE BOP SHUT</div><h2>Choke Out the Gas</h2>
    <p class="hint" id="gk_say">Hold the drill pipe on the gold target. Casing moves first; drill pipe follows a few seconds later.</p>
    <div class="grid2"><div class="gauge"><div class="g-l">DRILL PIPE</div><div class="g-v" id="gk_dp">0</div><div class="g-s" id="gk_tg">target</div></div>
    <div class="gauge"><div class="g-l">CASING</div><div class="g-v" id="gk_cp">0</div><div class="g-s">keep under ${MAASP.toLocaleString("en-US")}</div></div></div>
    <canvas id="gk_chart" width="640" height="150" style="width:100%;height:min(150px,22vh);display:block;margin:8px 0;background:#06090d;border:2px solid #000;border-radius:6px"></canvas>
    <input type="range" id="gk_ch" min="0" max="100" value="50" style="width:100%"/>
    <div class="btns"><button class="b alt" id="gk_open">OPEN CHOKE (A)</button><button class="b alt" id="gk_close">CLOSE CHOKE (D)</button></div>
    <div style="height:12px;background:#06090d;border:2px solid #000;border-radius:6px;overflow:hidden;margin-top:8px"><div id="gk_bar" style="height:100%;width:0;background:#3ddc84"></div></div>
    <div class="hint">Gas circulated out. Choke: <b id="gk_pct">50</b>% closed</div>`, (dt) => step(dt), true);
  const q = <T extends HTMLElement>(id: string) => p.querySelector<T>("#" + id)!;
  let choke = 0.5, t = 0, inBand = 0, wander = 0, bump = 0, next = 8, over = 0, done = false;
  const lag: { t: number; v: number }[] = [], hist: { dp: number; tg: number }[] = [];
  const set = (v: number) => { choke = Math.max(0, Math.min(1, v)); q<HTMLInputElement>("gk_ch").value = String(Math.round(choke * 100)); q("gk_pct").textContent = String(Math.round(choke * 100)); };
  q<HTMLInputElement>("gk_ch").oninput = (e) => set(Number((e.target as HTMLInputElement).value) / 100);
  q("gk_open").onclick = () => set(choke - 0.04); q("gk_close").onclick = () => set(choke + 0.04);
  const key = (e: KeyboardEvent) => { if (g.paused) return; if (e.code === "KeyA" || e.code === "ArrowLeft") set(choke - 0.025); if (e.code === "KeyD" || e.code === "ArrowRight") set(choke + 0.025); };
  window.addEventListener("keydown", key);

  const finish = (good: boolean) => {
    done = true; window.removeEventListener("keydown", key); g.closeMini();
    s.mode = "drilling"; s.wob = 0;
    if (good) { g.sfx.good(); g.gain(0.3, 8); g.ui.toast("GAS KILLED", "Back to drilling"); g.radio("harry", "Now THAT is working a choke, A.J. Get her turning again.", 7000); }
    else {
      g.finale.gasBlow(); g.sim.hit(25); s.bit = Math.max(25, s.bit - 30); s.stallT = Math.max(s.stallT, 8); s.cost += 250000; g.gain(-0.2, -6);
      g.ui.toast("BLOWOUT", "The rig took a beating"); g.radio("harry", "She got away from you! Check that motor and that bit, then drill, son. DRILL!", 8000);
    }
  };

  function step(dt: number) {
    if (done || g.paused) return;
    t += dt;
    const k = Math.min(1, t / SECONDS);
    // the same shape as a driller's-method kill: the target comes down early, casing swells while the gas rises
    const target = k < 0.5 ? 1400 - 600 * (k / 0.5) : 800;
    const ideal = 950 * (1 + 0.4 * Math.sin(Math.PI * k));
    wander += (Math.random() - 0.5) * 2.2 * dt; wander *= 1 - 0.3 * dt;
    bump *= 1 - 0.22 * dt;
    next -= dt;
    if (next <= 0 && t < SECONDS - 5) {   // rock hits the rig
      next = 8 + Math.random() * 5; bump += (Math.random() < 0.5 ? -1 : 1) * (240 + Math.random() * 140);
      g.finale.gasShake(); q("gk_say").textContent = ["DEBRIS HIT! Watch the casing.", "The whole rock just moved. Ride it.", "Something big landed. Correct it.", "Gas is expanding. Stay on the choke."][(Math.random() * 4) | 0];
    }
    const drift = 0.3 * Math.sin(Math.PI * k) + 0.07 * Math.sin(2 * Math.PI * k * 2.5);   // the gas expands on the way up: a choke left alone drifts right off
    const cp = ideal * (0.35 + 1.3 * (choke - drift)) + wander * 110 + bump;
    lag.push({ t, v: cp - ideal }); while (lag.length > 1 && lag[1].t <= t - 2.5) lag.shift();
    const dp = target + (t >= 2.5 ? lag[0].v : 0);
    const ok = Math.abs(dp - target) <= BAND; if (ok) inBand += dt;
    over = cp > MAASP ? over + dt : 0;
    q("gk_dp").textContent = String(Math.round(dp)); q("gk_dp").style.color = ok ? "#6ff08c" : "#ff6a5a";
    q("gk_tg").textContent = "target " + Math.round(target);
    q("gk_cp").textContent = String(Math.round(cp)); q("gk_cp").style.color = cp > MAASP - 300 ? "#ff6a5a" : "#4ad8ff";
    q("gk_bar").style.width = Math.round(k * 100) + "%";
    if (!hist.length || t - hist.length * 0.25 >= 0) hist.push({ dp, tg: target });
    const c = q<HTMLCanvasElement>("gk_chart").getContext("2d")!, W = 640, H = 150, n = SECONDS * 4;
    const X = (i: number) => (i / n) * W, Y = (v: number) => H - ((v - 300) / 1500) * H;
    c.clearRect(0, 0, W, H);
    c.fillStyle = "rgba(244,192,74,.16)"; c.beginPath(); hist.forEach((h, i) => c[i ? "lineTo" : "moveTo"](X(i), Y(h.tg + BAND))); for (let i = hist.length - 1; i >= 0; i--) c.lineTo(X(i), Y(hist[i].tg - BAND)); c.fill();
    for (const [f, col] of [["tg", "#f4c04a"], ["dp", "#6ff08c"]] as const) { c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); hist.forEach((h, i) => c[i ? "lineTo" : "moveTo"](X(i), Y(h[f]))); c.stroke(); }
    if (over > 2.5) finish(false); else if (k >= 1) finish(inBand / t >= NEED);
  }
}
