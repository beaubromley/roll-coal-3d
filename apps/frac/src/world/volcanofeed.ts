/** The drone footage of Mount Pettibone on HoleTruth: a stylized live view that follows the sim. Summit pressure drives the glow and the bulge; your water pumped drives the cooling steam
 *  and the fracture lines; your sand drives the plug in the crater; diverter opens a safe vent on the flank; trouble shakes the camera; and past 100 percent she goes. */
type C = CanvasRenderingContext2D;
export interface FeedState { needCool: number; needPlug: number; p: number; cool: number; plug: number; vent: number; crack: number; shake: number; erupted: boolean }

const rnd = (seed: number) => { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const puffs: { x: number; y: number; r: number; a: number; vx: number; vy: number; hot: boolean }[] = [];
let lastT = 0;

export function drawVolcanoFeed(c: C, W: number, H: number, v: FeedState, t: number) {
  const dt = Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
  c.save();
  const sx = (Math.random() - 0.5) * v.shake * 10 + Math.sin(t * 0.9) * 2, sy = (Math.random() - 0.5) * v.shake * 8 + Math.cos(t * 0.7) * 1.5;   // the drone sways; trouble shakes it
  c.translate(sx, sy);
  const heat = Math.min(1, Math.max(0, v.p)), orbit = Math.sin(t * 0.12) * W * 0.05;
  // sky: dark, redder as the pressure builds
  const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, `rgb(${12 + heat * 22},${6 + heat * 4},${10})`); sky.addColorStop(0.7, `rgb(${60 + heat * 120},${20 + heat * 26},${14 + heat * 4})`); sky.addColorStop(1, `rgb(${90 + heat * 110},${34 + heat * 22},${18})`);
  c.fillStyle = sky; c.fillRect(-20, -20, W + 40, H + 40);
  // distant ridges sliding past as the drone orbits
  c.fillStyle = `rgba(30,12,10,.85)`; c.beginPath(); c.moveTo(-20, H); for (let x = -20; x <= W + 20; x += 24) c.lineTo(x, H * 0.82 - 10 * Math.sin((x + orbit * 2) * 0.02) - 6 * Math.sin((x + orbit * 2) * 0.07)); c.lineTo(W + 20, H); c.fill();

  // the mountain: a cone that swells a little with the pressure
  const cx = W * 0.5 + orbit * 0.6, base = H * 0.96, topY = H * 0.28 - heat * 6, bw = W * 0.46 * (1 + heat * 0.05), crater = W * 0.075;
  const edge = (side: number, y: number) => { const f = (y - topY) / (base - topY), jag = (rnd(Math.floor(y / 6) + side * 91) - 0.5) * 7 * f; return cx + side * (crater + (bw - crater) * Math.pow(f, 1.12) + jag); };
  const g = c.createLinearGradient(0, topY, 0, base); g.addColorStop(0, "#4a2e26"); g.addColorStop(0.5, `rgb(${100 + heat * 40},${66 + heat * 6},${50})`); g.addColorStop(1, "#7a5842");
  c.fillStyle = g; c.beginPath(); c.moveTo(edge(-1, topY), topY); for (let y = topY; y <= base; y += 6) c.lineTo(edge(-1, y), y); c.lineTo(edge(1, base), base); for (let y = base; y >= topY; y -= 6) c.lineTo(edge(1, y), y); c.closePath(); c.fill();
  // strata
  c.strokeStyle = "rgba(0,0,0,.22)"; c.lineWidth = 2; for (let k = 1; k < 7; k++) { const y = topY + (base - topY) * (k / 7); c.beginPath(); c.moveTo(edge(-1, y), y); c.quadraticCurveTo(cx, y + 6, edge(1, y), y); c.stroke(); }

  // the crater: a lava lake that glows with the pressure, a sand plug capping it as you place sand
  const ry = crater * 0.28;
  c.fillStyle = "#120a08"; c.beginPath(); c.ellipse(cx, topY, crater * 1.1, ry * 1.2, 0, 0, 7); c.fill();
  const lava = c.createRadialGradient(cx, topY, 2, cx, topY, crater); lava.addColorStop(0, `rgba(255,${210 - heat * 90},60,1)`); lava.addColorStop(1, `rgba(255,${90 - heat * 40},10,1)`);
  c.fillStyle = lava; c.beginPath(); c.ellipse(cx, topY, crater * (0.95 - v.plug * 0.2), ry, 0, 0, 7); c.fill();
  if (v.plug > 0.02) { c.fillStyle = `rgba(150,128,96,${Math.min(1, v.plug * 1.2)})`; c.beginPath(); c.ellipse(cx, topY + 1, crater * 0.95 * Math.min(1, v.plug * 1.1), ry * Math.min(1, v.plug * 1.1), 0, 0, 7); c.fill(); c.strokeStyle = "rgba(0,0,0,.4)"; c.lineWidth = 1.5; c.stroke(); }
  const halo = c.createRadialGradient(cx, topY, 4, cx, topY, W * 0.4); halo.addColorStop(0, `rgba(255,150,50,${0.15 + heat * 0.5})`); halo.addColorStop(1, "rgba(255,80,10,0)"); c.fillStyle = halo; c.fillRect(0, 0, W, H);

  // lava seeping down the flanks, longer as the pressure rises
  c.lineCap = "round"; const flows = 5;
  for (let i = 0; i < flows; i++) {
    const side = i % 2 ? 1 : -1, off = 0.2 + (i / flows) * 0.7, len = (0.12 + heat * 0.7) * (0.55 + rnd(i + 3) * 0.6); if (len < 0.1) continue;
    c.strokeStyle = `rgba(255,${100 + 60 * Math.sin(t * 2 + i)},20,${0.5 + heat * 0.45})`; c.lineWidth = 3 + heat * 3; c.beginPath();
    for (let k = 0; k <= 14; k++) { const y = topY + 4 + (base - topY) * len * (k / 14), x = cx + side * (crater * off + (edge(1, y) - cx - crater) * off * (k / 14) * 0.9) + Math.sin(k * 1.3 + i) * 3; k ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
  }
  // the fractures you are making: cool blue-white lines running out through the rock as the water goes in
  c.strokeStyle = "rgba(150,230,255,.9)"; c.lineWidth = 1.8;
  for (let i = 0; i < 9; i++) {
    const reach = Math.min(1, v.crack * 1.15 - i * 0.05); if (reach <= 0) continue;
    const side = i % 2 ? 1 : -1, y0 = topY + (base - topY) * (0.12 + (i / 9) * 0.5); let x = cx + side * (rnd(i) * crater * 0.6), y = y0; c.beginPath(); c.moveTo(x, y);
    const steps = Math.floor(18 * reach); for (let k = 0; k < steps; k++) { x += side * (6 + rnd(i * 7 + k) * 8); y += (rnd(i * 13 + k) - 0.35) * 9; c.lineTo(Math.min(edge(1, y) - 6, Math.max(edge(-1, y) + 6, x)), y); } c.stroke();
  }
  // a safe vent opens on the flank: a glowing curtain, away from everything
  if (v.vent > 0.05) { const vx = cx + bw * 0.55, vy = topY + (base - topY) * 0.45, a = Math.min(1, v.vent); const vg = c.createLinearGradient(vx, vy - 30, vx, vy + 30); vg.addColorStop(0, `rgba(255,200,90,${a})`); vg.addColorStop(1, "rgba(255,80,10,0)"); c.fillStyle = vg; c.fillRect(vx - 4, vy - 34 * a, 8, 70 * a); }

  // steam from the cooling, hot ash from the pressure
  if (!v.erupted) {
    if (Math.random() < v.cool * 0.9 + 0.05) puffs.push({ x: cx + (Math.random() - 0.5) * bw * 1.1, y: topY + (base - topY) * (0.25 + Math.random() * 0.5), r: 4 + Math.random() * 6, a: 0.5, vx: (Math.random() - 0.4) * 6, vy: -(10 + Math.random() * 16), hot: false });
    if (Math.random() < heat * heat * 0.7) puffs.push({ x: cx + (Math.random() - 0.5) * crater, y: topY, r: 5 + Math.random() * 9, a: 0.55, vx: (Math.random() - 0.5) * 18, vy: -(22 + Math.random() * 38), hot: true });
  } else for (let k = 0; k < 6; k++) puffs.push({ x: cx + (Math.random() - 0.5) * crater * 1.4, y: topY, r: 8 + Math.random() * 16, a: 0.8, vx: (Math.random() - 0.5) * 60, vy: -(60 + Math.random() * 120), hot: Math.random() < 0.5 });
  for (let i = puffs.length - 1; i >= 0; i--) {
    const p = puffs[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 6; p.a -= dt * 0.22; if (p.a <= 0 || puffs.length > 260 && i < 60) { puffs.splice(i, 1); continue; }
    c.fillStyle = p.hot ? `rgba(${60 + p.a * 80},${40 + p.a * 20},${36},${p.a})` : `rgba(235,240,245,${p.a * 0.5})`; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
  }
  if (v.erupted) { c.fillStyle = `rgba(255,210,120,${0.4 + 0.4 * Math.abs(Math.sin(t * 9))})`; c.fillRect(0, 0, W, H); }

  c.restore();
  // drone camera overlays: scanlines, vignette, REC, the readouts
  c.fillStyle = "rgba(0,0,0,.12)"; for (let y = 0; y < H; y += 3) c.fillRect(0, y, W, 1);
  const vg = c.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.62); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.55)"); c.fillStyle = vg; c.fillRect(0, 0, W, H);
  const small = Math.max(10, Math.min(14, W / 60)); c.font = `700 ${small}px ui-monospace, Menlo, monospace`; c.textBaseline = "top";
  if (Math.floor(t * 1.6) % 2 === 0) { c.fillStyle = "#ff3030"; c.beginPath(); c.arc(14, 14, 5, 0, 7); c.fill(); }
  c.fillStyle = "#e9eef3"; c.textAlign = "left"; c.fillText("REC  DRONE 2  ORBIT  ALT 4,200 FT", 26, 8);
  c.textAlign = "right"; c.fillText("MOUNT PETTIBONE", W - 10, 8);
  // summit pressure bar with the 100 percent line
  const bw2 = Math.min(W - 24, 320), bx = 12, by = H - 22; c.fillStyle = "rgba(0,0,0,.6)"; c.fillRect(bx - 2, by - 14, bw2 + 4, 32);
  c.fillStyle = "#cfd6df"; c.textAlign = "left"; c.fillText(`SUMMIT PRESSURE ${Math.round(v.p * 100)}%`, bx, by - 12);
  const bar = c.createLinearGradient(bx, 0, bx + bw2, 0); bar.addColorStop(0, "#22c55e"); bar.addColorStop(0.6, "#e8b923"); bar.addColorStop(0.85, "#ef7d1a"); bar.addColorStop(1, "#ef4444");
  c.fillStyle = "#1a1f26"; c.fillRect(bx, by + 2, bw2, 10); c.fillStyle = bar; c.fillRect(bx, by + 2, bw2 * Math.min(1, v.p), 10);
  c.fillStyle = "#fff"; c.fillRect(bx + bw2 - 2, by - 1, 2, 16);
  // what you have to reach: the cooling water and the sand plug, each with its target marked
  { const gx = W - 12 - Math.min(W * 0.42, 230), gw = Math.min(W * 0.42, 230); c.fillStyle = "rgba(0,0,0,.6)"; c.fillRect(gx - 4, H - 54, gw + 8, 50);
    const gauge = (label: string, frac: number, need: number, y: number, col: string) => { c.fillStyle = "#cfd6df"; c.textAlign = "left"; c.textBaseline = "top"; c.fillText(`${label} ${Math.round(frac * 100)}% / ${Math.round(need * 100)}%`, gx, y - 12); c.fillStyle = "#1a1f26"; c.fillRect(gx, y + 1, gw, 8); c.fillStyle = frac >= need ? "#3ddc84" : col; c.fillRect(gx, y + 1, gw * Math.min(1, frac), 8); c.fillStyle = "#fff"; c.fillRect(gx + gw * need - 1, y - 2, 2, 14); };
    gauge("WATER IN", v.cool, v.needCool, H - 32, "#4fd6ff"); gauge("SAND PLUG", v.plug, v.needPlug, H - 12, "#e8b923"); }
  if (v.erupted) { c.fillStyle = "#fff"; c.font = `800 ${small * 2}px system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("ERUPTION", W / 2, H * 0.5); }
}
