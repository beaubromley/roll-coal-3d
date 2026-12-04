/** What a hard life does to the company F-250, on top of the dented panels: headlights bust, a bumper drops and drags,
 *  the hood goes flying and the engine smokes. Drive it home to its parking spot and the mechanic puts it right. */
import { Color3, Color4, DynamicTexture, Mesh, MeshBuilder, ParticleSystem, Scene, StandardMaterial, Vector3, type TransformNode } from "@babylonjs/core";
import type { Game } from "./game";

export interface TruckBits { root: TransformNode; hood: Mesh; scoop: Mesh; lights: Mesh[]; front: Mesh; rear: Mesh }
interface Pose { p: Vector3; r: Vector3; s: Vector3 }

export class Wreck {
  hurt = 0;
  private out = [false, false]; private frontDown = false; private rearDown = false; private hoodOff = false;
  private pose = new Map<Mesh, Pose>(); private lit: (StandardMaterial | null)[] = [];
  private flying: { vel: Vector3; spin: Vector3; t: number } | null = null;
  private smoke: ParticleSystem; private sparks: ParticleSystem; private dark: StandardMaterial; private sparkAt: Mesh;

  constructor(private g: Game, scene: Scene, private b: TruckBits) {
    for (const m of [b.hood, b.scoop, b.front, b.rear, ...b.lights]) this.pose.set(m, { p: m.position.clone(), r: m.rotation.clone(), s: m.scaling.clone() });
    this.dark = new StandardMaterial("brokenlamp", scene); this.dark.diffuseColor = Color3.FromHexString("#23262b"); this.dark.specularColor = Color3.Black();
    const tex = new DynamicTexture("wreckT", { width: 64, height: 64 }, scene, false), c = tex.getContext() as CanvasRenderingContext2D, gr = c.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); tex.hasAlpha = true; tex.update();
    const at = (name: string, x: number, y: number, z: number) => { const m = MeshBuilder.CreateBox(name, { size: 0.05 }, scene); m.parent = b.root; m.position.set(x, y, z); m.isVisible = false; m.isPickable = false; return m; };
    const make = (name: string, n: number, emitter: Mesh) => { const ps = new ParticleSystem(name, n, scene); ps.particleTexture = tex; ps.emitter = emitter; ps.emitRate = 0; ps.updateSpeed = 0.02; ps.start(); return ps; };
    const s = (this.smoke = make("enginesmoke", 140, at("smokeat", 0, 2.3, 2.1)));
    s.minEmitBox = new Vector3(-0.5, 0, -0.4); s.maxEmitBox = new Vector3(0.5, 0, 0.4); s.direction1 = new Vector3(-0.2, 1, -0.2); s.direction2 = new Vector3(0.2, 1.4, 0.1);
    s.minEmitPower = 0.8; s.maxEmitPower = 1.8; s.minLifeTime = 1.4; s.maxLifeTime = 2.8; s.minSize = 0.4; s.maxSize = 0.9; s.addSizeGradient(0, 0.4); s.addSizeGradient(1, 2.4); s.gravity = new Vector3(0, 0.7, 0); s.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    this.sparkAt = at("sparkat", 1.1, 0.3, 3.05);
    const k = (this.sparks = make("bumpersparks", 90, this.sparkAt));
    k.direction1 = new Vector3(-1, 0.4, -2); k.direction2 = new Vector3(1, 1.6, -0.5); k.minEmitPower = 2; k.maxEmitPower = 6; k.minLifeTime = 0.15; k.maxLifeTime = 0.5; k.minSize = 0.04; k.maxSize = 0.12; k.gravity = new Vector3(0, -14, 0);
    k.color1 = new Color4(1, 0.85, 0.3, 1); k.color2 = new Color4(1, 0.5, 0.1, 1); k.colorDead = new Color4(0.6, 0.1, 0, 0);
  }

  /** a crash: `front` is +1 for the nose, -1 for the tail, 0 for a side; `side` is which headlight was nearest (-1 left, 1 right, 0 middle) */
  hit(speed: number, front: number, side: number) {
    this.hurt += 1 + Math.min(1, speed / 14) * 3;
    const say = (title: string, sub: string) => { this.g.ui.toast(title, sub); this.g.sfx.thud(); };
    if (front > 0 && speed > 5) for (const i of side === 0 ? (speed > 10 ? [0, 1] : [0]) : [side < 0 ? 0 : 1]) if (!this.out[i]) {
      this.out[i] = true; const m = this.b.lights[i]; this.lit[i] = m.material as StandardMaterial; m.material = this.dark; m.scaling.y = 0.45; say("HEADLIGHT OUT", "That was a good one.");
    }
    if (front > 0 && this.hurt >= 3 && !this.frontDown) { this.frontDown = true; const m = this.b.front; m.rotation.z = -0.3; m.position.y -= 0.42; say("BUMPER'S DRAGGING", "You can hear it from the trailer."); }
    if (front < 0 && this.hurt >= 3 && !this.rearDown) { this.rearDown = true; const m = this.b.rear; m.rotation.z = 0.3; m.position.y -= 0.42; say("REAR BUMPER'S HANGING", "Only one bolt left."); }
    if (((front > 0 && speed > 13) || this.hurt >= 8) && !this.hoodOff) this.loseHood();
  }
  private loseHood() {
    this.hoodOff = true;
    const { hood, scoop, root } = this.b;
    scoop.setParent(hood); hood.setParent(null);
    const fwd = root.getDirection(Vector3.Forward());
    this.flying = { vel: new Vector3(fwd.x * -3 + (Math.random() - 0.5) * 4, 7 + Math.random() * 3, fwd.z * -3 + (Math.random() - 0.5) * 4), spin: new Vector3(3 + Math.random() * 4, Math.random() * 3, Math.random() * 3), t: 0 };
    this.g.ui.toast("THERE GOES THE HOOD", "It's somebody else's problem now."); this.g.sfx.thud();
  }
  /** how much the engine still gives */
  get power() { return this.hurt >= 12 ? 0.45 : this.hurt >= 8 ? 0.7 : 1; }
  get damaged() { return this.hurt > 0; }

  update(dt: number, speed: number) {
    const s = this.smoke, bad = this.hurt >= 9;
    s.emitRate = this.hurt >= 4 ? (bad ? 55 : 22) : 0;
    s.color1 = bad ? new Color4(0.08, 0.08, 0.08, 0.8) : new Color4(0.75, 0.75, 0.75, 0.5); s.color2 = bad ? new Color4(0.2, 0.18, 0.16, 0.7) : new Color4(0.9, 0.9, 0.9, 0.35); s.colorDead = new Color4(0.4, 0.4, 0.4, 0);
    const dragging = (this.frontDown || this.rearDown) && Math.abs(speed) > 2;
    if (dragging) this.sparkAt.position.set(this.frontDown ? 1.1 : -1.1, 0.3, this.frontDown ? 3.05 : -4.8);
    this.sparks.emitRate = dragging ? 60 : 0;
    const f = this.flying;
    if (f) {
      const h = this.b.hood; f.t += dt; f.vel.y -= 16 * dt; h.position.addInPlace(f.vel.scale(dt)); h.rotation.addInPlace(f.spin.scale(dt));
      const floor = Math.max(0, this.g.outskirts.terrain(h.position.x, h.position.z)) + 0.2;
      if (h.position.y <= floor && f.vel.y < 0) { h.position.y = floor; h.rotation.x = 0; h.rotation.z = 0.08; this.flying = null; }
    }
  }
  /** good as new */
  fix() {
    const { hood, scoop, root } = this.b;
    if (this.hoodOff) { hood.parent = root; scoop.parent = root; hood.rotationQuaternion = null; scoop.rotationQuaternion = null; }
    for (const [m, p] of this.pose) { m.position.copyFrom(p.p); m.rotation.copyFrom(p.r); m.scaling.copyFrom(p.s); }
    this.b.lights.forEach((m, i) => { if (this.out[i] && this.lit[i]) m.material = this.lit[i]; });
    this.hurt = 0; this.out = [false, false]; this.frontDown = this.rearDown = this.hoodOff = false; this.flying = null;
    this.smoke.emitRate = 0; this.sparks.emitRate = 0;
  }
}
