/** The weather behind the title screen: a tornado wandering the far side of the pad, junk going round it, and the wind taking everything
 *  else sideways. world/tornado.ts brings the same funnel out on location. */
import { Color3, DynamicTexture, Mesh, MeshBuilder, Scene, StandardMaterial, Texture, TransformNode } from "@babylonjs/core";

export function buildTwister(scene: Scene) {
  let seed = 41; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const root = new TransformNode("twister", scene);
  const flat = (name: string, hex: string, alpha = 1, glow = 0.25) => { const m = new StandardMaterial(name, scene); m.diffuseColor = Color3.FromHexString(hex); m.emissiveColor = m.diffuseColor.scale(glow); m.specularColor = Color3.Black(); m.alpha = alpha; m.backFaceCulling = false; return m; };

  // the funnel: stacked open cones of streaked dust, each turning at its own speed
  const streaks = new DynamicTexture("twT", { width: 256, height: 64 }, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
  { const c = streaks.getContext() as CanvasRenderingContext2D; c.fillStyle = "#8a7c6c"; c.fillRect(0, 0, 256, 64); for (let i = 0; i < 260; i++) { const tone = 50 + ((R() * 130) | 0); c.fillStyle = `rgb(${tone},${tone - 8},${tone - 18})`; c.fillRect(R() * 256, R() * 64, 10 + R() * 70, 1 + R() * 4); } streaks.update(); streaks.wrapU = Texture.WRAP_ADDRESSMODE; }
  const dust = flat("twM", "#b3a28c", 0.92, 0.22); dust.diffuseTexture = streaks; dust.fogEnabled = false;
  const LAYERS = 15, H = 120, radius = (k: number) => 3 + Math.pow(k / LAYERS, 1.7) * 34;
  const rings: Mesh[] = [];
  for (let k = 0; k < LAYERS; k++) {
    const m = MeshBuilder.CreateCylinder("tw" + k, { height: (H / LAYERS) * 1.25, diameterBottom: radius(k) * 2, diameterTop: radius(k + 1) * 2, tessellation: 18, cap: Mesh.NO_CAP }, scene);
    m.material = dust; m.isPickable = false; m.parent = root; m.position.y = (k + 0.5) * (H / LAYERS); rings.push(m);
  }
  // the skirt of dirt it kicks up
  const skirt = flat("skirtM", "#b09070", 0.4, 0.2);
  const puffs: Mesh[] = [];
  for (let i = 0; i < 16; i++) { const m = MeshBuilder.CreateSphere("twp" + i, { diameter: 7 + R() * 8, segments: 5 }, scene); m.material = skirt; m.isPickable = false; m.parent = root; puffs.push(m); }
  // junk in the funnel: sheets of tin, hose, a porta-john or two
  const mats = [flat("j1", "#c9d2dc"), flat("j2", "#b3231c"), flat("j3", "#2457b8"), flat("j4", "#e8b923"), flat("j5", "#3a3f46")];
  const junk = Array.from({ length: 70 }, (_, i) => {
    const big = i % 23 === 0, m = MeshBuilder.CreateBox("junk" + i, { width: big ? 3 : 0.8 + R() * 2.2, height: big ? 5.5 : 0.15 + R() * 0.7, depth: big ? 3 : 0.6 + R() * 1.6 }, scene);
    m.material = big ? mats[2] : mats[i % mats.length]; m.isPickable = false; m.parent = root;
    return { m, k: R(), a: R() * 6.28, out: 2 + R() * 16, sp: 1.4 + R() * 2.2 };
  });
  // the wind across the location: scraps tumbling past and long streaks of dust
  const streak = flat("windM", "#e8cfa8", 0.22, 0.6);
  const wind = Array.from({ length: 70 }, (_, i) => {
    const line = i < 46, m = MeshBuilder.CreateBox("wind" + i, { width: line ? 9 + R() * 16 : 0.6 + R() * 1.4, height: line ? 0.12 : 0.1 + R() * 0.4, depth: line ? 0.12 : 0.4 + R() }, scene);
    m.material = line ? streak : mats[i % mats.length]; m.isPickable = false;
    return { m, line, x: (R() - 0.5) * 320, y: 1 + Math.pow(R(), 1.6) * 34, z: -90 + R() * 200, sp: (line ? 70 : 28) + R() * 50, ph: R() * 6.28 };
  });
  // and one of the neighbor's cows, going round with everything else and not happy about it
  const cow = new TransformNode("twcow", scene); cow.parent = root; cow.scaling.setAll(2.4);
  {
    const hide = flat("cowW", "#f4f1ea", 1, 0.45), spot = flat("cowB", "#1c1a18", 1, 0.05), pink = flat("cowP", "#e8a0a0", 1, 0.3), horn = flat("cowH", "#d9cfae", 1, 0.3);
    const part = (w: number, h: number, d: number, x: number, y: number, z: number, m: StandardMaterial) => { const b = MeshBuilder.CreateBox("cow", { width: w, height: h, depth: d }, scene); b.material = m; b.parent = cow; b.position.set(x, y, z); b.isPickable = false; };
    part(1.5, 1.3, 2.6, 0, 0, 0, hide);                                             // body
    part(1.55, 0.7, 0.8, 0, 0.32, -0.5, spot); part(1.54, 0.6, 0.6, 0, -0.2, 0.7, spot); part(0.7, 1.34, 0.7, 0.3, 0, 0.1, spot);
    part(0.9, 0.9, 0.9, 0, 0.55, 1.65, hide); part(0.95, 0.4, 0.45, 0, 0.3, 2.2, pink); part(0.45, 0.5, 0.5, 0.24, 0.8, 1.7, spot);   // head, muzzle, eye patch
    for (const s of [-1, 1]) { part(0.5, 0.16, 0.16, s * 0.65, 1.0, 1.55, horn); part(0.34, 1.1, 0.34, s * 0.5, -1.1, 1.0, hide); part(0.34, 1.1, 0.34, s * 0.5, -1.1, -1.0, hide); part(0.36, 0.25, 0.36, s * 0.5, -1.7, 1.0, spot); part(0.36, 0.25, 0.36, s * 0.5, -1.7, -1.0, spot); }
    part(0.5, 0.3, 0.5, 0, -0.75, -0.6, pink); part(0.1, 0.1, 1.2, 0, 0.3, -1.85, hide); part(0.22, 0.22, 0.3, 0, 0.3, -2.45, spot);   // udder and tail
  }
  let t = 0;
  const on = (v: boolean) => { root.setEnabled(v); for (const w of wind) w.m.setEnabled(v); };
  on(false);
  return {
    show: on,
    /** `around` is the camera's angle about the pad: the funnel keeps to the far side of it, wandering */
    /** out on location it is told where to stand */
    update(dt: number, around: number, at?: { x: number; z: number }) {
      t += dt;
      // kept off to one side, clear of the menu buttons
      const a = around + Math.PI + 0.62 + Math.sin(t * 0.17) * 0.14, d = 92 + Math.sin(t * 0.11) * 12;
      if (at) root.position.set(at.x, 0, at.z); else root.position.set(Math.sin(a) * d, 0, 14 + Math.cos(a) * d);
      rings.forEach((m, k) => { m.rotation.y = t * (6 - k * 0.25) + k; m.position.x = Math.sin(t * 1.3 + k * 0.42) * k * 0.75; m.position.z = Math.cos(t * 0.9 + k * 0.37) * k * 0.5; });
      puffs.forEach((m, i) => { const q = t * 2.4 + (i / puffs.length) * 6.28; m.position.set(Math.cos(q) * (8 + (i % 3) * 3), 2.5 + Math.sin(q * 2 + i) * 1.5, Math.sin(q) * (8 + (i % 3) * 3)); });
      for (const j of junk) { j.k = (j.k + dt * 0.055) % 1; const k = j.k * LAYERS, r = radius(k) + j.out * 0.5; j.a += dt * j.sp; j.m.position.set(Math.cos(j.a) * r + Math.sin(t * 1.3 + k * 0.42) * k * 0.75, j.k * H * 0.85 + 2, Math.sin(j.a) * r); j.m.rotation.set(t * j.sp, j.a, t * 1.7); }
      // the cow rides low and wide, well outside the dust where she can be seen
      const q = t * 1.15, out = 26 + Math.sin(t * 0.5) * 4;
      cow.position.set(Math.cos(q) * out, 34 + Math.sin(t * 0.7) * 12, Math.sin(q) * out); cow.rotation.set(Math.sin(t * 1.9) * 0.8, -q, t * 1.4);
      for (const w of wind) { w.x += w.sp * dt; if (w.x > 170) w.x = -170; w.m.position.set(w.x, w.y + Math.sin(t * 3 + w.ph) * (w.line ? 0.4 : 2.2), w.z); if (!w.line) w.m.rotation.set(t * 7 + w.ph, t * 5, t * 9); }
    },
  };
}
