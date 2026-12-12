/** Wanda's water truck, bogged to the axles beside the lease road north of the taco truck, and the business of dragging it out. */
import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import { Human } from "@rcmh2/engine/npcs";
import type { Game } from "./game";

const X = 9, Z = 285;

export class Hauler {
  private root: TransformNode; private wanda: Human; private solid = { x0: X - 1.4, x1: X + 1.4, y0: 0, y1: 0, z0: Z - 4, z1: Z + 4.2 };
  on = false;
  constructor(private g: Game, scene: Scene) {
    const root = (this.root = new TransformNode("hauler", scene)); root.position.set(X, 0, Z);
    const mat = (hex: string) => { const m = new StandardMaterial("haul" + hex, scene); m.diffuseColor = Color3.FromHexString(hex); m.specularColor = new Color3(0.15, 0.15, 0.15); return m; };
    const blue = mat("#1d6fb5"), steel = mat("#b9c2cc"), black = mat("#17191d"), glass = mat("#8fc8e0"), mud = mat("#4a3522"), white = mat("#f4f6f8");
    const put = (m: Mesh, mm: StandardMaterial, x: number, y: number, z: number, parent: TransformNode | null = root) => { m.material = mm; m.parent = parent; m.position.set(x, y, z); m.isPickable = false; return m; };
    const box = (mm: StandardMaterial, w: number, h: number, d: number, x: number, y: number, z: number) => put(MeshBuilder.CreateBox("hb", { width: w, height: h, depth: d }, scene), mm, x, y, z);
    // the nose faces -z, toward whoever drives up from the gate. It sits low and a little crooked: bogged
    box(blue, 2.5, 1.9, 2.2, 0, 1.75, -2.8); box(glass, 2.3, 0.7, 0.06, 0, 2.25, -3.93); box(black, 2.6, 0.45, 0.35, 0, 0.75, -4.0); box(black, 2.2, 0.35, 7.8, 0, 0.75, 0);
    const tank = put(MeshBuilder.CreateCylinder("htank", { diameter: 2.5, height: 5.2, tessellation: 20 }, scene), steel, 0, 2.0, 1.2); tank.rotation.x = Math.PI / 2;
    box(white, 2.55, 0.5, 2.4, 0, 2.0, 1.2);
    for (const z of [-3.0, 1.2, 3.0]) for (const s of [-1, 1]) { const w = put(MeshBuilder.CreateCylinder("hw", { diameter: 1.15, height: 0.55, tessellation: 16 }, scene), black, s * 1.25, 0.28, z); w.rotation.z = Math.PI / 2; }
    root.rotation.z = 0.05;
    // the bog, which stays behind when the truck comes out
    const bog = put(MeshBuilder.CreateDisc("bog", { radius: 6.5, tessellation: 28 }, scene), mud, X, 0.06, Z, null); bog.rotation.x = Math.PI / 2; bog.scaling.set(0.8, 1.15, 1); bog.parent = null; this.bog = bog;
    this.wanda = new Human(scene, { shirt: "#2f9ab8", pants: "#3a4a62", hat: "#1d6fb5", skin: "#e2ae88", vest: false, scale: 0.98, hair: "#8a3a1a" });
    this.wanda.root.position.set(X - 3.6, 0, Z - 2.5); this.wanda.root.rotation.y = -Math.PI / 2 - 0.5;
    g.rig.colliders.push(this.solid);
    this.show(false);
  }
  private bog: Mesh;
  show(on: boolean) {
    this.on = on; this.root.setEnabled(on); this.bog.setEnabled(on); this.wanda.root.setEnabled(on); this.solid.y1 = on ? 3.2 : 0;
    this.root.position.set(X, 0, Z); this.root.rotation.z = 0.05;
  }
  update(dt: number) { if (this.on) this.wanda.animate(dt, 0); }
  get spot() { return new Vector3(X, 1.2, Z - 6); }
  get hook() { return new Vector3(X - 2, 1.2, Z - 5); }
  /** is the vehicle you are sitting in (or left) close enough to reach the strap? */
  truckNear(seated: boolean): boolean {
    const near = (v: { x: number; z: number; kind: string }) => v.kind !== "drone" && v.kind !== "lift" && Math.hypot(v.x - X, v.z - (Z - 8)) < 16;
    return seated ? !!this.g.veh.active && near(this.g.veh.active) : this.g.veh.list.some(near);
  }
  private drag(k: number) { this.root.position.z = Z - 3.5 * k; this.root.position.y = 0; this.root.rotation.z = 0.05 * (1 - k); }

  /** keep the strap tight but not too tight: hold to pull, let off to ease. Too much and it snaps */
  pull(done: () => void) {
    const g = this.g;
    const p = g.openMini(`<div class="eyebrow">Tow Strap</div><h2>Pull Her Out</h2>
      <p class="hint">Hold PULL (or Space) to take up tension, let off to ease. Keep the needle in the green. Red too long and the strap snaps.</p>
      <div style="position:relative;height:34px;background:#06090d;border:2px solid #000;border-radius:8px;overflow:hidden"><div id="hl_zone" style="position:absolute;top:0;bottom:0;background:#1f8a45"></div><div style="position:absolute;top:0;bottom:0;right:0;width:7%;background:#8a2018"></div><div id="hl_needle" style="position:absolute;top:0;bottom:0;width:5px;background:#fff"></div></div>
      <div class="hint" style="margin-top:10px">Truck coming out</div><div style="height:14px;background:#06090d;border:2px solid #000;border-radius:6px;overflow:hidden"><div id="hl_bar" style="height:100%;width:0;background:#f4c04a"></div></div>
      <div class="btns"><button class="b green" id="hl_pull" style="min-width:180px;touch-action:none">PULL</button></div>`, (dt) => step(dt));
    const q = (id: string) => p.querySelector<HTMLElement>("#" + id)!;
    let held = false, key = false, t = 0, ten = 0.1, prog = 0, red = 0, over = false;
    const b = q("hl_pull"); b.onpointerdown = (e) => { e.preventDefault(); held = true; }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => { held = false; };
    const down = (e: KeyboardEvent) => { if (e.code === "Space" || e.code === "KeyW") { e.preventDefault(); key = true; } }, up = (e: KeyboardEvent) => { if (e.code === "Space" || e.code === "KeyW") key = false; };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    const step = (dt: number) => {
      if (over || g.paused) return;
      t += dt; ten = Math.max(0, Math.min(1, ten + (held || key ? 0.55 : -0.45) * dt));
      const lo = 0.48 + 0.14 * Math.sin(t * 0.9), hi = lo + 0.28, good = ten >= lo && ten <= hi;
      prog = Math.max(0, Math.min(1, prog + (good ? dt / 9 : -dt / 40)));
      red = ten > 0.93 ? red + dt : 0;
      if (red > 0.6) { red = 0; ten = 0.1; prog *= 0.5; g.sim.addCost(200); g.sfx.bad(); g.ui.toast("STRAP SNAPPED", "Another one is $200"); }
      q("hl_zone").style.left = lo * 100 + "%"; q("hl_zone").style.width = (hi - lo) * 100 + "%";
      q("hl_needle").style.left = Math.min(99, ten * 100) + "%"; q("hl_bar").style.width = prog * 100 + "%";
      this.drag(prog);
      if (prog >= 1) { over = true; window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); g.closeMini(); g.sfx.horn(); done(); }
    };
  }
}
