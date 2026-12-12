/** The things you can wear that are not hats: built to fit the smooth character (root at the feet, facing +z, head at 1.665,
 *  knees at 0.50, hands 0.29 below the elbows). Each item returns its meshes, already parented where they belong. */
import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, TransformNode, Vector3, VertexData } from "@babylonjs/core";

export interface Anchors { root: TransformNode; kneeL?: TransformNode; kneeR?: TransformNode; elbowL?: TransformNode; elbowR?: TransformNode }
/** meshes that lick and flicker (the burning boots) */
export interface Built { meshes: Mesh[]; flames: Mesh[] }

export function buildGearItem(id: string, sc: Scene, a: Anchors): Built {
  const meshes: Mesh[] = [], flames: Mesh[] = [];
  const mats = new Map<string, StandardMaterial>();
  const mat = (hex: string, o: { glow?: number; shine?: boolean; alpha?: number } = {}) => {
    const k = hex + (o.glow ?? "") + (o.shine ? "s" : "") + (o.alpha ?? ""); let x = mats.get(k);
    if (!x) {
      x = new StandardMaterial("gear" + k, sc); x.diffuseColor = Color3.FromHexString(hex); x.emissiveColor = x.diffuseColor.scale(o.glow ?? 0.1);
      x.specularColor = o.shine ? new Color3(0.8, 0.75, 0.5) : new Color3(0.05, 0.05, 0.05); if (o.alpha !== undefined) x.alpha = o.alpha; mats.set(k, x);
    }
    return x;
  };
  const put = (m: Mesh, material: StandardMaterial, x: number, y: number, z: number, parent: TransformNode = a.root) => { m.material = material; m.parent = parent; m.position.set(x, y, z); m.isPickable = false; meshes.push(m); return m; };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, hex: string, parent?: TransformNode, o = {}) => put(MeshBuilder.CreateBox("g", { width: w, height: h, depth: d }, sc), mat(hex, o), x, y, z, parent);
  const cyl = (top: number, bot: number, h: number, x: number, y: number, z: number, hex: string, parent?: TransformNode, o = {}) => put(MeshBuilder.CreateCylinder("g", { diameterTop: top, diameterBottom: bot, height: h, tessellation: 16 }, sc), mat(hex, o), x, y, z, parent);
  const torus = (dia: number, thick: number, x: number, y: number, z: number, hex: string, parent?: TransformNode, o = {}) => put(MeshBuilder.CreateTorus("g", { diameter: dia, thickness: thick, tessellation: 24 }, sc), mat(hex, o), x, y, z, parent);
  const ball = (d: number, x: number, y: number, z: number, hex: string, parent?: TransformNode, o = {}) => put(MeshBuilder.CreateSphere("g", { diameter: d, segments: 10 }, sc), mat(hex, o), x, y, z, parent);
  /** two straps over the shoulders, so a thing on your back is held on by something */
  const straps = (hex: string) => { for (const s of [-1, 1]) { box(0.035, 0.36, 0.014, s * 0.1, 1.27, 0.125, hex).rotation.x = -0.06; box(0.035, 0.02, 0.27, s * 0.1, 1.455, -0.01, hex); } };
  const knees = [a.kneeL, a.kneeR].filter(Boolean) as TransformNode[], elbows = [a.elbowL, a.elbowR].filter(Boolean) as TransformNode[];

  /** a thin rod along a path (glasses frames, chains) */
  const wire = (path: [number, number, number][], radius: number, hex: string, o = {}) => put(MeshBuilder.CreateTube("g", { path: path.map(([x, y, z]) => new Vector3(x, y, z)), radius, tessellation: 8, cap: Mesh.CAP_ALL }, sc), mat(hex, o), 0, 0, 0);
  /** how far out the front of the shirt (and bib) is at (x, y): the torso's own profile, squashed as the torso is */
  const front = (x: number, y: number) => {
    const P: [number, number][] = [[1.05, 0.118], [1.14, 0.122], [1.26, 0.136], [1.36, 0.146], [1.43, 0.13], [1.47, 0.085], [1.49, 0.06]];
    let r = P[P.length - 1][1];
    for (let i = 0; i < P.length - 1; i++) if (y <= P[i + 1][0]) { r = P[i][1] + (P[i + 1][1] - P[i][1]) * Math.max(0, (y - P[i][0]) / (P[i + 1][0] - P[i][0])); break; }
    return 0.8 * r * Math.sqrt(Math.max(0, 1 - (x / (1.5 * r)) ** 2));
  };

  if (id === "aviators") {
    // teardrop lenses in a thin gold frame, a double bridge, and arms that run from the frame's corners back over the ears
    const HY = 1.672, gold = "#d9b54a", shine = { shine: true, glow: 0.35 };
    const drop: [number, number][] = [[-0.027, 0.018], [-0.008, 0.022], [0.014, 0.023], [0.031, 0.018], [0.036, 0.004], [0.031, -0.018], [0.018, -0.03], [0.002, -0.033], [-0.014, -0.025], [-0.025, -0.01]];
    const bow = (x: number) => 0.13 - (x / 0.08) * (x / 0.08) * 0.022;   // the frame curves round the face
    const lensMat = mat("#20343d", { shine: true, glow: 0.45, alpha: 0.9 }); lensMat.backFaceCulling = false;
    for (const s of [-1, 1]) {
      const rim = drop.map(([u, v]) => { const x = s * (0.044 + u); return [x, HY + v, bow(x)] as [number, number, number]; });
      wire([...rim, rim[0], rim[1]], 0.0028, gold, shine);
      const lens = new Mesh("g", sc), mid = [s * 0.046, HY - 0.003, bow(0.046) + 0.002], pos = [...mid], idx: number[] = [], nrm: number[] = [];
      for (const p of rim) pos.push(p[0], p[1], p[2]);
      for (let i = 0; i < rim.length; i++) idx.push(0, 1 + i, 1 + ((i + 1) % rim.length));
      const data = new VertexData(); data.positions = pos; data.indices = idx; VertexData.ComputeNormals(pos, idx, nrm); data.normals = nrm; data.applyToMesh(lens);
      put(lens, lensMat, 0, 0, 0);
      const corner = 0.044 + 0.031;
      wire([[s * corner, HY + 0.018, bow(corner)], [s * 0.096, HY + 0.02, 0.085], [s * 0.108, HY + 0.018, 0.035], [s * 0.11, HY + 0.008, -0.004], [s * 0.107, HY - 0.028, -0.022]], 0.0028, gold, shine);
    }
    wire([[-0.03, HY + 0.022, bow(0.03) + 0.001], [0, HY + 0.026, 0.135], [0.03, HY + 0.022, bow(0.03) + 0.001]], 0.0024, gold, shine);
    wire([[-0.018, HY + 0.008, bow(0.018)], [0, HY + 0.012, 0.14], [0.018, HY + 0.008, bow(0.018)]], 0.0024, gold, shine);
  } else if (id === "chain") {
    // round the neck, over the shoulders and down the chest in a V, riding outside the shirt and bib
    const gold = "#f2c230", shine = { shine: true, glow: 0.3 };
    const down: [number, number][] = [[0.082, 1.465], [0.066, 1.43], [0.046, 1.39], [0.024, 1.355]];
    const side = (s: number) => down.map(([x, y]) => [s * x, y, front(x, y) + 0.019] as [number, number, number]);
    wire([[0, 1.497, -0.085], [0.066, 1.497, -0.058], [0.096, 1.495, 0], ...side(1), [0, 1.34, front(0, 1.34) + 0.02], ...side(-1).reverse(), [-0.096, 1.495, 0], [-0.066, 1.497, -0.058], [0, 1.497, -0.085]], 0.009, gold, shine);
    cyl(0.082, 0.082, 0.016, 0, 1.296, front(0, 1.296) + 0.024, gold, a.root, shine).rotation.x = Math.PI / 2;
    cyl(0.02, 0.02, 0.02, 0, 1.338, front(0, 1.338) + 0.022, gold, a.root, shine);
  } else if (id === "neckerchief") {
    cyl(0.16, 0.19, 0.045, 0, 1.47, 0.004, "#c62828");
    const flap = cyl(0, 0.19, 0.13, 0, 1.392, 0.124, "#c62828"); flap.rotation.x = Math.PI - 0.12; flap.scaling.z = 0.18;
    ball(0.04, 0, 1.456, 0.108, "#8e1b1b");
  } else if (id === "necktie") {
    box(0.05, 0.04, 0.03, 0, 1.44, 0.116, "#1f3f8f");
    box(0.055, 0.24, 0.012, 0, 1.3, 0.14, "#1f3f8f").rotation.x = -0.06;
    const tip = cyl(0, 0.078, 0.06, 0, 1.152, 0.148, "#1f3f8f"); tip.rotation.x = Math.PI; tip.scaling.z = 0.18;
    for (const y of [1.26, 1.34]) box(0.056, 0.016, 0.014, 0, y, 0.142, "#e8b923").rotation.z = 0.5;
    for (const s of [-1, 1]) box(0.07, 0.03, 0.02, s * 0.04, 1.465, 0.1, "#f4f4f4").rotation.z = s * 0.5;   // a collar
  } else if (id === "cape") {
    // a cape of well log paper: tracks and squiggles on the back
    const hang = new TransformNode("capehang", sc); hang.parent = a.root; hang.position.set(0, 1.42, -0.14); hang.rotation.x = 0.14;
    box(0.44, 0.82, 0.01, 0, -0.41, 0, "#f4efe0", hang, { glow: 0.3 });
    for (const x of [-0.147, 0.02]) box(0.006, 0.8, 0.012, x, -0.41, -0.002, "#8a8f96", hang);
    for (let i = 0; i < 17; i++) { const y = -0.05 - i * 0.045; box(0.075, 0.008, 0.013, -0.075 + Math.sin(i * 1.9) * 0.04, y, -0.003, "#1b7f3a", hang).rotation.z = Math.cos(i * 1.9) * 0.6; box(0.1, 0.008, 0.013, 0.12 + Math.sin(i * 1.1 + 2) * 0.045, y, -0.003, "#c62828", hang).rotation.z = Math.cos(i * 1.1 + 2) * 0.7; }
    for (const s of [-1, 1]) box(0.04, 0.02, 0.26, s * 0.16, 1.45, -0.01, "#f4efe0");
  } else if (id === "wrench") {
    const g = new TransformNode("wr", sc); g.parent = a.root; g.position.set(0, 1.19, -0.19); g.rotation.z = -0.65;
    box(0.065, 0.74, 0.03, 0, 0, 0, "#aab4c0", g, { shine: true }); box(0.075, 0.2, 0.034, 0, -0.22, 0, "#c62828", g);
    box(0.19, 0.09, 0.034, 0, 0.4, 0, "#aab4c0", g, { shine: true }); for (const s of [-1, 1]) box(0.055, 0.12, 0.034, s * 0.068, 0.49, 0, "#aab4c0", g, { shine: true });
    ball(0.1, 0, -0.39, 0, "#aab4c0", g, { shine: true }).scaling.z = 0.35;
    straps("#3a2a1c");
  } else if (id === "sandsack") {
    const s = ball(0.34, 0, 1.17, -0.22, "#cfae72"); s.scaling.set(0.95, 1.18, 0.62);
    box(0.2, 0.1, 0.012, 0, 1.19, -0.328, "#f4efe0"); box(0.15, 0.022, 0.014, 0, 1.21, -0.332, "#7a1d12"); box(0.1, 0.018, 0.014, 0, 1.175, -0.332, "#7a1d12");
    cyl(0.05, 0.11, 0.07, 0, 1.39, -0.22, "#cfae72"); torus(0.07, 0.014, 0, 1.365, -0.22, "#5a3a1a");
    straps("#5a3a1a");
  } else if (id === "golfclub") {
    const g = new TransformNode("gc", sc); g.parent = a.root; g.position.set(0, 1.17, -0.17); g.rotation.z = 0.68;
    cyl(0.022, 0.022, 0.86, 0, 0, 0, "#c9d2dc", g, { shine: true }); cyl(0.036, 0.032, 0.22, 0, 0.45, 0, "#1c1e22", g);
    box(0.15, 0.07, 0.045, 0.05, -0.45, 0, "#c9d2dc", g, { shine: true }).rotation.z = 0.2; box(0.1, 0.008, 0.048, 0.06, -0.45, 0, "#7a6636", g);
    straps("#1b7f3a");
  } else if (id === "jetpack") {
    box(0.22, 0.26, 0.06, 0, 1.2, -0.16, "#3a3f47");
    for (const s of [-1, 1]) {
      cyl(0.13, 0.13, 0.36, s * 0.085, 1.2, -0.24, "#c9d2dc", a.root, { shine: true }); ball(0.13, s * 0.085, 1.38, -0.24, "#c62828"); cyl(0.07, 0.11, 0.08, s * 0.085, 0.98, -0.24, "#2a2f36");
      const f = cyl(0.07, 0, 0.16, s * 0.085, 0.86, -0.24, "#ff8a00", a.root, { glow: 1, alpha: 0.85 }); flames.push(f);
    }
    straps("#2a2f36");
  } else if (id === "fanny") {
    torus(0.405, 0.035, 0, 0.99, 0, "#1c1e22").scaling.z = 0.6;
    const p = ball(0.19, 0, 0.965, 0.14, "#8e2fbf"); p.scaling.set(1.15, 0.65, 0.55);
    box(0.15, 0.012, 0.012, 0, 0.985, 0.193, "#26d0ce", a.root, { glow: 0.4 }); ball(0.022, 0.075, 0.985, 0.192, "#f4f4f4");
  } else if (id === "gloves") {
    for (const el of elbows) { const h = ball(0.11, 0, -0.292, 0.006, "#c89a54", el); h.scaling.set(1, 1.2, 0.9); cyl(0.11, 0.092, 0.085, 0, -0.215, 0, "#a5793a", el); torus(0.1, 0.012, 0, -0.175, 0, "#5a3a1a", el); ball(0.045, 0, -0.27, 0.05, "#c89a54", el); }
  } else if (id === "spurboots" || id === "fireboots") {
    const fire = id === "fireboots", leather = fire ? "#1c1210" : "#7a4320", trim = fire ? "#ff5a14" : "#e0c08a";
    for (const knee of knees) {
      cyl(0.152, 0.148, 0.22, 0, -0.335, 0, leather, knee); torus(0.15, 0.014, 0, -0.228, 0, trim, knee, { glow: fire ? 0.8 : 0.1 });
      ball(1, 0, -0.447, 0.05, leather, knee).scaling.set(0.128, 0.092, 0.27); ball(1, 0, -0.455, 0.15, leather, knee).scaling.set(0.118, 0.078, 0.16);
      const sole = cyl(1, 1, 0.028, 0, -0.485, 0.082, fire ? "#ff5a14" : "#3a2210", knee, { glow: fire ? 0.7 : 0.1 }); sole.scaling.set(0.134, 1, 0.31);   // a flat sole to stand on
      box(0.012, 0.11, 0.01, 0, -0.33, 0.077, trim, knee);
      if (!fire) { box(0.014, 0.012, 0.075, 0, -0.46, -0.105, "#d9b54a", knee, { shine: true }); const w = torus(0.04, 0.012, 0, -0.46, -0.15, "#f2c230", knee, { shine: true, glow: 0.3 }); w.rotation.z = Math.PI / 2; }
      else for (let i = 0; i < 9; i++) {
        const ang = (i / 9) * Math.PI * 2, f = cyl(0, 0.045, 0.12, Math.cos(ang) * 0.08, -0.36, Math.sin(ang) * 0.085, ["#ff3d00", "#ff8a00", "#ffd21a"][i % 3], knee, { glow: 1, alpha: 0.88 });
        flames.push(f);
      }
    }
  }
  for (const f of flames) f.metadata = { y: f.position.y, h: (f.getBoundingInfo().boundingBox.extendSize.y) * 2, up: id !== "jetpack" };
  return { meshes, flames };
}
/** make the flames move; call every frame. `long` stretches them and `wide` fattens them (the jetpack under thrust) */
export function flicker(flames: Mesh[], t: number, long = 1, wide = 1) {
  flames.forEach((m, i) => {
    const d = m.metadata as { y: number; h: number; up: boolean }, k = 0.75 + 0.35 * Math.sin(t * 13 + i * 2.3) + 0.25 * Math.sin(t * 23 + i * 5.1);
    m.scaling.set(wide, k * long, wide); m.position.y = d.y + (d.up ? 1 : -1) * (d.h * (k * long - 1)) / 2;
  });
}
