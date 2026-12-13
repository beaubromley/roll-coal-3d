/** The sand truck job out in the 3D world: the trucks on the road, a marker over each one in trouble, and the readout at the top of the screen. */
import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, TransformNode } from "@babylonjs/core";
import type { AABB } from "@rcmh2/engine/builder";
import { SandRun, TROUBLE } from "./sim.ts";
import { Chatter } from "./chatter.ts";
import type { JobStats } from "../shell.ts";
import { FX } from "../sound.ts";

export interface SandHooks { done(r: JobStats): void; quit(r: JobStats): void; failed(r: JobStats, stage: number): void; say(text: string, who?: string): void }
interface Rig { root: TransformNode; marker: Mesh; mat: StandardMaterial }

export class SandJob {
  run: SandRun | null = null;
  private chat: Chatter | null = null;
  private heard = { bad: 0, best: 0, stage: 0 }; private alarmT = 0;
  private rigs: Rig[] = []; private el: HTMLDivElement | null = null; private seed = 1; private min = 0; private clock = 0; private paintT = 0;
  private stats: JobStats = { score: 0, stage: 0, streak: 0 };
  /** a row of boxes down each truck so you cannot drive or walk through it; parked (y1 = 0) when the truck is away */
  private solids: AABB[][] = [];
  constructor(private scene: Scene, private hooks: SandHooks, private addSolid: (b: AABB) => void = () => {}) {}
  private solidsFor(i: number) { return this.solids[i] ??= [5, 3, 1, -1, -3, -5, -7, -9].map(() => { const b: AABB = { x0: 0, x1: 0, y0: 0, y1: 0, z0: 0, z1: 0 }; this.addSolid(b); return b; }); }
  private placeSolids(i: number, on: boolean, x: number, z: number, yaw: number) {
    [5, 3, 1, -1, -3, -5, -7, -9].forEach((o, k) => { const b = this.solidsFor(i)[k], cx = x + Math.sin(yaw) * o, cz = z + Math.cos(yaw) * o; b.x0 = cx - 1.5; b.x1 = cx + 1.5; b.z0 = cz - 1.5; b.z1 = cz + 1.5; b.y0 = 0; b.y1 = on ? 3.6 : 0; });
  }
  get active() { return !!this.run; }
  get canFinish() { return !!this.run && this.run.stage >= this.min; }

  start(minStage: number) {
    this.stop(); this.min = minStage; this.run = new SandRun(this.seed++); this.chat = new Chatter((who, text) => this.hooks.say(text, who)); this.stats = { score: 0, stage: 0, streak: 0 };
    this.el = document.createElement("div"); this.el.id = "sandhud"; document.body.appendChild(this.el);
    this.el.addEventListener("pointerdown", (e) => e.stopPropagation()); this.el.addEventListener("mousedown", (e) => e.stopPropagation());
    this.el.addEventListener("click", (e) => { const a = (e.target as HTMLElement).dataset.a; if (a === "quit") this.quit(); if (a === "finish") this.finish(); });
    addEventListener("keydown", this.key);
  }
  private key = (e: KeyboardEvent) => { if (e.repeat) return; if (e.code === "KeyX") this.quit(); };
  stop() { removeEventListener("keydown", this.key); this.el?.remove(); this.el = null; this.run = null; this.rigs.forEach((r) => r.root.setEnabled(false));   /* forEach: the list can have gaps */ this.solids.forEach((_, i) => this.placeSolids(i, false, 0, 0, 0)); }
  /** the one way out: past the target stage it finishes the job, before it you just leave */
  quit() { if (!this.run) return; if (this.canFinish) { this.finish(); return; } const s = this.stats; this.stop(); this.hooks.quit(s); }
  finish() { if (!this.canFinish) return; const s = this.stats; this.stop(); this.hooks.done(s); }

