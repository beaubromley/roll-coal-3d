/** A thunderstorm over the lease, by day: black cloud, driving rain, sky lightning. The ground flashes where the next bolt is coming down; be somewhere else when it does.
 *  A countdown says when it will have passed. */
import { Color3, Color4, DynamicTexture, Mesh, MeshBuilder, ParticleSystem, Scene, StandardMaterial, Texture, Vector3, VertexBuffer } from "@babylonjs/core";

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
  private decks: { mesh: Mesh; tex: DynamicTexture; mat: StandardMaterial; speed: number }[] = [];
  private rain: ParticleSystem; private rainAt = new Vector3(); private timer: HTMLDivElement; private sheet = 0;
  private warnMat: StandardMaterial; private boltMat: StandardMaterial;
  constructor(private scene: Scene, private thunder: () => void) {
    const glow = (name: string, hex: string, alpha: number) => { const m = new StandardMaterial(name, scene); m.emissiveColor = Color3.FromHexString(hex); m.disableLighting = true; m.alpha = alpha; m.backFaceCulling = false; m.zOffset = -6; return m; };
    this.warnMat = glow("stormwarn", "#fff27a", 0.6);
    this.boltMat = glow("stormbolt", "#eaf4ff", 1);
    this.buildDecks(); this.rain = this.buildRain();
    this.timer = document.createElement("div"); this.timer.id = "stormtimer";
    this.timer.style.cssText = "position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:6;display:none;padding:6px 16px;background:rgba(10,16,24,.85);border:2px solid #fff27a;color:#fff27a;font:800 14px system-ui,sans-serif;letter-spacing:1px;white-space:nowrap;pointer-events:none";
    document.body.appendChild(this.timer);
  }
  /** two layers of low black cloud rolling over the whole lease */
  private buildDecks() {
    const sc = this.scene;
    for (const [name, y, radius, speed, density] of [["stormlow", 95, 800, 0.012, 460], ["stormhigh", 140, 1000, -0.006, 380]] as const) {
      const S = 512, tex = new DynamicTexture(name + "T", S, sc, true, Texture.TRILINEAR_SAMPLINGMODE);
      tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE; tex.hasAlpha = true;
      const c = tex.getContext() as CanvasRenderingContext2D; c.clearRect(0, 0, S, S);
      for (let i = 0; i < density; i++) {
        const x = Math.random() * S, yy = Math.random() * S, r = 28 + Math.random() * 90, a = 0.14 + Math.random() * 0.26, tone = 140 + ((Math.random() * 90) | 0);
        for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
          const px = x + ox * S, py = yy + oy * S; if (px + r < 0 || px - r > S || py + r < 0 || py - r > S) continue;
          const g = c.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${tone},${tone},${tone + 14},${a})`); g.addColorStop(1, `rgba(${tone},${tone},${tone + 14},0)`);
          c.fillStyle = g; c.fillRect(px - r, py - r, r * 2, r * 2);
        }
      }
      tex.update(); tex.uScale = tex.vScale = 3;
      const mat = new StandardMaterial(name + "M", sc);
      mat.diffuseTexture = tex; mat.useAlphaFromDiffuseTexture = true; mat.disableLighting = true; mat.backFaceCulling = false; mat.fogEnabled = false; mat.diffuseColor = Color3.Black(); mat.emissiveColor = new Color3(0.1, 0.11, 0.15);
      const mesh = MeshBuilder.CreateGround(name, { width: radius * 2, height: radius * 2, subdivisions: 56, updatable: true }, sc);
      const gp = mesh.getVerticesData(VertexBuffer.PositionKind)!, cols: number[] = [];
      for (let i = 0; i < gp.length; i += 3) { const r = Math.hypot(gp[i], gp[i + 2]) / radius, k = Math.max(0, Math.min(1, (r - 0.55) / 0.4)); cols.push(1, 1, 1, 1 - k * k * (3 - 2 * k)); }   // a soft rim, no visible edge
      mesh.setVerticesData(VertexBuffer.ColorKind, cols); mesh.hasVertexAlpha = true;
      mesh.position.y = y; mesh.material = mat; mesh.isPickable = false; mesh.alwaysSelectAsActiveMesh = true; mesh.setEnabled(false);
      this.decks.push({ mesh, tex, mat, speed });
    }
  }
  private buildRain(): ParticleSystem {
    const tex = new DynamicTexture("stormrainT", { width: 8, height: 64 }, this.scene, false);
    const c = tex.getContext() as CanvasRenderingContext2D, g = c.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,0.9)"); g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g; c.fillRect(2, 0, 4, 64); tex.update(); tex.hasAlpha = true;
    const ps = new ParticleSystem("stormrain", 2600, this.scene);
    ps.particleTexture = tex; ps.emitter = this.rainAt;
    ps.minEmitBox = new Vector3(-35, 12, -35); ps.maxEmitBox = new Vector3(35, 22, 35);
    ps.direction1 = new Vector3(-0.28, -1, 0.08); ps.direction2 = new Vector3(-0.18, -1, 0.2);
    ps.minEmitPower = 40; ps.maxEmitPower = 58; ps.minLifeTime = 0.45; ps.maxLifeTime = 0.7; ps.emitRate = 2400;
    ps.billboardMode = ParticleSystem.BILLBOARDMODE_STRETCHED;
    ps.minScaleX = 0.06; ps.maxScaleX = 0.11; ps.minScaleY = 1.6; ps.maxScaleY = 3; ps.minSize = 1; ps.maxSize = 1;
    ps.color1 = new Color4(0.78, 0.88, 1, 0.8); ps.color2 = new Color4(0.85, 0.92, 1, 0.55); ps.colorDead = new Color4(0.7, 0.8, 1, 0);
    ps.blendMode = ParticleSystem.BLENDMODE_STANDARD; ps.gravity = new Vector3(0, -6, 0);
    return ps;
  }
  /** the rain and the cloud stay over whoever is looking; call every frame, even while the storm is holding for a menu */
  follow(eye: Vector3) {
    this.rainAt.copyFrom(eye);
    for (const d of this.decks) { d.mesh.position.x = eye.x; d.mesh.position.z = eye.z; }
  }
  start() { this.active = true; this.left = STORM_SECS; this.next = 3; this.sheet = 1; for (const d of this.decks) d.mesh.setEnabled(true); this.rain.start(); this.timer.style.display = "block"; this.showTime(); }
  private showTime() { const s = Math.max(0, Math.ceil(this.left)); this.timer.textContent = `STORM PASSES IN ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }
  stop() { this.active = false; this.flash = 0; for (const d of this.decks) d.mesh.setEnabled(false); this.rain.stop(); this.timer.style.display = "none"; for (const m of this.marks) { m.disc.dispose(); m.ring.dispose(); } for (const b of this.bolts) b.mesh.dispose(); this.marks = []; this.bolts = []; }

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
    this.clock += dt; this.left -= dt; this.flash = Math.max(0, this.flash - dt * 3.5); this.showTime();
    // lightning up in the cloud, on top of the strikes: the whole sky blinks and the thunder rolls in after
    this.sheet -= dt;
    if (this.sheet <= 0) { this.sheet = 1.5 + Math.random() * 3.5; this.flash = Math.max(this.flash, 0.45 + Math.random() * 0.5); if (Math.random() < 0.6) setTimeout(() => { if (this.active) this.thunder(); }, 300 + Math.random() * 900); }
    for (const d of this.decks) { d.tex.uOffset += dt * d.speed; d.mat.emissiveColor.set(0.3 + this.flash * 0.65, 0.31 + this.flash * 0.67, 0.37 + this.flash * 0.6); }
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
