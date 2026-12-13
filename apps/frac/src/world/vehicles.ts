/** Your pickup and the survey drone, carried over from the drilling game: walk up, E to get in, E to get out.
 *  Truck: W gas, S brake then reverse, A/D steer, SPACE handbrake. Drone: mouse aims, WASD flies, SPACE up, SHIFT down, E sends it home. */
import { Color3, Color4, DynamicTexture, Mesh, MeshBuilder, ParticleSystem, Scene, StandardMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import { Nitro, NITRO_PULL, NITRO_TOP } from "@rcmh2/engine/nitro";
import { pushOutXZ, type AABB } from "@rcmh2/engine/builder";
import type { Player } from "@rcmh2/engine/player";

export interface VehicleHooks {
  toast(title: string, sub: string): void;
  busy(): boolean;
  /** hit something solid at speed */
  crash(speed: number): void;
  /** how high the ground is here (the sand piles); flat ground if not given */
  ground?(x: number, z: number): number;
  /** hit somebody */
  struck(name: string): void;
  people(): { x: number; z: number; name: string }[];
  sound(kind: "door" | "thud"): void;
}

interface Veh {
  kind: "truck" | "drone"; name: string; root: TransformNode; x: number; z: number; yaw: number; speed: number; steer: number;
  radius: number; pts: number[]; boxes: AABB[]; boxH: number; casters: Mesh[];
  spin: TransformNode[]; steerNodes: TransformNode[]; rotors: TransformNode[];
  alt: number; vy: number; y: number; gy: number; air: boolean; returning: boolean; dock: { x: number; z: number; yaw: number };
}

export function buildVehicles(scene: Scene, player: Player, colliders: AABB[], hooks: VehicleHooks, at: { truck: [number, number, number]; drone: [number, number, number] }) {
  const world = colliders.slice();                       // the fixed world: vehicles never collide with their own boxes
  const cache = new Map<string, StandardMaterial>();
  const mat = (hex: string, o: { glow?: number; alpha?: number; spec?: number } = {}) => {
    const key = hex + (o.glow ?? "") + (o.alpha ?? "");
    let m = cache.get(key);
    if (!m) { m = new StandardMaterial("veh" + key, scene); m.diffuseColor = Color3.FromHexString(hex); const s = o.spec ?? 0.18; m.specularColor = new Color3(s, s, s); if (o.glow) m.emissiveColor = Color3.FromHexString(hex).scale(o.glow); if (o.alpha !== undefined) m.alpha = o.alpha; cache.set(key, m); }
    return m;
  };
  const mk = (v: Veh, mesh: Mesh, hex: string, parent: TransformNode, x: number, y: number, z: number, o = {}) => { mesh.material = mat(hex, o); mesh.parent = parent; mesh.position.set(x, y, z); mesh.isPickable = false; v.casters.push(mesh); return mesh; };
  const box = (v: Veh, p: TransformNode, hex: string, w: number, h: number, d: number, x: number, y: number, z: number, o = {}) => mk(v, MeshBuilder.CreateBox("vb", { width: w, height: h, depth: d }, scene), hex, p, x, y, z, o);
  const cyl = (v: Veh, p: TransformNode, hex: string, dia: number, h: number, x: number, y: number, z: number, axis: "x" | "y" | "z" = "y", tess = 14, o = {}) => {
    const c = mk(v, MeshBuilder.CreateCylinder("vc", { diameter: dia, height: h, tessellation: tess }, scene), hex, p, x, y, z, o);
    if (axis === "x") c.rotation.z = Math.PI / 2; else if (axis === "z") c.rotation.x = Math.PI / 2;
    return c;
  };
  const wheel = (v: Veh, p: TransformNode, x: number, y: number, z: number, dia: number, width: number, steers: boolean) => {
    const st = new TransformNode("steer", scene); st.parent = p; st.position.set(x, y, z);
    const sp = new TransformNode("spin", scene); sp.parent = st;
    cyl(v, sp, "#0d0d0f", dia, width, 0, 0, 0, "x", 18); cyl(v, sp, "#9aa0a8", dia * 0.58, width + 0.03, 0, 0, 0, "x", 12, { spec: 0.5 }); cyl(v, sp, "#2a2d31", dia * 0.2, width + 0.06, 0, 0, 0, "x", 8);
    for (let i = 0; i < 4; i++) box(v, sp, "#3a3d42", width + 0.05, dia * 0.07, dia * 0.5, 0, 0, 0).rotation.x = (i * Math.PI) / 4;
    v.spin.push(sp); if (steers) v.steerNodes.push(st);
  };
  const blank = (kind: Veh["kind"], name: string, x: number, z: number, yaw: number): Veh => {
    const root = new TransformNode(name, scene); root.position.set(x, 0, z); root.rotation.y = yaw;
    return { kind, name, root, x, z, yaw, speed: 0, steer: 0, radius: 1, pts: [0], boxes: [], boxH: 2.6, casters: [], spin: [], steerNodes: [], rotors: [], alt: 0, vy: 0, y: 0, gy: 0, air: false, returning: false, dock: { x, z, yaw } };
  };

  // ---------------- the truck: a lifted long-bed with stacks ----------------
  const smoke: ParticleSystem[] = [];
  const truck = blank("truck", "Company Truck", ...at.truck);
  const nitro = new Nitro(scene, truck.root, [[-0.65, 0.95, -4.9], [0.65, 0.95, -4.9]]);
  { const v = truck, r = v.root; Object.assign(v, { radius: 1.15, pts: [2.0, 0, -2.0, -3.4] });
    const BODY = "#9c1c16", CH = "#c4c8ce", EXT = 1.5;
    box(v, r, "#22262c", 1.5, 0.28, 5.6 + EXT, 0, 1.05, -EXT / 2);
    for (const az of [2.0, -3.0]) { cyl(v, r, "#2a2d31", 0.28, 2.3, 0, 0.66, az, "x", 10); for (const s of [-0.8, 0.8]) cyl(v, r, "#555a60", 0.22, 0.9, s, 0.92, az, "y", 8); }
    box(v, r, BODY, 2.15, 0.7, 5.9 + EXT, 0, 1.6, -0.1 - EXT / 2);
    box(v, r, BODY, 2.05, 0.42, 1.85, 0, 2.15, 1.95); box(v, r, "#1b1f25", 0.9, 0.12, 1.2, 0, 2.38, 2.0);
    box(v, r, BODY, 2.1, 1.0, 1.9, 0, 2.45, -0.35); box(v, r, "#0e1114", 2.14, 0.08, 1.95, 0, 2.99, -0.35);
    box(v, r, "#9fc3d6", 2.12, 0.55, 1.5, 0, 2.55, -0.3, { alpha: 0.55 }); box(v, r, "#9fc3d6", 1.8, 0.5, 0.06, 0, 2.55, 0.64, { alpha: 0.55 });
    for (const s of [-1, 1]) {
      box(v, r, BODY, 0.12, 0.62, 2.7 + EXT, s * 1.02, 2.15, -2.0 - EXT / 2); box(v, r, "#2a2d31", 0.14, 0.05, 2.72 + EXT, s * 1.02, 2.5, -2.0 - EXT / 2);
      box(v, r, CH, 0.4, 0.07, 1.6, s * 1.25, 1.2, -0.3, { spec: 0.6 }); box(v, r, BODY, 0.3, 0.5, 1.3, s * 1.05, 1.95, -3.0);
      box(v, r, "#fff6c8", 0.4, 0.2, 0.08, s * 0.8, 2.0, 2.93, { glow: 0.8 }); box(v, r, "#ff2a1a", 0.22, 0.26, 0.08, s * 0.92, 2.1, -3.37 - EXT, { glow: 0.7 });
      box(v, r, BODY, 0.1, 0.16, 0.26, s * 1.16, 2.7, 0.55); cyl(v, r, CH, 0.12, 2.6, s * 1.0, 2.9, -1.05, "y", 8, { spec: 0.7 });
    }
    box(v, r, BODY, 2.1, 0.62, 0.12, 0, 2.15, -3.32 - EXT); box(v, r, "#0b0d10", 1.9, 0.08, 2.6 + EXT, 0, 1.9, -2.0 - EXT / 2); box(v, r, BODY, 2.1, 0.62, 0.12, 0, 2.15, -0.68);
    box(v, r, CH, 2.35, 0.34, 0.3, 0, 1.2, 3.05, { spec: 0.7 }); box(v, r, CH, 2.35, 0.3, 0.3, 0, 1.2, -3.3 - EXT, { spec: 0.7 });
    box(v, r, "#0b0d10", 1.3, 0.5, 0.1, 0, 1.95, 2.9); box(v, r, CH, 1.4, 0.05, 0.12, 0, 2.2, 2.93, { spec: 0.7 });
    box(v, r, "#ffe9a8", 1.5, 0.12, 0.22, 0, 3.12, 0.4, { glow: 0.9 });
    for (let i = 0; i < 4; i++) cyl(v, r, "#ffe9a8", 0.2, 0.06, -0.55 + i * 0.37, 2.4, 3.0, "z", 10, { glow: 0.9 });
    for (const s of [-1, 1]) { wheel(v, r, s * 1.12, 0.675, 2.0, 1.35, 0.55, true); wheel(v, r, s * 1.12, 0.675, -3.0, 1.35, 0.55, false); }
    // floor it and the stacks roll coal
    const tex = new DynamicTexture("coal", { width: 64, height: 64 }, scene, false); const c = tex.getContext() as CanvasRenderingContext2D, gr = c.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); tex.hasAlpha = true; tex.update();
    for (const s of [-1, 1]) {
      const em = MeshBuilder.CreateBox("stack", { size: 0.05 }, scene); em.parent = r; em.position.set(s, 4.25, -1.05); em.isVisible = false; em.isPickable = false;
      const ps = new ParticleSystem("smoke", 160, scene); ps.particleTexture = tex; ps.emitter = em;
      ps.minEmitBox = new Vector3(-0.05, 0, -0.05); ps.maxEmitBox = new Vector3(0.05, 0, 0.05); ps.direction1 = new Vector3(-0.15, 1, -0.5); ps.direction2 = new Vector3(0.15, 1.3, -0.1);
      ps.minEmitPower = 3; ps.maxEmitPower = 6; ps.minLifeTime = 1.2; ps.maxLifeTime = 2.6; ps.minSize = 0.5; ps.maxSize = 1.1; ps.addSizeGradient(0, 0.5); ps.addSizeGradient(1, 3.0);
      ps.color1 = new Color4(0.03, 0.03, 0.03, 0.85); ps.color2 = new Color4(0.1, 0.1, 0.09, 0.7); ps.colorDead = new Color4(0.2, 0.2, 0.2, 0);
      ps.gravity = new Vector3(0, 0.6, 0); ps.blendMode = ParticleSystem.BLENDMODE_STANDARD; ps.emitRate = 0; ps.updateSpeed = 0.02; ps.start(); smoke.push(ps);
    }
  }

  // ---------------- the drone and its dock ----------------
  const drone = blank("drone", "Survey Drone", ...at.drone);
  { const v = drone, r = v.root; Object.assign(v, { radius: 0.6, boxH: 0.5, alt: 0.14 });
    const pad = new TransformNode("dockpad", scene); pad.position.set(v.x, 0, v.z);
    const pv = blank("truck", "dockparts", v.x, v.z, 0);
    cyl(pv, pad, "#2a2f36", 2.6, 0.08, 0, 0.04, 0, "y", 24); cyl(pv, pad, "#f0b400", 2.3, 0.02, 0, 0.09, 0, "y", 24); cyl(pv, pad, "#2a2f36", 2.1, 0.02, 0, 0.1, 0, "y", 24);
    for (const s of [-0.4, 0.4]) box(pv, pad, "#f0b400", 0.12, 0.02, 0.9, s, 0.115, 0); box(pv, pad, "#f0b400", 0.8, 0.02, 0.12, 0, 0.115, 0);
    box(pv, pad, "#15171a", 0.4, 0.5, 0.3, 1.6, 0.25, 0); box(pv, pad, "#2a7cff", 0.3, 0.02, 0.2, 1.6, 0.51, 0, { glow: 0.9 });
    const D = "#1b1e23";
    box(v, r, D, 0.55, 0.16, 0.7, 0, 0.18, 0); box(v, r, "#7a828c", 0.46, 0.08, 0.6, 0, 0.3, -0.03);
    box(v, r, "#2a7cff", 0.2, 0.03, 0.05, 0, 0.35, 0.28, { glow: 0.9 }); box(v, r, "#ff2a1a", 0.06, 0.04, 0.06, -0.2, 0.2, -0.35, { glow: 0.9 }); box(v, r, "#2aff5a", 0.06, 0.04, 0.06, 0.2, 0.2, -0.35, { glow: 0.9 });
    mk(v, MeshBuilder.CreateSphere("gimbal", { diameter: 0.2, segments: 10 }, scene), "#0e1013", r, 0, 0.1, 0.36); mk(v, MeshBuilder.CreateSphere("lens", { diameter: 0.07, segments: 8 }, scene), "#2a7cff", r, 0, 0.1, 0.45, { glow: 0.6 });
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const arm = box(v, r, D, 0.08, 0.06, 0.78, sx * 0.33, 0.2, sz * 0.33); arm.rotation.y = -sx * sz * Math.PI / 4;
      cyl(v, r, "#444a52", 0.16, 0.12, sx * 0.62, 0.26, sz * 0.62, "y", 10);
      const rot = new TransformNode("rotor", scene); rot.parent = r; rot.position.set(sx * 0.62, 0.35, sz * 0.62); v.rotors.push(rot);
      box(v, rot, "#d8dce0", 0.9, 0.012, 0.07, 0, 0, 0); box(v, rot, "#d8dce0", 0.07, 0.012, 0.9, 0, 0, 0); cyl(v, rot, "#9fd3e8", 0.92, 0.008, 0, 0, 0, "y", 20, { alpha: 0.18 });
      box(v, r, D, 0.04, 0.2, 0.04, sx * 0.3, 0.06, sz * 0.3);
    }
  }
  const list = [truck, drone];

  const place = (v: Veh) => {
    v.root.position.set(v.x, v.kind === "drone" ? v.alt - 0.14 : v.y, v.z); v.root.rotation.y = v.yaw;
    v.pts.forEach((o, i) => { const b = v.boxes[i], cx = v.x + Math.sin(v.yaw) * o, cz = v.z + Math.cos(v.yaw) * o; b.x0 = cx - v.radius; b.x1 = cx + v.radius; b.z0 = cz - v.radius; b.z1 = cz + v.radius; });
  };
  /** a parked vehicle is something to walk around; the one you are in is not */
  const solid = (v: Veh, on: boolean) => { for (const b of v.boxes) b.y1 = on ? v.boxH : -10; };
  for (const v of list) { for (let i = 0; i < v.pts.length; i++) { const b: AABB = { x0: 0, x1: 0, y0: 0, y1: v.boxH, z0: 0, z1: 0 }; v.boxes.push(b); colliders.push(b); } place(v); }
  solid(drone, false);

  // ---------------- the panel you drive by ----------------
  const dash = document.createElement("div"); dash.id = "dash"; dash.hidden = true; document.body.appendChild(dash);
  const keys = new Set<string>();
  window.addEventListener("keydown", (e) => { keys.add(e.code); if (active && ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault(); });
  window.addEventListener("keyup", (e) => keys.delete(e.code)); window.addEventListener("blur", () => keys.clear());
  const k = (...codes: string[]) => codes.some((c) => keys.has(c));

  let active: Veh | null = null, wasThird = true, gas = 0, brk = 0, revArm = true, crashCd = 0, coalT = 0, lastSp = 0, dvx = 0, dvz = 0, paint = 0;
  const touch = () => document.body.classList.contains("touch");

  function enter(v: Veh) {
    if (active || v.returning) return;
    active = v; v.speed = 0; dvx = dvz = 0; solid(v, false); keys.clear();
    wasThird = player.third; player.ride = true; player.third = true; player.yaw = v.yaw; player.pitch = 0.22;
    player.body.root.setEnabled(false); document.body.classList.add("driving"); dash.hidden = false; hooks.sound("door");
    hooks.toast(v.name.toUpperCase(), v.kind === "drone" ? (touch() ? "Stick flies, drag to aim, JUMP climbs. USE sends it home." : "Mouse aims, WASD flies, SPACE up, SHIFT down. E sends it home.") : touch() ? "Stick to drive. USE gets out." : "W gas, S brake then reverse, A/D steer, SPACE handbrake. E gets out.");
  }
  function leave() { active = null; player.ride = false; player.third = wasThird; dash.hidden = true; document.body.classList.remove("driving"); keys.clear(); }
  function exit() {
    const v = active; if (!v) return;
    if (v.kind === "drone") { v.returning = true; v.vy = 0; leave(); player.teleport(v.dock.x - 2.2, 0.1, v.dock.z, Math.PI / 2); hooks.toast("DRONE RETURNING", "It knows the way. It has had practice."); return; }
    if (v.air) return;
    const rolling = Math.abs(v.speed) > 1.5;   // E works at any speed: you hop out and the truck coasts to a stop on its own
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = fz, rz = -fx;
    let spot: [number, number] = [v.x - rx * 2.6, v.z - rz * 2.6];
    for (const [dx, dz] of [[-rx * 2.6, -rz * 2.6], [rx * 2.6, rz * 2.6], [-fx * 6, -fz * 6], [fx * 4.5, fz * 4.5]]) if (!pushOutXZ(world, { x: v.x + dx, z: v.z + dz }, hooks.ground?.(v.x + dx, v.z + dz) ?? 0, 0.4, 0.5, 1.75)) { spot = [v.x + dx, v.z + dz]; break; }
    if (!rolling) v.speed = 0; solid(v, true); leave(); if (rolling) hooks.toast("BAILED OUT", "The truck coasts to a stop."); player.teleport(spot[0], (hooks.ground?.(spot[0], spot[1]) ?? 0) + 0.2, spot[1], v.yaw); hooks.sound("door");
  }

  /** an empty truck that is still rolling: it slows down and stops, and stops dead on anything it hits */
  function coast(v: Veh, dt: number) {
    v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), (3.2 + Math.abs(v.speed) * 0.18) * dt);
    v.x += Math.sin(v.yaw) * v.speed * dt; v.z += Math.cos(v.yaw) * v.speed * dt;
    for (const o of v.pts) { const q = { x: v.x + Math.sin(v.yaw) * o, z: v.z + Math.cos(v.yaw) * o }, ox = q.x, oz = q.z; if (pushOutXZ(world, q, v.y, v.radius, 0.35, 3.2)) { v.x += q.x - ox; v.z += q.z - oz; v.speed = 0; } }
    if (Math.abs(v.speed) < 0.15) v.speed = 0;
    v.spin.forEach((n) => { n.rotation.x += (v.speed / 0.675) * dt; }); place(v);
  }

  function flyHome(v: Veh, dt: number) {
    const d = v.dock, dx = d.x - v.x, dz = d.z - v.z, dist = Math.hypot(dx, dz);
    let tilt = 0;
    if (dist > 0.7) {
      const cruise = Math.max(v.alt, 22);
      if (v.alt < cruise - 0.5 && dist > 3) v.alt = Math.min(cruise, v.alt + 8 * dt);
      else { const sp = Math.min(16, 3 + dist * 1.2) * dt; v.x += (dx / dist) * Math.min(dist, sp); v.z += (dz / dist) * Math.min(dist, sp); tilt = 0.18; }
    } else {
      v.x = d.x; v.z = d.z;
      let dy = d.yaw - v.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; v.yaw += dy * Math.min(1, dt * 3);
      v.alt = Math.max(0.14, v.alt - 3.5 * dt);
      if (v.alt <= 0.14) { v.returning = false; hooks.toast("DOCKED", "Drone is back on the pad."); }
    }
    v.root.rotation.x = tilt; v.rotors.forEach((n, i) => { n.rotation.y += (i % 2 ? 1 : -1) * 70 * dt; }); place(v);
  }

  function fly(v: Veh, dt: number) {
    const joy = player.touchMove;
    let dy = player.yaw - v.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; v.yaw += dy * Math.min(1, dt * 6);
    const f = (k("KeyW", "ArrowUp") ? 1 : 0) - (k("KeyS", "ArrowDown") ? 1 : 0) + joy.y, sd = (k("KeyD") ? 1 : 0) - (k("KeyA") ? 1 : 0) + joy.x;
    const il = Math.hypot(f, sd), n = il > 1 ? 1 / il : 1, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), sm = Math.min(1, dt * 2.6);
    dvx += ((fx * f + fz * sd) * n * 17 - dvx) * sm; dvz += ((fz * f - fx * sd) * n * 17 - dvz) * sm;
    const up = Math.max(-1, Math.min(1, (k("Space", "KeyR") || player.keys.has("Space") ? 1 : 0) - (k("ShiftLeft", "ShiftRight", "KeyF") ? 1 : 0)));
    if (v.alt <= 0.2 && up <= 0) { dvx *= 0.85; dvz *= 0.85; }
    v.vy += (up * 5.5 - v.vy) * Math.min(1, dt * 4); v.alt = Math.max(0.14, Math.min(300, v.alt + v.vy * dt)); if (v.alt <= 0.14 && v.vy < 0) v.vy = 0;
    v.x += dvx * dt; v.z += dvz * dt;
    const q = { x: v.x, z: v.z };
    if (pushOutXZ(world, q, v.alt - 0.4, v.radius, 0, 0.8)) { const hard = Math.hypot(dvx, dvz); v.x = q.x; v.z = q.z; if (hard > 4 && crashCd <= 0) { crashCd = 2.5; hooks.crash(hard); } dvx *= -0.25; dvz *= -0.25; }
    const fwd = dvx * fx + dvz * fz, side = dvx * fz - dvz * fx;
    v.root.rotation.x = Math.max(-0.35, Math.min(0.35, fwd * 0.025)); v.rotors.forEach((r, i) => { r.rotation.y += (i % 2 ? 1 : -1) * (v.alt > 0.2 ? 90 : 25) * dt; });
    v.root.rotation.z = -Math.max(-0.35, Math.min(0.35, side * 0.025));
    place(v);
  }

  function drive(v: Veh, dt: number) {
    const joy = player.touchMove;
    const gasIn = Math.max(0, Math.min(1, (k("KeyW", "ArrowUp") ? 1 : 0) + Math.max(0, joy.y)));
    const brkIn = Math.max(0, Math.min(1, (k("KeyS", "ArrowDown") ? 1 : 0) + Math.max(0, -joy.y)));
    const str = Math.max(-1, Math.min(1, (k("KeyD", "ArrowRight") ? 1 : 0) - (k("KeyA", "ArrowLeft") ? 1 : 0) + joy.x));
    gas += (gasIn - gas) * Math.min(1, dt * 9); brk += (brkIn - brk) * Math.min(1, dt * 9);
    const taper = v.speed > 26.8 ? Math.max(0.12, 1 - ((v.speed - 26.8) / 13.4) * 0.88) : 1;
    if (gasIn > 0) v.speed += (v.speed < -0.3 ? 27 : 9 * taper) * gas * dt;
    if (brkIn > 0) {
      if (v.speed > 0.4) { v.speed -= 16 * brk * dt; revArm = false; }
      else if (revArm || v.speed < -0.05) { v.speed -= 6.3 * brk * dt; revArm = true; }
      else v.speed *= Math.max(0, 1 - dt * 10);
    } else if (v.speed < 0.4) revArm = true;
    if (gasIn === 0 && brkIn === 0) v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), (1.6 + Math.abs(v.speed) * 0.12) * dt);
    const acc = (v.speed - lastSp) / Math.max(dt, 1e-3); lastSp = v.speed;
    coalT = gasIn > 0.6 && v.speed > 6.7 && v.speed < 21.5 && acc > 2.6 ? 0.9 : Math.max(0, coalT - dt);
    const hand = k("Space"); if (hand) v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), 12 * dt);
    // nitrous: SHIFT with your foot down. The trucker cap makes the bottle last twice as long
    const boost = nitro.step(dt, gasIn > 0 && v.speed >= 0 && (k("ShiftLeft", "ShiftRight") || player.sprintLatch), player.body.hat === "cap");
    if (boost) v.speed += 9 * NITRO_PULL * dt;
    const top = 40 * (boost ? NITRO_TOP : 1);
    v.speed = Math.max(-8, Math.min(!boost && v.speed > top ? Math.max(top, v.speed - 9 * dt) : top, v.speed));   // coming off the bottle you coast back down
    v.steer += (-str * 0.62 / (1 + Math.abs(v.speed) * 0.07) - v.steer) * Math.min(1, dt * 7);
    v.yaw += (v.speed / 5.0) * Math.tan(-v.steer) * (hand && Math.abs(v.speed) > 4 ? 2.7 : 1) * dt;
    // sweep the move in short steps and stop at the first wall: at 40 m/s one frame is over a metre, enough to hop the front of the truck into a wall and only push it out on the far side
    let swept = false;
    { const dx = Math.sin(v.yaw) * v.speed * dt, dz = Math.cos(v.yaw) * v.speed * dt, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.35)); let k = 1;
      const stuck = v.pts.some((o) => pushOutXZ(world, { x: v.x + Math.sin(v.yaw) * o, z: v.z + Math.cos(v.yaw) * o }, v.y, v.radius, 0.35, 3.2));   // already touching something: let the normal push-out free you
      for (let s = 1; s <= n && k === 1 && !stuck; s++) { const f = s / n; for (const o of v.pts) { const q = { x: v.x + dx * f + Math.sin(v.yaw) * o, z: v.z + dz * f + Math.cos(v.yaw) * o }; if (pushOutXZ(world, q, v.y, v.radius, 0.35, 3.2)) { k = (s - 1) / n; swept = true; break; } } }
      v.x += dx * k; v.z += dz * k; }
    if (player.bound) { const r = Math.hypot(v.x, v.z); if (r > player.bound) { v.x *= player.bound / r; v.z *= player.bound / r; v.speed *= -0.2; } }
    let hit = swept;
    for (const o of v.pts) {
      const q = { x: v.x + Math.sin(v.yaw) * o, z: v.z + Math.cos(v.yaw) * o }, ox = q.x, oz = q.z;
      if (pushOutXZ(world, q, v.y, v.radius, 0.35, 3.2)) { v.x += q.x - ox; v.z += q.z - oz; hit = true; }
    }
    const impact = Math.abs(v.speed);
    if (hit && impact > 4 && crashCd <= 0) { crashCd = 2.5; hooks.sound("thud"); hooks.crash(impact); }
    if (hit) v.speed *= impact > 1.5 ? -0.25 : 0.5;
    if (impact > 0.8) for (const h of hooks.people()) if (v.pts.some((o) => Math.hypot(h.x - (v.x + Math.sin(v.yaw) * o), h.z - (v.z + Math.cos(v.yaw) * o)) < v.radius + 0.35)) {
      if (crashCd <= 0) { crashCd = 4; hooks.struck(h.name); } v.speed *= -0.2; break;
    }
    // up the piles and off the top: follow the ground while on it, fly when it falls away faster than you do
    const gnd = hooks.ground?.(v.x, v.z) ?? 0, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    const slope = ((hooks.ground?.(v.x + fx, v.z + fz) ?? 0) - (hooks.ground?.(v.x - fx, v.z - fz) ?? 0)) / 2;
    v.vy -= 24 * dt * (player.body.hat === "helmet" ? 0.3 : 1); v.y += v.vy * dt;
    if (v.y <= gnd) {
      if (v.air && v.vy < -8) { hooks.sound("thud"); hooks.toast("SENT IT", "The pickup lands. Nobody saw. Probably."); }
      v.vy = v.air ? 0 : Math.max(-30, Math.min(16, (gnd - v.gy) / Math.max(dt, 1e-3))); v.y = gnd; v.air = false;
      v.speed -= 9 * slope * dt;                       // climbing costs speed, coming down gives it back
    } else if (v.y > gnd + 0.25) v.air = true;
    v.gy = gnd;
    place(v);
    v.spin.forEach((n) => { n.rotation.x += (v.speed / 0.675) * dt; }); v.steerNodes.forEach((n) => { n.rotation.y = -v.steer * 0.8; });
    v.root.rotation.z = -v.steer * v.speed * 0.006; v.root.rotation.x = v.air ? Math.max(-0.5, Math.min(0.5, -v.vy * 0.03)) : -Math.atan(slope) - (gasIn - brkIn) * 0.012 * Math.min(1, impact / 8);
    if (impact > 1.2) { let d = v.yaw - player.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; if (v.speed > 0) player.yaw += d * Math.min(1, dt * 1.6 * Math.min(1, impact / 7)); }
  }

  function camera(v: Veh) {
    const y = v.kind === "drone" ? v.alt : v.y, cam = player.cam, dist0 = (v.kind === "drone" ? 7 : 14 + Math.abs(v.speed) * 0.06) * (touch() ? 1.2 : 1);
    player.pos.set(v.x, y, v.z); player.vel.setAll(0); player.grounded = true;
    if (player.third) {
      const tgt = new Vector3(v.x, y + (v.kind === "drone" ? 0.7 : 2.5), v.z), back = player.lookDir().scale(-1);
      let dist = dist0;
      for (let d = 1.5; d <= dist; d += 0.5) { const p = tgt.add(back.scale(d)); if (p.y < 0.3 || world.some((c) => p.x > c.x0 && p.x < c.x1 && p.y > c.y0 && p.y < c.y1 && p.z > c.z0 && p.z < c.z1)) { dist = Math.max(1.5, d - 0.5); break; } }
      const cp = tgt.add(back.scale(dist)); cp.y = Math.max(0.5, cp.y);
      cam.position.copyFrom(cp); cam.setTarget(tgt.add(player.lookDir().scale(2)));
    } else {
      const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), eye = v.kind === "drone" ? new Vector3(v.x + fx * 0.35, y, v.z + fz * 0.35) : new Vector3(v.x - fz * 0.5 + fx * 0.15, v.y + 2.9, v.z + fx * 0.5 + fz * 0.15);
      cam.position.copyFrom(eye); cam.setTarget(eye.add(player.lookDir()));
    }
    player.body.root.setEnabled(false);
  }

  return {
    get active() { return active; },
    /** a box that stops you on foot and in the pickup (the sand trucks use these) */
    addSolid(b: AABB) { world.push(b); colliders.push(b); },
    /** move your parked pickup (the sand job brings it to you) */
    park(x: number, z: number, yaw: number) { if (active === truck) return; truck.x = x; truck.z = z; truck.yaw = yaw; truck.speed = 0; truck.y = truck.gy = truck.vy = 0; truck.air = false; place(truck); solid(truck, true); },
    /** put your pickup in the nearest open spot to (x, z), facing `yaw` if it fits, and put you in the driver's seat */
    driveFrom(x: number, z: number, yaw: number, people: { x: number; z: number }[] = []) {
      if (active === truck) return;
      if (active) exit();
      const fits = (cx: number, cz: number, yw: number) => truck.pts.every((o) => {
        const p = { x: cx + Math.sin(yw) * o, z: cz + Math.cos(yw) * o };
        return !pushOutXZ(world, p, 0, truck.radius + 0.5, 0.35, 3.2) && people.every((h) => Math.hypot(h.x - p.x, h.z - p.z) > truck.radius + 1.5);
      });
      for (let r = 0; r <= 40; r += 1.5) for (let i = 0; i < (r ? Math.ceil(r * 2.5) : 1); i++) {
        const a = (i / Math.max(1, Math.ceil(r * 2.5))) * Math.PI * 2, cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r;
        // point it at open ground, not at the nearest trailer
        const open = (yw: number) => { let d = 0; for (; d < 60; d += 1.5) if (pushOutXZ(world, { x: cx + Math.sin(yw) * (d + 3), z: cz + Math.cos(yw) * (d + 3) }, 0, truck.radius + 0.3, 0.35, 3.2)) break; return d; };
        const yaws = Array.from({ length: 16 }, (_, k) => yaw + (k * Math.PI) / 8).sort((a, b) => open(b) - open(a));
        for (const yw of yaws) if (fits(cx, cz, yw)) {
          this.park(cx, cz, yw); enter(truck); player.yaw = yw; return;
        }
      }
      enter(truck);
    },
    casters: list.flatMap((v) => v.casters),
    uses: list.map((v) => ({ get x() { return v.x; }, get z() { return v.z; }, r: v.kind === "truck" ? 4.2 : 3.2, label: () => (v.kind === "drone" ? "Fly the drone" : "Drive your truck"), act: () => enter(v), ok: () => !active && !v.returning })),
    exit,
    /** thrown out of the truck (a stand-down): it goes back to where it started, and whoever called places the player */
    eject() { const v = active; if (!v || v.kind !== "truck") return; v.speed = 0; v.x = v.dock.x; v.z = v.dock.z; v.yaw = v.dock.yaw; place(v); solid(v, true); leave(); },
    /** climb straight into the drone (the survey side job) */
    flyDrone() { if (active) return false; drone.returning = false; enter(drone); return true; },
    update(dt: number) {
      dt = Math.min(dt, 0.05); crashCd -= dt;
      if (drone.returning) flyHome(drone, dt);
      if (!active) { nitro.step(dt, false); for (const s of smoke) s.emitRate = 0; if (truck.speed !== 0) coast(truck, dt); return; }
      const v = active;
      if (!hooks.busy()) { if (v.kind === "drone") fly(v, dt); else drive(v, dt); }
      for (const s of smoke) s.emitRate = v.kind === "truck" && coalT > 0 ? 230 : 0;
      camera(v);
      paint -= dt;
      if (paint <= 0) {
        paint = 0.1;
        const bar = (label: string, x: number, col: string) => `<div class="dbar"><span>${label}</span><i><b style="width:${Math.round(x * 100)}%;background:${col}"></b></i></div>`;
        dash.innerHTML = v.kind === "drone"
          ? `<div class="dhead"><span>${v.name}</span><em>${Math.round(v.alt * 3.281)}<small> FT</small></em></div><div class="dhead"><span></span><em>${Math.round(Math.hypot(dvx, dvz) * 2.237)}<small> MPH</small></em></div>`
          : `<div class="dhead"><span>${v.name}</span><em>${Math.round(Math.abs(v.speed) * 2.237)}<small> MPH</small></em></div>${bar("GAS", gas, "#2fd05a")}${bar("BRAKE", brk, "#e5483b")}${bar("NOS (SHIFT)", nitro.tank, nitro.on ? "#d8f4ff" : "#2a7bff")}<div class="dkeys">E get out · SPACE handbrake · V camera</div>`;
      }
    },
  };
}
