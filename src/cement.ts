/** The cement job, start to finish: pump trucks roll in, lines get tested, cement goes down, the top plug follows,
 *  the cementer displaces it counting tubs (fill high, suck low), the plug bumps and the pressure is bled back.
 *  It plays itself, takes no input, and leaves a cutaway of the well on screen while it does. */
import { Color3, Mesh, MeshBuilder, StandardMaterial, TransformNode, Vector3, type Scene } from "@babylonjs/core";
import type { Game } from "./game";

const W = 460, H = 420, MUD = "#6a4a2e", CEMENT = "#b9bcc0", WATER = "#3a9ad8", ROCK = "#3a3036", STEEL = "#e8ecef", PLUG = "#e5483b", PLUG2 = "#f4c04a";
/** the cement slug is 0.7 of the casing long, so when the top plug lands on the shoe the back side is 70 % full */
const SLUG = 0.7;
/** 9⅝″ 40# holds about 0.0758 bbl/ft; the pump truck's displacement tubs hold 10 bbl each */
const TUBS = 64;
/** the job, in order: [starts at (0..1), short name, what is said] */
const STAGES: [number, string, string][] = [
  [0, "Rig up pump trucks", "Cementers are here. Rigging up the pump trucks."],
  [0.12, "Pressure test lines", "Testing the lines to five thousand. Everybody back."],
  [0.17, "Mix and pump cement", "Bottom plug's gone. Mixing and pumping."],
  [0.40, "Drop the top plug", "Cement's away. Dropping the top plug."],
  [0.44, "Displace: count tubs", "Displacing. Count your tubs. Fill high, suck low."],
  [0.86, "Bump the plug", "Slow it down... there it is. Plug's bumped."],
  [0.90, "Bleed back", "Bleeding back. Watching to see the floats hold."],
];
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const part = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

export class CementView {
  private cv: HTMLCanvasElement | null = null; private hold = 0; private stage = -1;
  private rigs: { node: TransformNode; x: number; z: number; delay: number }[] = []; private lines: Mesh[] = [];
  constructor(private g: Game) {}

  update(dt: number) {
    const g = this.g, s = g.sim.s, pumping = s.mode === "casing" && s.casing.phase === "cement";
    if (pumping) this.hold = 8; else if (this.hold > 0) this.hold -= dt;
    const on = g.started && !g.flags.finish && !g.astMode && (pumping || (this.hold > 0 && s.casing.phase === "done"));
    if (!on) { this.stage = -1; this.showTrucks(false, 0); if (this.cv) this.cv.style.display = "none"; return; }
    const p = pumping ? s.casing.progress : 1;
    this.showTrucks(true, p);
    let i = 0; while (i + 1 < STAGES.length && p >= STAGES[i + 1][0]) i++;
    if (i !== this.stage) { this.stage = i; g.radio("dale", STAGES[i][2], 4500); if (i === 5) g.sfx.thud(); else g.sfx.click(); }
    if (g.paused || g.ui.panelOpen) { if (this.cv) this.cv.style.display = "none"; return; }
    if (!this.cv) {
      const cv = (this.cv = document.createElement("canvas")); cv.id = "cementview"; cv.width = W; cv.height = H;
      cv.style.cssText = "position:fixed;right:12px;top:50%;transform:translateY(-50%);z-index:7;pointer-events:none;width:min(460px,56vw);max-height:80vh;object-fit:contain;filter:drop-shadow(0 10px 30px rgba(0,0,0,.6))";
      document.body.appendChild(cv);
    }
    this.cv.style.display = "block";
    this.draw(this.cv.getContext("2d")!, p, i);
  }