  private mats = new Map<string, StandardMaterial>();
  private m(hex: string, glow = 0, spec = 0.1) { const key = hex + glow + spec; let m = this.mats.get(key); if (!m) { m = new StandardMaterial("sm" + key, this.scene); m.diffuseColor = Color3.FromHexString(hex); m.specularColor = new Color3(spec, spec, spec); if (glow) m.emissiveColor = Color3.FromHexString(hex).scale(glow); this.mats.set(key, m); } return m; }
  private rig(i: number): Rig {
    if (this.rigs[i]) return this.rigs[i];
    const sc = this.scene, root = new TransformNode("sandtruck" + i, sc);
    // a sand hauler, nose toward +z: a conventional tractor with a sleeper, pulling a pneumatic tanker (a round polished tank, cone hoppers under it)
    const body = ["#e9ecef", "#3a3f47", "#2457b8", "#1f8a4c", "#e8a21c", "#6a3fa0"][i % 6], stripe = ["#b3231c", "#2457b8", "#e8a21c", "#1f8a4c", "#6a3fa0", "#e9ecef"][i % 6];
    const box = (hex: string, w: number, h: number, d: number, x: number, y: number, z: number, glow = 0, spec = 0.1) => { const k = MeshBuilder.CreateBox("sb", { width: w, height: h, depth: d }, sc); k.parent = root; k.position.set(x, y, z); k.material = this.m(hex, glow, spec); k.isPickable = false; return k; };
    const cyl = (hex: string, dia: number, h: number, x: number, y: number, z: number, axis: "x" | "y" | "z" = "y", dia2 = dia, tess = 14, spec = 0.1) => { const k = MeshBuilder.CreateCylinder("sc", { diameterTop: dia2, diameterBottom: dia, height: h, tessellation: tess }, sc); k.parent = root; k.position.set(x, y, z); if (axis === "x") k.rotation.z = Math.PI / 2; if (axis === "z") k.rotation.x = Math.PI / 2; k.material = this.m(hex, 0, spec); k.isPickable = false; return k; };
    // frame, fifth wheel, fuel tanks
    for (const x of [-0.55, 0.55]) box("#22262c", 0.22, 0.34, 7.3, x, 0.92, 3.05);
    box("#3a3f47", 1.5, 0.12, 1.6, 0, 1.15, 0.9);
    for (const x of [-1.22, 1.22]) cyl("#c9ced4", 0.62, 1.7, x, 0.95, 2.1, "z", 0.62, 16, 0.5);
    // hood and grille
    box(body, 2.3, 1.15, 2.2, 0, 1.75, 4.95); box(body, 2.36, 0.08, 2.0, 0, 2.36, 4.85); box("#2a2f36", 2.1, 0.1, 0.1, 0, 2.38, 6.0);
    box("#b9c0c8", 1.9, 1.0, 0.12, 0, 1.7, 6.08, 0, 0.5); for (let k = -3; k <= 3; k++) box("#1c2128", 0.07, 0.8, 0.06, k * 0.25, 1.7, 6.16);
    box("#d7dde4", 2.5, 0.32, 0.42, 0, 0.82, 6.08, 0, 0.5); for (const x of [-0.85, 0.85]) box("#fff3b0", 0.36, 0.3, 0.1, x, 1.2, 6.15, 0.9);
    for (const x of [-1.2, 1.2]) box(body, 0.4, 0.5, 1.6, x, 1.0, 4.95);       // fenders
    // cab and sleeper
    box(body, 2.45, 1.95, 2.0, 0, 2.3, 2.85); box(body, 2.45, 1.75, 1.6, 0, 2.2, 0.95); box("#1c2b3a", 2.1, 0.78, 0.1, 0, 2.68, 3.88);
    for (const x of [-1.24, 1.24]) { box("#1c2b3a", 0.06, 0.7, 1.2, x, 2.7, 2.85); box("#1c2b3a", 0.06, 0.5, 0.8, x, 2.55, 0.95); box(stripe, 0.07, 0.22, 4.0, x, 1.75, 1.9); }
    box("#e9ecef", 2.4, 0.08, 1.9, 0, 3.32, 2.85); box("#d7dde4", 1.5, 0.45, 0.9, 0, 3.58, 2.6);   // roof and a sun visor / air horn box
    for (const x of [-1.5, 1.5]) { box("#22262c", 0.5, 0.06, 0.06, x * 0.9, 2.55, 3.7); box("#22262c", 0.14, 0.7, 0.14, x, 2.55, 3.7); }   // mirrors
    // stacks
    for (const x of [-1.15, 1.15]) { cyl("#c9ced4", 0.22, 3.0, x, 2.7, 0.15, "y", 0.22, 10, 0.6); cyl("#4a4f58", 0.28, 0.14, x, 4.25, 0.15, "y", 0.3, 10); }
    // the tanker: a round tank with dished ends, three cone hoppers hanging under it, all the weight on the back axles
    const metal = i % 2 ? "#eef1f4" : "#c9d1d9", trim = "#9aa2ab";
    cyl(metal, 2.5, 8.2, 0, 2.85, -4.7, "z", 2.5, 24, 0.7);
    for (const z of [-0.6, -8.8]) { const cap = MeshBuilder.CreateSphere("sd", { diameter: 2.5, segments: 16 }, sc); cap.parent = root; cap.position.set(0, 2.85, z); cap.scaling.z = 0.28; cap.material = this.m(metal, 0, 0.7); cap.isPickable = false; }
    for (const z of [-0.75, -3.1, -4.9, -6.7, -8.65]) cyl(trim, 2.54, 0.07, 0, 2.85, z, "z", 2.54, 24, 0.6);
    for (const z of [-2.2, -4.0, -5.8]) { cyl(metal, 0.45, 1.35, 0, 1.45, z, "y", 2.3, 20, 0.7); cyl("#4a4f58", 0.5, 0.22, 0, 0.7, z, "y", 0.5, 12); }
    cyl("#8a929c", 0.24, 7.9, 0, 0.52, -5.45, "z", 0.24, 10, 0.5);                                   // discharge pipe under the hoppers
    for (const x of [-1.22, 1.22]) { cyl(trim, 0.2, 8.6, x, 1.55, -5.0, "z", 0.2, 10, 0.6); for (let k = 0; k < 12; k++) box(k % 2 ? "#f4f4f4" : "#d12a1c", 0.04, 0.09, 0.6, x * 0.972, 2.38, -1.1 - k * 0.66, 0.25); }   // air pipes and reflective tape
    for (const x of [-1.19, 1.19]) box(stripe, 0.05, 0.42, 3.4, x * 1.04, 2.95, -4.6);                  // the company's color
    for (const z of [-1.6, -3.5, -5.4, -7.3]) { cyl(trim, 0.8, 0.12, 0, 4.14, z, "y", 0.8, 14, 0.6); cyl("#4a4f58", 0.3, 0.12, 0, 4.25, z, "y", 0.3, 10); }   // hatches
    // what holds it up: a gooseneck over the fifth wheel, posts, rear frame rails and the braces up to the tank
    box(trim, 1.7, 0.2, 2.2, 0, 1.38, 0.4, 0, 0.4);
    const beam = (hex: string, x: number, y0: number, z0: number, y1: number, z1: number, t: number) => { const k = box(hex, t, Math.hypot(y1 - y0, z1 - z0), t, x, (y0 + y1) / 2, (z0 + z1) / 2, 0, 0.4); k.rotation.x = Math.atan2(z1 - z0, y1 - y0); };
    for (const x of [-0.95, 0.95]) { beam(trim, x, 1.4, 0.3, 2.5, -0.7, 0.16); beam(trim, x, 1.4, -0.9, 2.3, -0.7, 0.16); box(trim, 0.16, 0.2, 3.3, x, 1.2, -7.9, 0, 0.4); beam(trim, x, 1.2, -9.55, 2.7, -8.95, 0.16); beam(trim, x, 1.2, -8.2, 2.35, -8.8, 0.14); }
    box(trim, 2.45, 0.3, 0.3, 0, 1.15, -9.55, 0, 0.4);                                                 // rear bumper
    for (let k = 0; k < 8; k++) box(k % 2 ? "#f4f4f4" : "#d12a1c", 0.3, 0.1, 0.03, -1.05 + k * 0.3, 1.05, -9.72, 0.25);
    for (const x of [-0.9, 0.9]) { box("#d12a1c", 0.3, 0.14, 0.06, x, 1.22, -9.73, 0.8); box("#f4f4f4", 0.72, 0.8, 0.04, x, 0.6, -9.62); box(stripe, 0.5, 0.14, 0.02, x, 0.62, -9.65); }   // tail lights and mud flaps
    // the slanted ladder up the back
    for (const x of [-0.32, 0.32]) beam(trim, x, 1.3, -9.85, 4.35, -9.2, 0.08);
    for (let k = 0; k < 9; k++) { const t = (k + 0.6) / 9.4; box(trim, 0.64, 0.05, 0.09, 0, 1.3 + 3.05 * t, -9.85 + 0.65 * t, 0, 0.4); }
    // wheels: a steer axle, a tandem under the sleeper, a tandem at the back of the trailer
    const wheel = (x: number, z: number) => { cyl("#111214", 1.12, 0.46, x, 0.56, z, "x", 1.12, 16, 0.05); cyl("#aab1ba", 0.62, 0.5, x, 0.56, z, "x", 0.62, 12, 0.5); cyl("#2a2f36", 0.2, 0.52, x, 0.56, z, "x", 0.2, 8); };
    for (const z of [4.95, 1.3, 0.1, -7.5, -8.75]) for (const x of [-1.12, 1.12]) wheel(x, z);
    for (const z of [1.3, 0.1, -7.5, -8.75]) for (const x of [-1.42, 1.42]) wheel(x, z);   // duals
    const marker = MeshBuilder.CreatePolyhedron("smark", { type: 1, size: 0.8 }, sc); marker.parent = root; marker.position.set(0, 6, 0); marker.isPickable = false;
    const mm = new StandardMaterial("smark" + i, sc); mm.diffuseColor = Color3.FromHexString("#ef4444"); mm.emissiveColor = Color3.FromHexString("#ef4444"); mm.specularColor = Color3.Black(); marker.material = mm;
    return (this.rigs[i] = { root, marker, mat: mm });
  }

