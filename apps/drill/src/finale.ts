import { startGasKill } from "./gaskill";
import { MeshBuilder, StandardMaterial, Color3, Vector3, Mesh, TransformNode, Quaternion, DynamicTexture } from "@babylonjs/core";
import { Human } from "@rcmh2/engine/npcs";
import { $ } from "./ui";

const v3 = (x: number, y: number, z: number) => new Vector3(x, y, z);

/**
 * The finale, played as A.J.: the shuttle launches off the helipad, the debris field brings it down short of the site, you take the
 * Armadillo across the asteroid (a long ramp and a canyon you have to jump on thrusters), drill 800 ft at Harry's site, and when the
 * remote detonator is smashed Harry takes your place. Everything lives around the asteroid origin O.
 */
export class Finale {
  private g: any;
  private O = { x: 4000, z: 4000 };
  // course, in meters along +z from the crash site
  private readonly RAMP0 = 452; private readonly GAP0 = 480; private readonly GAP1 = 680; private readonly SITE_Z = 880;
  /** the road from the wreck: a snaking course through four hairpins (about four times the old straight run), then a long straight to the ramp */
  private readonly PATH: [number, number][] = [[0, 18], [0, 36], [50, 50], [90, 50], [115, 60], [125, 85], [115, 110], [90, 120], [0, 120], [-90, 120], [-115, 130], [-125, 155], [-115, 180], [-90, 190], [0, 190], [90, 190], [115, 200], [125, 225], [115, 250], [90, 260], [45, 262], [0, 278], [0, 305], [0, 452]];
  private readonly ROAD_HALF = 30;
  /** nearest point on the road: distance, the point, and which segment */
  private pathNear(x: number, z: number): { d: number; nx: number; nz: number; i: number } {
    let best = { d: 1e9, nx: 0, nz: 0, i: 0 };
    for (let i = 0; i < this.PATH.length - 1; i++) {
      const [ax, az] = this.PATH[i], [bx, bz] = this.PATH[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), nx = ax + dx * u, nz = az + dz * u, d = Math.hypot(x - nx, z - nz);
      if (d < best.d) best = { d, nx, nz, i };
    }
    return best;
  }
  private roadHint = 0; private roadSeg = 0;
  private readonly RAMP_H = 3.4;
  /** small kickers along the run-up: each is a wedge up, then a drop */
  private readonly KICKERS: [number, number, number][] = [[330, 342, 1.2], [372, 388, 1.6], [414, 432, 2.0]];
  built = false; arrived = false; drawDone = false;
  mode: "off" | "launch" | "walk" | "drive" | "site" | "run" = "off";
  armPos = v3(4000, 1.2, 4018);
  private arm!: TransformNode; private wheels: TransformNode[] = []; private thrustFlames: Mesh[] = [];
  private d = { x: 0, z: 0, y: 0, yaw: 0, speed: 0, vy: 0, fuel: 1, thrusting: false, onRamp: false };
  private keys = new Set<string>();
  private hud: HTMLDivElement;
  private shakeAmt = 0;
  private sparks: Mesh[] = [];
  private freedom: TransformNode | null = null; private freedomUp = false; private freedomV = 0;
  private harry: Human | null = null; private harryFlung = 0;
  private lastDrive = 0;
  private camPos: Vector3 | null = null;
  /** a liftoff camera: it starts low and close, then rises and pulls back to keep the rocket in frame as it climbs */
  private cine: { node: TransformNode; bx: number; bz: number } | null = null;
  private dust: { mesh: Mesh; mat: StandardMaterial; age: number }[] = [];
  private dustI = 0; private dustT = 0;
  earth: Mesh | null = null;
  private derrick: Mesh[] = [];
  private bear: Human | null = null; private lev: Human | null = null;
  /** the whole crew who came down with you: they all ride the Armadillo, and at Harry's site everyone but A.J. and Harry runs for the Freedom */
  private crew: Human[] = []; private boarders: { h: Human; sp: number; done: boolean }[] = [];
  speedOf(h: Human): number { const b = this.boarders.find((x) => x.h === h); return b && !b.done ? b.sp : 0; }
  // the run
  runOn = false; runDone = false; private runT = 0; private blastT = 0; private stun = 0; private blasts: { x: number; z: number; t: number; mark: Mesh; ball: Mesh | null; mat: StandardMaterial | null; boomed: boolean }[] = []; private cracks = false;
  get harryRunning() { return false; }   // Harry stays at the hole with the trigger
  private finT = 0; private harryLine = false; private fireAcc = 0; private balls: { m: Mesh; mat: StandardMaterial; t: number; size: number }[] = [];
  get harryHuman() { return this.harry; }
  holePos(): Vector3 { return v3(this.O.x, 1, this.O.z + this.SITE_Z); }
  shipPos(): Vector3 { return this.freedom ? this.freedom.position.clone() : v3(this.O.x + 92, 0, this.O.z + this.SITE_Z - 100); }

