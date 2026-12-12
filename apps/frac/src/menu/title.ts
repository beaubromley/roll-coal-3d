/** Title screen: the pad at sunrise, drawn in chunky pixels, with the camera circling the frac fleet. No lightning. */
import { Color3, Color4, Engine, FreeCamera, Scene, Vector3, type Camera, type DirectionalLight, type HemisphericLight } from "@babylonjs/core";

export class TitleScene {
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
    this.sun.direction = new Vector3(-0.85, -0.22, 0.35); this.sun.diffuse = new Color3(1, 0.68, 0.42); this.hemi.diffuse = new Color3(1, 0.84, 0.74); this.hemi.groundColor = new Color3(0.5, 0.36, 0.3);
    this.engine.setHardwareScalingLevel(Math.max(2, (window.innerHeight * (window.devicePixelRatio || 1)) / 270));
    document.getElementById("view")?.classList.add("pix");
  }

  stop() {
    if (!this.running || !this.saved) return;
    this.running = false;
    const s = this.scene, k = this.saved;
    this.engine.setHardwareScalingLevel(k.scaling); s.fogDensity = k.fog; s.fogColor = k.fogCol; s.clearColor = k.clear; this.hemi.intensity = k.hemi; this.sun.intensity = k.sun; this.hemi.diffuse = k.hemiCol; this.hemi.groundColor = k.hemiGround; this.sun.diffuse = k.sunCol; this.sun.direction = k.sunDir;
    s.activeCamera = this.playerCam;
    this.onSky(false);
    document.getElementById("view")?.classList.remove("pix");
  }

  update(dt: number) {
    if (!this.running) return;
    this.t += dt;
    const a = 3.5 + this.t * 0.05, r = 112;
    this.cam.position.set(Math.sin(a) * r, 15 + Math.sin(this.t * 0.2) * 3, 12 + Math.cos(a) * r);
    this.cam.setTarget(new Vector3(0, 22, 14));
    this.scene.clearColor = new Color4(1, 0.78, 0.54, 1);
    this.scene.fogColor = new Color3(1, 0.7, 0.5); this.scene.fogDensity = 0.0034;
    this.hemi.intensity = 0.62; this.sun.intensity = 1.05;
  }
}
