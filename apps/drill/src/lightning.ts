/** A thunderstorm over the lease, by day. The ground flashes where the next bolt is coming down; be somewhere else when it does. Passes after a couple of minutes. */
import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, Vector3 } from "@babylonjs/core";

export const STORM_SECS = 120;
/** how long the ground flashes first, and how close to the spot counts */
const WARN = 1.5, REACH = 3;

interface Mark { at: Vector3; t: number; disc: Mesh; ring: Mesh }
interface Bolt { mesh: Mesh; t: number }

export class LightningStorm {
  active = false; left = 0;
  /** the flash of the last bolt, 1 fading to 0, for the sky */
  flash = 0;
  private next = 0; private marks: Mark[] = []; private bolts: Bolt[] = []; private clock = 0;
  private warnMat: StandardMaterial; private boltMat: StandardMaterial;
  constructor(private scene: Scene, private thunder: () => void) {
    const glow = (name: string, hex: string, alpha: number) => { const m = new StandardMaterial(name, scene); m.emissiveColor = Color3.FromHexString(hex); m.disableLighting = true; m.alpha = alpha; m.backFaceCulling = false; m.zOffset = -6; return m; };
    this.warnMat = glow("stormwarn", "#fff27a", 0.6);
    this.boltMat = glow("stormbolt", "#eaf4ff", 1);
  }
  start() { this.active = true; this.left = STORM_SECS; this.next = 3; }
  stop() { this.active = false; this.flash = 0; for (const m of this.marks) { m.disc.dispose(); m.ring.dispose(); } for (const b of this.bolts) b.mesh.dispose(); this.marks = []; this.bolts = []; }

  private mark(x: number, y: number, z: number) {
    const disc = MeshBuilder.CreateDisc("stormdisc", { radius: REACH * 0.75, tessellation: 24 }, this.scene);
    disc.rotation.x = Math.PI / 2; disc.position.set(x, y + 0.08, z); disc.material = this.warnMat; disc.isPickable = false;
    const ring = MeshBuilder.CreateTorus("stormring", { diameter: REACH * 2, thickness: 0.16, tessellation: 32 }, this.scene);
    ring.position.set(x, y + 0.1, z); ring.material = this.warnMat; ring.isPickable = false;
    this.marks.push({ at: new Vector3(x, y, z), t: WARN, disc, ring });
  }
  private strike(at: Vector3) {
    const path: Vector3[] = [], top = at.add(new Vector3((Math.random() - 0.5) * 24, 90, (Math.random() - 0.5) * 24));
    for (let i = 0; i <= 14; i++) { const k = i / 14, p = Vector3.Lerp(top, at, k), jag = i === 0 || i === 14 ? 0 : 3.2; path.push(p.add(new Vector3((Math.random() - 0.5) * jag, 0, (Math.random() - 0.5) * jag))); }
    const mesh = MeshBuilder.CreateTube("stormtube", { path, radius: 0.22, tessellation: 5 }, this.scene); mesh.material = this.boltMat; mesh.isPickable = false;
    this.bolts.push({ mesh, t: 0.3 }); this.flash = 1; this.thunder();
  }

  /** call every frame the player is free to move; "hit" when a bolt finds them, "over" when the storm has passed */
  update(dt: number, p: { x: number; y: number; z: number }): "hit" | "over" | null {
    if (!this.active) return null;
    let out: "hit" | null = null;
    this.clock += dt; this.left -= dt; this.flash = Math.max(0, this.flash - dt * 4);
    // the storm builds: bolts come closer together as it goes
    this.next -= dt;
    if (this.next <= 0 && this.left > WARN) {
      this.next = 0.9 + Math.random() * 0.9 + (this.left / STORM_SECS) * 0.6;
      const near = Math.random() < 0.7, a = Math.random() * Math.PI * 2, d = near ? Math.random() * 2.5 : 8 + Math.random() * 30;
      this.mark(p.x + Math.sin(a) * d, p.y, p.z + Math.cos(a) * d);
    }
    this.warnMat.alpha = 0.25 + 0.55 * (Math.sin(this.clock * 26) > 0 ? 1 : 0.3);   // flickering, faster than you would like
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const m = this.marks[i]; m.t -= dt;
      if (m.t > 0) continue;
      this.strike(m.at); m.disc.dispose(); m.ring.dispose(); this.marks.splice(i, 1);
      if (Math.hypot(p.x - m.at.x, p.z - m.at.z) < REACH && Math.abs(p.y - m.at.y) < 4) out = "hit";
    }
    for (let i = this.bolts.length - 1; i >= 0; i--) { const b = this.bolts[i]; b.t -= dt; if (b.t <= 0) { b.mesh.dispose(); this.bolts.splice(i, 1); } }
    if (this.left <= 0 && !this.marks.length) { this.stop(); return "over"; }
    return out;
  }
}