  constructor(g: any) {
    this.g = g;
    window.addEventListener("keydown", (e) => { this.keys.add(e.code); if (this.mode === "drive" && ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault(); });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
    window.addEventListener("blur", () => this.keys.clear());
    this.hud = document.createElement("div");
    this.hud.style.cssText = "position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:30;display:none;min-width:340px;padding:10px 16px;background:rgba(10,16,24,.84);border:2px solid #f4c04a;color:#fff;font:700 13px/1.5 system-ui,sans-serif;letter-spacing:.5px;text-align:center;pointer-events:none";
    document.body.appendChild(this.hud);
  }

  // ------------------------------------------------------------------------------------------------ the pad and the launch
  /** the shuttle comes down on the helipad and waits */
  callShuttle() {
    const st = this.g.rig.shuttleState;
    if (st.phase !== "hidden") return;
    st.node.setEnabled(true); st.node.position.set(63, 130, 57.5); st.node.rotation.set(0, 0, 0); st.v = 0; st.t = 0; st.phase = "landing";
    this.g.sfx.horn();
    this.g.radio("nasa", "The shuttle is on its way down to your pad, Company Man. It'll take you up to meet the others.", 9000);
  }

  /** boarding: the launch is seen from the ground, then the debris field takes the shuttle down and you wake up on the surface */
  launch(done: () => void) {
    const g = this.g, st = g.rig.shuttleState;
    if (st.phase !== "landed") { g.ui.toast("HOLD ON", "The shuttle is still landing"); return; }
    this.mode = "launch"; g.player.enabled = false; g.player.unlock();
    g.player.ride = true; g.player.third = false; g.player.body.root.setEnabled(false);
    this.cine = { node: st.node, bx: 63, bz: 57.5 };
    g.sfx.horn(); g.ui.toast("T-MINUS ZERO", "Main engine start");
    g.radio("nasa", "T-minus ten. Nine. Eight… We have main engine start. And liftoff of the shuttle Independence!", 7000);
    setTimeout(() => { st.phase = "launching"; st.v = 0; st.t = 0; this.shakeAmt = 0.35; g.sfx.thud(); }, 2500);
    const follow = setInterval(() => { if (this.mode !== "launch") { clearInterval(follow); return; } this.shakeAmt = Math.max(0.05, 0.35 - st.node.position.y * 0.002); }, 50);
    setTimeout(() => g.radio("nasa", "Passing the speed of sound… Independence and Freedom are go for the slingshot around the Moon.", 7000), 9000);
    setTimeout(() => { $("fade").style.transition = "opacity 1.4s"; $("fade").style.background = "#000"; $("fade").style.opacity = "1"; }, 12500);
    setTimeout(() => { clearInterval(follow); this.cine = null; g.player.cam.fov = 0.95; this.arrive(done); }, 14500);
  }

  // ------------------------------------------------------------------------------------------------ the surface
  private arrive(done: () => void) {
    const g = this.g;
    this.build();
    this.mode = "walk"; this.shakeAmt = 0;
    g.rig.shuttleState.phase = "hidden"; g.rig.shuttleState.node.setEnabled(false);
    g.astMode = true; g.sim.s.paused = true; g.rig.humans.vp.root.setEnabled(false); g.clearAsteroid();
    g.player.ride = false; g.player.body.root.setEnabled(true); g.player.body.setSuit(true);
    g.player.teleport(this.O.x - 8, 0.6, this.O.z - 6, Math.PI * 0.25); g.player.third = true; g.player.gScale = 0.35; g.player.pitch = 0.12;
    g.player.colliders.push(...g.colliders);
    g.scene.fogDensity = 0.0006;
    $("fade").style.background = "#000"; $("fade").style.opacity = "0"; g.player.enabled = true; g.player.lock();
    g.ui.toast("THE DEBRIS FIELD", "Independence is down, miles short of the target");
    g.radio("nasa", "Independence, Independence, do you copy? You came down twenty-six miles from the site. We've lost the others.", 9000);
    setTimeout(() => g.radio("harry", "A.J., you alive, son? It's iron under us, not ferrite, and I'm the only one of us who came down in one piece. The Armadillo made it. It's right there in the wreck.", 11000), 6000);
    setTimeout(() => g.radio("harry", "My rig's cooked. You've got the other Armadillo. Get over here, son. Just you and me now.", 9000), 18000);
    done();
  }

  build() {
    if (this.built) return; this.built = true;
    const g = this.g, sc = g.scene, { x: ox, z: oz } = this.O;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const mat = (hex: string, em?: string) => { const m = new StandardMaterial("fm", sc); m.diffuseColor = Color3.FromHexString(hex); m.specularColor = new Color3(0.05, 0.05, 0.05); if (em) m.emissiveColor = Color3.FromHexString(em); return m; };
    const rock = mat("#4a4540"), dark = mat("#26221f"), lava = mat("#000000", "#ff4a10"); lava.disableLighting = true;
    // two slabs of asteroid with the canyon between them (box tops are the ground; the sides are the canyon walls)
    const slab = (z0: number, z1: number, name: string) => { const b = MeshBuilder.CreateBox(name, { width: 900, height: 60, depth: z1 - z0 }, sc); b.material = rock; b.position.set(ox, -30, oz + (z0 + z1) / 2); b.freezeWorldMatrix(); b.isPickable = false; return b; };
    slab(-350, this.GAP0, "astA"); slab(this.GAP1, this.GAP1 + 500, "astB");
    const chasm = MeshBuilder.CreateGround("chasm", { width: 900, height: this.GAP1 - this.GAP0 }, sc); chasm.material = lava; chasm.position.set(ox, -52, oz + (this.GAP0 + this.GAP1) / 2); chasm.isPickable = false;
    // a long launch ramp at the lip of the canyon
    const rl = this.GAP0 - this.RAMP0, ang = Math.atan2(this.RAMP_H, rl), rlen = Math.hypot(rl, this.RAMP_H);
    const ramp = MeshBuilder.CreateBox("ramp", { width: 26, height: 1.2, depth: rlen }, sc); ramp.material = mat("#5a544c");
    ramp.rotation.x = -ang; ramp.position.set(ox, this.RAMP_H / 2 - 0.55, oz + this.RAMP0 + rl / 2 + 0.1); ramp.freezeWorldMatrix();
    for (const s of [-1, 1]) { const rail = MeshBuilder.CreateBox("rrail", { width: 0.8, height: 0.9, depth: rlen }, sc); rail.material = mat("#e8b923"); rail.rotation.x = -ang; rail.position.set(ox + s * 12.5, this.RAMP_H / 2 + 0.1, oz + this.RAMP0 + rl / 2); rail.freezeWorldMatrix(); }
    for (const [z0, z1, h] of this.KICKERS) {
      const run = z1 - z0, a2 = Math.atan2(h, run), len = Math.hypot(run, h);
      const k = MeshBuilder.CreateBox("kicker", { width: 18, height: 0.8, depth: len }, sc); k.material = mat("#5a544c");
      k.rotation.x = -a2; k.position.set(ox, h / 2 - 0.35, oz + z0 + run / 2 + 0.05); k.freezeWorldMatrix();
      for (const s of [-1, 1]) { const rl2 = MeshBuilder.CreateBox("krail", { width: 0.6, height: 0.6, depth: len }, sc); rl2.material = mat("#e8b923"); rl2.rotation.x = -a2; rl2.position.set(ox + s * 8.8, h / 2 + 0.05, oz + z0 + run / 2); rl2.freezeWorldMatrix(); }
    }
    // painted chevrons down the run-up so the line to the ramp is obvious, and a lit post every 50 m counting down
    const chev = mat("#000000", "#ffb23a"); chev.disableLighting = true;
    // along the road: painted chevrons down the middle, lit posts either side, and a wall of boulders on the edges so the road is obvious
    const postMat = mat("#3a3a3a");
    let acc = 0, nextChev = 6, nextPost = 20, nextWall = 4;
    for (let i = 0; i < this.PATH.length - 1; i++) {
      const [ax, az] = this.PATH[i], [bx, bz] = this.PATH[i + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, yaw = Math.atan2(ux, uz);
      for (; nextChev < acc + L; nextChev += 14) { const f = nextChev - acc, cx = ax + ux * f, cz = az + uz * f; for (const s of [-1, 1]) { const c = MeshBuilder.CreateBox("chev", { width: 3.2, height: 0.05, depth: 0.7 }, sc); c.material = chev; c.position.set(ox + cx + uz * s * 1.4, 0.03, oz + cz - ux * s * 1.4); c.rotation.y = yaw + s * 0.6; c.isPickable = false; c.freezeWorldMatrix(); } }
      for (; nextPost < acc + L; nextPost += 40) { const f = nextPost - acc, cx = ax + ux * f, cz = az + uz * f; for (const s of [-1, 1]) { const px = ox + cx + uz * s * 15, pz = oz + cz - ux * s * 15; const post = MeshBuilder.CreateCylinder("post", { diameter: 0.5, height: 4, tessellation: 8 }, sc); post.material = postMat; post.position.set(px, 2, pz); post.isPickable = false; post.freezeWorldMatrix(); const lamp = MeshBuilder.CreateSphere("plamp", { diameter: 1.1, segments: 8 }, sc); lamp.material = chev; lamp.position.set(px, 4.2, pz); lamp.isPickable = false; lamp.freezeWorldMatrix(); } }
      for (; nextWall < acc + L; nextWall += 12) { const f = nextWall - acc, cx = ax + ux * f, cz = az + uz * f; for (const s of [-1, 1]) { const sz2 = 3 + rnd() * 4, b2 = MeshBuilder.CreatePolyhedron("wallrock", { type: (rnd() * 6) | 0, size: sz2 }, sc); b2.material = rnd() < 0.3 ? dark : rock; b2.position.set(ox + cx + uz * s * (this.ROAD_HALF + 4 + rnd() * 3), sz2 * 0.4, oz + cz - ux * s * (this.ROAD_HALF + 4 + rnd() * 3)); b2.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); b2.isPickable = false; b2.freezeWorldMatrix(); } }
      acc += L;
    }
    const sign = MeshBuilder.CreatePlane("rsign", { width: 14, height: 3 }, sc); sign.position.set(ox, 8, oz + this.GAP0 - 8); sign.material = mat("#000000", "#ff7a1a");
    // scattered boulders (kept off the driving line)
    for (let i = 0; i < 260; i++) {
      const zz = -300 + rnd() * 1500, xx = (rnd() - 0.5) * 760; if (Math.abs(xx) < 20 || (zz > this.GAP0 - 20 && zz < this.GAP1 + 8) || (zz < this.RAMP0 + 30 && this.pathNear(xx, zz).d < this.ROAD_HALF + 14)) continue;
      const s = 1.5 + rnd() * 9, b = MeshBuilder.CreatePolyhedron("boulder", { type: (rnd() * 6) | 0, size: s }, sc); b.material = rnd() < 0.15 ? dark : rock;
      b.position.set(ox + xx, s * 0.4, oz + zz); b.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); b.freezeWorldMatrix(); b.isPickable = false;
      if (Math.abs(xx) > 25) g.colliders.push({ x0: ox + xx - s * 0.7, x1: ox + xx + s * 0.7, y0: 0, y1: s * 0.9, z0: oz + zz - s * 0.7, z1: oz + zz + s * 0.7 });
    }
    // Earth in the sky, small and blue, with the sun behind us
    const earth = MeshBuilder.CreateSphere("earth", { diameter: 220, segments: 32 }, sc); const em = new StandardMaterial("earthm", sc);
    em.emissiveTexture = this.earthTexture(); em.diffuseColor = Color3.Black(); em.disableLighting = true; earth.material = em; earth.position.set(-520, 360, 640); earth.infiniteDistance = true; earth.isPickable = false; earth.alwaysSelectAsActiveMesh = true; this.earth = earth;
    // a thin blue haze of atmosphere round it
    const cl = MeshBuilder.CreateSphere("earthc", { diameter: 232, segments: 20 }, sc); const cm = new StandardMaterial("earthcm", sc); cm.emissiveColor = new Color3(0.35, 0.62, 1); cm.diffuseColor = Color3.Black(); cm.alpha = 0.2; cm.disableLighting = true; cm.backFaceCulling = false; cl.material = cm; cl.parent = earth; cl.isPickable = false;
    g.colliders.push({ x0: ox - 460, x1: ox + 460, y0: -5, y1: 40, z0: oz + this.GAP0, z1: oz + this.GAP1 });   // nobody walks into the canyon
    this.buildWreck(mat);
    this.buildArmadillo(mat);
    this.buildAliens();
    // Harry's site, past the canyon, with the Freedom standing next to it
    g.buildAsteroidSite(ox, oz + this.SITE_Z);
    g.arm.console = v3(ox + 4, 1.8, oz + this.SITE_Z + 4.6);
    const fr = g.rig.shuttleState.node.clone("freedom", null)!; fr.setEnabled(true); fr.position.set(ox + 92, 0.2, oz + this.SITE_Z - 100); fr.rotation.set(0, 0, 0); this.freedom = fr;
    const hh = new Human(sc, { shirt: "#e07010", pants: "#d0d0d0", hat: null, skin: "#d9a77f", scale: 1.04 });
    hh.root.position.set(ox - 3.5, 0.5, oz + this.SITE_Z + 3); hh.root.rotation.y = Math.PI; g.armCrew.push(hh); this.harry = hh;
    for (const h of g.armCrew as Human[]) h.setSuit(true);
  }