  // ------------------------------------------------------------------------------------------------ the trucks on location
  private build(scene: Scene) {
    const mat = (hex: string) => { const m = new StandardMaterial("cmt" + hex, scene); m.diffuseColor = Color3.FromHexString(hex); m.specularColor = new Color3(0.2, 0.2, 0.2); return m; };
    const red = mat("#c4231c"), black = mat("#17191d"), steel = mat("#b9c2cc"), glass = mat("#8fc8e0"), tan = mat("#d8cfae"), yellow = mat("#f4c04a");
    const put = (m: Mesh, mm: StandardMaterial, par: TransformNode, x: number, y: number, z: number) => { m.material = mm; m.parent = par; m.position.set(x, y, z); m.isPickable = false; return m; };
    const box = (mm: StandardMaterial, par: TransformNode, w: number, h: number, d: number, x: number, y: number, z: number) => put(MeshBuilder.CreateBox("cm", { width: w, height: h, depth: d }, scene), mm, par, x, y, z);
    const cyl = (mm: StandardMaterial, par: TransformNode, dia: number, h: number, x: number, y: number, z: number) => put(MeshBuilder.CreateCylinder("cm", { diameter: dia, height: h, tessellation: 18 }, scene), mm, par, x, y, z);
    // each rig is built nose to +z, so it backs in with its pumps toward the wellhead
    const truck = (x: number, z: number, delay: number, bulk: boolean) => {
      const n = new TransformNode("cementrig", scene);
      box(black, n, 2.3, 0.35, 9, 0, 0.95, 0); box(red, n, 2.5, 1.9, 2.1, 0, 2.05, 3.5); box(glass, n, 2.3, 0.7, 0.06, 0, 2.55, 4.57);
      for (const wz of [3.5, -1.6, -3.2]) for (const sx of [-1.2, 1.2]) cyl(black, n, 1.15, 0.55, sx, 0.58, wz).rotation.z = Math.PI / 2;
      if (bulk) { for (const bz of [0.8, -1.4, -3.4]) { cyl(tan, n, 2.2, 2.4, 0, 2.7, bz); cyl(steel, n, 0.4, 0.4, 0, 4.1, bz); } }
      else {   // two pumps, the displacement tubs behind them and a mixing tub on the tail
        box(steel, n, 2.2, 1.0, 1.8, 0, 1.65, 1.2); box(yellow, n, 0.9, 0.7, 1.6, -0.6, 2.5, 1.2); box(yellow, n, 0.9, 0.7, 1.6, 0.6, 2.5, 1.2);
        for (const sx of [-0.62, 0.62]) { box(red, n, 1.1, 1.2, 1.7, sx, 1.75, -1.5); box(steel, n, 1.0, 0.08, 1.6, sx, 2.4, -1.5); }
        cyl(steel, n, 1.7, 0.9, 0, 1.6, -3.6); box(black, n, 0.2, 2.4, 0.2, 1.05, 2.3, 2.3);
      }
      this.rigs.push({ node: n, x, z, delay });
    };
    truck(-6, 21, 0, false); truck(3, 22, 0.02, false); truck(12, 23, 0.035, true);
    // iron: from each pump truck's tail to the wellhead, and from the bulk plant to the pumps
    const line = (a: Vector3, b: Vector3, d: number) => { const m = MeshBuilder.CreateTube("cmline", { path: [a, new Vector3(a.x, 0.25, a.z), new Vector3(b.x, 0.25, b.z), b], radius: d / 2, tessellation: 8 }, scene); m.material = black; m.isPickable = false; this.lines.push(m); };
    line(new Vector3(-6, 1.2, 16.4), new Vector3(-0.6, 2.2, 1.2), 0.2); line(new Vector3(3, 1.2, 17.4), new Vector3(0.6, 2.2, 1.2), 0.2); line(new Vector3(10.8, 1.6, 20), new Vector3(4, 1.6, 20), 0.32);
  }
  private showTrucks(on: boolean, p: number) {
    if (!this.rigs.length) { if (!on) return; this.build(this.g.rig.shuttleState.node.getScene()); }
    for (const r of this.rigs) {
      r.node.setEnabled(on);
      const k = part(p, r.delay, r.delay + 0.08), e = k * k * (3 - 2 * k);
      r.node.position.set(r.x, 0, r.z + (1 - e) * 48);
    }
    for (const l of this.lines) l.setEnabled(on && p > 0.11);
  }

