/** Title screen: the pad under a bad sky, drawn in chunky pixels, with the camera circling the frac fleet while a tornado works the far side. */
import { Color3, Color4, Engine, FreeCamera, Scene, Vector3, type Camera, type DirectionalLight, type HemisphericLight } from "@babylonjs/core";

import { buildTwister } from "./twister.ts";

export class TitleScene {
  private twister: ReturnType<typeof buildTwister> | null = null;
  running = false;
  onThunder: () => void = () => {};
  onSky: (storm: boolean) => void = () => {};
  /** how bright the lightning is right now */
  get lightning() { return this.flash; }
  private cam: FreeCamera;
  private t = 0; private flash = 0; private next = 1.2;
  private saved: { scaling: number; fog: number; fogCol: Color3; clear: Color4; hemi: number; sun: number; hemiCol: Color3; hemiGround: Color3; sunCol: Color3; sunDir: Vector3 } | null = null;

  constructor(private scene: Scene, private engine: Engine, private hemi: HemisphericLight, private sun: DirectionalLight, private playerCam: Camera) {
    this.cam = new FreeCamera("titleCam", new Vector3(0, 20, -110), scene);
    this.cam.minZ = 0.5; this.cam.maxZ = 1200; this.cam.fov = 0.9; this.cam.inputs.clear();
  }

  start() {
    if (this.running) return;
    this.running = true; this.t = 0;
    const s = this.scene;
    this.saved = { scaling: this.engine.getHardwareScalingLevel(), fog: s.fogDensity, fogCol: s.fogColor.clone(), clear: s.clearColor.clone(), hemi: this.hemi.intensity, sun: this.sun.intensity, hemiCol: this.hemi.diffuse.clone(), hemiGround: this.hemi.groundColor.clone(), sunCol: this.sun.diffuse.clone(), sunDir: this.sun.direction.clone() };
    s.activeCamera = this.cam;
    this.onSky(true);
    (this.twister ??= buildTwister(s)).show(true);
    this.flash = 0; this.next = 1.5;
    this.sun.direction = new Vector3(-0.85, -0.3, 0.35); this.sun.diffuse = new Color3(0.86, 0.78, 0.62); this.hemi.diffuse = new Color3(0.82, 0.86, 0.78); this.hemi.groundColor = new Color3(0.42, 0.32, 0.24);
    this.engine.setHardwareScalingLevel(Math.max(2, (window.innerHeight * (window.devicePixelRatio || 1)) / 270));
    document.getElementById("view")?.classList.add("pix");
  }

  stop() {
    if (!this.running || !this.saved) return;
    this.running = false;
    const s = this.scene, k = this.saved;
    this.engine.setHardwareScalingLevel(k.scaling); s.fogDensity = k.fog; s.fogColor = k.fogCol; s.clearColor = k.clear; this.hemi.intensity = k.hemi; this.sun.intensity = k.sun; this.hemi.diffuse = k.hemiCol; this.hemi.groundColor = k.hemiGround; this.sun.diffuse = k.sunCol; this.sun.direction = k.sunDir;
    s.activeCamera = this.playerCam;
    this.twister?.show(false);
    this.onSky(false);
    document.getElementById("view")?.classList.remove("pix");
  }

  update(dt: number) {
    if (!this.running) return;
    this.t += dt;
    const a = 3.5 + this.t * 0.05, r = 112;
    // the camera is buffeted: a shudder on top of the slow circle
    const shake = Math.sin(this.t * 23) * 0.12 + Math.sin(this.t * 37) * 0.07;
    this.cam.position.set(Math.sin(a) * r + shake, 15 + Math.sin(this.t * 0.2) * 3 + shake, 12 + Math.cos(a) * r);
    this.cam.setTarget(new Vector3(0, 26, 14));
    this.twister?.update(dt, a);
    // lightning now and then
    if ((this.next -= dt) <= 0) { this.next = 3 + Math.random() * 5; this.flash = 1; this.onThunder(); }
    this.flash = Math.max(0, this.flash - dt * 3.4);
    const f = this.flash * (0.6 + 0.4 * Math.sin(this.t * 60));
    this.scene.clearColor = new Color4(0.34 + f * 0.5, 0.36 + f * 0.52, 0.31 + f * 0.55, 1);
    this.scene.fogColor = new Color3(0.46 + f * 0.3, 0.4 + f * 0.3, 0.31 + f * 0.3); this.scene.fogDensity = 0.0032;
    this.hemi.intensity = 0.6 + f * 0.9; this.sun.intensity = 0.7;
  }
}