  /** is the player standing at truck i, and can they help it right now? */
  label(i: number, pickup: { x: number; z: number }): string {
    const t = this.run?.trucks[i]; if (!t || t.state !== "trouble") return "";
    const k = TROUBLE[t.trouble!];
    if (this.run!.work?.id === i) return "Working on it...";
    if (k.needsPickup && Math.hypot(pickup.x - t.x, pickup.z - t.z) > 16) return "Stuck: bring your pickup up close to tow";
    return k.action;
  }
  use(i: number, pickup: { x: number; z: number }) {
    const t = this.run?.trucks[i]; if (!t || t.state !== "trouble") return;
    const k = TROUBLE[t.trouble!];
    if (k.needsPickup && Math.hypot(pickup.x - t.x, pickup.z - t.z) > 16) { this.hooks.say("She's buried. Bring your pickup over here first."); return; }
    if (this.run!.help(i)) FX.work();
  }
  truck(i: number) { return this.run?.trucks[i] ?? null; }
  /** the closest truck that needs you */
  nearest(px: number, pz: number): { x: number; z: number; label: string } | null {
    let best: { x: number; z: number; label: string } | null = null, bd = 1e9;
    for (const t of this.run?.trucks ?? []) if (t.state === "trouble") { const d = Math.hypot(t.x - px, t.z - pz); if (d < bd) { bd = d; best = { x: t.x, z: t.z, label: TROUBLE[t.trouble!].label }; } }
    return best;
  }

