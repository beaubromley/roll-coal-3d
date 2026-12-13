/** The location in 3D, built from layout.json so the map and the world never disagree. +x east, +z north, meters. */
import { Color3, DynamicTexture, Mesh, MeshBuilder, Scene, StandardMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import { Builder } from "@rcmh2/engine/builder";
import L from "../../layout.json";

export interface Item { id: string; name: string; kind: string; x: number; z: number; w: number; d: number; color?: string; phase?: string; count?: number; first?: number; wells?: string[]; parked?: boolean; boomTo?: number[]; leg?: string }
export const ITEMS = L.items as unknown as Item[];
export const item = (id: string) => ITEMS.find((i) => i.id === id)!;
export const RED_ZONES = L.redZones;

export interface Pad {
  b: Builder;
  merged: Mesh[];
  /** red paint on the ground: switched on while that area is live */
  zones: { id: string; x0: number; x1: number; z0: number; z1: number; mesh: Mesh }[];
  animate(t: number, dt: number, pumping: boolean): void;
}

const MATS: [string, string][] = [
  ["steel", "#9aa4ad"], ["dsteel", "#4a525b"], ["black", "#17191c"], ["white", "#e9ecef"], ["offwhite", "#cfd4d8"], ["red", "#b3231c"], ["dred", "#7c1a16"],
  ["orange", "#e2661a"], ["yellow", "#e8b923"], ["blue", "#2457b8"], ["lblue", "#9cc3ea"], ["green", "#1f8a4c"], ["purple", "#7c3aed"], ["teal", "#0f766e"],
  ["tan", "#c8a862"], ["wood", "#8a6a42"], ["glass", "#7fb2d4"], ["pipe", "#6b7077"], ["dirt", "#a04a26"], ["sand", "#d8bd7e"], ["straw", "#c9a64a"], ["scrub", "#6f7f45"],
  ["w1", "#dc2626"], ["w2", "#16a34a"], ["w3", "#2563eb"], ["w4", "#eab308"], ["w5", "#9333ea"],
];
const wellMat = (id: string) => "w" + id[0];

function noiseTex(scene: Scene, base: string, speck: string[], n: number, repeatU: number, repeatV = repeatU) {
  const size = 256, t = new DynamicTexture("noise", size, scene, true);
  const c = t.getContext() as CanvasRenderingContext2D;
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.fillStyle = base; c.fillRect(0, 0, size, size);
  for (let i = 0; i < n; i++) { c.fillStyle = speck[(r() * speck.length) | 0]; const s = 1 + r() * 2; c.fillRect(r() * size, r() * size, s, s); }
  t.update();
  t.wrapU = t.wrapV = 1; t.uScale = repeatU; t.vScale = repeatV; t.anisotropicFilteringLevel = 8;
  return t;
}
function sheet(scene: Scene, name: string, w: number, d: number, x: number, y: number, z: number, tex: DynamicTexture, zOffset: number, shadows: boolean) {
  const g = MeshBuilder.CreateGround(name, { width: w, height: d }, scene);
  const m = new StandardMaterial(name + "m", scene); m.diffuseTexture = tex; m.specularColor = Color3.Black(); m.zOffset = zOffset;
  g.material = m; g.position.set(x, y, z); g.receiveShadows = shadows; g.isPickable = false; g.freezeWorldMatrix();
}
function ground(scene: Scene) {
  const pasture = ["#8a7d52", "#a89a6b", "#77794a", "#b0925e"], caliche = ["#c2a978", "#dcc79c", "#ad9567", "#e4d2aa"];
  sheet(scene, "ground", 1600, 1600, 0, 0, 0, noiseTex(scene, "#9a895c", pasture, 5000, 178), 0, true);
  const b = L.bounds, w = b.x1 - b.x0, d = b.z1 - b.z0;
  sheet(scene, "padsheet", w, d, (b.x0 + b.x1) / 2, 0.015, (b.z0 + b.z1) / 2, noiseTex(scene, "#c9b183", caliche, 4200, w / 9, d / 9), -2, false);
  const road = (name: string, x0: number, z0: number, x1: number, z1: number, wide: number, y: number) => {
    const dx = Math.abs(x1 - x0), dz = Math.abs(z1 - z0), sw = dx > dz ? dx + wide : wide, sd = dx > dz ? wide : dz + wide;
    sheet(scene, name, sw, sd, (x0 + x1) / 2, y, (z0 + z1) / 2, noiseTex(scene, "#b29a6c", ["#a0895d", "#c4ad80", "#8f7a52"], 3600, sw / 6, sd / 6), -4, false);
  };
  L.road.slice(1).forEach(([x, z], i) => road("road" + i, L.road[i][0], L.road[i][1], x, z, L.roadWidth, 0.02 + i * 0.0015));
  road("leaseroad", 52, -300, 52, -92, 7, 0.045);
}

export function buildPad(scene: Scene): Pad {
  const b = new Builder(scene);
  for (const [k, hex] of MATS) b.defMat(k, hex);
  ground(scene);
  const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
  const box = (m: string, x: number, y0: number, z: number, w: number, h: number, d: number, solid = false) => b.slab(m, x - w / 2, y0, z - d / 2, x + w / 2, y0 + h, z + d / 2, solid);
  const wheel = (x: number, z: number, along: "x" | "z", dia = 1.1) => b.cyl("black", x, dia / 2, z, dia, 0.45, { axis: along === "x" ? "z" : "x", tess: 14 });
  const sign = (text: string, x: number, y: number, z: number, w: number, h: number, rotY: number, bg = "#14253a", fg = "#f4c04a", px = 56) => b.label(text, x, y, z, w, h, rotY, bg, fg, px);
  /** a post sign readable from the south */
  const post = (text: string, x: number, z: number, w = 3, bg?: string, fg?: string) => { box("dsteel", x - w / 2 + 0.1, 0, z, 0.08, 2.1, 0.08); box("dsteel", x + w / 2 - 0.1, 0, z, 0.08, 2.1, 0.08); sign(text, x, 2.35, z, w, 0.7, 0, bg, fg, 48); };
  /** a box trailer on wheels, long side along `along` */
  const trailer = (m: string, x: number, z: number, len: number, wid: number, along: "x" | "z", h = 2.4) => {
    const w = along === "x" ? len : wid, d = along === "x" ? wid : len;
    box("dsteel", x, 0.8, z, w, 0.3, d); box(m, x, 1.1, z, w, h, d); box("offwhite", x, 1.1 + h, z, w + 0.1, 0.12, d + 0.1);
    for (const s of [0.3, 0.42]) for (const side of [-1, 1]) wheel(x + (along === "x" ? len * s : (side * wid) / 2), z + (along === "x" ? (side * wid) / 2 : len * s), along);
    b.blocker(x - w / 2, 0, z - d / 2, x + w / 2, 1.1 + h, z + d / 2);
  };
  const truckCab = (m: string, x: number, z: number, along: "x" | "z", dir: number) => {
    const w = along === "x" ? 2.2 : 2.5, d = along === "x" ? 2.5 : 2.2;
    box(m, x, 0.9, z, w, 2.1, d, true); box("glass", x + (along === "x" ? dir * 1.12 : 0), 2.1, z + (along === "z" ? dir * 1.12 : 0), along === "x" ? 0.06 : 2.2, 0.7, along === "x" ? 2.2 : 0.06);
    for (const side of [-1, 1]) wheel(x + (along === "x" ? 0 : side * 1.25), z + (along === "x" ? side * 1.25 : 0), along);
  };
  const pickup = (x: number, z: number, m = "white") => {
    box("dsteel", x, 0.55, z, 2.1, 0.35, 5.2); box(m, x, 0.9, z + 1.7, 2.1, 0.55, 1.7); box(m, x, 0.9, z + 0.1, 2.1, 1.25, 1.7); box("glass", x, 1.55, z + 0.1, 2.14, 0.5, 1.5);
    box(m, x, 0.9, z - 1.8, 2.1, 0.5, 1.9);
    for (const sx of [-1, 1]) for (const sz of [-1.7, 1.7]) wheel(x + sx * 1.05, z + sz, "z", 0.95);
    b.blocker(x - 1.1, 0, z - 2.6, x + 1.1, 2.1, z + 2.6);
  };
  /** high-pressure iron: a pipe with unions, lying low enough to step over */
  const iron = (x0: number, z0: number, x1: number, z1: number, m = "orange", y = 0.34, dia = 0.26) => {
    b.beam(m, V(x0, y, z0), V(x1, y, z1), dia, 8);
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(len / 3);
    for (let i = 1; i <= n; i++) { const t = i / (n + 1); box("dred", x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t, 0.45, y + dia * 0.8, 0.45); }
  };
  const hose = (pts: [number, number][], m = "black", y = 0.13) => { for (let i = 1; i < pts.length; i++) b.beam(m, V(pts[i - 1][0], y, pts[i - 1][1]), V(pts[i][0], y, pts[i][1]), 0.2, 6); };

  /** engine, transmission, power end and fluid end along x. `at` turns a distance along the unit into world x, `u0` is where the engine starts, `k` scales the length */
  const pumpSet = (at: (u: number) => number, z: number, u0: number, k: number, wid: number, m: string) => {
    const u = (d: number) => at(u0 + d * k), span = (m2: string, d0: number, d1: number, y0: number, h: number, w: number) => box(m2, (u(d0) + u(d1)) / 2, y0, z, Math.abs(u(d1) - u(d0)), h, w);
    const tube = (m2: string, d0: number, d1: number, y: number, dz: number, dia: number) => b.cyl(m2, (u(d0) + u(d1)) / 2, y, z + dz, dia, Math.abs(u(d1) - u(d0)), { axis: "x" });
    // the diesel: block, hood with louvers, air cleaners, a muffler and its stack
    span("dsteel", 0, 2.7, 1.1, 0.7, wid * 0.72); span(m, 0.1, 2.6, 1.8, 0.72, wid * 0.86); span("black", 0.1, 2.6, 2.52, 0.06, wid * 0.6);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) box("black", u(0.4 + i * 0.36), 1.92, z + s * wid * 0.435, 0.12 * k, 0.48, 0.03);
    for (const s of [-0.28, 0.28]) b.cyl("black", u(0.55), 2.8, z + s * wid, 0.42, 0.42, { tess: 14 });
    tube("pipe", 1.3, 2.5, 2.82, -wid * 0.2, 0.42); b.cyl("pipe", u(2.45), 3.3, z - wid * 0.2, 0.22, 0.9); b.cyl("black", u(2.45), 3.8, z - wid * 0.2, 0.28, 0.12);
    // transmission and the drive shaft under its guard
    tube("dsteel", 2.85, 3.85, 1.6, 0, 0.95); tube("black", 3.1, 3.3, 1.6, 0, 1.08); tube("yellow", 3.85, 4.4, 1.6, 0, 0.36);
    // power end: the big rounded crankcase
    span("steel", 4.4, 6.1, 1.1, 0.75, wid * 0.7); b.cyl("steel", u(5.1), 1.85, z, 1.3 * Math.min(1, k + 0.2), wid * 0.74, { axis: "z", tess: 20 });
    for (const s of [-1, 1]) b.cyl("dsteel", u(5.1), 1.85, z + s * wid * 0.39, 0.7, 0.1, { axis: "z", tess: 16 });
    // five stay rods across to the fluid end, then the block with its valve caps and the suction manifold behind it
    for (let i = -2; i <= 2; i++) tube("steel", 5.7, 7.3, 1.62, i * wid * 0.15, 0.13);
    span(m === "blue" ? "red" : "dred", 7.3, 8.5, 1.15, 1.05, wid * 0.94);
    for (let i = -2; i <= 2; i++) { const dz = i * wid * 0.17; b.cyl("steel", u(7.9), 2.3, z + dz, 0.26, 0.2); b.cyl("black", u(7.9), 2.45, z + dz, 0.14, 0.1); tube("steel", 8.5, 8.66, 1.5, dz, 0.24); }
    b.cyl("pipe", u(8.85), 0.95, z, 0.42, wid, { axis: "z", tess: 14 }); for (const s of [-1, 1]) b.cyl("yellow", u(8.85), 0.95, z + s * wid * 0.52, 0.52, 0.1, { axis: "z", tess: 14 });
  };
  // ---------------- wells: frac trees ----------------
  for (const w of ITEMS.filter((i) => i.kind === "well")) {
    const c = wellMat(w.id), { x, z } = w;
    box("dsteel", x, 0, z, 2.2, 0.18, 2.2);
    b.cyl("orange", x, 0.55, z, 0.8, 0.75); b.cyl(c, x, 1.0, z, 1.0, 0.18);
    b.cyl("orange", x, 1.95, z, 0.46, 1.9, { tess: 16 });                                                    // the bore, so there is no daylight between the valves
    for (const y of [1.13, 1.97, 2.73]) b.cyl("dsteel", x, y, z, 0.68, 0.1, { tess: 16 });
    for (const y of [1.45, 2.35]) { box("orange", x, y - 0.28, z, 0.7, 0.56, 0.7); for (const s of [-1, 1]) { b.cyl("orange", x + s * 0.55, y, z, 0.26, 0.5, { axis: "x" }); b.cyl(c, x + s * 0.88, y, z, 0.62, 0.08, { axis: "x" }); } b.cyl("dsteel", x, y + 0.34, z, 0.62, 0.12); }
    box("orange", x, 2.75, z, 0.9, 0.7, 0.9); b.cyl("orange", x + 0.9, 3.1, z, 0.28, 1.1, { axis: "x" }); b.cyl("orange", x, 3.75, z, 0.45, 0.6); b.cyl(c, x, 4.15, z, 0.62, 0.2);
    b.blocker(x - 0.6, 0, z - 0.6, x + 0.6, 4.2, z + 0.6);
    sign(w.id, x - 0.45, 4.8, z, 1.3, 0.65, Math.PI / 2, w.color, w.id === "4H" ? "#111111" : "#ffffff", 150);
  }
  // ---------------- manifolds, missiles, legs ----------------
  const zA = item("zipA"), zB = item("zipB");
  for (const m of [zA, zB]) { iron(m.x, m.z - m.d / 2, m.x, m.z + m.d / 2, "orange", 0.36, 0.34); box("dsteel", m.x, 0, 0, 1.6, 0.12, m.d); }
  for (const w of ITEMS.filter((i) => i.kind === "well")) { const mx = w.leg === "A" ? zA.x : zB.x; iron(w.x + 0.6, w.z, mx, w.z, wellMat(w.id), 0.34, 0.22); box(wellMat(w.id), mx, 0.5, w.z, 0.5, 0.45, 0.5); }
  iron(-1.2, 24, zA.x, 21); iron(1.2, 24, zB.x, 21);
  for (const s of [-1.2, 1.2]) { iron(s, 24, s, 58, "red", 0.4, 0.34); box("dsteel", s, 0, 41, 1.5, 0.1, 34); }
  post("RED ZONE WHEN LIVE\nSTAY OUT", 8.8, -24, 3.2, "#b3231c", "#ffffff");

  // ---------------- frac pumps ----------------
  const fans: TransformNode[] = [];
  const fanMat = new StandardMaterial("fanm", scene); fanMat.diffuseColor = Color3.FromHexString("#2b2f35"); fanMat.specularColor = Color3.Black();
  for (const row of ITEMS.filter((i) => i.kind === "pumprow")) {
    const dir = row.x < 0 ? 1 : -1;                     // fluid end toward the central iron
    const step = (row.d - 2.9) / (row.count! - 1);
    for (let i = 0; i < row.count!; i++) {
      const z = row.z - row.d / 2 + 1.45 + i * step, n = row.first! + i, at = (u: number) => row.x + dir * u;
      // the trailer: two frame rails, stepped up into a gooseneck at the front, with landing legs under the step
      for (const s of [-0.8, 0.8]) { box("dsteel", at(1.2), 0.8, z + s, 9.6, 0.3, 0.22); box("dsteel", at(-4.9), 1.35, z + s, 2.2, 0.25, 0.22); box("dsteel", at(-3.7), 0.8, z + s, 0.28, 0.8, 0.22); box("steel", at(-3.3), 0.1, z + s, 0.16, 0.75, 0.16); box("black", at(-3.3), 0, z + s, 0.42, 0.1, 0.42); }
      for (const u of [-5.6, -4.3, -2.2, 0, 2.2, 4.4]) box("dsteel", at(u), u < -3.6 ? 1.38 : 0.84, z, 0.18, 0.16, 1.7);
      // radiator, with slats on its sides and face, a fan ring on top
      box("blue", at(-5.0), 1.6, z, 1.5, 1.75, 2.3);
      for (let j = 0; j < 7; j++) { for (const s of [-1, 1]) box("black", at(-5.0), 1.75 + j * 0.21, z + s * 1.16, 1.2, 0.1, 0.03); box("black", at(-5.765), 1.75 + j * 0.21, z, 0.03, 0.1, 1.9); }
      b.cyl("dsteel", at(-5.0), 3.38, z, 1.75, 0.08, { tess: 24 }); b.cyl("black", at(-5.0), 3.44, z, 1.5, 0.06, { tess: 24 });
      pumpSet(at, z, -3.9, 1, 2.2, "blue");
      // fuel and oil tanks down low, a red stripe, mud flaps
      for (const s of [-1, 1]) { b.cyl("steel", at(-1.4), 0.55, z + s * 1.0, 0.55, 2.2, { axis: "x", tess: 14 }); box("red", at(-0.3), 1.12, z + s * 1.2, 4.6, 0.1, 0.03); box("black", at(5.9), 0.15, z + s * 1.0, 0.04, 0.7, 0.45); }
      for (const u of [2.0, 3.35, 4.7]) for (const side of [-1, 1]) { wheel(at(u), z + side * 1.15, "x", 0.9); b.cyl("steel", at(u), 0.45, z + side * 1.4, 0.36, 0.06, { axis: "z" }); box("black", at(u), 0.96, z + side * 1.18, 1.15, 0.06, 0.4); }
      iron(at(5.2), z, row.x < 0 ? -1.4 : 1.4, z, "dred", 0.5, 0.16);
      b.blocker(row.x - 6, 0, z - 1.2, row.x + 6, 3.4, z + 1.2);
      if (i % 3 === 0 || n === 7) sign("P" + n, at(-5.82), 2.45, z, 0.9, 0.6, dir > 0 ? Math.PI / 2 : -Math.PI / 2, "#14253a", "#f4c04a", 150);
      const hub = new TransformNode("fan" + n, scene); hub.position.set(at(-5.0), 3.5, z);
      for (let k = 0; k < 2; k++) { const bl = MeshBuilder.CreateBox("blade", { width: 1.35, height: 0.04, depth: 0.2 }, scene); bl.material = fanMat; bl.rotation.y = k * Math.PI / 2; bl.parent = hub; bl.isPickable = false; }
      fans.push(hub);
    }
  }

  // ---------------- blender, spare, boost ----------------
  for (const id of ["blender", "spare"]) {
    const it = item(id), { x, z } = it, m = id === "spare" ? "dred" : "red";
    truckCab(m, x + 5.6, z, "x", 1);
    box(m, x + 7.0, 0.9, z, 0.9, 1.0, 2.1); box("black", x + 7.47, 1.0, z, 0.04, 0.8, 1.3); box("steel", x + 7.55, 0.65, z, 0.25, 0.3, 2.6);   // hood, grille, bumper
    for (const s of [-1, 1]) { wheel(x + 6.9, z + s * 1.2, "x", 1.1); box("white", x + 7.48, 1.3, z + s * 0.82, 0.04, 0.22, 0.28); b.cyl("steel", x + 4.35, 2.5, z + s * 1.0, 0.2, 2.6); }
    for (const s of [-0.95, 0.95]) box("dsteel", x + 0.3, 0.8, z + s, 10, 0.32, 0.26);
    box("dsteel", x - 0.2, 1.08, z, 8.6, 0.08, 2.5);
    // engine house at the back: louvers, stack, radiator grille
    box(m, x - 3.1, 1.16, z, 2.4, 1.6, 2.3); box("offwhite", x - 3.1, 2.76, z, 2.5, 0.08, 2.4);
    for (let j = 0; j < 6; j++) { for (const s of [-1, 1]) box("black", x - 3.3, 1.42 + j * 0.2, z + s * 1.16, 1.5, 0.09, 0.03); box("black", x - 4.31, 1.42 + j * 0.2, z, 0.03, 0.09, 1.7); }
    b.cyl("pipe", x - 2.4, 3.3, z + 0.6, 0.3, 1.0); b.cyl("black", x - 2.4, 3.85, z + 0.6, 0.36, 0.12); b.cyl("black", x - 3.6, 2.9, z - 0.4, 0.9, 0.12, { tess: 20 });
    // the mixing tub, with its rim and the agitator motor across the top
    b.cyl("dsteel", x + 0.4, 2.0, z - 0.1, 1.9, 1.7, { tess: 24 }); b.cyl("steel", x + 0.4, 2.88, z - 0.1, 2.02, 0.1, { tess: 24 }); b.cyl("black", x + 0.4, 2.9, z - 0.1, 1.7, 0.08, { tess: 24 });
    box("steel", x + 0.4, 2.95, z - 0.1, 2.0, 0.1, 0.22); b.cyl("yellow", x + 0.4, 3.25, z - 0.1, 0.45, 0.5);
    // the sand hopper on the silo side, and three screws climbing from it into the tub
    b.cyl("yellow", x + 0.4, 1.0, z + 1.85, 1.1, 0.8, { dia2: 2.2, tess: 4 });
    for (let k = -1; k <= 1; k++) { const low = V(x + 0.4 + k * 0.55, 0.85, z + 1.85), high = V(x + 0.4 + k * 0.42, 3.45, z + 0.25); b.beam("steel", low, high, 0.3, 10); b.beam("dsteel", Vector3.Lerp(low, high, 0.45), Vector3.Lerp(low, high, 0.5), 0.4, 10); b.beam("black", high, Vector3.Lerp(low, high, 1.1), 0.36, 10); }
    // suction and discharge manifolds down both sides, capped stubs, and the two big centrifugal pumps
    for (const s of [-1, 1]) { b.cyl("pipe", x - 0.2, 0.62, z + s * 1.32, 0.34, 6.4, { axis: "x", tess: 14 }); for (let i = 0; i < 9; i++) { b.cyl("steel", x - 3.0 + i * 0.7, 0.62, z + s * 1.55, 0.22, 0.2, { axis: "z" }); b.cyl(s < 0 ? "blue" : "orange", x - 3.0 + i * 0.7, 0.62, z + s * 1.68, 0.3, 0.08, { axis: "z" }); } }
    for (const u of [-1.3, 2.0]) { b.cyl("dsteel", x + u, 1.5, z - 0.85, 0.8, 0.4, { axis: "z", tess: 18 }); b.cyl("steel", x + u, 1.5, z - 1.08, 0.3, 0.1, { axis: "z" }); }
    // the operator's perch up top: windows all round, a roof, a rail and a ladder
    box("dsteel", x + 3.0, 1.16, z, 1.7, 0.9, 2.2); box("white", x + 3.0, 2.06, z, 1.8, 1.4, 2.2); box("glass", x + 3.0, 2.55, z, 1.84, 0.62, 2.24); box("offwhite", x + 3.0, 3.46, z, 2.0, 0.12, 2.4);
    for (const u of [2.15, 3.0, 3.85]) for (const s of [-1, 1]) box("white", x + u, 2.55, z + s * 1.13, 0.09, 0.62, 0.02);
    for (let i = 0; i < 5; i++) box("steel", x + 2.0, 0.35 + i * 0.4, z - 1.2, 0.5, 0.06, 0.06); for (const s of [-0.27, 0.27]) box("steel", x + 2.0 + s, 0.1, z - 1.2, 0.05, 2.0, 0.05);
    for (const u of [-4.2, -2.8, 4.2]) for (const s of [-1, 1]) { wheel(x + u, z + s * 1.2, "x", 1.1); b.cyl("steel", x + u, 0.55, z + s * 1.45, 0.42, 0.06, { axis: "z" }); }
    b.blocker(x - 4.5, 0, z - 1.3, x + 6.7, 3.2, z + 1.3);
    sign(id === "spare" ? "SPARE BLENDER\nDO NOT NEED" : "BLENDER\nNOT FOR MARGARITAS", x - 0.5, 2.0, z - 1.36, 3.4, 0.9, 0, "#14253a", "#f4c04a", 40);
  }
  { const { x, z } = item("boost"); box("dsteel", x, 0.4, z, 2.4, 0.3, 4); box("red", x, 0.7, z - 0.9, 1.8, 1.3, 1.6, true); b.cyl("steel", x, 1.3, z + 0.9, 1.2, 1.4, { axis: "x" }); for (const s of [-1, 1]) wheel(x + s * 1.3, z + 1, "z"); b.blocker(x - 1.4, 0, z - 2, x + 1.4, 2.2, z + 2); }
  // ---------------- water tank ----------------
  { const t = item("tank"), r = t.w / 2;
    b.cyl("steel", t.x, 4.5, t.z, t.w, 9, { tess: 36 }); for (const y of [1.5, 4.5, 7.5]) b.cyl("dsteel", t.x, y, t.z, t.w + 0.2, 0.18, { tess: 36 });
    const dome = MeshBuilder.CreateSphere("dome", { diameter: t.w + 0.1, segments: 24, slice: 0.5 }, scene); dome.position.set(t.x, 9, t.z); dome.scaling.y = 0.45; const dm = new StandardMaterial("domem", scene); dm.diffuseColor = Color3.FromHexString("#39424c"); dm.backFaceCulling = false; dome.material = dm;
    for (let k = 0; k < 5; k++) { const w = (r * 2) * Math.cos((k - 2) * 0.32) * 0.9; b.blocker(t.x - w / 2, 0, t.z - r + k * (t.w / 5), t.x + w / 2, 9, t.z - r + (k + 1) * (t.w / 5)); }
    sign("SOME HIGH QUALITY H2O", t.x + 1.5, 5.4, t.z - r - 0.15, 8, 2.2, 0, "#e9eef3", "#14253a", 44);
  }
  hose([[-17, 66], [-13, 70], [-6, 69], [-4, 66]]); hose([[-17, 68], [-14, 71], [-5, 70], [-3, 66]]); hose([[-15.4, 62], [-12.5, 61], [-8, 62]], "dsteel"); hose([[-3, 62], [-1.4, 58]]); hose([[0, 62], [1.4, 58]]);
  hose([[-33, 90], [-27, 80]], "blue"); hose([[-70, 90], [-33, 90]], "blue");
  // ---------------- chemicals ----------------
  { const it = item("frrow"), step = it.d / it.count!;
    for (let i = 0; i < it.count!; i++) { const z = it.z - it.d / 2 + step * (i + 0.5); trailer("lblue", it.x, z, it.w, step * 0.82, "x", 1.9); if (i % 3 === 0) sign("SLICK STUFF\nFR " + (i + 1), it.x + it.w / 2 + 0.08, 2.1, z, step * 0.8, 1.1, -Math.PI / 2, "#14507a", "#ffffff", 70); }
    hose([[-35, 64], [-30, 59], [-15, 60.5], [-7, 63]], "teal");
  }
  { const it = item("totes"); for (let i = 0; i < 3; i++) { box("white", it.x - 1.4 + i * 1.4, 0, it.z, 1.1, 1.15, 1.1, true); box("dsteel", it.x - 1.4 + i * 1.4, 1.15, it.z, 0.4, 0.12, 0.4); } }
  { const it = item("acid"); box("blue", it.x, 0.8, it.z, 10, 0.7, 2.6); b.cyl("black", it.x, 2.4, it.z, 2.4, 9, { axis: "x", tess: 24 }); for (const u of [-4, -2.8, 4]) for (const s of [-1, 1]) wheel(it.x + u, it.z + s * 1.3, "x"); b.blocker(it.x - 5, 0, it.z - 1.4, it.x + 5, 3.6, it.z + 1.4); sign("ACID\nNOT A BEVERAGE", it.x, 2.4, it.z - 1.3, 3, 1, 0, "#e8b923", "#111111", 52); }
  // ---------------- sand ----------------
  for (const id of ["sandA", "sandB"]) {
    const it = item(id);
    for (let i = 0; i < 3; i++) { const x = it.x - 3.3 + i * 3.3;
      for (const sx of [-1.2, 1.2]) for (const sz of [-3, 3]) box("dred", x + sx, 0, it.z + sz, 0.22, 3.2, 0.22);
      box("white", x, 3.2, it.z, 3.0, 10, 7.5); box("offwhite", x, 13.2, it.z, 3.1, 0.4, 7.6); box("steel", x, 2.2, it.z, 1.4, 1.0, 1.4);
      for (let y = 4.2; y < 12.6; y += 1.4) box("offwhite", x, y, it.z - 3.78, 2.9, 0.1, 0.08);
    }
    b.blocker(it.x - 4.9, 0, it.z - 3.8, it.x + 4.9, 13.6, it.z + 3.8);
    b.beam("white", V(it.x - 4.5, 14.3, it.z), V(it.x + 4.5, 14.3, it.z), 0.7, 6);
  }
  sign("SAND. YES, WE TRUCKED SAND\nTO A DESERT.", 1.5, 9, 77.9, 7.4, 1.8, 0, "#14253a", "#f4c04a", 40);
  b.beam("dsteel", V(-3, 1.6, 76), V(1, 1.2, 71.5), 0.8, 6); b.beam("dsteel", V(6, 1.6, 76), V(1, 1.2, 71.5), 0.8, 6); b.beam("red", V(1, 1.3, 71.5), V(-0.5, 3.4, 65.5), 0.9, 6);
  for (const [x, z] of [[20.5, 82], [25.5, 80]] as [number, number][]) { trailer("tan", x, z - 1.5, 8, 2.5, "z", 2.2); truckCab("white", x, z + 3.9, "z", 1); }
  // ---------------- gas and diesel ----------------
  { const it = item("cng"), step = it.d / it.count!;
    for (let i = 0; i < it.count!; i++) { const z = it.z - it.d / 2 + step * (i + 0.5); trailer("white", it.x, z, it.w, step * 0.82, "x", 2.2); sign("BIG AL GAS " + (i + 1), it.x - it.w / 2 - 0.08, 2.3, z, step * 0.8, 0.8, Math.PI / 2, "#b3231c", "#ffffff", 60); }
  }
  { const s = item("gasskid"); box("dsteel", s.x, 0, s.z, 3, 0.3, 4); box("purple", s.x, 0.3, s.z, 2.2, 1.6, 2.6, true); b.cyl("steel", s.x, 2.2, s.z, 0.8, 2.8, { axis: "z" }); hose([[24, 44], [22.5, 44]], "purple"); hose([[19.5, 44], [16.2, 44]], "purple"); }
  { const d = item("diesel"); b.cyl("dred", d.x, 1.4, d.z, 2.2, 4, { axis: "x", tess: 20 }); box("dsteel", d.x - 1.4, 0, d.z, 0.3, 0.6, 1.8); box("dsteel", d.x + 1.4, 0, d.z, 0.3, 0.6, 1.8); b.blocker(d.x - 2, 0, d.z - 1.1, d.x + 2, 2.6, d.z + 1.1); sign("DIESEL\nPLAN B", d.x, 1.4, d.z - 1.16, 1.8, 0.8, 0); }
  // ---------------- accumulators (the valve skids): handles face out, away from the wells; bottles on the well side ----------------
  for (const acc of ITEMS.filter((i) => i.kind === "accum")) {
    const { x, z, d } = acc;
    box("dsteel", x, 0, z, 3, 0.25, d);
    for (let i = 0; i < Math.floor(d / 0.55); i++) { const zz = z - d / 2 + 0.35 + i * 0.55; b.cyl("dred", x - 0.8, 1.0, zz, 0.45, 1.5); b.cyl("black", x - 0.8, 1.82, zz, 0.3, 0.15); }
    box("dsteel", x + 0.5, 0.25, z, 0.7, 0.9, d - 0.6);
    acc.wells!.forEach((id, i) => { const zz = z - d / 2 + (i + 0.5) * d / acc.wells!.length; box(wellMat(id), x + 0.88, 0.6, zz, 0.08, 0.5, 1.2); b.beam("steel", V(x + 0.9, 1.0, zz), V(x + 1.35, 1.55, zz), 0.09, 6); b.cyl(wellMat(id), x + 1.38, 1.6, zz, 0.28, 0.3, { axis: "z" }); hose([[x - 1.2, zz], [7.5, item(id).z + 0.5], [0.8, item(id).z + 0.5]], wellMat(id), 0.09); });
    b.blocker(x - 1.5, 0, z - d / 2, x + 1, 1.9, z + d / 2);
    sign("ACCUMULATOR " + acc.wells!.map((w) => w[0]).join("+") + "\nCALL BY COLOR ONLY", x - 1.2, 2.45, z, d - 0.4, 0.9, Math.PI / 2, "#14253a", "#f4c04a", 40);
  }
  // ---------------- cranes, lubricators, wireline ----------------
  for (const c of ITEMS.filter((i) => i.kind === "crane")) {
    const west = c.x < 0, { x, z } = c;
    const d = west ? -1 : 1, cx = x + d * 5.3, nose = cx + d * 1.12;
    const tip = V(c.boomTo![0], 17, c.boomTo![1]), foot = V(x, 3.0, z);
    // ---- the carrier: frame, deck, cab, five axles of big tires under fenders
    box("dsteel", x + d * 0.4, 0.75, z, 9.4, 0.4, 2.0); box("yellow", x, 1.15, z, 8.6, 0.55, 2.5); box("dsteel", x, 1.7, z, 8.5, 0.08, 2.4);
    b.blocker(x - 4.3, 0.9, z - 1.3, x + 4.3, 1.8, z + 1.3);
    truckCab("yellow", cx, z, "x", d);
    box("yellow", cx, 3.0, z, 2.3, 0.12, 2.6); box("black", nose + d * 0.02, 1.15, z, 0.05, 0.65, 1.3); box("dsteel", nose + d * 0.14, 0.62, z, 0.36, 0.42, 2.8);   // roof, grille, bumper
    box("orange", cx, 3.12, z, 0.35, 0.2, 0.8);
    for (const side of [-1, 1]) {
      box("white", nose + d * 0.03, 1.3, z + side * 0.98, 0.06, 0.24, 0.32); box("glass", cx + d * 0.25, 2.1, z + side * 1.26, 1.1, 0.7, 0.05); box("dsteel", cx - d * 0.45, 1.0, z + side * 1.27, 0.04, 1.85, 0.03);
      box("black", nose - d * 0.1, 2.25, z + side * 1.55, 0.1, 0.55, 0.24); box("dsteel", nose - d * 0.1, 2.45, z + side * 1.38, 0.08, 0.06, 0.34); box("dsteel", cx, 0.45, z + side * 1.35, 1.3, 0.1, 0.35);
      for (const u of [-3.4, -1.95, 1.95, 3.4, 5.55]) { const wx = x + d * u; wheel(wx, z + side * 1.3, "x", 1.35); b.cyl("steel", wx, 0.675, z + side * 1.54, 0.62, 0.06, { axis: "z", tess: 16 }); b.cyl("yellow", wx, 0.675, z + side * 1.58, 0.24, 0.06, { axis: "z" }); box("black", wx, 1.4, z + side * 1.36, 1.3, 0.09, 0.42); }
      // the deck rail, toolboxes and the company name
      for (const u of [-4.1, -2.7, 2.7, 4.1]) box("steel", x + d * u, 1.74, z + side * 1.2, 0.06, 0.62, 0.06);
      for (const u of [-3.4, 3.4]) box("steel", x + d * u, 2.33, z + side * 1.2, 1.5, 0.06, 0.06);
      box("dsteel", x + d * 0.55, 0.45, z + side * 1.15, 1.5, 0.6, 0.45);
      sign("UPSY DAISY CRANE CO.\nDO NOT STAND UNDER IT", x - d * 0.2, 1.42, z + side * 1.27, 3.2, 0.5, side < 0 ? 0 : Math.PI, "#f4c04a", "#14100c", 46);
    }
    for (let i = 0; i < 4; i++) box("steel", x - d * 4.35, 0.3 + i * 0.4, z, 0.08, 0.07, 0.7);                                  // ladder up the back
    // ---- outriggers: beams run out both sides, rams down onto round pads on timber mats
    for (const u of [-4.0, 4.0]) { box("yellow", x + u, 0.75, z, 0.42, 0.42, 4.4); for (const side of [-1, 1]) { const oz = z + side * 2.9; box("steel", x + u, 0.82, z + side * 2.4, 0.3, 0.28, 1.4); b.cyl("steel", x + u, 0.55, oz, 0.22, 0.9); b.cyl("dsteel", x + u, 0.92, oz, 0.4, 0.22); b.cyl("dsteel", x + u, 0.17, oz, 0.85, 0.1, { tess: 18 }); box("wood", x + u, 0, oz, 1.2, 0.12, 1.2); } }
    // ---- the house that turns, lined up under the boom: engine cover, stacked counterweight, the operator's cab
    const tx = tip.x - x, tz = tip.z - z, len = Math.hypot(tx, tz), ux = tx / len, uz = tz / len, turn = Math.atan2(-uz, ux);
    const house = (m: string, fwd: number, side: number, y: number, l: number, h: number, w: number) => b.box(m, x + ux * fwd - uz * side, y, z + uz * fwd + ux * side, l, h, w, false, turn);
    b.cyl("dsteel", x, 1.88, z, 3.0, 0.24, { tess: 28 }); b.cyl("black", x, 2.04, z, 2.5, 0.1, { tess: 28 });
    house("yellow", -0.5, 0, 2.2, 3.6, 0.22, 2.3); house("yellow", -1.45, 0.35, 2.85, 2.0, 1.1, 1.55); house("black", -1.45, 0.35, 3.43, 1.6, 0.06, 1.15);
    for (let i = 0; i < 5; i++) for (const side of [-0.44, 1.14]) house("black", -2.05 + i * 0.3, side, 2.85, 0.1, 0.7, 0.03);
    for (let i = 0; i < 3; i++) house(i === 1 ? "black" : "dsteel", -2.85, 0, 2.3 + i * 0.4, 0.95 - i * 0.05, 0.37, 2.55);
    for (let k = 0; k < 6; k++) house(k % 2 ? "black" : "orange", -3.34, -1.0 + k * 0.4, 2.3, 0.03, 0.35, 0.36);
    house("white", 0.55, -0.82, 2.95, 1.45, 1.3, 0.82); house("glass", 0.68, -0.82, 3.15, 1.24, 0.72, 0.86); house("white", 0.55, -0.82, 3.66, 1.6, 0.1, 0.95);
    for (const fwd of [0.0, 0.62]) house("white", fwd, -0.82, 3.15, 0.07, 0.72, 0.88);
    b.cyl("black", x - ux * 1.0, 3.75, z - uz * 1.0, 0.75, 0.9, { axis: "z", tess: 18 });
    // ---- the boom: three square sections sliding out of each other, the lift ram under it, the head with its sheaves
    const along = (k: number) => Vector3.Lerp(foot, tip, k);
    for (const side of [-0.42, 0.42]) b.beam("dsteel", V(x - uz * side - ux * 0.3, 2.25, z + ux * side - uz * 0.3), V(x - uz * side, 3.05, z + ux * side), 0.24, 4);
    b.beam("yellow", along(-0.02), along(0.44), 0.92, 4); b.beam("white", along(0.42), along(0.72), 0.68, 4); b.beam("white", along(0.7), along(0.985), 0.5, 4);
    for (const [k, w] of [[0.43, 1.04], [0.71, 0.8]]) b.beam("dsteel", along(k - 0.012), along(k + 0.012), w, 4);
    for (const k of [0.14, 0.2]) b.beam("black", along(k), along(k + 0.025), 0.95, 4);                             // warning bands
    b.cyl("steel", x, 3.0, z, 0.34, 1.1, { axis: "z", tess: 14 });
    const ramFoot = V(x + ux * 1.35, 2.2, z + uz * 1.35), ramHead = along(0.3), ramMid = Vector3.Lerp(ramFoot, ramHead, 0.55);
    b.beam("dsteel", ramFoot, ramMid, 0.46, 12); b.beam("steel", ramMid, ramHead, 0.26, 12); b.beam("black", ramHead, along(0.34), 0.3, 8);
    b.beam("black", V(x - ux * 1.0, 4.15, z - uz * 1.0), V(tip.x, tip.y + 0.3, tip.z), 0.05, 4);
    b.beam("yellow", along(0.975), along(1.015), 0.78, 4); b.cyl("black", tip.x, tip.y + 0.12, tip.z, 0.6, 0.16, { axis: "z", tess: 16 }); b.cyl("steel", tip.x, tip.y + 0.12, tip.z, 0.2, 0.22, { axis: "z" });
    box("red", tip.x, tip.y + 0.5, tip.z, 0.18, 0.18, 0.18);
    // the fall line, the striped hook block and the slings
    b.beam("black", tip, V(tip.x, 8.5, tip.z), 0.06, 4);
    box("yellow", tip.x, 8.0, tip.z, 0.5, 0.65, 0.34); box("black", tip.x, 8.18, tip.z, 0.52, 0.1, 0.36); box("black", tip.x, 7.96, tip.z, 0.52, 0.1, 0.36); box("red", tip.x, 8.66, tip.z, 0.45, 0.12, 0.45);
    for (const side of [-1, 1]) b.beam("black", V(tip.x, 8.0, tip.z), V(tip.x + side * 0.2, 7.2, tip.z), 0.05, 4);
    // the lubricator, held by the hook and made up on top of the frac tree, with the grease head on top of it
    b.beam("dsteel", V(tip.x, 8.0, tip.z), V(tip.x, 4.25, tip.z), 0.35, 8); b.cyl("red", tip.x, 4.4, tip.z, 0.6, 0.3); b.cyl("black", tip.x, 8.0, tip.z, 0.5, 0.4);
  }
  { const r = item("lube"); for (let i = 0; i < 4; i++) { const z = r.z - 1.1 + i * 0.72; b.cyl("dsteel", r.x, 0.85, z, 0.38, 4.2, { axis: "x" }); b.cyl("red", r.x + 1.7, 0.85, z, 0.5, 0.3, { axis: "x" }); } for (const u of [-1.4, 1.4]) box("yellow", r.x + u, 0, r.z, 0.2, 0.65, 3); b.blocker(r.x - 2.1, 0, r.z - 1.5, r.x + 2.1, 1.1, r.z + 1.5); }
  for (const id of ["wireline1", "wireline2"]) {
    const w = item(id);
    box("dsteel", w.x, 0.8, w.z, 2.8, 0.35, 9); truckCab("red", w.x, w.z - 4.4, "z", -1);
    box("white", w.x, 1.15, w.z - 0.4, 2.8, 2.3, 4.4, true); box("glass", w.x, 2.2, w.z + 1.82, 2.2, 0.8, 0.07);
    b.cyl("black", w.x, 1.9, w.z + 3.4, 1.7, 1.8, { axis: "x", tess: 24 }); b.cyl("steel", w.x, 1.9, w.z + 3.4, 2.0, 0.12, { axis: "x", tess: 24 });
    for (const s of [-1, 1]) for (const u of [2.4, 3.8]) wheel(w.x + s * 1.35, w.z + u, "z");
    b.blocker(w.x - 1.5, 0, w.z - 5.5, w.x + 1.5, 3.5, w.z + 4.5);
    // the cable: off the drum, down to a sheave tied back at the foot of the tree, up over the top sheave, and into the grease head
    { const west = id === "wireline1", [wx, wz] = item(west ? "crane1" : "crane2").boomTo!, side = west ? -1 : 1;
      const low = V(wx + side * 0.95, 0.5, wz - 0.95), high = V(wx + side * 0.42, 8.5, wz);
      const sheave = (at: Vector3) => { b.cyl("yellow", at.x, at.y, at.z, 0.62, 0.14, { axis: "z", tess: 18 }); b.cyl("dsteel", at.x, at.y, at.z, 0.18, 0.22, { axis: "z" }); };
      const cable = (p: Vector3, q: Vector3) => b.beam("black", p, q, 0.07, 5);
      sheave(low); sheave(high);
      b.beam("steel", low, V(wx, 0.7, wz), 0.06, 4); b.beam("steel", high, V(wx, 8.2, wz), 0.08, 4);   // the tie-back and the top sheave's bracket
      cable(V(w.x, 2.75, w.z + 3.4), V(low.x, low.y - 0.3, low.z));                                          // drum to the lower sheave
      cable(V(low.x + side * 0.31, low.y, low.z), V(high.x + side * 0.31, high.y, high.z));                  // up beside the lubricator
      cable(V(high.x + side * 0.31, high.y, high.z), V(high.x, high.y + 0.31, high.z));                       // over the top sheave
      cable(V(high.x, high.y + 0.31, high.z), V(wx, 8.2, wz));                                               // and down into the grease head
    }
    sign(id === "wireline1" ? "WIRELINE 1\nON DEPTH-ISH" : "WIRELINE 2\nWE HEARD A THING", w.x + (w.x < 0 ? -1.46 : 1.46), 2.35, w.z - 0.4, 3.6, 1.1, w.x < 0 ? Math.PI / 2 : -Math.PI / 2, "#14253a", "#f4c04a", 44);
  }
  // the way into the wireline job: an open door on the east side of truck 1, lit inside, with steps up to it
  { const w = item("wireline1"), x = w.x + 1.4, z = w.z - 0.4;
    b.defMat("doorglow", "#ffcf6a", { emissive: "#ffb84a" });
    box("black", x + 0.02, 1.15, z, 0.04, 2.1, 1.3); box("doorglow", x + 0.05, 1.2, z, 0.02, 1.95, 1.1);
    box("dsteel", x + 0.09, 1.75, z - 0.18, 0.06, 0.5, 0.5); box("black", x + 0.09, 1.2, z - 0.18, 0.06, 0.55, 0.36);       // somebody's chair and desk inside
    box("glass", x + 0.09, 2.3, z + 0.22, 0.06, 0.34, 0.44);
    for (const s of [-1, 1]) box("yellow", x + 0.08, 1.15, z + s * 0.72, 0.16, 2.2, 0.14); box("yellow", x + 0.08, 3.25, z, 0.16, 0.14, 1.58);
    box("white", x + 0.65, 1.17, z + 0.82, 1.25, 2.08, 0.09); box("glass", x + 0.8, 2.35, z + 0.82, 0.55, 0.55, 0.11); box("steel", x + 1.12, 2.0, z + 0.74, 0.08, 0.3, 0.08);   // the door, swung open
    for (let i = 0; i < 3; i++) box("steel", x + 1.05 - i * 0.34, 0, z, 0.34, 0.36 + i * 0.38, 1.3);
    for (const s of [-1, 1]) { b.beam("yellow", V(x + 1.2, 1.25, z + s * 0.68), V(x + 0.18, 2.3, z + s * 0.68), 0.07, 6); b.beam("yellow", V(x + 1.2, 0, z + s * 0.68), V(x + 1.2, 1.25, z + s * 0.68), 0.07, 6); }
    sign("WIRELINE CAB\nCOME ON IN", x + 0.12, 3.88, z, 2.6, 0.9, -Math.PI / 2, "#7a1d12", "#ffe28a", 56);
    b.blocker(x, 0, z - 0.7, x + 1.25, 1.2, z + 0.9);
  }
  // where the sand truck run starts: Dusty's spot, painted, signed and flagged
  { const x = 16, z = 75.4;
    b.defMat("startpad", "#ffb21a", { emissive: "#c27a00" });
    box("startpad", x, 0.01, z, 3.4, 0.04, 3.4); box("dsteel", x, 0.02, z, 2.6, 0.04, 2.6); box("startpad", x, 0.03, z, 2.2, 0.04, 2.2);
    box("dsteel", x - 1.6, 0, z + 2.4, 0.12, 4.2, 0.12); box("dsteel", x + 1.6, 0, z + 2.4, 0.12, 4.2, 0.12);
    sign("SAND TRUCK RUN\nSTART HERE", x, 4.55, z + 2.4, 3.6, 1.3, 0, "#7a1d12", "#ffe28a", 60);
    box("dsteel", x + 2.1, 0, z + 2.4, 0.1, 7.5, 0.1); box("startpad", x + 2.8, 6.4, z + 2.4, 1.3, 0.9, 0.04);
  }
  // the pump row game, to play or replay: the same painted pad, and a tall sign you can read from either side over the top of the pumps
  { const x = -21, z = 40;
    box("startpad", x, 0.01, z, 3.4, 0.04, 3.4); box("dsteel", x, 0.02, z, 2.6, 0.04, 2.6); box("startpad", x, 0.03, z, 2.2, 0.04, 2.2);
    box("dsteel", x, 0, z - 2.2, 0.16, 9.4, 0.16); box("dsteel", x, 0, z + 2.2, 0.16, 9.4, 0.16);
    for (const [rot, dx] of [[Math.PI / 2, 0.14], [-Math.PI / 2, -0.14]] as [number, number][]) sign("PUMP ROW\nPLAY OR REPLAY HERE", x + dx, 8.4, z, 4.4, 1.7, rot, "#7a1d12", "#ffe28a", 56);
    box("startpad", x, 10.6, z, 0.06, 0.8, 4.4);
  }
  { const t = item("bench"); box("wood", t.x, 0.9, t.z, 3, 0.12, 5, true); for (const sx of [-1.3, 1.3]) for (const sz of [-2.2, 2.2]) box("dsteel", t.x + sx, 0, t.z + sz, 0.15, 0.9, 0.15); for (let i = 0; i < 4; i++) b.cyl("dsteel", t.x - 0.8 + i * 0.5, 1.15, t.z, 0.24, 3.4, { axis: "z" }); }
  // ---------------- pump-down ----------------
  { const it = item("pumpdown"), step = it.d / it.count!;
    for (let i = 0; i < it.count!; i++) {
      const z = it.z - it.d / 2 + step * (i + 0.5), wid = step * 0.72;
      for (const s of [-0.62, 0.62]) box("dsteel", it.x - 1.1, 0.8, z + s, 8.8, 0.3, 0.2);
      // the tractor end: cab, long hood, grille, bumper, fenders, stacks
      truckCab("white", it.x - 3.9, z, "x", -1);
      box("white", it.x - 5.35, 0.95, z, 0.9, 1.05, wid * 0.82); box("black", it.x - 5.82, 1.05, z, 0.04, 0.8, wid * 0.6); box("steel", it.x - 5.9, 0.62, z, 0.22, 0.3, wid * 1.1);
      for (const s of [-1, 1]) { box("white", it.x - 5.83, 1.35, z + s * wid * 0.34, 0.04, 0.2, 0.24); box("red", it.x - 3.9, 1.35, z + s * 1.26, 1.9, 0.16, 0.03); wheel(it.x - 5.2, z + s * wid * 0.52, "x", 0.95); box("white", it.x - 5.2, 1.0, z + s * wid * 0.55, 1.15, 0.1, 0.4); b.cyl("steel", it.x - 2.75, 2.5, z + s * wid * 0.42, 0.16, 2.4); b.cyl("steel", it.x - 2.2, 0.62, z + s * wid * 0.5, 0.5, 1.1, { axis: "x", tess: 14 }); }
      pumpSet((u) => it.x + u, z, -2.5, 0.64, wid, "dred");
      for (const u of [0.7, 1.95]) for (const s of [-1, 1]) { wheel(it.x + u, z + s * wid * 0.52, "x", 0.95); b.cyl("steel", it.x + u, 0.47, z + s * wid * 0.66, 0.36, 0.06, { axis: "z" }); box("black", it.x + u, 1.02, z + s * wid * 0.55, 1.15, 0.06, 0.38); }
      b.blocker(it.x - 6, 0, z - step * 0.4, it.x + 3.6, 2.7, z + step * 0.4);
    }
    iron(it.x + 5, -13, -2.8, -13, "dred", 0.34, 0.2); iron(-2.8, -19, -2.8, 19, "dred", 0.3, 0.18);
  }
  { const t = item("pdtanks"); for (let i = 0; i < 3; i++) { const z = t.z - 4.5 + i * 4.5; box(i === 1 ? "yellow" : "blue", t.x, 0.3, z, 12, 2.7, 3.8, true); box("dsteel", t.x, 3.0, z, 11.8, 0.1, 3.7); sign("SOME HIGH QUALITY H2O", t.x + 6.04, 1.7, z, 3.5, 0.8, -Math.PI / 2, "#e9eef3", "#14253a", 44); } }
  // ---------------- yards ----------------
  { const r = item("ironrack"); for (let i = 0; i < 6; i++) b.cyl("orange", r.x, 0.5 + (i % 2) * 0.25, r.z - 2.4 + i * 0.95, 0.28, 7.4, { axis: "x" }); for (const u of [-3, 0, 3]) box("dsteel", r.x + u, 0, r.z, 0.25, 0.4, 6); b.blocker(r.x - 3.8, 0, r.z - 2.8, r.x + 3.8, 0.9, r.z + 2.8); }
  { const g = item("grease"); box("yellow", g.x, 0.4, g.z, 1.6, 0.9, 1.6, true); b.cyl("steel", g.x, 1.65, g.z, 0.9, 0.7); for (const s of [-1, 1]) wheel(g.x + s * 0.9, g.z, "z", 0.8); }
  { const s = item("shops"); for (const x of [s.x - 1.6, s.x + 1.6]) trailer("red", x, s.z, 14, 2.6, "z", 2.4); }
  // ---------------- camp ----------------
  const camp = (id: string, text: string, m = "offwhite") => { const it = item(id); trailer(m, it.x, it.z, it.w, 3.6, "x", 2.5); for (const u of [-it.w / 3, it.w / 3]) box("glass", it.x + u, 2.1, it.z + 1.82, 1.4, 0.8, 0.07); box("black", it.x, 1.1, it.z + 1.82, 1.1, 2.0, 0.07); for (let k = 0; k < 3; k++) box("steel", it.x, 0, it.z + 2.9 - k * 0.4, 1.4, 0.35 * (k + 1), 0.4); sign(text, it.x, 4.35, it.z + 1.9, Math.min(it.w - 1, 6), 0.9, Math.PI, "#14253a", "#f4c04a", 56); };
  camp("bunk", "CREW TRAILER");
  { const p = item("porta"); for (const u of [-1.2, 1.2]) { box("blue", p.x + u, 0, p.z, 1.3, 2.4, 1.3, true); box("white", p.x + u, 2.4, p.z, 1.4, 0.12, 1.4); box("lblue", p.x + u, 0.1, p.z + 0.67, 0.9, 2.0, 0.05); } }
  { const g = item("guns"); trailer("dred", g.x, g.z, 8, 3.2, "x", 2.2); sign("EXPLOSIVES\nNO PHONES. NO, REALLY.", g.x + 4.1, 2.2, g.z, 3, 1.4, -Math.PI / 2, "#e8b923", "#111111", 40); }
  { const g = item("gateshack"), x0 = g.x - 2, x1 = g.x + 2, z0 = g.z - 2.2, z1 = g.z + 2.2;
    box("dsteel", g.x, 0, g.z, 4.2, 0.12, 4.6);
    b.slab("tan", x1 - 0.15, 0.12, z0, x1, 2.9, z1, true);                                   // back wall
    b.slab("tan", x0, 0.12, z0, x1 - 0.15, 2.9, z0 + 0.15, true); b.slab("tan", x0, 0.12, z1 - 0.15, x1 - 0.15, 2.9, z1, true);
    b.slab("tan", x0, 0.12, z0 + 0.15, x0 + 0.15, 1.05, z1 - 0.15, true);                    // under the window
    b.slab("tan", x0, 2.25, z0 + 0.15, x0 + 0.15, 2.9, z1 - 0.15);                           // over it
    b.slab("wood", x0 - 0.3, 1.05, z0 + 0.3, x0 + 0.2, 1.12, z1 - 0.3);                       // the counter, with the sheet on it
    b.slab("white", x0 - 0.22, 1.121, g.z - 0.25, x0 + 0.08, 1.135, g.z + 0.25);
    for (const z of [g.z - 1.0, g.z + 1.0]) b.slab("dsteel", x0 + 0.03, 1.12, z - 0.03, x0 + 0.09, 2.25, z + 0.03);
    b.slab("dsteel", x0 - 0.6, 2.9, z0 - 0.3, x1 + 0.3, 3.1, z1 + 0.3);                        // roof with a porch lip
    sign("GATE SHACK\nSIGN IN. HARD HAT. GLASSES.", x0 - 0.12, 2.57, g.z, 3.6, 0.62, Math.PI / 2, "#14253a", "#f4c04a", 44);
    // the arm
    box("yellow", 56.2, 0, -87, 0.6, 1.2, 0.6, true);
    for (let k = 0; k < 8; k++) b.slab(k % 2 ? "white" : "red", 55.9 - (k + 1) * 0.95, 1.0, -87.08, 55.9 - k * 0.95, 1.16, -86.92);
    b.blocker(48.3, 0, -87.2, 56.5, 2.2, -86.8);   // down means down: no walking, hopping or driving through it (go round the end)
  }
  post("ROADRUNNER PAD", 43.5, -84, 6.5, "#e9eef3", "#14253a");
  for (const id of ["musterA", "musterB"]) { const it = item(id); box("dsteel", it.x, 0, it.z, 0.12, 2.4, 0.12, true); sign("MUSTER POINT", it.x, 2.7, it.z, 2.2, 0.8, 0, "#1d7a3a", "#ffffff", 60); }
  for (const [i, [x, z]] of (L.pickups as [number, number][]).entries()) pickup(x, z, ["white", "white", "dred", "steel", "black"][i % 5]);
  // ---------------- berm, lights, scrub ----------------
  { const m = L.berm; for (let z = m.z0; z < m.z1; z += 4) { box("dirt", (m.x0 + m.x1) / 2, 0, z + 2, 3, 0.9, 4); box("dirt", (m.x0 + m.x1) / 2, 0.9, z + 2, 1.5, 0.5, 3.6); } b.blocker(m.x0, 0, m.z0, m.x1, 1.4, m.z1); }
  for (const [x, z] of L.lights as [number, number][]) { box("yellow", x, 0.4, z, 1.6, 0.9, 2.2, true); b.cyl("steel", x, 4.6, z, 0.22, 7.6); box("dsteel", x, 8.3, z, 2.2, 0.15, 0.2); for (const u of [-0.9, -0.3, 0.3, 0.9]) box("white", x + u, 8.4, z, 0.45, 0.35, 0.3); }
  // Mrs. Pettibone's old well
  const beam = new TransformNode("jack", scene); beam.position.set(104, 4.2, 40);
  { box("dsteel", 104, 0, 40, 6, 0.4, 2); for (const s of [-0.7, 0.7]) b.beam("blue", V(104 + s * 1.4, 0, 40), V(104, 4.2, 40), 0.3, 6);
    const mk = (w: number, h: number, d: number, hex: string, x: number, y: number) => { const m = MeshBuilder.CreateBox("pj", { width: w, height: h, depth: d }, scene); const mm = new StandardMaterial("pjm", scene); mm.diffuseColor = Color3.FromHexString(hex); m.material = mm; m.position.set(x, y, 0); m.parent = beam; };
    mk(6.4, 0.4, 0.5, "#2457b8", 0, 0); mk(0.6, 1.5, 0.7, "#2457b8", -3.3, -0.3);
    b.cyl("dsteel", 100.6, 1.2, 40, 0.25, 2.4); post("MRS. PETTIBONE\nNO. 1 (ONLY)", 100, 34, 3.6); }

  const merged = b.finish();

  // red paint on the ground
  const zm = new StandardMaterial("zonem", scene); zm.diffuseColor = Color3.Black(); zm.emissiveColor = Color3.FromHexString("#ff2a1f"); zm.alpha = 0.22; zm.specularColor = Color3.Black(); zm.zOffset = -8;
  const zone = (id: string, x0: number, x1: number, z0: number, z1: number) => { const mesh = MeshBuilder.CreateGround("zone_" + id, { width: x1 - x0, height: z1 - z0 }, scene); mesh.position.set((x0 + x1) / 2, 0.07, (z0 + z1) / 2); mesh.material = zm; mesh.isPickable = false; mesh.setEnabled(false); return { id, x0, x1, z0, z1, mesh }; };
  const zones = [
    ...RED_ZONES.map((r) => zone(r.id, r.x0, r.x1, r.z0, r.z1)),
  ];

  let spin = 0;
  return {
    b, merged, zones,
    animate(t, dt, pumping) {
      spin += ((pumping ? 14 : 0.8) - spin) * Math.min(1, dt);
      for (const f of fans) f.rotation.y += spin * dt;
      beam.rotation.z = Math.sin(t * 1.4) * 0.22;
      zm.alpha = 0.4 + Math.sin(t * 4) * 0.1;
    },
  };
}