  private buildWreck(mat: (hex: string, em?: string) => StandardMaterial) {
    const g = this.g, sc = g.scene, { x: ox, z: oz } = this.O;
    const hull = mat("#d8dbe0"), burnt = mat("#2a2623"), fire = mat("#000000", "#ff6a1a"); fire.disableLighting = true;
    const bit = (m: StandardMaterial, w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { const b = MeshBuilder.CreateBox("wreck", { width: w, height: h, depth: d }, sc); b.material = m; b.position.set(ox + x, y, oz + z); b.rotation.set(rx, ry, rz); b.isPickable = false; return b; };
    const fus = MeshBuilder.CreateCylinder("wfus", { diameter: 5, height: 16, tessellation: 14 }, sc); fus.material = hull; fus.rotation.z = Math.PI / 2 - 0.25; fus.rotation.y = 0.4; fus.position.set(ox - 10, 2.6, oz - 14); fus.isPickable = false;
    bit(burnt, 4.2, 4.2, 6, -3, 1.4, -17, 0.2, 0.3, 0.1); bit(hull, 9, 0.4, 5, -13, 3.5, -9, 0.3, 0.6, 0.35); bit(hull, 7, 0.4, 4, -9, 1.2, -22, -0.2, 0.2, -0.3); bit(burnt, 0.5, 6, 3, -17, 3.4, -18, 0, 0, 0.5); bit(hull, 2.5, 2, 2.5, 2, 0.8, -10, 0.4, 0.5, 0.2);
    this.sparks = [];
    for (const [x, z] of [[-6, -12], [-14, -16], [-3, -16], [-9, -8]]) { const f = MeshBuilder.CreateBox("wfire", { width: 1.4, height: 2.2, depth: 1.4 }, sc); f.material = fire; f.position.set(ox + x, 1.4, oz + z); f.isPickable = false; this.sparks.push(f); }
    g.colliders.push({ x0: ox - 18, x1: ox - 2, y0: 0, y1: 5, z0: oz - 24, z1: oz - 6 });
    // Bear and Lev, in suits, standing by the Armadillo
    for (const [who, x, z] of [["bear", 4, 8], ["lev", -4, 10]] as [string, number, number][]) {
      const h = new Human(sc, { shirt: who === "bear" ? "#c4561a" : "#2a4a7a", pants: "#d0d0d0", hat: null, skin: "#d9a77f", vest: false, scale: who === "bear" ? 1.06 : 0.98 }); h.setSuit(true);
      h.root.position.set(ox + x, 0.5, oz + z); h.root.rotation.y = Math.PI * 0.8; (g.armCrew as Human[]).push(h);
      if (who === "bear") this.bear = h; else this.lev = h;
      this.crew.push(h);
    }
    for (const [shirt, x, z, sc2] of [["#7a2a8a", 2, 6, 0.96], ["#2a7a4a", -2, 7, 1.0], ["#8a6a2a", 6, 11, 1.02]] as [string, number, number, number][]) {   // Chick, Max and Rockhound
      const h = new Human(sc, { shirt, pants: "#d0d0d0", hat: null, skin: "#d9a77f", vest: false, scale: sc2 }); h.setSuit(true);
      h.root.position.set(ox + x, 0.5, oz + z); h.root.rotation.y = Math.PI * 0.7; (g.armCrew as Human[]).push(h); this.crew.push(h);
    }
  }

  /** the Armadillo: a six-wheeled armored drill truck with a derrick on the back and thruster rockets under the tail (forward is +z) */
  private buildArmadillo(mat: (hex: string, em?: string) => StandardMaterial) {
    const g = this.g, sc = g.scene, { x: ox, z: oz } = this.O;
    const root = new TransformNode("armadillo", sc); this.arm = root; this.derrick = [];
    const W = mat("#e9edf1"), O = mat("#e07010"), K = mat("#202428"), S = mat("#8a9099");
    const gl = new StandardMaterial("armglass", sc); gl.diffuseColor = new Color3(0.55, 0.75, 0.9); gl.alpha = 0.45; gl.specularColor = new Color3(1, 1, 1);
    const hl = mat("#000000", "#fff3c0"); hl.disableLighting = true;
    const box = (m: StandardMaterial, w: number, h: number, d: number, x: number, y: number, z: number, rx = 0) => { const b = MeshBuilder.CreateBox("arm", { width: w, height: h, depth: d }, sc); b.material = m; b.parent = root; b.position.set(x, y, z); b.rotation.x = rx; b.isPickable = false; return b; };
    const cyl = (m: StandardMaterial, dia: number, h: number, x: number, y: number, z: number, ax: "x" | "y" | "z" = "y", dTop?: number) => { const c = MeshBuilder.CreateCylinder("arm", { diameterTop: dTop ?? dia, diameterBottom: dia, height: h, tessellation: 16 }, sc); c.material = m; c.parent = root; c.position.set(x, y, z); if (ax === "x") c.rotation.z = Math.PI / 2; if (ax === "z") c.rotation.x = Math.PI / 2; c.isPickable = false; return c; };
    box(W, 3.4, 1.3, 7, 0, 1.55, -0.3); box(O, 3.42, 0.25, 7.02, 0, 1.15, -0.3);                      // hull and its orange belt
    box(W, 2.9, 0.8, 1.8, 0, 1.45, 3.9, 0.12);                                                         // sloped nose
    box(gl, 2.6, 1.1, 2.6, 0, 2.75, 1.7); box(K, 2.8, 0.12, 2.8, 0, 3.35, 1.7);                       // cab and roof
    for (const s of [-1, 1]) { box(K, 0.1, 1.2, 0.1, s * 1.3, 2.75, 0.45); box(K, 0.1, 1.2, 0.1, s * 1.3, 2.75, 2.95); }
    for (const s of [-1, 1]) { const l = MeshBuilder.CreateBox("armhl", { width: 0.5, height: 0.25, depth: 0.1 }, sc); l.material = hl; l.parent = root; l.position.set(s * 1.0, 1.7, 4.75); }
    for (const s of [-1, 1]) for (const z of [-0.05, 0]) void z;
    // derrick on the back: four legs, a crown, and a drill pipe down the middle
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const b = MeshBuilder.CreateCylinder("armleg", { diameter: 0.18, height: 8.4, tessellation: 6 }, sc); b.material = O; b.parent = root; b.position.set(sx * 0.7, 6.2, -2.4 + sz * 0.7); b.isPickable = false; this.derrick.push(b); }
    this.derrick.push(box(O, 1.9, 0.5, 1.9, 0, 10.4, -2.4), cyl(S, 0.28, 8.5, 0, 6.3, -2.4));
    for (const m of this.derrick) m.setEnabled(false);   // stowed: it only goes up at the drill site
    // six wheels
    this.wheels = [];
    for (const sx of [-1, 1]) for (const z of [3.1, 0.2, -2.9]) {
      const w = new TransformNode("armwheel", sc); w.parent = root; w.position.set(sx * 2.05, 0.8, z);
      const tire = MeshBuilder.CreateCylinder("armtire", { diameter: 1.6, height: 0.8, tessellation: 18 }, sc); tire.material = K; tire.rotation.z = Math.PI / 2; tire.parent = w; tire.isPickable = false;
      const hub = MeshBuilder.CreateCylinder("armhub", { diameter: 0.7, height: 0.85, tessellation: 10 }, sc); hub.material = S; hub.rotation.z = Math.PI / 2; hub.parent = w; hub.isPickable = false;
      this.wheels.push(w);
    }
    // thruster rockets under the tail, with flames that light up when you fire them
    this.thrustFlames = [];
    for (const s of [-1, 1]) {
      cyl(K, 0.9, 1.3, s * 1.0, 1.4, -4.1, "z", 0.5);
      const f = MeshBuilder.CreateCylinder("armflame", { diameterTop: 0.8, diameterBottom: 0.1, height: 1, tessellation: 10 }, sc);
      const fm = new StandardMaterial("armfm", sc); fm.disableLighting = true; fm.emissiveColor = new Color3(1, 0.65, 0.2); fm.alpha = 0.9; fm.backFaceCulling = false; fm.fogEnabled = false;
      f.material = fm; f.parent = root; f.rotation.x = Math.PI / 2; f.position.set(s * 1.0, 1.4, -4.8); f.scaling.set(1, 0.0001, 1); f.isPickable = false; this.thrustFlames.push(f);
    }
    // gray dust puffs thrown up by the wheels
    this.dust = [];
    for (let i = 0; i < 28; i++) {
      const m = new StandardMaterial("dustm", sc); m.diffuseColor = new Color3(0.55, 0.52, 0.5); m.emissiveColor = new Color3(0.2, 0.19, 0.18); m.alpha = 0; m.disableLighting = false; m.specularColor = Color3.Black();
      const p = MeshBuilder.CreateSphere("dust", { diameter: 1, segments: 6 }, sc); p.material = m; p.isPickable = false; p.setEnabled(false); this.dust.push({ mesh: p, mat: m, age: 9 });
    }
    root.position.set(ox + 6, 0, oz + 16); root.rotation.y = Math.PI * 0.1;
    this.armPos = v3(ox + 6, 1.4, oz + 16);
    g.colliders.push({ x0: ox + 3.5, x1: ox + 8.5, y0: 0, y1: 3.4, z0: oz + 11, z1: oz + 21 });
  }