  update(dt: number, px: number, pz: number) {
    const run = this.run; if (!run) return;
    this.clock += dt;
    if (run.work) { const t = run.trucks[run.work.id]; if (Math.hypot(px - t.x, pz - t.z) > 13) { run.cancel(); this.chat?.walkedOff(t.id); } }
    run.step(dt);
    this.chat?.update(dt, run.trucks, px, pz);
    // a horn when a truck gets in trouble, a chime when you fix one, an alarm while the silos are nearly dry
    const bad = run.trucks.filter((t) => t.state === "trouble").length;
    if (bad > this.heard.bad) FX.horn();
    if (run.best > this.heard.best || (run.stage > this.heard.stage && this.heard.stage)) FX.done();
    this.alarmT -= dt; if (run.approval < 20 && this.alarmT <= 0) { FX.alarm(); this.alarmT = 3; }
    this.heard = { bad, best: run.best, stage: run.stage };
    this.stats = { score: run.score, stage: run.stage, streak: run.best };
    run.trucks.forEach((t, i) => {
      const r = this.rig(i);
      r.root.setEnabled(t.state !== "away"); this.placeSolids(i, t.state !== "away", t.x, t.z, t.yaw);
      r.root.position.set(t.x, t.state === "trouble" && t.trouble === "stuck" ? -0.45 : 0, t.z); r.root.rotation.y = t.yaw;
      r.root.rotation.z = t.state === "trouble" && (t.trouble === "stuck" || t.trouble === "flat") ? 0.07 : 0;
      r.marker.setEnabled(t.state === "trouble");
      if (t.state === "trouble") { const c = Color3.FromHexString(TROUBLE[t.trouble!].color); r.mat.diffuseColor = c; r.mat.emissiveColor = c; r.marker.position.y = 6 + Math.sin(this.clock * 4 + i) * 0.4; r.marker.rotation.y = this.clock * 2; }
    });
    if (run.over) { const s = this.stats, stage = run.stage; this.stop(); this.hooks.failed(s, stage); return; }
    this.paintT -= dt; if (this.paintT > 0 || !this.el) return; this.paintT = 0.2;
    const list = run.trucks.filter((t) => t.state === "trouble").map((t) => `<span style="color:${TROUBLE[t.trouble!].color}">${TROUBLE[t.trouble!].label} ${Math.round(Math.hypot(t.x - px, t.z - pz) * 3.281)} ft</span>`).join("  ");
    const col = run.approval > 45 ? "#22c55e" : run.approval > 20 ? "#d97706" : "#dc2626";
    this.el.innerHTML = `<b>SAND TRUCKS · STAGE ${run.stage} · ${run.score}</b><div class="silo"><i style="width:${run.approval}%;background:${col}"></i><em>SILOS ${Math.round(run.approval)}%</em></div>`
      + (run.work ? `<div class="silo"><i style="width:${100 * (1 - run.work.left / run.work.total)}%;background:#38bdf8"></i><em>WORKING</em></div>` : "")
      + `<div class="bad">${list || "All trucks rolling"}</div><div class="btns"><button data-a="quit">${this.canFinish ? "BACK TO PAD: JOB DONE (X)" : "BACK TO PAD (X) · STAGE " + this.min + " FINISHES IT"}</button></div>`;
  }
}
