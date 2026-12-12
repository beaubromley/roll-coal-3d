/** Standalone test page for Oriented Perforations (open /wireline.html). ?stage=44 starts there, &bot=1 lets a bot play it, ?sheet=1 shows a few stages side by side. */
import { mountWireline } from "./view.ts";
import { generate, CLOCK, STAGES } from "./sim.ts";

const cv = document.getElementById("c") as HTMLCanvasElement;
if (new URLSearchParams(location.search).has("sheet")) sheet(); else mountWireline(cv, null);

function sheet() {
  document.body.style.overflow = "auto"; cv.remove();
  const stages = [1, 25, 50, 75, 100, 125, 150, 175, 200], COLORS = ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#ec4899"];
  const wrap = document.createElement("div"); wrap.style.cssText = "display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:14px;padding:14px;background:#0b1016;min-height:100vh;font-family:'Titan One',sans-serif;color:#fff";
  document.body.style.touchAction = "auto"; document.body.style.userSelect = "auto"; document.body.appendChild(wrap);
  for (const st of stages) {
    const p = generate(1, st), box = document.createElement("div"); box.style.cssText = "background:#141d38;border-radius:6px;padding:10px";
    const shots = p.clusters.reduce((n, c) => n + c.shots.length, 0), chords = p.clusters.filter((c) => c.shots.length > 1).length;
    box.innerHTML = `<div style="font-size:20px;color:#ffd24a">STAGE ${st} / ${STAGES}</div><div style="font-size:13px;color:#cfd6df;margin:2px 0 6px">${p.name}</div><div style="font-size:12px;color:#9fb3c8;margin-bottom:6px">${p.clusters.length} clusters · ${shots} shots · ${chords} chords · ${p.duration.toFixed(1)} s${p.spin ? " · string spin" : ""}</div>`;
    const c = document.createElement("canvas"); c.width = 680; c.height = 220; c.style.cssText = "width:100%;height:auto;display:block;background:#05080f"; box.appendChild(c);
    const g = c.getContext("2d")!, sx = (t: number) => 40 + (t / p.duration) * 620;
    for (let l = 0; l < 6; l++) { const y = 20 + l * 34; g.strokeStyle = COLORS[l] + "44"; g.beginPath(); g.moveTo(40, y); g.lineTo(660, y); g.stroke(); g.fillStyle = "#9fb3c8"; g.font = "14px sans-serif"; g.fillText(CLOCK[l], 8, y + 5); }
    for (const cl of p.clusters) for (const s of cl.shots) { g.fillStyle = COLORS[s.lane]; g.beginPath(); g.arc(sx(s.t), 20 + s.lane * 34, 8, 0, 7); g.fill(); g.strokeStyle = "#fff"; g.stroke(); }
    const a = document.createElement("a"); a.href = `wireline.html?stage=${st}&bot=1`; a.textContent = "watch a bot play it"; a.style.cssText = "display:inline-block;margin-top:6px;color:#7fe3ff;font-size:13px"; box.appendChild(a);
    const b = document.createElement("a"); b.href = `wireline.html?stage=${st}`; b.textContent = "  ·  play it yourself"; b.style.cssText = "color:#7fe3ff;font-size:13px"; box.appendChild(b);
    wrap.appendChild(box);
  }
}
