/** Nitrous for the trucks: hold SHIFT with your foot down. A bottle that empties in a few seconds and fills itself back up, with blue fire out the back. */
import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, TransformNode } from "@babylonjs/core";

/** how much harder it pulls, and how much higher the top speed goes */
export const NITRO_PULL = 2.4, NITRO_TOP = 1.675;   // 90 mph becomes 150
const BURN = 3, REFILL = 9;   // seconds to empty and to fill

export class Nitro {
  /** 0 to 1 */
  tank = 1; on = false;
  private flames: Mesh[] = []; private t = 0;
  /** `at` are the spots at the back of the truck (in its own space, nose toward +z) the fire comes out of */
  constructor(scene: Scene, root: TransformNode, at: [number, number, number][]) {
    const mat = (name: string, hex: string, alpha: number) => { const m = new StandardMaterial(name, scene); m.emissiveColor = Color3.FromHexString(hex); m.disableLighting = true; m.alpha = alpha; return m; };
    const outer = mat("nosouter", "#2a7bff", 0.7), inner = mat("nosinner", "#d8f4ff", 0.95);
    for (const [x, y, z] of at) for (const [m, dia, len] of [[outer, 0.42, 1.7], [inner, 0.2, 0.9]] as const) {
      const f = MeshBuilder.CreateCylinder("nosflame", { diameterTop: 0, diameterBottom: dia, height: len, tessellation: 12 }, scene);
      f.rotation.x = -Math.PI / 2; f.position.set(x, y, z - len / 2); f.material = m; f.parent = root; f.isPickable = false; f.metadata = { z, len }; f.setEnabled(false); this.flames.push(f);
    }
  }
  /** call every frame; `want` is SHIFT held while driving forward, `long` makes the bottle last twice as long */
  step(dt: number, want: boolean, long = false): boolean {
    this.t += dt;
    // once it runs dry it will not relight until there is something in it again
    this.on = want && this.tank > (this.on ? 0 : 0.15);
    this.tank = Math.max(0, Math.min(1, this.tank + (this.on ? -dt / (BURN * (long ? 2 : 1)) : dt / REFILL)));
    this.flames.forEach((f, i) => {
      f.setEnabled(this.on); if (!this.on) return;
      const d = f.metadata as { z: number; len: number }, k = 0.8 + 0.25 * Math.sin(this.t * 41 + i * 2.1) + 0.15 * Math.sin(this.t * 67 + i);
      f.scaling.y = k; f.position.z = d.z - (d.len * k) / 2;
    });
    return this.on;
  }
}
