/** Everything past the pad: flat West Texas under a banded caprock, and Watts-Up Completions fracking with lightning.
 *  +x east, +z north, meters. The ground is flat everywhere you can walk; the caprock is out beyond the world's edge. */
import { ck } from "@rcmh2/ui/career";
import { Color3, Mesh, MeshBuilder, PointLight, Scene, StandardMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import { ROUTE as SAND_ROUTE } from "../roles/sand/sim.ts";
import { Builder } from "@rcmh2/engine/builder";

/** the lightning outfit: the coil, its victim well, and where you can stand and meddle */
export const ARC = { x: -222, z: 6, well: { x: -197, z: 6 }, button: { x: -186, z: -12 }, sign: { x: -160, z: 14 }, bale: { x: -214, z: -42 }, boss: { x: -182, z: -6 } };
/** hidden in the gap between the two rock walls, on the way to Mount Pettibone: only the drone gets a look */
export const LOST = { x: 106, z: 390 };
/** where the inflatable flamingo has drifted to */
export const flamingoAt: [number, number] = [-112, 104];
export const SPOTS = {
  pond: { x: -112, z: 59 }, mine: { x: -26, z: 214 }, wet: { x: 52, z: 244 }, rocks: { x: 14, z: 210 }, qc: { x: -14, z: 214 }, boss: { x: -20, z: 211 }, jacks: { x: 150, z: 8 }, goats: { x: 128, z: 66 },
  solar: { x: 138, z: 178 }, store: { x: 66, z: -196 }, tower: { x: 108, z: -150 }, windmill: { x: 146, z: 90 },
};
/** the caprock ring is the real edge of the world (its inside face is about 305 m out); this is only a backstop far behind it, for the drone */
export const WORLD_EDGE = 420;
/** the frac pond's water: center, width (x) and depth (z) */
export const POND = { x: -112, z: 92, w: 54, d: 40 };
/** the offset well that takes the frac hit, and throws its rods */
export const HIT_WELL = { x: 160, z: 34 };
/** the solar panels: where each one is, how dusty it is (0 clean, 1 buried), and a way to show it */
export const SOLAR: { x: number; z: number; dust: number; set(d: number): void }[] = [];
/** the sand mine's stockpiles: x, z, base diameter, height. They are ground you can drive up and jump off, not walls. */
export const PILES: [number, number, number, number][] = [[-62, 252, 34, 15], [-34, 268, 40, 19], [-6, 248, 26, 11], [-84, 232, 18, 7], [14, 272, 28, 13]];
/** how high the ground is at (x, z): zero everywhere but the piles, which are a cone on a low lip */
export function pileHeight(x: number, z: number) {
  let top = 0;
  for (const [px, pz, d, h] of PILES) {
    const s = Math.hypot(x - px, z - pz); if (s > d / 2 + 2) continue;
    const cone = h * Math.max(0, Math.min(1, (d / 2 - s) / (d / 2 - 0.75))), lip = 1.2 * Math.max(0, Math.min(1, (d / 2 + 2 - s) / 3));
    top = Math.max(top, cone, lip);
  }
  return top;
}

export interface Land {
  b: Builder;
  merged: Mesh[];
  animate(t: number, dt: number, px: number, pz: number): void;
  /** is the flamingo still on the pond, and take it off for good */
  flamingoHere(): boolean;
  catchFlamingo(): void;
  /** fire the coil now */
  strike(): void;
  /** the coil fired: how far away the listener is */
  onStrike: (dist: number) => void;
}

const MATS: [string, string, { emissive?: string }?][] = [
  ["rock1", "#9c4f32"], ["rock2", "#c27a4a"], ["rock3", "#dcae7c"], ["rocktop", "#8d8458"], ["scrub", "#6f7f45"], ["scrub2", "#8a8a52"], ["trunk", "#5a4128"],
  ["steel", "#9aa4ad"], ["dsteel", "#4a525b"], ["black", "#17191c"], ["white", "#f2f5f7"], ["offwhite", "#cfd4d8"], ["red", "#b3231c"], ["blue", "#2457b8"], ["green", "#1f8a4c"],
  ["yellow", "#e8b923"], ["copper", "#c26a30"], ["sand", "#b89a5e"], ["dsand", "#97793f"], ["berm", "#a87447"], ["water", "#2f7f8f"], ["pink", "#ff6fae"], ["cotton", "#f6f4ee"], ["soil", "#8a5a3a"],
  ["wood", "#8a6a42"], ["siding", "#d9d2bd"], ["roof", "#6a2f22"], ["goat", "#e8e2d4"], ["goat2", "#7a5a44"], ["mud", "#8a6a3a"], ["wetsand", "#9a7c4a"], ["rock", "#6f6a63"], ["rock0", "#8d877c"], ["straw", "#c9a64a"], ["road", "#8f7a55"], ["glass", "#7fb2d4"],
  ["neon", "#5ee9ff", { emissive: "#5ee9ff" }], ["lime", "#8dff6a", { emissive: "#3fae2a" }], ["lamp", "#fff2b0", { emissive: "#fff2b0" }],
];

export function buildLand(scene: Scene): Land {
  const b = new Builder(scene);
  for (const [k, c, o] of MATS) b.defMat(k, c, o ?? {});
  let seed = 4021; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
  const box = (m: string, x: number, y0: number, z: number, w: number, h: number, d: number, solid = false) => b.slab(m, x - w / 2, y0, z - d / 2, x + w / 2, y0 + h, z + d / 2, solid);
  const sign = (text: string, x: number, y: number, z: number, w: number, h: number, rotY: number, bg = "#14253a", fg = "#f4c04a", px = 48) => b.label(text, x, y, z, w, h, rotY, bg, fg, px);
  /** two legs and a board, read by somebody on the side `rotY` faces */
  const post = (text: string, x: number, z: number, w: number, rotY: number, bg?: string, fg?: string, h = 1.4) => {
    const ax = Math.abs(Math.cos(rotY)), az = Math.abs(Math.sin(rotY));
    for (const s of [-1, 1]) box("dsteel", x + s * ax * (w / 2 - 0.2), 0, z + s * az * (w / 2 - 0.2), 0.16, 2.4, 0.16);
    sign(text, x, 2.4 + h / 2, z, w, h, rotY, bg, fg);
  };
  const own = (name: string, hex: string, glow = 0, alpha = 1) => { const m = new StandardMaterial(name, scene); m.diffuseColor = Color3.FromHexString(hex); m.specularColor = Color3.Black(); if (glow) m.emissiveColor = Color3.FromHexString(hex).scale(glow); m.alpha = alpha; return m; };
  const part = (mesh: Mesh, mat: StandardMaterial, x: number, y: number, z: number, parent?: TransformNode) => { mesh.material = mat; mesh.position.set(x, y, z); mesh.isPickable = false; if (parent) mesh.parent = parent; return mesh; };

  // ---------------- dirt roads out to everything ----------------
  const road = (x0: number, z0: number, x1: number, z1: number) => b.slab("road", Math.min(x0, x1) - (x0 === x1 ? 3 : 0), 0, Math.min(z0, z1) - (z0 === z1 ? 3 : 0), Math.max(x0, x1) + (x0 === x1 ? 3 : 0), 0.03, Math.max(z0, z1) + (z0 === z1 ? 3 : 0));
  road(-165, -80, -66, -80); road(-165, -77, -165, 6); road(-168, 6, -142, 6);      // to Watts-Up
  road(-32, 102, -32, 212); road(55, -196, 62, -196);
  for (let i = 1; i < SAND_ROUTE.length; i++) { const [ax, az] = SAND_ROUTE[i - 1], [bx, bz] = SAND_ROUTE[i]; if (ax === bx || az === bz) road(ax, az, bx, bz); }   // the sand trucks' long way round                               // sand mine, gas station

  // ---------------- the caprock: a banded rim around the north, east and west ----------------
  /** a rock bluff and its walls: each tier is solid at its own width (the base sticks out 7 m past the top), so you stop at the rock you can see. `cap` is how high the top tier blocks (the drone has to climb over the ring) */
  const bluff = (x: number, z: number, w: number, d: number, h: number, cap = h + 2) => {
    b.blocker(x - (w + 14) / 2, 0, z - (d + 14) / 2, x + (w + 14) / 2, h * 0.3, z + (d + 14) / 2); b.blocker(x - (w + 6) / 2, 0, z - (d + 6) / 2, x + (w + 6) / 2, h * 0.6, z + (d + 6) / 2); b.blocker(x - w / 2, 0, z - d / 2, x + w / 2, cap, z + d / 2);
    box("rock1", x, 0, z, w + 14, h * 0.3, d + 14); box("rock2", x, h * 0.3, z, w + 6, h * 0.3, d + 6); box("rock1", x, h * 0.6, z, w + 1, h * 0.12, d + 1);
    box("rock3", x, h * 0.72, z, w, h * 0.28, d); box("rocktop", x, h, z, w - 2, 1, d - 2);
  };
  // the rim you run into: a solid ring of bluffs all the way round, close enough to be the edge of the world
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2, x = Math.cos(a) * 345, z = Math.sin(a) * 345;
    bluff(x, z, 60, 60, 22 + R() * 16, 60);
  }
  for (let i = 0; i < 15; i++) bluff(-420 + i * 60, 430 + (R() - 0.5) * 34, 62, 44, 26 + R() * 14);
  for (let i = 0; i < 10; i++) bluff(430 + (R() - 0.5) * 30, -160 + i * 60, 44, 62, 20 + R() * 14);
  for (let i = 0; i < 7; i++) bluff(-440 + (R() - 0.5) * 30, 60 + i * 62, 44, 62, 18 + R() * 12);
  for (const [x, z, w, h] of [[250, 250, 38, 30], [286, 226, 16, 18], [-330, -250, 46, 24], [300, -300, 60, 20], [-60, -430, 90, 14]] as number[][]) bluff(x, z, w, w * 0.8, h);

  // ---------------- the solar farm: acres of glass under an inch of West Texas, kept alive by a diesel ----------------
  { const glass = own("pvglass", "#1f3a6e", 0.12), dusty = own("pvdust", "#9d8a68");
    const make = (name: string, mat: StandardMaterial) => { const m = MeshBuilder.CreateBox(name, { width: 5.4, height: 0.12, depth: 2.6 }, scene); m.material = mat; m.isPickable = false; m.setEnabled(false); return m; };
    const clean = make("pvclean", glass), layer = MeshBuilder.CreateBox("pvdirt", { width: 5.4, height: 0.03, depth: 2.6 }, scene);
    layer.material = dusty; layer.isPickable = false; layer.setEnabled(false);
    for (let row = 0; row < 6; row++) for (let i = 0; i < 11; i++) {
      const x = SPOTS.solar.x - 33 + i * 6.6, z = SPOTS.solar.z - 18 + row * 8;
      const p = clean.createInstance("pv"), dirt = layer.createInstance("pvd"); dirt.parent = p; dirt.isPickable = false;
      const panel = { x, z, dust: 0, set(d: number) { panel.dust = Math.max(0, Math.min(1, d)); dirt.isVisible = panel.dust > 0.02; dirt.scaling.x = Math.max(0.01, panel.dust); dirt.position.set(-(1 - panel.dust) * 2.7, 0.075, 0); } };
      panel.set(R() < 0.72 ? 1 : 0); SOLAR.push(panel); p.position.set(x, 1.55, z); p.rotation.x = -0.5 + (R() < 0.08 ? 0.9 : 0); p.rotation.y = R() < 0.06 ? 0.5 : 0; p.isPickable = false;
      for (const s of [-1.8, 1.8]) box("dsteel", x + s, 0, z, 0.18, 1.5, 0.18);
      b.blocker(x - 2.7, 0, z - 1.1, x + 2.7, 2.1, z + 1.1);
    }
    const gx = SPOTS.solar.x - 46, gz = SPOTS.solar.z - 18;
    box("yellow", gx, 0.3, gz, 3.6, 2.0, 2.0, true); b.cyl("black", gx - 1.1, 3.0, gz, 0.34, 1.4); box("dsteel", gx, 0, gz, 4, 0.3, 2.4);
    b.beam("black", V(gx + 1.8, 0.4, gz), V(SPOTS.solar.x - 35, 0.4, SPOTS.solar.z - 18), 0.16, 5);
    sign("BACKUP POWER FOR\nTHE SOLAR FARM", gx, 1.4, gz - 1.06, 3.2, 1.0, 0, "#e8b923", "#111111", 44);
    post("SUNBEAM RANCH SOLAR\nNOW MAKING: 4 WATTS\nPANELS WASHED: ONCE, BY RAIN, 2019", SPOTS.solar.x - 12, SPOTS.solar.z - 28, 9, 0, "#fff3c4", "#7a4a00", 2.6);
  }

  // ---------------- frac pond ----------------
  { const { x, z, w, d } = POND;
    box("water", x, 0, z, w, 0.35, d);
    for (const [bx, bz, bw, bd] of [[x, z - d / 2 - 2, w + 8, 4], [x, z + d / 2 + 2, w + 8, 4], [x - w / 2 - 2, z, 4, d], [x + w / 2 + 2, z, 4, d]]) { box("berm", bx, 0, bz, bw, 0.9, bd); b.blocker(bx - bw / 2, 0, bz - bd / 2, bx + bw / 2, 0.9, bz + bd / 2); /* low enough to jump up on and fish from */ }
    post("FRAC POND\nNO SWIMMING. NO FISHING.\nNO IDEA WHAT IS IN IT.", x, z - d / 2 - 6, 6, 0, undefined, undefined, 1.8);
  }
  // an inflatable flamingo, loose on the pond (once you have caught it, it is gone for good)
  const flamingo = new TransformNode("flamingo", scene);
  let flamingoGone = false; try { flamingoGone = localStorage.getItem(ck("pp.flamingo")) === "1"; } catch { /* storage off */ }
  flamingo.setEnabled(!flamingoGone);
  { const pm = own("flamingom", "#ff6fae", 0.15), bm = own("beakm", "#222222");
    const ring = MeshBuilder.CreateTorus("float", { diameter: 2.4, thickness: 0.8, tessellation: 20 }, scene); part(ring, pm, 0, 0, 0, flamingo);
    const neck = MeshBuilder.CreateCylinder("neck", { diameter: 0.4, height: 1.8, tessellation: 8 }, scene); part(neck, pm, 0, 0.9, 1.1, flamingo); neck.rotation.x = 0.2;
    part(MeshBuilder.CreateSphere("head", { diameter: 0.7, segments: 8 }, scene), pm, 0, 1.85, 1.32, flamingo);
    part(MeshBuilder.CreateBox("beak", { width: 0.18, height: 0.18, depth: 0.55 }, scene), bm, 0, 1.75, 1.75, flamingo);
  }

  // ---------------- the sand mine ----------------
  { for (const [x, z, d, h] of PILES) { b.cyl("sand", x, h / 2, z, d, h, { tess: 22, dia2: 1.5 }); b.cyl("dsand", x, 0.6, z, d + 4, 1.2, { tess: 22, dia2: d - 2 }); }
    for (let i = 0; i < 3; i++) { const x = -4 + i * 7; for (const s of [-1.8, 1.8]) box("dsteel", x + s, 0, 228, 0.4, 8, 0.4); b.cyl("offwhite", x, 13, 228, 5.4, 10, { tess: 18 }); b.cyl("steel", x, 19, 228, 5.4, 2, { tess: 18, dia2: 0.6 }); b.blocker(x - 2.6, 0, 225.4, x + 2.6, 18, 230.6); }
    b.beam("dsteel", V(-46, 1, 232), V(-6, 19, 228), 1.4, 6); b.beam("black", V(-46, 1.9, 232), V(-6, 19.9, 228), 0.9, 4);
    box("yellow", -48, 0.8, 214, 5, 1.8, 2.8, true); box("yellow", -49, 2.6, 214, 2.4, 1.8, 2.4); box("glass", -49, 3.2, 214, 2.46, 0.9, 2.46); box("dsteel", -44.5, 0.3, 214, 2, 1.4, 3.4, true);
    for (const x of [-50, -46]) for (const s of [-1.6, 1.6]) b.cyl("black", x, 0.9, 214 + s, 1.8, 0.7, { axis: "z", tess: 14 });
    post("LOCAL SAND CO.\nIT'S RIGHT THERE. WE STILL\nSEND A TRUCK.", -22, 206, 7, 0, undefined, undefined, 1.9);
  }

  // the wash plant, its cloudy water, a pile still draining, and the rocks the screen was supposed to catch
  { const wx = 30, wz = 232;
    for (const sx of [-4, 4]) for (const sz of [-2.5, 2.5]) box("dsteel", wx + sx, 0, wz + sz, 0.35, 5, 0.35);
    box("blue", wx, 5, wz, 9.6, 1.6, 6); b.beam("dsteel", V(wx - 4, 6.8, wz), V(wx + 4, 8.2, wz), 1.6, 4); b.beam("black", V(wx - 14, 0.8, wz), V(wx - 3, 7, wz), 0.9, 4);
    b.cyl("steel", wx + 6.5, 3.2, wz, 3, 6.4, { tess: 16 }); b.beam("mud", V(wx + 6.5, 2.2, wz - 1.5), V(wx + 8, 0.1, wz - 8), 0.7, 6);
    b.blocker(wx - 4.8, 0, wz - 3, wx + 8.2, 7, wz + 3);
    // settling pond: nobody can see the bottom
    box("mud", wx + 9, 0, wz - 13, 12, 0.3, 9); for (const [bx, bz, bw, bd] of [[wx + 9, wz - 18, 14, 1.4], [wx + 9, wz - 8, 14, 1.4], [wx + 2.4, wz - 13, 1.4, 9], [wx + 15.6, wz - 13, 1.4, 9]]) { box("berm", bx, 0, bz, bw, 0.8, bd); b.blocker(bx - bw / 2, 0, bz - bd / 2, bx + bw / 2, 0.9, bz + bd / 2); }
    post("WASH WATER\nTURBIDITY: YES", wx + 9, wz - 21, 4, 0, "#e9ecef", "#6a4a1a", 1.4);
    // wet pile and the puddle running out of it
    b.cyl("wetsand", SPOTS.wet.x, 2.4, SPOTS.wet.z, 13, 4.8, { tess: 20, dia2: 2.5 }); b.cyl("mud", SPOTS.wet.x, 0.06, SPOTS.wet.z - 3, 15, 0.08, { tess: 20 }); b.blocker(SPOTS.wet.x - 4, 0, SPOTS.wet.z - 4, SPOTS.wet.x + 4, 3.5, SPOTS.wet.z + 4);
    post("WASHED YESTERDAY\nSHIPPING TODAY", SPOTS.wet.x, SPOTS.wet.z - 12, 4.4, 0, undefined, undefined, 1.4);
    // oversize
    for (let i = 0; i < 70; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 4.2, s = 0.4 + R() * 1.3; b.sphere(R() < 0.5 ? "rock" : "rock0", SPOTS.rocks.x + Math.cos(a) * r, s * 0.35 + Math.max(0, 2.2 - r * 0.6) * R(), SPOTS.rocks.z + Math.sin(a) * r, s, 3); }
    b.blocker(SPOTS.rocks.x - 3, 0, SPOTS.rocks.z - 3, SPOTS.rocks.x + 3, 2, SPOTS.rocks.z + 3);
    post("ROCKS WE FOUND\nIN YOUR SAND", SPOTS.rocks.x, SPOTS.rocks.z - 7, 4, 0, undefined, undefined, 1.4);
    // the QC bench: a table, jars of various brownness
    box("wood", SPOTS.qc.x, 0.9, SPOTS.qc.z, 2.6, 0.1, 1.1, true); for (const sx of [-1.1, 1.1]) box("dsteel", SPOTS.qc.x + sx, 0, SPOTS.qc.z, 0.12, 0.9, 0.9);
    ["offwhite", "sand", "mud", "wetsand"].forEach((m, i) => { b.cyl(m, SPOTS.qc.x - 0.9 + i * 0.6, 1.2, SPOTS.qc.z, 0.32, 0.4, { tess: 10 }); b.cyl("dsteel", SPOTS.qc.x - 0.9 + i * 0.6, 1.45, SPOTS.qc.z, 0.34, 0.1, { tess: 10 }); });
    post("SAND QC LAB", SPOTS.qc.x, SPOTS.qc.z + 1.6, 2.6, 0, "#e9ecef", "#14253a", 0.7);
  }

  // ---------------- the neighbors' pumpjacks ----------------
  const jacks: { beam: TransformNode; ph: number }[] = [];
  const jackBlue = own("jackblue", "#2457b8"), jackDark = own("jackdark", "#22262c"), jackRed = own("jackred", "#b3231c");
  for (const [i, [x, z]] of ([[160, -34], [196, 2], [160, 34], [214, 48], [190, -62], [232, -18]] as [number, number][]).entries()) {
    box("dsteel", x, 0, z, 7, 0.4, 2.2); for (const s of [-0.8, 0.8]) for (const u of [-1.4, 1.4]) b.beam(i % 2 ? "green" : "blue", V(x + u, 0, z + s), V(x, 4.4, z), 0.28, 6);
    b.cyl("dsteel", x - 3.8, 1.3, z, 0.25, 2.6); box("dsteel", x + 3.2, 0.4, z, 1.8, 1.4, 1.6); b.blocker(x - 4, 0, z - 1.2, x + 4.2, 2.2, z + 1.2);
    const beam = new TransformNode("pj" + i, scene); beam.position.set(x, 4.5, z);
    part(MeshBuilder.CreateBox("walk", { width: 6.8, height: 0.45, depth: 0.55 }, scene), i % 2 ? jackDark : jackBlue, 0, 0, 0, beam);
    part(MeshBuilder.CreateBox("horse", { width: 0.7, height: 1.7, depth: 0.8 }, scene), jackRed, -3.5, -0.35, 0, beam);
    part(MeshBuilder.CreateBox("weight", { width: 1.2, height: 1.0, depth: 0.9 }, scene), jackDark, 3.2, -0.3, 0, beam);
    jacks.push({ beam, ph: i * 1.3 });
  }
  post("OFFSET WELLS\nPLEASE DO NOT FRAC\nINTO THESE", 142, -6, 5, Math.PI / 2, "#e9ecef", "#b3231c", 1.9);

  // ---------------- Mrs. Pettibone's place: house, windmill, stock tank, goats ----------------
  { const x = 132, z = 88;
    box("siding", x, 0, z, 10, 3.2, 7, true); b.beam("roof", V(x - 5.4, 3.7, z), V(x + 5.4, 3.7, z), 2.6, 3); box("roof", x, 3.2, z, 10.8, 0.3, 7.8);
    box("wood", x - 5.03, 0, z - 1, 0.1, 2.2, 1.1); for (const u of [-2.4, 2.4]) box("glass", x + u, 1.4, z - 3.52, 1.3, 1.1, 0.08);
    post("PETTIBONE\nNO SOLICITORS\nNO FRAC SALESMEN", 122, 80, 4.4, Math.PI / 2, undefined, undefined, 1.8);
    b.cyl("dsteel", 146, 0.5, 96, 5, 1, { tess: 18 }); b.cyl("water", 146, 1.0, 96, 4.4, 0.12, { tess: 18 });
    box("dsteel", 146, 0, 91, 0.2, 2.2, 0.2); box("blue", 146, 2.2, 91, 2.2, 0.12, 1.4);
    post("SOLAR PUMP\nOUT OF ORDER: CLOUD", 146, 87, 3, 0);
    b.blocker(143.5, 0, 93.5, 148.5, 1.1, 98.5);
  }
  const goats: { n: TransformNode; x: number; z: number; ph: number }[] = [];
  { const pale = own("goatpale", "#e8e2d4"), brown = own("goatbrown", "#7a5a44"), dark = own("goathorn", "#33302c");
    for (let i = 0; i < 7; i++) {
      const n = new TransformNode("goat" + i, scene), m = i % 3 === 1 ? brown : pale, x = 118 + R() * 22, z = 52 + R() * 20;
      part(MeshBuilder.CreateBox("gbody", { width: 0.45, height: 0.45, depth: 0.95 }, scene), m, 0, 0.68, 0, n);
      part(MeshBuilder.CreateBox("ghead", { width: 0.28, height: 0.3, depth: 0.42 }, scene), m, 0, 1.0, 0.58, n);
      for (const s of [-1, 1]) { part(MeshBuilder.CreateBox("ghorn", { width: 0.05, height: 0.24, depth: 0.05 }, scene), dark, s * 0.1, 1.25, 0.46, n); for (const u of [-0.32, 0.32]) part(MeshBuilder.CreateBox("gleg", { width: 0.1, height: 0.48, depth: 0.1 }, scene), m, s * 0.16, 0.24, u, n); }
      n.position.set(x, 0, z); n.rotation.y = R() * 6.28; goats.push({ n, x, z, ph: R() * 6.28 });
    }
  }

  // ---------------- the gas station ----------------
  { const x = 80, z = -196;
    sign("STOP-N-FLOWBACK\nBURRITOS · LIVE BAIT · FR BY THE JUG", x - 5.4, 4.9, z, 14, 1.7, Math.PI / 2, "#14253a", "#f4c04a", 40);
    for (const u of [-6, 6]) box("dsteel", 66, 0, z + u, 0.35, 4.2, 0.35, true); box("white", 66, 4.2, z, 7, 0.5, 15); box("red", 66, 4.45, z, 7.2, 0.18, 15.2);
    for (const u of [-3, 3]) { box("dsteel", 66, 0, z + u, 1, 0.15, 2); box("red", 66, 0.15, z + u, 0.6, 1.5, 0.9, true); box("offwhite", 66, 1.0, z + u, 0.65, 0.5, 0.7); }
    box("offwhite", x - 5.7, 0, z + 6.6, 1.2, 2, 1.8, true); sign("ICE", x - 6.35, 1.3, z + 6.6, 1.2, 0.7, Math.PI / 2, "#2457b8", "#ffffff", 80);
    post("DIESEL: MP\nBURRITOS: $11\nREGRETS: INCLUDED", 58, -214, 4.2, 0, "#e9ecef", "#14253a", 1.9);
  }
  // ---------------- water tower ----------------
  { const x = 108, z = -150;
    for (const [sx, sz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { b.beam("steel", V(x + sx, 0, z + sz), V(x + sx * 0.55, 17, z + sz * 0.55), 0.5, 6); b.blocker(x + sx - 0.4, 0, z + sz - 0.4, x + sx + 0.4, 6, z + sz + 0.4); }
    b.cyl("offwhite", x, 20.5, z, 10, 7, { tess: 24 }); b.cyl("steel", x, 25, z, 10.2, 2, { tess: 24, dia2: 0.6 });
    sign("PETTIBONE, TX\nPOP. 11", x - 5.3, 20.6, z, 7.4, 3.2, Math.PI / 2, "#e9ecef", "#14253a", 60);
  }

  // ---------------- WATTS-UP COMPLETIONS: the arc frac ----------------
  const { x: cx, z: cz } = ARC;
  box("steel", cx + 8, 0, cz, 62, 0.06, 58);                                                    // a suspiciously clean white pad
  for (let i = 0; i < 4; i++) b.cyl("dsteel", cx, 1 + i * 0.5, cz, 11 - i * 1.6, 0.6, { tess: 24 });
  b.cyl("white", cx, 13.5, cz, 3.2, 22, { tess: 18 });
  for (let y = 3.6; y < 23.5; y += 0.8) b.cyl("copper", cx, y, cz, 3.7, 0.32, { tess: 18 });
  b.blocker(cx - 4.5, 0, cz - 4.5, cx + 4.5, 6, cz + 4.5);
  const metal = own("toroid", "#d7dde4", 0.12);
  part(MeshBuilder.CreateTorus("toroid", { diameter: 10, thickness: 3, tessellation: 40 }, scene), metal, cx, 26, cz);
  const orbMat = own("orb", "#7fefff", 1); orbMat.disableLighting = true; orbMat.fogEnabled = false;
  const orb = part(MeshBuilder.CreateSphere("orb", { diameter: 3.2, segments: 14 }, scene), orbMat, cx, 28.4, cz);
  // capacitor banks, glowing
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const x = cx - 12 + i * 5.2, z = cz + s * 21;
    box("white", x, 0, z, 4.4, 3.2, 3, true); box("neon", x, 2.5, z - s * 1.53, 3.8, 0.22, 0.08); for (const u of [-1.2, 0, 1.2]) { b.cyl("steel", x + u, 3.9, z, 0.7, 1.4); b.cyl("neon", x + u, 4.75, z, 0.45, 0.3); } }
  for (const z of [cz + 21, cz - 21]) b.beam("copper", V(cx - 12, 3.8, z), V(cx + 14, 3.8, z), 0.2, 6);
  for (const z of [cz + 18, cz - 18]) b.beam("copper", V(cx, 3.8, z), V(cx, 1.6, cz + Math.sign(z - cz) * 4), 0.5, 6);
  // the victim: one frac tree, no hoses, no pumps, one very large electrode
  { const { x, z } = ARC.well;
    box("dsteel", x, 0, z, 2.6, 0.2, 2.6); for (const y of [0.8, 1.9]) { box("white", x, y - 0.35, z, 0.8, 0.7, 0.8); for (const s of [-1, 1]) { b.cyl("steel", x + s * 0.6, y, z, 0.3, 0.5, { axis: "x" }); b.cyl("neon", x + s * 0.95, y, z, 0.65, 0.08, { axis: "x" }); } b.cyl("dsteel", x, y + 0.45, z, 0.65, 0.14); }
    b.cyl("copper", x, 3.6, z, 0.35, 2.2); b.sphere("neon", x, 4.9, z, 0.9, 10); b.blocker(x - 1, 0, z - 1, x + 1, 5, z + 1);
  }
  // power lines marching in from nowhere in particular
  for (let i = 0; i < 4; i++) { const x = cx - 34 - i * 24, z = cz + 30 + i * 14;
    for (const s of [-2, 2]) b.beam("dsteel", V(x + s, 0, z), V(x + s * 0.3, 16, z), 0.3, 5); box("dsteel", x, 15, z, 6, 0.3, 0.4);
    for (const s of [-2.6, 2.6]) b.beam("black", V(x + s, 15.2, z), V(x + s - 24, 15.2, z + 14), 0.08, 3); }
  for (const s of [-2.6, 2.6]) b.beam("black", V(cx - 34 + s, 15.2, cz + 30), V(cx - 12 + s, 5, cz + 21), 0.08, 3);
  // white trailers, the console with the big button, and the trade secret behind the hay: the capacitor banks
  for (let i = 0; i < 3; i++) { const x = cx + 26, z = cz + 10 + i * 5.4; box("white", x, 0.8, z, 11, 2.6, 3.2, true); box("lime", x, 2.9, z - 1.63, 10.4, 0.16, 0.06); for (const u of [-3, 3]) box("glass", x + u, 1.8, z - 1.63, 1.6, 0.8, 0.06); }
  { const { x, z } = ARC.button; box("white", x, 0, z, 1.4, 1.1, 1.4, true); b.cyl("red", x, 1.32, z, 0.8, 0.42, { tess: 18 }); post("DO NOT", x, z + 1.4, 1.8, 0, "#b3231c", "#ffffff", 0.7); }
  for (let i = 0; i < 6; i++) { const x = ARC.bale.x - 6 + (i % 3) * 5, z = ARC.bale.z + (i < 3 ? 0 : 2.2); b.cyl("straw", x, 1.4, z, 2.8, 4.6, { axis: "x", tess: 16 }); b.blocker(x - 2.3, 0, z - 1.4, x + 2.3, 2.8, z + 1.4); }
  for (let i = 0; i < 3; i++) { const x = ARC.bale.x - 6 + i * 6, z = ARC.bale.z - 5; box("white", x, 0.3, z, 4.6, 1.6, 2.2, true); box("lime", x, 1.5, z + 1.12, 4.4, 0.16, 0.06); for (let k = 0; k < 8; k++) { const cx2 = x - 1.65 + (k % 4) * 1.1, cz2 = z - 0.5 + Math.floor(k / 4); b.cyl("steel", cx2, 2.45, cz2, 0.75, 1.1, { tess: 14 }); b.cyl("copper", cx2, 3.1, cz2, 0.34, 0.22, { tess: 10 }); b.sphere("neon", cx2, 3.32, cz2, 0.22, 8); } }
  post("WATTS-UP COMPLETIONS\nTHE ARC FRAC\nNO WATER. NO SAND. NO PUMPS.\nNO PRODUCTION DATA.", ARC.sign.x, ARC.sign.z, 9, Math.PI / 2, "#e9f7ee", "#1d7a3a", 3.2);

  // ---------------- the lost sand truck, not as lost as advertised ----------------
  { const { x, z } = LOST, at = (m: string, u: number, y0: number, v: number, w: number, h: number, d: number) => box(m, x + u, y0, z + v, w, h, d);
    at("red", 6.6, 0.9, 0, 2.4, 2.4, 2.6); at("glass", 7.83, 2.1, 0, 0.05, 0.8, 2.2); at("dsteel", 0, 0.8, 0, 12.6, 0.35, 2.2);
    b.cyl("white", x - 0.7, 3.15, z, 2.5, 9.6, { axis: "x", tess: 20 });
    for (const u of [-5.5, 4.1]) b.sphere("white", x + u, 3.15, z, 2.3, 10);
    for (const u of [-3, -0.9, 1.2]) { b.cyl("white", x + u, 1.82, z, 0.5, 1.35, { tess: 14, dia2: 2.3 }); at("dsteel", u, 4.4, 0, 0.8, 0.14, 0.8); }
    for (const s of [-0.9, 0.9]) { at("steel", -5.9, 0.9, s, 0.16, 2.0, 0.16); at("steel", 4.3, 0.9, s, 0.16, 1.6, 0.16); }
    for (const u of [-5.3, -4.1, 4.4, 5.6, 7.2]) for (const s of [-1.25, 1.25]) b.cyl("black", x + u, 0.55, z + s, 1.1, 0.45, { axis: "z", tess: 14 });
    // the driver: a lawn chair, an umbrella, a cooler and no intention of going back
    at("sand", -2, 0.02, -5.5, 8, 0.05, 4.5);
    at("blue", -2, 0.45, -5.4, 0.9, 0.12, 0.9); at("blue", -2, 0.5, -4.95, 0.9, 0.9, 0.1); for (const u of [-2.4, -1.6]) at("steel", u, 0, -5.4, 0.08, 0.45, 0.8);
    at("yellow", -2, 0.57, -5.35, 0.55, 0.65, 0.35); b.sphere("siding", x - 2, 1.45, z - 5.35, 0.42, 10); b.sphere("white", x - 2, 1.62, z - 5.35, 0.44, 10); for (const u of [-2.15, -1.85]) at("dsteel", u, 0.45, -6.05, 0.2, 0.18, 0.9);
    b.cyl("steel", x - 3.4, 1.5, z - 5.4, 0.12, 3.0); b.cyl("pink", x - 3.4, 3.05, z - 5.4, 3.4, 0.6, { tess: 10, dia2: 0.2 });
    at("red", -0.6, 0.05, -5.8, 1.0, 0.6, 0.7); at("white", -0.6, 0.65, -5.8, 1.04, 0.14, 0.74);
    post("NOT LOST.\nRETIRED.", x + 3.6, z - 6, 3.4, 0, "#fff3c4", "#7a1d12", 1.6);
  }
  // hints for things worth finding
  post("LOOSE FLAMINGO\nWADE OUT AND GRAB IT\nIT LOOKS GOOD ON A BELT LOOP", -101, 66, 4.6, 0, "#ffe1ee", "#a01a5a", 1.9);

  // ---------------- brush ----------------
  const clear: [number, number, number, number][] = [[-74, 74, -100, 112], [-260, -150, -56, 44], [-168, -74, 60, 124], [-96, 70, 194, 290], [114, 156, 46, 102], [-190, -90, -192, -108], [52, 96, -222, -178], [96, 120, -162, -138], [46, 58, -240, -90], [-172, -64, -86, 12], [-38, -26, 100, 214], [150, 240, -70, 56], [84, 180, 140, 208], [90, 124, 376, 402]];
  for (let i = 0; i < 1100; i++) {
    const a = R() * Math.PI * 2, r = 60 + Math.sqrt(R()) * 330, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (clear.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) continue;
    const s = 0.7 + R() * 1.5;
    if (R() < 0.12) { b.cyl("trunk", x, 0.7, z, 0.25, 1.4, { tess: 5 }); b.sphere("scrub", x, 1.8, z, s + 1.2, 4); b.sphere("scrub2", x + 0.6, 1.5, z + 0.4, s, 4); }   // mesquite
    else b.sphere(R() < 0.6 ? "scrub" : "scrub2", x, s * 0.22, z, s, 4);
  }
  const merged = b.finish();

  // ---------------- tumbleweeds ----------------
  const weeds: { m: Mesh; x: number; z: number; sp: number }[] = [];
  { const wm = own("weed", "#9a7a46"); wm.wireframe = true;
    for (let i = 0; i < 7; i++) { const s = 0.8 + R() * 0.8, m = MeshBuilder.CreateIcoSphere("weed", { radius: s / 2, subdivisions: 2 }, scene); const x = -280 + R() * 560, z = -260 + R() * 520; part(m, wm, x, s / 2, z); weeds.push({ m, x, z, sp: 1.5 + R() * 3 }); } }

  // ---------------- the lightning ----------------
  const boltCore = own("boltcore", "#f2fdff", 1), boltGlow = own("boltglow", "#58c8ff", 1, 0.35);
  for (const m of [boltCore, boltGlow]) { m.disableLighting = true; m.fogEnabled = false; m.backFaceCulling = false; }
  const flash = new PointLight("arcflash", V(cx + 14, 20, cz), scene); flash.diffuse = Color3.FromHexString("#9fdcff"); flash.specular = Color3.Black(); flash.range = 150; flash.intensity = 0;
  let bolts: Mesh[] = [], wait = 6, firing = 0, redraw = 0, px = 0, pz = 0;
  const clearBolts = () => { for (const m of bolts) m.dispose(); bolts = []; };
  const zap = (from: Vector3, to: Vector3, wild: number, thick: number) => {
    const path: Vector3[] = [], n = 14;
    for (let i = 0; i <= n; i++) { const t = i / n, p = Vector3.Lerp(from, to, t), j = Math.sin(t * Math.PI) * wild; path.push(p.add(V((Math.random() - 0.5) * j, (Math.random() - 0.5) * j, (Math.random() - 0.5) * j))); }
    for (const [mat, r] of [[boltCore, thick], [boltGlow, thick * 3.2]] as [StandardMaterial, number][]) { const m = MeshBuilder.CreateTube("bolt", { path, radius: r, tessellation: 5 }, scene); m.material = mat; m.isPickable = false; bolts.push(m); }
  };
  const draw = () => {
    clearBolts();
    const top = V(cx, 28.4, cz), well = V(ARC.well.x, 4.9, ARC.well.z);
    zap(top, well, 7, 0.22); zap(top, well, 11, 0.08);
    for (let k = 0; k < 3; k++) { const x = cx - 12 + ((Math.random() * 6) | 0) * 5.2, s = Math.random() < 0.5 ? -1 : 1; zap(V(cx + (Math.random() - 0.5) * 8, 26, cz + s * 4), V(x, 4.9, cz + s * 21), 5, 0.06); }
  };
  const land: Land = {
    b, merged,
    onStrike: () => {},
    strike() { if (firing > 0) return; firing = 1.1; redraw = 0; wait = 10 + Math.random() * 7; land.onStrike(Math.hypot(px - cx, pz - cz)); },
    flamingoHere: () => !flamingoGone,
    /** take the flamingo out of the pond for good */
    catchFlamingo() { flamingoGone = true; flamingo.setEnabled(false); try { localStorage.setItem(ck("pp.flamingo"), "1"); } catch { /* storage off */ } },
    animate(t, dt, x, z) {
      px = x; pz = z;
            for (const j of jacks) j.beam.rotation.z = Math.sin(t * 1.2 + j.ph) * 0.22;
      flamingo.position.set(-112 + Math.sin(t * 0.11) * 18, 0.55 + Math.sin(t * 1.4) * 0.05, 92 + Math.cos(t * 0.08) * 12); flamingo.rotation.y = t * 0.15; flamingoAt[0] = flamingo.position.x; flamingoAt[1] = flamingo.position.z;
      for (const g of goats) { g.n.position.x = g.x + Math.sin(t * 0.22 + g.ph) * 1.8; g.n.position.z = g.z + Math.cos(t * 0.17 + g.ph) * 1.8; g.n.rotation.y = Math.atan2(Math.cos(t * 0.22 + g.ph) * 0.4, -Math.sin(t * 0.17 + g.ph) * 0.3); }
      for (const w of weeds) { w.x += w.sp * dt; if (w.x > 300) w.x = -300; w.m.position.set(w.x, w.m.position.y, w.z + Math.sin(w.x * 0.07) * 4); w.m.rotation.z -= w.sp * dt * 1.4; }
      // the coil: the orb swells while it charges, then lets go
      wait -= dt; if (wait <= 0 && dt > 0) land.strike();
      const charge = firing > 0 ? 1 : Math.max(0, 1 - wait / 4);
      orb.scaling.setAll(0.6 + charge * 0.8 + Math.sin(t * 22) * 0.07 * charge);
      if (firing > 0) { firing -= dt; redraw -= dt; if (redraw <= 0 && dt > 0) { draw(); redraw = 0.07; } flash.intensity = firing > 0 ? 0.35 + Math.random() * 0.8 : 0; if (firing <= 0) clearBolts(); }
    },
  };
  return land;
}