  // ------------------------------------------------------------------------------------------------ driving
  private groundY(zr: number): number {
    for (const [z0, z1, h] of this.KICKERS) if (zr >= z0 && zr < z1) return ((zr - z0) / (z1 - z0)) * h;
    if (zr < this.RAMP0) return 0;
    if (zr < this.GAP0) return ((zr - this.RAMP0) / (this.GAP0 - this.RAMP0)) * this.RAMP_H;
    if (zr < this.GAP1) return -100;
    return 0;
  }
  startDrive() {
    const g = this.g, d = this.d;
    g.player.enabled = false; g.player.ride = true; g.player.third = false; g.player.body.root.setEnabled(false); g.player.unlock();
    d.x = this.arm.position.x - this.O.x; d.z = this.arm.position.z - this.O.z; d.y = 0; d.yaw = 0; d.speed = 0; d.vy = 0; d.fuel = 1; d.thrusting = false; d.onRamp = false;
    this.mode = "drive"; this.camPos = null; this.hud.style.display = "block"; g.player.lock();
    // A.J. takes the wheel (front left), Bear rides shotgun, Lev squeezes in the back: all seated inside the cab
    const seat = (h: Human, x: number, z: number) => { h.root.parent = this.arm; h.root.position.set(x, 1.6, z); h.root.rotation.set(0, 0, 0); h.seated = true; h.root.setEnabled(true); };
    seat(g.player.body, -0.62, 2.35); g.player.bodyHold = true; g.player.body.root.setEnabled(true);
    const spots: [number, number][] = [[0.62, 2.35], [-0.62, 0.9], [0.62, 0.9], [-0.62, -0.5], [0.62, -0.5]];   // the rest of the crew pile in behind
    this.crew.forEach((h, i) => { const s = spots[i % spots.length]; seat(h, s[0], s[1]); });
    this.boarders = [];
    g.ui.toast("ARMADILLO", "W gas · A/D steer · SPACE thrusters, on the ground for a boost or in the air for lift");
    g.radio("harry", "There's a canyon between us, A.J. Hit that ramp as fast as she'll go and light the thrusters!", 9000);
  }

  private driveStep(dt: number) {
    const g = this.g, d = this.d, k = this.keys;
    const fwd = (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0);
    const steer = (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0);
    const gy = this.groundY(d.z), grounded = d.y <= gy + 0.04 && d.vy <= 0.5 && gy > -50;
    this.showBoost(!grounded && d.fuel > 0.02);
    d.thrusting = false;
    if (!grounded && k.has("Space") && d.fuel > 0) this.shakeAmt = Math.max(this.shakeAmt, 0.06);
    if (grounded) {
      d.y = gy;
      // a heavy truck: it pulls hard off the line, scrubs speed when you lift, and turns tighter the slower it goes
      const pull = d.speed < 14 ? 15 : d.speed < 30 ? 11 : 8;
      if (fwd > 0) d.speed += pull * dt; else if (fwd < 0) d.speed -= (d.speed > 0 ? 30 : 12) * dt; else d.speed *= Math.exp(-0.45 * dt);
      if (k.has("Space") && d.fuel > 0.02) { d.speed += 30 * dt; d.fuel = Math.max(0, d.fuel - dt / 4.5); d.thrusting = true; }   // thrusters on the ground: a boost
      d.speed = Math.max(-9, Math.min(d.thrusting ? 62 : 44, d.speed));
      d.yaw += steer * (1.15 - Math.min(0.8, Math.abs(d.speed) / 52)) * dt * (d.speed >= 0 ? 1 : -1) * Math.min(1, Math.abs(d.speed) / 3);
      if (!d.thrusting) d.fuel = Math.min(1, d.fuel + 0.5 * dt); d.vy = 0;
    } else {
      d.vy -= 9 * dt;
      if (k.has("Space") && d.fuel > 0) { d.vy += 19 * dt; d.fuel = Math.max(0, d.fuel - dt / 3.0); d.thrusting = true; }
      d.yaw += steer * 0.35 * dt;
    }
    // leaving the end of the ramp: the slope sets the climb
    const nx = d.x + Math.sin(d.yaw) * d.speed * dt, nz = d.z + Math.cos(d.yaw) * d.speed * dt, ngy = this.groundY(nz);
    if (grounded && ngy < d.y - 0.3) {
      const kick = this.KICKERS.find(([z0, z1]) => d.z >= z0 && d.z < z1);
      const slope = kick ? kick[2] / (kick[1] - kick[0]) : this.RAMP_H / (this.GAP0 - this.RAMP0);
      d.vy = Math.max(0, d.speed) * slope;
    }
    const prevY = d.y;
    d.x = Math.max(-320, Math.min(320, nx)); d.z = nz; d.y += d.vy * dt;
    if (d.y < 1.5 && d.z < this.RAMP0 + 6) {
      const pn = this.pathNear(d.x, d.z); this.roadSeg = pn.i;
      if (pn.d > this.ROAD_HALF) {   // off the road: the boulder wall and loose rock slow you and shove you back
        const k = (pn.d - this.ROAD_HALF) / pn.d; d.x += (pn.nx - d.x) * k; d.z += (pn.nz - d.z) * k; d.speed *= 1 - Math.min(0.5, 2.2 * dt); this.shakeAmt = Math.max(this.shakeAmt, 0.2);
        if (this.roadHint <= 0) { this.roadHint = 6; g.ui.toast("OFF THE ROAD", "Stay between the lit posts: the way is through the hairpins, then the straight to the ramp."); }
      }
    }
    this.roadHint -= dt;
    const g2 = this.groundY(d.z);
    if (g2 > -50 && d.y <= g2 && d.vy <= 0) {
      if (prevY >= g2 - 0.15) { if (d.vy < -13) { g.ui.toast("HARD LANDING", "The Armadillo takes a beating"); this.shakeAmt = 0.4; } d.y = g2; d.vy = 0; }
      else if (d.z >= this.GAP1 - 0.5 && d.z < this.GAP1 + 8) { d.y = -47; this.shakeAmt = 0.6; }   // came in below the far lip: that is the canyon wall
      else { d.y = g2; d.vy = 0; }                                               // anywhere else (the kickers) you just touch down on the slope
    }
    if (d.y < -46) {
      g.ui.toast("INTO THE CANYON", "Back to the start of the straight. Hit it faster and use the thrusters.");
      g.radio("bear", "We didn't make it. Okay. Okay. Back up and go again, A.J.", 7000);
      d.x = 0; d.z = 318; d.y = 0; d.speed = 0; d.vy = 0; d.yaw = 0; d.fuel = 1; this.shakeAmt = 0.5;   // back to the start of the long straight: just the jump again
    }
    if (d.z > this.GAP1 && d.vy === 0 && !this.flags_cleared) { this.flags_cleared = true; g.ui.toast("YOU MADE IT", "Across the canyon!"); g.radio("bear", "YEAH! A.J.! That's how you do it!", 7000); g.radio("harry", "I see you, kid! Bring it in!", 7000); }
    this.arm.position.set(this.O.x + d.x, d.y, this.O.z + d.z); this.arm.rotation.y = d.yaw; this.arm.rotation.x = Math.max(-0.5, Math.min(0.5, -d.vy * 0.03));
    const spin = d.speed * dt / 0.8; this.wheels.forEach((w) => { w.rotation.x += spin; });
    g.player.body.animate(dt, 0);
    this.dustT += dt;
    if (grounded && Math.abs(d.speed) > 6 && this.dustT > 0.045) {
      this.dustT = 0;
      for (const sx of [-1, 1]) {
        const p = this.dust[this.dustI++ % this.dust.length]; p.age = 0; p.mesh.setEnabled(true);
        const bx = Math.sin(d.yaw), bz = Math.cos(d.yaw), rx = Math.cos(d.yaw), rz = -Math.sin(d.yaw);
        p.mesh.position.set(this.O.x + d.x - bx * 3.4 + rx * sx * 2.1, d.y + 0.5, this.O.z + d.z - bz * 3.4 + rz * sx * 2.1);
      }
    }
    for (const p of this.dust) { if (p.age > 1.4) { if (p.mesh.isEnabled()) p.mesh.setEnabled(false); continue; } p.age += dt; const u = p.age / 1.4; p.mesh.scaling.setAll(0.8 + u * 2.6); p.mesh.position.y += dt * 0.9; p.mat.alpha = 0.2 * (1 - u); }
    // suspension: a little roll and bounce on the ground, more with speed
    if (grounded) { this.arm.position.y += Math.sin(performance.now() * 0.017) * 0.03 * Math.min(1, Math.abs(d.speed) / 30); this.arm.rotation.z = Math.sin(performance.now() * 0.011) * 0.018 * Math.min(1, Math.abs(d.speed) / 30) - steer * Math.min(1, Math.abs(d.speed) / 40) * 0.05; }
    this.thrustFlames.forEach((f) => { const L = d.thrusting ? 3.2 + Math.random() * 1.2 : 0.0001; f.scaling.set(1, L, 1); f.position.z = -4.4 - L / 2; });
    // arrival at Harry's site
    if (d.z >= this.SITE_Z - 24 && d.y <= 0.05) this.stopDrive();
    this.lastDrive = d.speed;
  }
  private flags_cleared = false;