  // ------------------------------------------------------------------------------------------------ the cutaway
  private draw(c: CanvasRenderingContext2D, p: number, i: number) {
    const t = performance.now() / 1000;
    const text = (s: string, x: number, y: number, size: number, col: string, bold = true, align: CanvasTextAlign = "center") => { c.font = (bold ? "700 " : "400 ") + size + "px system-ui, sans-serif"; c.fillStyle = col; c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, x, y); };
    const rect = (x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    c.clearRect(0, 0, W, H); c.fillStyle = "rgba(14,18,28,0.94)"; c.beginPath(); c.roundRect(0, 0, W, H, 14); c.fill();
    text("CEMENT JOB", W / 2, 17, 15, "#f4c04a"); text(STAGES[i][1].toUpperCase(), W / 2, 38, 13, "#eef0ff");

    // ---- left: the well ----
    const top = 62, bot = 380, h = bot - top, cx = 108;
    rect(14, top, 188, h + 14, ROCK);
    for (let k = 0; k < 40; k++) rect(16 + ((k * 53) % 182), top + ((k * 97) % h), 5, 3, "#4a4048");
    rect(cx - 52, top, 104, h + 8, MUD);
    const u = part(p, 0.17, 0.86), front = u * (1 + SLUG), back = front - SLUG;
    const inA = Math.max(0, back), inB = Math.min(1, front);
    if (inB > inA) rect(cx - 24, top + inA * h, 48, (inB - inA) * h, CEMENT);
    const outA = Math.max(0, back - 1), outB = Math.max(0, front - 1);
    if (outB > outA) { for (const x of [cx - 52, cx + 26]) rect(x, bot - outB * h, 26, (outB - outA) * h, CEMENT); rect(cx - 52, bot, 104, 8, CEMENT); }
    for (const x of [cx - 26, cx + 22]) rect(x, top, 4, h - 2, STEEL);
    rect(cx - 30, bot - 10, 8, 10, "#8a96a6"); rect(cx + 22, bot - 10, 8, 10, "#8a96a6");
    const plug = (v: number, col: string) => { const y = top + Math.min(0.975, v) * h; rect(cx - 22, y - 4, 44, 9, col); rect(cx - 22, y - 7, 44, 2, "#00000066"); };
    if (p > 0.18) plug(front, PLUG2);
    if (p >= 0.40) plug(Math.max(0.01, back), PLUG);
    if (p > 0.17 && p < 0.86) {
      c.fillStyle = "rgba(255,255,255,0.75)";
      for (let k = 0; k < 4; k++) {
        const f = (t * 0.5 + k / 4) % 1, yd = top + f * h, yu = bot - f * h;
        c.beginPath(); c.moveTo(cx - 5, yd - 4); c.lineTo(cx + 5, yd - 4); c.lineTo(cx, yd + 4); c.fill();
        for (const x of [cx - 39, cx + 39]) { c.beginPath(); c.moveTo(x - 5, yu + 4); c.lineTo(x + 5, yu + 4); c.lineTo(x, yu - 4); c.fill(); }
      }
    }
    rect(cx - 14, top - 8, 28, 10, "#c4231c");

    // ---- right: what the cementer is looking at ----
    const rx = 216, rw = 230, mid = rx + rw / 2;
    // the pressure gauge
    const psi = i === 0 ? 0 : i === 1 ? Math.round(5000 * Math.min(1, part(p, 0.12, 0.14))) : i === 2 ? Math.round(620 + 60 * Math.sin(t * 9)) : i === 3 ? 0
      : i === 4 ? Math.round(300 + 900 * part(p, 0.6, 0.86) + 50 * Math.sin(t * 9)) : i === 5 ? 1700 : Math.round(1700 * (1 - part(p, 0.9, 0.96)));
    text("PUMP PRESSURE", mid, 62, 10, "#8f95c4"); text(`${psi.toLocaleString("en-US")} psi`, mid, 84, 28, i === 5 ? "#f4c04a" : "#6ff08c");
    if (i === 4 || i === 5) {   // the two displacement tubs: one filling from the top while the other is sucked from the bottom
      const pumped = part(p, 0.44, 0.86) * TUBS, done = Math.min(TUBS, Math.floor(pumped)), f = i === 5 ? 1 : pumped % 1, suck = done % 2;
      for (let k = 0; k < 2; k++) {
        const x = rx + 22 + k * 108, y = 118, w = 78, th = 84, sucking = k === suck, level = sucking ? 1 - f : f;
        rect(x, y, w, th, "#0b0f18"); rect(x, y + th * (1 - level), w, th * level, WATER); c.strokeStyle = "#c4231c"; c.lineWidth = 3; c.strokeRect(x, y, w, th);
        if (i === 4) {
          if (sucking) { rect(x + w - 16, y + th, 6, 16, WATER); text("SUCK LOW", x + w / 2, y + th + 26, 11, "#f4c04a"); }
          else { rect(x + 12, y - 14, 6, 14 + th * (1 - level), "rgba(90,180,235,0.8)"); text("FILL HIGH", x + w / 2, y + th + 26, 11, "#6ff08c"); }
        }
      }
      text(`TUB ${done} of ${TUBS}`, mid, 250, 22, "#eef0ff"); text(`${done * 10} bbl displaced`, mid, 270, 11, "#8f95c4", false);
    } else if (i === 6) {
      const bbl = 3.5 * part(p, 0.9, 0.97);
      text("BARRELS BACK", mid, 140, 11, "#8f95c4"); text(bbl.toFixed(1) + " bbl", mid, 170, 30, "#eef0ff");
      text(p >= 0.98 ? "FLOW STOPPED. FLOATS ARE HOLDING" : "watching the returns...", mid, 210, 11, p >= 0.98 ? "#6ff08c" : "#8f95c4");
    } else if (i === 2) {
      text("SLURRY WEIGHT", mid, 140, 11, "#8f95c4"); text((14.8 + 0.1 * Math.sin(t * 3)).toFixed(1) + " ppg", mid, 170, 30, "#eef0ff");
      text(`${Math.round(part(p, 0.17, 0.40) * 450)} bbl of cement away`, mid, 210, 12, "#8f95c4", false);
    } else if (i === 1) text(p > 0.14 ? "HOLDING. NO LEAKS" : "pressuring up...", mid, 170, 14, p > 0.14 ? "#6ff08c" : "#8f95c4");
    else if (i === 3) text("TOP PLUG LOADED AND LAUNCHED", mid, 170, 12, "#e5483b");
    else text("TRUCKS BACKING IN", mid, 170, 14, "#eef0ff");
    // the running order
    STAGES.forEach(([, name], k) => {
      const y = 296 + k * 17;
      text(k < i || (k === i && p >= 0.995) ? "✓" : k === i ? "▶" : "·", rx + 12, y, 12, k < i ? "#6ff08c" : "#f4c04a");
      text(name, rx + 24, y, 12, k === i ? "#ffffff" : k < i ? "#8f95c4" : "#5a6078", k === i, "left");
    });
  }
}
