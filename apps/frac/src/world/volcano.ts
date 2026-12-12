/** The Hump: a big craggy mountain out past the caprock that looks harmless all game (a thread of steam, nothing else). Turn `level` up and it wakes: a glowing crater,
 *  lava running down the flanks, embers, an ash plume. `erupt` is the bad ending. Everything is meshes and particles with fog turned off, so the glow reads from far away. */
import { Color3, Color4, DynamicTexture, Mesh, MeshBuilder, ParticleSystem, Quaternion, Scene, StandardMaterial, Texture, TransformNode, Vector3, VertexBuffer, VertexData } from "@babylonjs/core";

export const HUMP = { x: 150, z: 740, base: 660, top: 58, height: 260 };

export function buildVolcano(scene: Scene) {
  const root = new TransformNode("hump", scene); root.position.set(HUMP.x, -14, HUMP.z);
  const H = HUMP.height, R0 = HUMP.base / 2, R1 = HUMP.top / 2;
  const radiusAt = (t: number) => R1 + (R0 - R1) * Math.pow(1 - t, 1.12);   // a slightly concave cone
  const noise = (a: number, t: number) => 0.09 * Math.sin(a * 7 + 1.3) + 0.065 * Math.sin(a * 13 + 0.4 + t * 3) + 0.05 * Math.sin(a * 3 + 2) + 0.035 * Math.sin(a * 23 + t * 9);

  // the mountain: a cone roughed up with ridges and tiers, hazy at the foot and dark at the top
  const body = MeshBuilder.CreateCylinder("humpbody", { height: H, diameterTop: HUMP.top, diameterBottom: HUMP.base, tessellation: 56, subdivisions: 22, cap: Mesh.NO_CAP }, scene);
  { const pos = body.getVerticesData(VertexBuffer.PositionKind)!, col: number[] = [];
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i], y = pos[i + 1], z = pos[i + 2], a = Math.atan2(z, x), t = (y + H / 2) / H, tier = Math.sin(t * Math.PI * 9) * 0.025, n = noise(a, t) * (1 - t * 0.35);
      const r = radiusAt(t) * (1 + n + tier);
      pos[i] = Math.cos(a) * r; pos[i + 2] = Math.sin(a) * r; pos[i + 1] = y + 7 * Math.sin(a * 9 + t * 21);
      const haze = [0.64, 0.7, 0.76], rock = t > 0.78 ? [0.2, 0.17, 0.16] : [0.46 - t * 0.12, 0.36 - t * 0.1, 0.27 - t * 0.07], k = Math.min(1, Math.max(0, (t - 0.02) / 0.62)), mix = k * k * (3 - 2 * k), streak = 0.04 * Math.sin(a * 31 + t * 40);
      col.push(haze[0] + (rock[0] - haze[0]) * mix + streak, haze[1] + (rock[1] - haze[1]) * mix + streak, haze[2] + (rock[2] - haze[2]) * mix + streak, 1);
    }
    body.setVerticesData(VertexBuffer.PositionKind, pos); body.setVerticesData(VertexBuffer.ColorKind, col);
    const nrm: number[] = []; VertexData.ComputeNormals(pos, body.getIndices()!, nrm); body.setVerticesData(VertexBuffer.NormalKind, nrm);
  }
  body.useVertexColors = true; body.parent = root; body.position.y = H / 2; body.isPickable = false;
  const rockMat = new StandardMaterial("humpmat", scene); rockMat.diffuseColor = new Color3(1, 1, 1); rockMat.specularColor = Color3.Black(); rockMat.fogEnabled = false; body.material = rockMat;

  const glowMat = (hex: string, alpha = 1) => { const m = new StandardMaterial("hg" + hex, scene); m.diffuseColor = Color3.Black(); m.emissiveColor = Color3.FromHexString(hex); m.disableLighting = true; m.fogEnabled = false; m.backFaceCulling = false; m.alpha = alpha; return m; };
  // the crater: a dark rim and a lava lake that stays dull until the mountain wakes
  const rim = MeshBuilder.CreateTorus("humprim", { diameter: HUMP.top + 8, thickness: 14, tessellation: 28 }, scene); rim.parent = root; rim.position.y = H + 1; rim.isPickable = false;
  const rimMat = new StandardMaterial("humprimm", scene); rimMat.diffuseColor = new Color3(0.16, 0.13, 0.12); rimMat.specularColor = Color3.Black(); rimMat.fogEnabled = false; rim.material = rimMat;
  const lake = MeshBuilder.CreateDisc("humplake", { radius: HUMP.top / 2 - 2, tessellation: 24 }, scene); lake.parent = root; lake.rotation.x = Math.PI / 2; lake.position.y = H - 2; lake.isPickable = false;
  const lakeMat = glowMat("#ff5a14"); lake.material = lakeMat;

  const swimmer = buildSwimmer(scene, root, H - 2);
  // lava running down the flanks, in pieces so they can creep downhill as the level rises
  const rivers: Mesh[][] = [], STEPS = 10, RIVERS = 9;
  for (let r = 0; r < RIVERS; r++) {
    const a = (r / RIVERS) * Math.PI * 2 + Math.sin(r * 4.1) * 0.25, segs: Mesh[] = [], reach = 0.5 + 0.35 * Math.abs(Math.sin(r * 2.3 + 1));
    for (let k = 0; k < STEPS; k++) {
      const pt = (kk: number, side: number) => { const t = 1 - (kk / STEPS) * reach, rad = radiusAt(t) * (1 + noise(a, t) * (1 - t * 0.35)) + 3, w = (7 + kk * 1.6) / rad, aa = a + side * w; return new Vector3(Math.cos(aa) * rad, t * H + 7 * Math.sin(aa * 9 + t * 21), Math.sin(aa) * rad); };
      const seg = MeshBuilder.CreateRibbon("humpflow", { pathArray: [[pt(k, -1), pt(k, 1)], [pt(k + 1, -1), pt(k + 1, 1)]], sideOrientation: Mesh.DOUBLESIDE }, scene);
      seg.parent = root; seg.isPickable = false; seg.material = glowMat(k < 4 ? "#ffb02e" : "#ff5a14"); seg.setEnabled(false); segs.push(seg);
    }
    rivers.push(segs);
  }
  // a big soft halo behind the summit
  const haloTex = new DynamicTexture("humphalo", { width: 128, height: 128 }, scene, false), hc = haloTex.getContext() as CanvasRenderingContext2D, hg = hc.createRadialGradient(64, 64, 4, 64, 64, 64);
  hg.addColorStop(0, "rgba(255,170,70,0.95)"); hg.addColorStop(0.35, "rgba(255,90,20,0.45)"); hg.addColorStop(1, "rgba(255,60,10,0)"); hc.fillStyle = hg; hc.fillRect(0, 0, 128, 128); haloTex.hasAlpha = true; haloTex.update();
  const halo = MeshBuilder.CreatePlane("humphalo", { size: 900 }, scene); halo.parent = root; halo.position.set(0, H + 40, -30); halo.billboardMode = Mesh.BILLBOARDMODE_ALL; halo.isPickable = false;
  const haloMat = new StandardMaterial("humphalom", scene); haloMat.diffuseColor = Color3.Black(); haloMat.emissiveTexture = haloTex; haloMat.opacityTexture = haloTex; haloMat.disableLighting = true; haloMat.fogEnabled = false; haloMat.alpha = 0; halo.material = haloMat; halo.setEnabled(false);

  // particles: a thread of steam all game; embers and an ash plume once it wakes
  const puff = new DynamicTexture("humppuff", { width: 64, height: 64 }, scene, false), pc = puff.getContext() as CanvasRenderingContext2D, pg = pc.createRadialGradient(32, 32, 2, 32, 32, 32);
  pg.addColorStop(0, "rgba(255,255,255,1)"); pg.addColorStop(1, "rgba(255,255,255,0)"); pc.fillStyle = pg; pc.fillRect(0, 0, 64, 64); puff.hasAlpha = true; puff.update();
  const vent = new Vector3(HUMP.x, H - 14, HUMP.z);
  const system = (name: string, cap: number, size: [number, number], life: [number, number], power: [number, number], dir1: Vector3, dir2: Vector3, c1: Color4, c2: Color4, additive: boolean) => {
    const ps = new ParticleSystem(name, cap, scene); ps.particleTexture = puff as unknown as Texture; ps.emitter = vent.clone();
    ps.minEmitBox = new Vector3(-12, 0, -12); ps.maxEmitBox = new Vector3(12, 4, 12);
    ps.minSize = size[0]; ps.maxSize = size[1]; ps.minLifeTime = life[0]; ps.maxLifeTime = life[1]; ps.minEmitPower = power[0]; ps.maxEmitPower = power[1]; ps.direction1 = dir1; ps.direction2 = dir2;
    ps.color1 = c1; ps.color2 = c2; ps.colorDead = new Color4(c2.r, c2.g, c2.b, 0); ps.blendMode = additive ? ParticleSystem.BLENDMODE_ONEONE : ParticleSystem.BLENDMODE_STANDARD;
    ps.gravity = new Vector3(0, additive ? -12 : 2, 0); ps.updateSpeed = 0.02; ps.emitRate = 0; ps.start(); return ps;
  };
  const steam = system("humpsteam", 220, [26, 70], [7, 12], [8, 16], new Vector3(-0.3, 1, -0.2), new Vector3(0.5, 1, 0.3), new Color4(0.92, 0.93, 0.95, 0.2), new Color4(0.8, 0.82, 0.86, 0.12), false);
  const ash = system("humpash", 420, [60, 170], [9, 16], [18, 34], new Vector3(-0.4, 1, -0.3), new Vector3(0.7, 1, 0.4), new Color4(0.14, 0.11, 0.1, 0.55), new Color4(0.25, 0.2, 0.18, 0.4), false);
  const embers = system("humpembers", 500, [2.5, 5], [2.5, 5], [40, 95], new Vector3(-0.5, 1, -0.4), new Vector3(0.6, 1.2, 0.5), new Color4(1, 0.7, 0.25, 1), new Color4(1, 0.32, 0.06, 1), true);
  embers.billboardMode = ParticleSystem.BILLBOARDMODE_STRETCHED; embers.minScaleX = 0.35; embers.maxScaleX = 0.5; embers.minScaleY = 3; embers.maxScaleY = 6;

  // fire streaks, like the comet's tail: a bright head and a long tapered additive tail that fades from white-yellow through orange to dark red, flung up and over from the crater
  interface Streak { head: Mesh; segs: Mesh[]; pos: Vector3; vel: Vector3; trail: Vector3[]; acc: number; live: boolean; width: number }
  const TAIL = 18, streaks: Streak[] = [], up = Vector3.Up();
  const tailColor = (u: number) => (u < 0.3 ? Color3.Lerp(Color3.FromHexString("#fff0c0"), Color3.FromHexString("#ff8a2a"), u / 0.3) : Color3.Lerp(Color3.FromHexString("#ff8a2a"), Color3.FromHexString("#7a1a08"), (u - 0.3) / 0.7));
  const streakMat = (u: number) => { const m = new StandardMaterial("hs" + u.toFixed(2), scene); m.diffuseColor = Color3.Black(); m.disableLighting = true; m.emissiveColor = tailColor(u); m.alpha = 0.85 * Math.pow(1 - u, 1.15) + 0.06; m.alphaMode = 1; m.backFaceCulling = false; m.disableDepthWrite = true; m.fogEnabled = false; return m; };
  const mats = Array.from({ length: TAIL }, (_, i) => streakMat(i / TAIL));
  for (let i = 0; i < 12; i++) {
    const head = MeshBuilder.CreateSphere("humpheat", { diameter: 1, segments: 6 }, scene); head.material = glowMat("#ffe2a0"); head.parent = root; head.isPickable = false; head.setEnabled(false); head.alwaysSelectAsActiveMesh = true;
    const segs = mats.map((m) => { const c = MeshBuilder.CreateCylinder("humptail", { diameterTop: 0.7, diameterBottom: 1, height: 1, tessellation: 8 }, scene); c.material = m; c.parent = root; c.isPickable = false; c.setEnabled(false); c.alwaysSelectAsActiveMesh = true; c.rotationQuaternion = new Quaternion(); return c; });
    streaks.push({ head, segs, pos: new Vector3(), vel: new Vector3(), trail: [], acc: 0, live: false, width: 10 });
  }
  const launch = (power: number) => {
    const st = streaks.find((x) => !x.live); if (!st) return;
    const a = Math.random() * Math.PI * 2, out = 8 + Math.random() * 32 * power, upv = 85 + Math.random() * 70 * power;
    st.pos.set(Math.cos(a) * 14, H, Math.sin(a) * 14); st.vel.set(Math.cos(a) * out, upv, Math.sin(a) * out); st.trail = [st.pos.clone()]; st.acc = 0; st.live = true; st.width = 7 + Math.random() * 8 + power * 4;
    st.head.setEnabled(true); st.head.scaling.setAll(st.width * 0.75);
  };
  const stepStreaks = (dt: number) => {
    for (const st of streaks) {
      if (!st.live) continue;
      st.vel.y -= 34 * dt; st.pos.addInPlace(st.vel.scale(dt)); st.acc += dt; st.head.position.copyFrom(st.pos);
      if (st.acc >= 0.11) { st.acc = 0; st.trail.unshift(st.pos.clone()); if (st.trail.length > TAIL + 1) st.trail.pop(); }
      if (st.pos.y < H * 0.35 && st.vel.y < 0) { st.live = false; st.head.setEnabled(false); st.segs.forEach((g) => g.setEnabled(false)); continue; }
      st.segs.forEach((g, i) => {
        const a = i === 0 ? st.pos : st.trail[i - 1], b = st.trail[i];
        if (!b) { g.setEnabled(false); return; }
        const d = a.subtract(b), len = d.length(); if (len < 0.05) { g.setEnabled(false); return; }
        g.setEnabled(true); g.position.copyFrom(a.add(b).scale(0.5)); Quaternion.FromUnitVectorsToRef(up, d.scale(1 / len), g.rotationQuaternion!);
        const w0 = st.width * 1.15 * Math.pow(1 - i / TAIL, 0.9) + 1.6; g.scaling.set(w0, len * 1.08, w0);
      });
    }
  };
  let spawnT = 0;

  let level = 0, target = 0, erupting = false, e = 0, flick = 0;
  const apply = () => {
    const l = level, ev = e;
    for (let r = 0; r < RIVERS; r++) rivers[r].forEach((seg, k) => seg.setEnabled(l > 0.12 && k / STEPS < Math.min(1, (l - 0.1) * 1.25 + ev * 0.6)));
    const pulse = 0.78 + 0.22 * Math.sin(flick * 2.1) * Math.sin(flick * 0.7 + 1);
    lakeMat.emissiveColor.set(0.35 + 0.65 * l, (0.12 + 0.33 * l) * pulse, 0.03 + 0.05 * l);
    rockMat.emissiveColor.set(0.24 * l + ev * 0.1, 0.075 * l, 0.03 * l);   // the flanks glow red from inside
    haloMat.alpha = Math.min(0.95, l * 0.9 + ev * 0.3); halo.setEnabled(haloMat.alpha > 0.02); halo.scaling.setAll(0.7 + l * 0.6 + ev * 0.9);
    steam.emitRate = 4 + (1 - l) * 2 + l * 26; ash.emitRate = l > 0.25 ? (l - 0.25) * 34 + ev * 120 : 0; embers.emitRate = l > 0.3 ? (l - 0.3) * 220 + ev * 700 : 0;
    ash.minEmitPower = 18 + ev * 50; ash.maxEmitPower = 34 + ev * 90; embers.minEmitPower = 40 + ev * 90; embers.maxEmitPower = 95 + ev * 180;
  };
  apply();
  return {
    root, vent,
    /** where the thing in the crater has its head, in the world */
    swimmer: () => swimmer.head(),
    get level() { return level; },
    /** 0 is the quiet mountain, 1 is glowing and smoking. It eases toward the target. */
    setTarget(l: number) { target = Math.max(0, Math.min(1, l)); },
    setLevel(l: number) { level = target = Math.max(0, Math.min(1, l)); apply(); },
    erupt(on: boolean) { erupting = on; if (!on) e = 0; },
    update(dt: number) { flick += dt; swimmer.update(flick); if (level > 0.3 || e > 0) { spawnT -= dt; const rate = (level - 0.25) * 2.4 + e * 8; while (spawnT <= 0 && rate > 0) { launch(Math.min(1.4, level + e)); spawnT += 1 / rate; } } stepStreaks(dt); level += (target - level) * Math.min(1, dt * 0.35); if (erupting) e = Math.min(1, e + dt * 0.5); else e = Math.max(0, e - dt * 0.2); apply(); },
  };
}
export type Volcano = ReturnType<typeof buildVolcano>;