  /** from where you climb out: look at the drill console, which is the next job */
  private yawToConsole() { return Math.atan2(2, 12.6); }
  private stopDrive() {
    for (const m of this.derrick) m.setEnabled(true);   // raise the derrick at the site
    const g = this.g;
    this.mode = "site"; this.arrived = true; this.hud.style.display = "none";
    this.arm.position.set(this.O.x + 8, 0, this.O.z + this.SITE_Z - 16); this.arm.rotation.set(0, Math.PI * 0.2, 0);
    g.player.ride = false; g.player.body.root.setEnabled(true); g.player.third = true; g.player.enabled = true; g.player.cam.fov = 0.95; this.camPos = null;
    for (const p of this.dust) p.mesh.setEnabled(false);
    g.player.body.root.parent = null; g.player.body.seated = false; g.player.bodyHold = false;
    this.crew.forEach((h, i) => { h.root.parent = null; h.seated = false; h.root.setEnabled(true); h.root.position.set(this.O.x + 8 - 3 + (i % 3) * 2.2, 0.5, this.O.z + this.SITE_Z - 16 - 2 + Math.floor(i / 3) * 2); this.boarders.push({ h, sp: 7.5 + (i % 3) * 0.4, done: false }); });
    setTimeout(() => this.g.radio("bear", "Everybody with me! We'll get the Freedom fired up. A.J., Harry: don't be long!", 8000), 1200);
    g.player.teleport(this.O.x + 2, 0.6, this.O.z + this.SITE_Z - 8, this.yawToConsole()); g.player.pitch = 0.12; g.player.lock();
    g.radio("harry", "A.J.! Thank God. Get on that console and make that hole. Eight hundred feet. Not one foot less.", 10000);
  }

  /** where the objective arrow should point while you are crossing the asteroid */
  /** on foot and somewhere you cannot get back from (down the canyon, off the rock, or not on the asteroid at all)? put you back on your side of it */
  rescueIfLost() {
    if (this.mode !== "walk" && this.mode !== "site" && this.mode !== "run") return;
    const p = this.g.player, x = p.pos.x - this.O.x, z = p.pos.z - this.O.z;
    if (p.pos.y > -4 && Math.abs(x) < 440 && z > -340 && z < this.GAP1 + 490) return;
    const farSide = this.mode !== "walk" || z > (this.GAP0 + this.GAP1) / 2;
    if (farSide) p.teleport(this.O.x + 2, 0.6, this.O.z + this.SITE_Z - 8, this.yawToConsole()); else p.teleport(this.O.x, 0.6, this.O.z + 24, 0);
    this.g.ui.toast("HAULED BACK", "Somebody grabbed you by the suit.");
  }
  /** what the mini map needs out here: where you are (the Armadillo while driving) and the lie of the course, in world meters */
  mapData(): { x: number; z: number; yaw: number; road: [number, number][]; half: number; ramp: number; gap0: number; gap1: number; ox: number; site: [number, number] } | null {
    if (this.mode !== "walk" && this.mode !== "drive" && this.mode !== "site" && this.mode !== "run") return null;
    const O = this.O, p = this.g.player, drive = this.mode === "drive";
    return { x: drive ? O.x + this.d.x : p.pos.x, z: drive ? O.z + this.d.z : p.pos.z, yaw: drive ? this.d.yaw : p.yaw, road: this.PATH.map(([x, z]) => [O.x + x, O.z + z] as [number, number]), half: this.ROAD_HALF, ramp: O.z + this.RAMP0, gap0: O.z + this.GAP0, gap1: O.z + this.GAP1, ox: O.x, site: [O.x, O.z + this.SITE_Z] };
  }
  /** a flashing thruster button while the Armadillo is in the air (it works if you press or tap it, too) */
  private boostEl: HTMLButtonElement | null = null;
  private showBoost(on: boolean) {
    if (!this.boostEl) {
      if (!on) return;
      const st = document.createElement("style"); st.textContent = "@keyframes boostflash { 50% { background:#fff; color:#c4231c; transform:translateX(-50%) scale(1.1); } }"; document.head.appendChild(st);
      const b = document.createElement("button"); b.style.cssText = "position:fixed;left:50%;top:30%;transform:translateX(-50%);z-index:12;display:none;padding:14px 26px;font:900 20px system-ui,sans-serif;letter-spacing:1px;color:#fff;background:#ff5a14;border:4px solid #000;border-radius:10px;cursor:pointer;animation:boostflash .36s steps(1) infinite;touch-action:none";
      b.textContent = document.body.classList.contains("touch") ? "HOLD: THRUSTERS" : "HOLD SPACE: THRUSTERS";
      b.addEventListener("pointerdown", (ev) => { ev.preventDefault(); this.keys.add("Space"); });
      for (const n of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(n, () => this.keys.delete("Space"));
      document.body.appendChild(b); this.boostEl = b;
    }
    const was = this.boostEl.style.display !== "none"; if (was !== on) this.boostEl.style.display = on ? "block" : "none";
  }
  /** secret neighbors round Harry's rig: little green people peeking out from behind rocks, and a parked saucer. Walk up to one and see */
  private aliens: { root: TransformNode; x: number; z: number; ph: number; gone: number }[] = [];
  private saucer: { root: TransformNode; vy: number; gone: boolean } | null = null;
  private buildAliens() {
    const sc = this.g.scene, { x: ox, z: oz } = this.O, SZ = oz + this.SITE_Z;
    const mat = (hex: string, em?: string) => { const m = new StandardMaterial("alienm" + hex, sc); m.diffuseColor = Color3.FromHexString(hex); m.specularColor = new Color3(0.15, 0.15, 0.15); if (em) m.emissiveColor = Color3.FromHexString(em); return m; };
    const skin = mat("#6fd86a", "#14320f"), eye = mat("#050608"), glow = mat("#b8ff6a", "#b8ff6a"), hull = mat("#aab4c4", "#1c2430"), dome = mat("#5fe0ff", "#1b7a90"), rock = mat("#4a4540");
    const put = (m: Mesh, par: TransformNode, mm: StandardMaterial, x: number, y: number, z: number) => { m.parent = par; m.position.set(x, y, z); m.material = mm; m.isPickable = false; return m; };
    for (const [dx, dz] of [[-27, 9], [31, -13], [-18, -30], [24, 26], [-44, -6]]) {
      const x = ox + dx, z = SZ + dz, root = new TransformNode("alien", sc); root.position.set(x, 0, z);
      put(MeshBuilder.CreateCylinder("albody", { diameterTop: 0.24, diameterBottom: 0.42, height: 0.6, tessellation: 10 }, sc), root, skin, 0, 0.45, 0);
      const head = put(MeshBuilder.CreateSphere("alhead", { diameter: 0.62, segments: 12 }, sc), root, skin, 0, 1.05, 0); head.scaling.set(1.05, 0.95, 0.9);
      for (const s of [-1, 1]) {
        const e2 = put(MeshBuilder.CreateSphere("aleye", { diameter: 0.2, segments: 8 }, sc), root, eye, s * 0.13, 1.08, 0.25); e2.scaling.set(0.8, 1.2, 0.5); e2.rotation.z = s * 0.35;
        put(MeshBuilder.CreateCylinder("alant", { diameter: 0.025, height: 0.3, tessellation: 5 }, sc), root, skin, s * 0.14, 1.45, 0).rotation.z = -s * 0.4;
        put(MeshBuilder.CreateSphere("altip", { diameter: 0.08, segments: 6 }, sc), root, glow, s * 0.2, 1.59, 0);
        put(MeshBuilder.CreateCylinder("alarm", { diameter: 0.07, height: 0.42, tessellation: 6 }, sc), root, skin, s * 0.24, 0.55, 0).rotation.z = s * 0.5;
      }
      // the rock each one hides behind (between it and the rig)
      const toRig = Math.atan2(ox - x, SZ - z), rk = MeshBuilder.CreatePolyhedron("alrock", { type: 2, size: 0.75 }, sc); rk.material = rock; rk.position.set(x + Math.sin(toRig) * 1.1, 0.45, z + Math.cos(toRig) * 1.1); rk.rotation.set(dx * 0.1, dz * 0.1, 0.4); rk.isPickable = false;
      this.aliens.push({ root, x, z, ph: Math.abs(dx + dz), gone: 0 });
    }
    // the saucer, parked a way off where nobody on the rig would look
    const root = new TransformNode("saucer", sc); root.position.set(ox - 78, 1.6, SZ + 34);
    put(MeshBuilder.CreateSphere("ufo", { diameter: 9, segments: 20 }, sc), root, hull, 0, 0, 0).scaling.set(1, 0.22, 1);
    put(MeshBuilder.CreateSphere("ufodome", { diameter: 3.6, segments: 14 }, sc), root, dome, 0, 0.8, 0).scaling.set(1, 0.75, 1);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; put(MeshBuilder.CreateSphere("ufolamp", { diameter: 0.5, segments: 6 }, sc), root, glow, Math.cos(a) * 3.9, -0.25, Math.sin(a) * 3.9); }
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; put(MeshBuilder.CreateCylinder("ufoleg", { diameter: 0.2, height: 1.7, tessellation: 6 }, sc), root, hull, Math.cos(a) * 2.6, -1.0, Math.sin(a) * 2.6); }
    this.saucer = { root, vy: 0, gone: false };
  }
  private alienStep(dt: number) {
    if (this.mode !== "walk" && this.mode !== "site" && this.mode !== "drive" && this.mode !== "run") return;
    const g = this.g, p = g.player.pos, t = performance.now() * 0.001;
    for (const a of this.aliens) {
      if (a.gone > 0) { a.root.position.y -= dt * 2.4; a.gone -= dt; if (a.gone <= 0) a.root.setEnabled(false); continue; }
      if (!a.root.isEnabled()) continue;
      const d = Math.hypot(p.x - a.x, p.z - a.z);
      a.root.position.y = -0.55 + Math.max(0, Math.sin(t * 0.9 + a.ph)) * 0.6;   // peek up over the rock, duck, peek
      a.root.rotation.y = Math.atan2(p.x - a.x, p.z - a.z);
      if (this.mode !== "drive" && d < 4.5) {
        a.gone = 1; g.sfx.good(); g.award("alien");
        g.ui.toast("CLOSE ENCOUNTER", ["\"TAKE ME TO YOUR TOOLPUSHER.\"", "\"YOU ARE DRILLING INTO OUR BASEMENT.\"", "\"DO YOU HAVE ANY TACOS?\"", "\"WE DID NOT SEE ANYTHING. NEITHER DID YOU.\"", "\"YOUR WEIGHT ON BIT IS TOO HIGH.\""][Math.floor(Math.random() * 5)]);
        g.radio("harry", "Did that rock just talk to you? Never mind. Don't tell NASA.", 5000);
      }
    }
    const u = this.saucer;
    if (u && u.root.isEnabled()) {
      u.root.rotation.y += dt * (u.gone ? 6 : 0.4);
      if (u.gone) { u.vy += dt * 14; u.root.position.y += u.vy * dt; if (u.root.position.y > 160) u.root.setEnabled(false); }
      else if (Math.hypot(p.x - u.root.position.x, p.z - u.root.position.z) < 14) { u.gone = true; g.sfx.horn(); g.award("alien"); g.ui.toast("THE SAUCER", "It was parked. Now it is leaving, in a hurry, with its dome light on."); }
    }
  }
  siteTarget(): Vector3 {
    if (this.mode === "drive" && this.d.z < this.RAMP0 - 20) { const i = Math.min(this.PATH.length - 1, this.roadSeg + 3), [px, pz] = this.PATH[i]; return v3(this.O.x + px, 1, this.O.z + pz); }   // the next bend of the road
    return v3(this.O.x, 1, this.O.z + this.SITE_Z);
  }

  // ------------------------------------------------------------------------------------------------ the drill-site events
  gasPocket() {
    const g = this.g;
    g.ui.toast("GAS POCKET!", "Everything shakes");
    this.gasBlow(); g.sfx.horn(); g.sim.hit(8);
    g.sim.s.mode = "shutin";
    g.radio("harry", "GAS POCKET! I've got the BOP shut. A.J., get on that choke and bring her out easy!", 7000);
    // a moment to take it in, then the choke panel is in your face (after any pause)
    const open = () => { if (!g.astMode) return; if (g.paused) { setTimeout(open, 500); return; } startGasKill(g); };
    setTimeout(open, 2200);
  }
  /** the flash and the heave when gas comes at the rig */
  gasBlow() {
    this.shakeAmt = 0.8; this.g.sfx.thud();
    $("fade").style.transition = "opacity .1s"; $("fade").style.background = "#ffb060"; $("fade").style.opacity = "0.85";
    setTimeout(() => { $("fade").style.transition = "opacity .6s"; $("fade").style.opacity = "0"; $("fade").style.background = "#000"; }, 260);
  }
  gasShake() { this.shakeAmt = Math.max(this.shakeAmt, 0.55); this.g.sfx.thud(); }

  /** debris from the storm: a thump, a pressure spike and a bit of motor damage */
  debrisHit() {
    const g = this.g;
    this.shakeAmt = Math.max(this.shakeAmt, 0.55); g.sfx.thud();
    g.sim.hit(6);
    g.radio("harry", ["Debris! Check your motor, A.J.!", "That one rang the whole rig. Watch your pressure.", "Rock's coming down on the site. Keep her turning.", "Storm's on us. Stay on the console, son."][(Math.random() * 4) | 0], 5000);
  }

  /** at 800 ft the storm smashes the remote detonator: the bomb goes down by hand, and then it is a run for the ship */
  detonatorFails() {
    const g = this.g;
    this.shakeAmt = 0.7; g.sfx.horn();
    g.ui.toast("ASTEROID STORM", "Debris is hitting the site");
    g.radio("nasa", "Harry, you've hit eight hundred! But the storm has smashed the remote detonator signal.", 8000);
    setTimeout(() => g.radio("harry", "Then it's a two-man job, A.J. You lower the bomb, I hook up the manual trigger and hold it until you're clear. Get over to the hole!", 11000), 3200);
  }
  /** the bomb is down: sprint for the Freedom while the asteroid comes apart round you */
  startRun() {
    const g = this.g;
    this.mode = "run"; this.runOn = true; this.runDone = false; this.runT = 42; this.blastT = 1.2; this.stun = 0; this.clearBlasts();
    g.player.speedMul = 1; this.hud.style.display = "block"; this.shakeAmt = 0.8; g.sfx.horn(); g.sfx.thud();
    if (this.harry) { this.harry.root.setEnabled(true); this.harry.root.position.set(this.O.x - 3.5, 0.5, this.O.z + this.SITE_Z + 3); this.harry.root.rotation.y = Math.atan2(this.shipPos().x - this.O.x, this.shipPos().z - this.O.z - this.SITE_Z); }
    g.ui.toast("BOMB ARMED", "Run for the Freedom");
    g.radio("harry", "Bomb's down and I've got the trigger! GO, A.J.! RUN! The ship's that way and she won't wait!", 8000);
    if (!this.cracks) { this.cracks = true; this.buildCracks(); }
  }
  private buildCracks() {
    const g = this.g, sc = g.scene, a = this.holePos(), b = this.shipPos(), m = new StandardMaterial("crackm", sc); m.emissiveColor = Color3.FromHexString("#ff5a14"); m.diffuseColor = Color3.Black(); m.disableLighting = true;
    for (let i = 0; i < 26; i++) {
      const t = 0.06 + (i / 26) * 0.9, cx = a.x + (b.x - a.x) * t + (Math.random() - 0.5) * 30, cz = a.z + (b.z - a.z) * t + (Math.random() - 0.5) * 30;
      const c = MeshBuilder.CreateBox("crack", { width: 0.35 + Math.random() * 0.4, height: 0.04, depth: 6 + Math.random() * 10 }, sc); c.material = m; c.position.set(cx, 0.05, cz); c.rotation.y = Math.random() * 3; c.isPickable = false;
    }
  }
  private clearBlasts() { for (const bl of this.blasts) { bl.mark.dispose(); bl.ball?.dispose(); bl.mat?.dispose(); } this.blasts = []; }
  private spawnBlast(x: number, z: number) {
    const sc = this.g.scene, mark = MeshBuilder.CreateDisc("bmark", { radius: 5, tessellation: 28 }, sc), mat = new StandardMaterial("bmm", sc);
    mat.emissiveColor = Color3.FromHexString("#ff2a10"); mat.diffuseColor = Color3.Black(); mat.disableLighting = true; mat.alpha = 0.5; mark.material = mat;
    mark.rotation.x = Math.PI / 2; mark.position.set(x, 0.08, z); mark.isPickable = false;
    this.blasts.push({ x, z, t: 0, mark, ball: null, mat, boomed: false });
  }
  private runStep(dt: number) {
    const g = this.g, p = g.player, ship = this.shipPos(), px = p.pos.x, pz = p.pos.z;
    let dx = ship.x - px, dz = ship.z - pz; const dist = Math.hypot(dx, dz) || 1; dx /= dist; dz /= dist;
    this.runT -= dt; this.stun = Math.max(0, this.stun - dt); p.speedMul = this.stun > 0 ? 0.3 : 1;
    this.shakeAmt = Math.max(this.shakeAmt, 0.12);
    // blasts: marked on the ground first, then they go off
    this.blastT -= dt;
    if (this.blastT <= 0 && dist > 16) {
      this.blastT = 0.65 + Math.random() * 0.7;
      const ahead = 8 + Math.random() * 20, side = (Math.random() - 0.5) * 18;
      this.spawnBlast(px + dx * ahead - dz * side, pz + dz * ahead + dx * side);
    }
    for (const bl of this.blasts) {
      bl.t += dt;
      if (!bl.boomed) {
        bl.mark.visibility = 0.35 + 0.4 * Math.abs(Math.sin(bl.t * 16));
        if (bl.t >= 0.95) {
          bl.boomed = true; bl.mark.visibility = 0;
          const ball = MeshBuilder.CreateSphere("bball", { diameter: 2, segments: 10 }, g.scene), bm = new StandardMaterial("bbm", g.scene); bm.emissiveColor = Color3.FromHexString("#ff9a30"); bm.diffuseColor = Color3.Black(); bm.disableLighting = true; bm.alpha = 0.9;
          ball.material = bm; ball.position.set(bl.x, 1.2, bl.z); ball.isPickable = false; bl.ball = ball; bl.mat = bm;
          const d = Math.hypot(px - bl.x, pz - bl.z);
          this.shakeAmt = Math.max(this.shakeAmt, Math.min(0.9, 0.2 + 22 / (d + 6)));
          if (d < 40) g.sfx.thud();
          if (d < 5.2) { this.stun = 1.3; p.vel.y = 5; g.sfx.bad(); if (Math.random() < 0.5) g.radio("harry", ["A.J.! Get up! GET UP!", "Keep moving, son! Keep moving!", "Don't look back! RUN!"][(Math.random() * 3) | 0], 3500); $("fade").style.transition = "opacity .05s"; $("fade").style.background = "#ffb060"; $("fade").style.opacity = "0.7"; setTimeout(() => { $("fade").style.transition = "opacity .5s"; $("fade").style.opacity = "0"; $("fade").style.background = "#000"; }, 120); }
        }
      } else if (bl.ball && bl.mat) {
        const k = Math.min(1, (bl.t - 0.95) / 0.55); bl.ball.scaling.setAll(1 + k * 4.2); bl.mat.alpha = 0.9 * (1 - k);
        if (k >= 1) { bl.ball.dispose(); bl.mat.dispose(); bl.mark.dispose(); bl.ball = null; bl.mat = null; bl.t = -999; }
      }
    }
    this.blasts = this.blasts.filter((b) => b.t > -900);
    const left = Math.max(0, this.runT);
    this.hud.innerHTML = `<div style="color:#ff6a3d;font-size:15px">THE ASTEROID IS COMING APART</div><div style="font-size:26px">T-MINUS ${left.toFixed(0).padStart(2, "0")} <small style="font-size:12px;color:#9fb4c8">s</small></div>`
      + `<div style="font-size:12px;color:#9fb4c8;font-weight:600;margin-top:4px">SHIFT sprint · SPACE jump · ${Math.round(dist)} m to the Freedom · stay out of the red circles</div>`;
    if (dist < 7) { this.runWin(); return; }
    if (this.runT <= 0) { this.runFail(); }
  }
  private runFail() {
    const g = this.g;
    this.clearBlasts(); this.runT = 42; this.stun = 0; g.player.speedMul = 1;
    g.ui.toast("TOO SLOW", "The timer rolled back. Run again, A.J.");
    g.radio("harry", "The Freedom's engines are still hot. We got lucky, kid. Go again, and GO!", 7000);
    g.player.teleport(this.O.x, 0.6, this.O.z + this.SITE_Z - 8, Math.atan2(this.shipPos().x - this.O.x, this.shipPos().z - (this.O.z + this.SITE_Z)));
    if (this.harry) this.harry.root.position.set(this.O.x - 3.5, 0.5, this.O.z + this.SITE_Z + 3);
  }
  private runWin() {
    const g = this.g;
    this.runOn = false; this.runDone = true; this.mode = "site"; this.hud.style.display = "none"; this.clearBlasts(); g.player.speedMul = 1; this.shakeAmt = 0.4;
    g.player.enabled = false; g.player.unlock();
    this.say("harry", "(over the radio) You made it, son. Get aboard. I'll hold this button until you're clear. You take care of my little girl. You're the son I never had.", [{ label: "HARRY!", run: () => this.liftoff() }], "The Freedom");
  }

  private liftoff() {
    const g = this.g, fr = this.freedom!;
    // you are on the Freedom as it climbs away; Harry is left beside the drill
    g.player.teleport(fr.position.x - 40, 0.6, fr.position.z + 22, Math.atan2(40, -22)); g.player.third = false; g.player.pitch = -0.2; g.player.speedMul = 1;
    $("fade").style.transition = "opacity 1.2s"; $("fade").style.opacity = "0";
    if (this.harry) { this.harry.root.position.set(this.O.x + 6, 0.5, this.O.z + this.SITE_Z + 6); this.harry.root.setEnabled(true); }
    this.freedomUp = true; this.freedomV = 0; g.sfx.thud(); this.shakeAmt = 0.35;
    this.cine = { node: fr, bx: fr.position.x, bz: fr.position.z };
    g.radio("nasa", "Freedom is lifting off. Harry — you have thirty seconds.", 7000);
    this.finT = 11; this.harryLine = false; this.fireAcc = 0; void fr;
  }
  private fireball(x: number, z: number, size: number) {
    const sc = this.g.scene, m = MeshBuilder.CreateSphere("fball", { diameter: 2, segments: 10 }, sc), mat = new StandardMaterial("fbm", sc);
    mat.emissiveColor = Color3.FromHexString(Math.random() < 0.5 ? "#ff8a2a" : "#ffd060"); mat.diffuseColor = Color3.Black(); mat.disableLighting = true; mat.alpha = 0.9; m.material = mat;
    m.position.set(x, size * 0.5, z); m.isPickable = false; m.scaling.setAll(0.2); this.balls.push({ m, mat, t: 0, size });
  }
  /** the asteroid coming apart: fireballs and columns of fire all round the Freedom and across the site, more and more of them, until the bomb goes */
  private finaleStep(dt: number) {
    const g = this.g, ship = this.shipPos(), k = 1 - this.finT / 11;
    this.finT -= dt; this.shakeAmt = Math.max(this.shakeAmt, 0.18 + 0.35 * k);
    this.fireAcc += dt * (2.5 + 9 * k);
    while (this.fireAcc >= 1) {
      this.fireAcc -= 1;
      const near = Math.random() < 0.65, a = Math.random() * 6.283, r = near ? 35 + Math.random() * 110 : Math.random() * 60;
      const cx = near ? ship.x : this.O.x, cz = near ? ship.z : this.O.z + this.SITE_Z;
      this.fireball(cx + Math.cos(a) * r, cz + Math.sin(a) * r, 5 + Math.random() * 12 + k * 8);
      if (Math.random() < 0.3) g.sfx.thud();
    }
    if (this.finT < 6 && !this.harryLine) { this.harryLine = true; g.radio("harry", "Come on, Grace… come on, baby girl… Daddy's gotta press the button.", 6000); }
    if (this.finT <= 0) { this.finT = -1; g.detonate(); }
  }

  /** a scripted dialog: it cannot be dismissed with Esc or a click outside, so the scene can never stall on a closed box */
  private say(who: string, text: string, choices: { label: string; cls?: string; run: () => void }[], eyebrow: string) { this.g.say(who, text, choices, eyebrow, { closable: false }); }

  // ------------------------------------------------------------------------------------------------ per frame
  /** an equirectangular painting of the Earth: deep and shallow ocean, continents in green, tan and brown, white ice caps, and swirls of cloud with a hurricane or two */
  private earthTexture(): DynamicTexture {
    const W = 1024, H = 512, tex = new DynamicTexture("earthtex", { width: W, height: H }, this.g.scene, true), c = tex.getContext() as CanvasRenderingContext2D;
    let seed = 41; const rn = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const g1 = c.createLinearGradient(0, 0, 0, H); g1.addColorStop(0, "#1b4a8c"); g1.addColorStop(0.5, "#1560b8"); g1.addColorStop(1, "#1b4a8c"); c.fillStyle = g1; c.fillRect(0, 0, W, H);
    // shallow seas round the land
    const lands: [number, number, number][] = [];
    for (let i = 0; i < 46; i++) { const cx = rn() * W, cy = 70 + rn() * (H - 140), r = 18 + rn() * 70; lands.push([cx, cy, r]); }
    const blob = (cx: number, cy: number, r: number, col: string) => { c.fillStyle = col; for (const ox of [-W, 0, W]) { c.beginPath(); for (let k = 0; k <= 22; k++) { const a = (k / 22) * Math.PI * 2, rr = r * (0.65 + 0.55 * Math.abs(Math.sin(a * 3 + cx) * Math.cos(a * 2 + cy))); const x = cx + ox + Math.cos(a) * rr * 1.25, y = cy + Math.sin(a) * rr * 0.8; k ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); c.fill(); } };
    for (const [cx, cy, r] of lands) blob(cx, cy, r * 1.35, "#2f8fd0");                                   // the shelf
    for (const [cx, cy, r] of lands) blob(cx, cy, r, "#3f8a3a");                                          // green land
    for (const [cx, cy, r] of lands) if (r > 40) blob(cx + 6, cy + 4, r * 0.55, rn() < 0.5 ? "#6a9a3c" : "#b79a5a");   // hills, deserts
    for (let i = 0; i < 18; i++) blob(rn() * W, 110 + rn() * (H - 220), 8 + rn() * 14, "#2f6a2c");        // forests
    // ice caps
    c.fillStyle = "#f2f6fa"; c.fillRect(0, 0, W, 26); c.fillRect(0, H - 30, W, 30); for (let x = 0; x < W; x += 12) { c.fillRect(x, 26, 14, 6 + rn() * 12); c.fillRect(x, H - 40 - rn() * 10, 14, 12); }
    // clouds: long curved streaks, and spiral storms
    c.lineCap = "round";
    for (let i = 0; i < 90; i++) { const x = rn() * W, y = 40 + rn() * (H - 80), len = 50 + rn() * 140, bend = (rn() - 0.5) * 60; c.strokeStyle = "rgba(255,255,255," + (0.18 + rn() * 0.4) + ")"; c.lineWidth = 3 + rn() * 9; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + len * 0.5, y + bend, x + len, y + bend * 0.3); c.stroke(); }
    for (const [sx, sy, dir] of [[180, 140, 1], [610, 360, -1], [860, 170, 1], [330, 390, 1]] as number[][]) {   // swirling storms
      for (let k = 0; k < 6; k++) { c.strokeStyle = "rgba(255,255,255," + (0.5 - k * 0.05) + ")"; c.lineWidth = 7 - k * 0.8; c.beginPath(); for (let s = 0; s <= 40; s++) { const a = k * 1.05 + s * 0.2 * dir, rr = 3 + s * 1.5; const x = sx + Math.cos(a) * rr, y = sy + Math.sin(a) * rr * 0.75; s ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      c.fillStyle = "rgba(255,255,255,0.8)"; c.beginPath(); c.arc(sx, sy, 5, 0, 6.3); c.fill();
    }
    tex.update(); tex.hasAlpha = false; return tex;
  }
  update(dt: number) {
    this.rescueIfLost(); this.alienStep(dt);
    if (this.mode !== "drive") this.showBoost(false);
    if (this.boarders.length) {
      const sp = this.shipPos();
      for (const b of this.boarders) {
        if (b.done) continue;
        const r = b.h.root.position, dx = sp.x - r.x, dz = sp.z - r.z, d = Math.hypot(dx, dz);
        if (d < 5) { b.done = true; b.h.root.setEnabled(false); continue; }   // up the ramp and inside
        r.x += (dx / d) * b.sp * dt; r.z += (dz / d) * b.sp * dt; b.h.root.rotation.y = Math.atan2(dx, dz);
      }
    }
    if (this.earth) this.earth.rotation.y += dt * 0.012;
    const g = this.g;
    if (this.mode === "off") return;
    if (this.mode === "drive") this.driveStep(dt);
    if (this.mode === "run") this.runStep(dt);
    if (this.finT > 0) this.finaleStep(dt);
    for (const b of this.balls) { b.t += dt; const u = Math.min(1, b.t / 0.7); b.m.scaling.set(0.2 + u * b.size * 0.5, 0.2 + u * b.size * (0.6 + 0.5 * (b.size % 2)), 0.2 + u * b.size * 0.5); b.mat.alpha = 0.9 * Math.max(0, 1 - Math.max(0, b.t - 0.5) / 1.2); if (b.t > 1.8) { b.m.dispose(); b.mat.dispose(); b.t = -999; } }
    this.balls = this.balls.filter((b) => b.t > -900);
    // camera
    const p = g.player, cam = p.cam;
    if (this.mode === "drive") {
      const d = this.d, sp = Math.abs(d.speed), back = 15 + sp * 0.12, up = 5.4 + Math.max(0, d.y) * 0.15, dirx = Math.sin(d.yaw), dirz = Math.cos(d.yaw);
      const tx = this.O.x + d.x, tz = this.O.z + d.z, want = v3(tx - dirx * back, d.y + up, tz - dirz * back);
      if (!this.camPos) this.camPos = want.clone();
      const k2 = Math.min(1, dt * 7); this.camPos.x += (want.x - this.camPos.x) * k2; this.camPos.y += (want.y - this.camPos.y) * k2; this.camPos.z += (want.z - this.camPos.z) * k2;
      cam.position.copyFrom(this.camPos);
      cam.setTarget(v3(tx + dirx * (12 + sp * 0.25), d.y + 1.6 + Math.max(0, d.vy) * 0.25, tz + dirz * (12 + sp * 0.25)));
      cam.fov += ((0.95 + sp * 0.0045) - cam.fov) * Math.min(1, dt * 3);
      this.hud.innerHTML = `<div style="color:#f4c04a">ARMADILLO</div><div style="font-size:22px">${Math.round(Math.abs(d.speed))} <small style="font-size:11px;color:#9fb4c8">m/s</small></div>`
        + `<div style="display:flex;align-items:center;gap:8px;margin-top:4px"><span style="font-size:11px;color:#9fb4c8">THRUSTERS</span><div style="flex:1;height:8px;background:#1b2836"><div style="height:100%;width:${Math.round(d.fuel * 100)}%;background:${d.thrusting ? "#ffb23a" : "#e07010"}"></div></div></div>`
        + `<div style="font-size:11px;color:#9fb4c8;font-weight:600;margin-top:4px">W gas · S brake · A/D steer · SPACE thrusters (boost on the ground, lift in the air) · ${Math.max(0, Math.round(this.RAMP0 - d.z))} m to the ramp</div>`;
    }
    if (this.cine) {
      const y = Math.max(0, this.cine.node.position.y), dist = 75 + y * 0.75, bx = this.cine.bx, bz = this.cine.bz;
      cam.position.set(bx - dist * 0.62, 5 + y * 0.55, bz - dist * 0.78);
      cam.setTarget(v3(bx, Math.max(14, y + 16), bz));
      cam.fov += ((0.95 + Math.min(0.35, y * 0.0012)) - cam.fov) * Math.min(1, dt * 2);
    }
    // fires on the wreck flicker
    this.sparks.forEach((f, i) => { const s = 0.8 + Math.sin(performance.now() * 0.01 + i * 2) * 0.25 + Math.random() * 0.15; f.scaling.set(s, s * 1.3, s); });
    // the Freedom climbing away, and Harry being thrown
    if (this.freedomUp && this.freedom) {
      this.freedomV += 9 * dt; this.freedom.position.y += this.freedomV * dt;
      const fl = this.freedom.getChildMeshes().filter((m) => m.name === "shflame"); fl.forEach((m) => { const L = 22 * (0.85 + Math.random() * 0.3); m.scaling.set(1, L, 1); m.position.y = -L / 2 + 0.6; });
      if (this.freedom.position.y > 600) this.freedomUp = false;
    }
    if (this.harryFlung > 0 && this.harry) { this.harryFlung = Math.max(0, this.harryFlung - dt * 0.8); this.harry.root.position.z -= 9 * dt * this.harryFlung; this.harry.root.rotation.z = Math.min(1.5, this.harry.root.rotation.z + dt * 4); }
    // camera shake (explosions, launch, hard landings)
    if (this.shakeAmt > 0.002) {
      cam.position.addInPlace(v3((Math.random() - 0.5) * this.shakeAmt, (Math.random() - 0.5) * this.shakeAmt, (Math.random() - 0.5) * this.shakeAmt));
      this.shakeAmt *= Math.exp(-1.6 * dt);
    }
    void Quaternion;
  }
}