/** Something is doing laps in the lava: a long neck, three humps, a tail, and (it has been here a while) a hard hat and safety glasses. */
function buildSwimmer(scene: Scene, root: TransformNode, lake: number) {
  const mat = (hex: string, glow = 0.45) => { const m = new StandardMaterial("sw" + hex, scene), c = Color3.FromHexString(hex); m.diffuseColor = c; m.emissiveColor = c.scale(glow); m.specularColor = Color3.Black(); m.fogEnabled = false; return m; };
  const skin = mat("#1f6b47", 0.14), belly = mat("#b9c94a", 0.2), white = mat("#ffffff", 0.8), black = mat("#0b0d10", 0), yellow = mat("#f2c41c", 0.6), ripple = mat("#ffd24a", 1);
  const ball = (parent: TransformNode, m: StandardMaterial, d: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => { const b = MeshBuilder.CreateSphere("swimball", { diameter: d, segments: 10 }, scene); b.material = m; b.parent = parent; b.position.set(x, y, z); b.scaling.set(sx, sy, sz); b.isPickable = false; return b; };
  const ring = (parent: TransformNode, d: number) => { const r = MeshBuilder.CreateTorus("swimripple", { diameter: d, thickness: 0.35, tessellation: 24 }, scene); r.material = ripple; r.parent = parent; r.position.y = 0.3; r.isPickable = false; return r; };
  const part = () => { const n = new TransformNode("swimpart", scene); n.parent = root; return n; };

  // the front: neck and head, facing the way it swims (+z of its own node)
  const front = part(), rings: Mesh[] = [];
  for (let i = 0; i <= 14; i++) { const k = i / 14, y = k * 15, z = Math.sin(k * Math.PI * 1.15) * 3.2 + k * 1.5, d = 5.2 - k * 2.4; ball(front, skin, d, 0, y, z); ball(front, belly, d * 0.7, 0, y, z + d * 0.2); }
  const head = new TransformNode("swimhead", scene); head.parent = front; head.position.set(0, 16.4, 0.8);
  ball(head, skin, 6, 0, 0, 0.6, 0.85, 0.75, 1.15); ball(head, skin, 4, 0, -0.5, 3.6, 0.9, 0.62, 1.2); ball(head, belly, 3.4, 0, -1.3, 3.4, 0.85, 0.4, 1.2);
  for (const sx of [-1, 1]) {
    ball(head, white, 1.6, sx * 1.3, 0.9, 2.9); ball(head, black, 0.75, sx * 1.35, 0.95, 3.65); ball(head, black, 0.4, sx * 0.6, -0.2, 5.8);
    const lens = MeshBuilder.CreateTorus("swimlens", { diameter: 2, thickness: 0.22, tessellation: 20 }, scene); lens.material = black; lens.parent = head; lens.position.set(sx * 1.3, 0.95, 3.95); lens.rotation.x = Math.PI / 2; lens.isPickable = false;
  }
  const bridge = MeshBuilder.CreateBox("swimbridge", { width: 0.8, height: 0.2, depth: 0.2 }, scene); bridge.material = black; bridge.parent = head; bridge.position.set(0, 1.05, 3.95); bridge.isPickable = false;
  const hat = MeshBuilder.CreateSphere("swimhat", { diameter: 4.6, segments: 12, slice: 0.5 }, scene); hat.material = yellow; hat.parent = head; hat.position.set(0, 1.7, 0.6); hat.isPickable = false;
  const brim = MeshBuilder.CreateCylinder("swimbrim", { diameter: 5.4, height: 0.3, tessellation: 20 }, scene); brim.material = yellow; brim.parent = head; brim.position.set(0, 1.75, 0.8); brim.isPickable = false;
  rings.push(ring(front, 8));
  // the rest of it, trailing round the lake behind
  const humps = [7, 5.8, 4.4].map((d) => { const n = part(); ball(n, skin, d, 0, 0, 0, 0.8, 1, 1.15); ball(n, belly, d * 0.22, 0, d * 0.5, 0); rings.push(ring(n, d * 1.35)); return n; });
  const tail = part();
  for (let i = 0; i < 7; i++) ball(tail, skin, 2.6 - i * 0.3, 0, i * 0.75, -i * 0.25);
  const fluke = ball(tail, skin, 3.4, 0, 5.4, -1.8, 1, 0.75, 0.2); rings.push(ring(tail, 4));

  const R = 13, at = new Vector3();
  const swim = (n: TransformNode, a: number, y: number) => { n.position.set(Math.cos(a) * R, lake + y, Math.sin(a) * R); n.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a)); };
  const update = (t: number) => {
    const a = t * 0.22;
    swim(front, a, Math.sin(t * 1.3) * 0.7);
    head.rotation.y = Math.sin(t * 0.55) * 0.7; head.rotation.x = Math.sin(t * 0.8) * 0.12;
    humps.forEach((n, i) => swim(n, a - 0.55 - i * 0.48, Math.sin(t * 2 - i * 1.4) * 0.9 - 0.3));
    swim(tail, a - 2.05, Math.sin(t * 2 - 4.4) * 0.5 - 0.5); tail.rotation.z = Math.sin(t * 2.4) * 0.3; fluke.rotation.y = Math.sin(t * 3) * 0.4;
    rings.forEach((r, i) => { const s = 1 + 0.18 * Math.sin(t * 3 + i * 1.7); r.scaling.set(s, 1, s); r.position.y = lake + 0.3 - (r.parent as TransformNode).position.y; });
  };
  update(0);
  return {
    update,
    head: () => { at.set(root.position.x + front.position.x, root.position.y + front.position.y + 16.4, root.position.z + front.position.z); return at; },
  };
}
