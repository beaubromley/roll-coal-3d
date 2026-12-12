/** The things you can wear that are not hats: built to fit the smooth character (root at the feet, facing +z, head at 1.665,
 *  knees at 0.50, hands 0.29 below the elbows). Each item returns its meshes, already parented where they belong. */
import { Color3, DynamicTexture, Mesh, MeshBuilder, Scene, StandardMaterial, TransformNode, Vector3, VertexData } from "@babylonjs/core";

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

  /** a sheet of cloth through rows of points, seen from both sides */
  const sheet = (rows: Vector3[][], hex: string, o = {}) => { const m = mat(hex, o); m.backFaceCulling = false; return put(MeshBuilder.CreateRibbon("g", { pathArray: rows, sideOrientation: Mesh.DOUBLESIDE }, sc), m, 0, 0, 0); };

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
    // a shop rag tied round the neck: rolled band, a knot off to one side with two tails, and a point lying down the chest, well used
    const red = "#b8201f", dark = "#7d1414";
    const ring = Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI * 2; return [Math.sin(a) * 0.092, 1.478 - Math.max(0, Math.cos(a)) * 0.014, Math.cos(a) * 0.076 + 0.006] as [number, number, number]; });
    wire(ring, 0.017, red);
    const at = (u: number, v: number, lift = 0) => { const y = 1.47 - v * 0.17, x = u * 0.108 * (1 - v); return new Vector3(x, y, front(x, y) + 0.017 + lift + 0.005 * Math.sin(u * 7) * (1 - v)); };
    const V = [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.84, 1];
    sheet(V.map((v) => Array.from({ length: 11 }, (_, i) => at(i / 5 - 1, v))), red);
    for (const s of [-1, 1]) wire(V.map((v) => { const q = at(s * 0.9, v, 0.002); return [q.x, q.y, q.z] as [number, number, number]; }), 0.0022, "#f0d9c8");   // the hem stitching
    for (const [u, v] of [[-0.55, 0.16], [0, 0.14], [0.55, 0.16], [-0.3, 0.34], [0.3, 0.34], [0, 0.52], [-0.12, 0.72]]) { const q = at(u, v, 0.003); ball(0.012, q.x, q.y, q.z, "#f4e6da").scaling.z = 0.3; }
    for (const [u, v, d] of [[0.34, 0.5, 0.034], [-0.5, 0.3, 0.022]]) { const q = at(u, v, 0.002), stain = ball(d, q.x, q.y, q.z, "#2a1a14"); stain.scaling.set(1.2, 0.8, 0.18); }   // grease
    ball(0.042, 0.052, 1.462, 0.084, dark).scaling.set(1.1, 0.85, 0.8);                       // the knot
    for (const [dx, dy] of [[0.05, -0.055], [0.078, -0.012]]) sheet([[new Vector3(0.052, 1.474, 0.092), new Vector3(0.052, 1.452, 0.092)], [new Vector3(0.052 + dx, 1.462 + dy + 0.012, 0.11), new Vector3(0.052 + dx * 0.75, 1.462 + dy - 0.014, 0.11)]], dark);
  } else if (id === "necktie") {
    box(0.05, 0.04, 0.03, 0, 1.44, 0.116, "#1f3f8f");
    box(0.055, 0.24, 0.012, 0, 1.3, 0.14, "#1f3f8f").rotation.x = -0.06;
    const tip = cyl(0, 0.078, 0.06, 0, 1.152, 0.148, "#1f3f8f"); tip.rotation.x = Math.PI; tip.scaling.z = 0.18;
    for (const y of [1.26, 1.34]) box(0.056, 0.016, 0.014, 0, y, 0.142, "#e8b923").rotation.z = 0.5;
    for (const s of [-1, 1]) box(0.07, 0.03, 0.02, s * 0.04, 1.465, 0.1, "#f4f4f4").rotation.z = s * 0.5;   // a collar
  } else if (id === "coveralls") {
    // one piece: a zip, a collar, two flapped pockets, a waist seam, a name patch and reflective tape
    const seam = "#b9c0ca", tape = "#d7dde2";
    const down = (x: number, lift: number, ys: number[]) => ys.map((y) => [x, y, front(x, y) + lift] as [number, number, number]);
    wire(down(0, 0.004, [1.46, 1.43, 1.36, 1.26, 1.14, 1.05]).concat([[0, 0.93, 0.114]]), 0.005, "#7d8794");
    box(0.016, 0.026, 0.008, 0, 1.445, front(0, 1.445) + 0.012, "#d9b54a", a.root, { shine: true });
    for (const s of [-1, 1]) {
      box(0.075, 0.05, 0.016, s * 0.05, 1.47, 0.082, "#eef1f5", a.root, { glow: 0.25 }).rotation.set(0.45, 0, -s * 0.55);
      const z = front(s * 0.08, 1.3) + 0.004;
      box(0.085, 0.075, 0.008, s * 0.082, 1.285, z, "#e6eaf0", a.root, { glow: 0.2 }); box(0.09, 0.022, 0.012, s * 0.082, 1.328, front(s * 0.082, 1.328) + 0.006, seam);
    }
    box(0.052, 0.02, 0.006, -0.082, 1.292, front(0.082, 1.292) + 0.012, "#b3231c");
    torus(0.385, 0.016, 0, 1.02, 0, seam).scaling.z = 0.58;
    for (const el of elbows) torus(0.09, 0.014, 0, -0.17, 0, tape, el, { glow: 0.45, shine: true });
    for (const knee of knees) torus(0.12, 0.018, 0, -0.27, 0, tape, knee, { glow: 0.45, shine: true });
  } else if (id === "granny") {
    // Mrs. Pettibone: silver hair in a bun with soft sides, round glasses, pearls, lipstick and a long skirt under the cardigan
    const silver = "#e8e8ee", plum = "#4a2f5e";
    ball(0.232, 0, 1.722, -0.028, silver).scaling.set(1.02, 0.82, 0.98);
    ball(0.12, 0, 1.79, -0.11, silver);
    for (const s of [-1, 1]) { ball(0.09, s * 0.103, 1.66, -0.022, silver).scaling.set(0.62, 1.35, 1); ball(0.022, s * 0.106, 1.622, 0.004, "#f4f1ea", a.root, { shine: true }); }
    for (const s of [-1, 1]) { torus(0.056, 0.005, s * 0.042, 1.677, 0.124, "#8a6a2a", a.root, { shine: true }).rotation.x = Math.PI / 2; box(0.004, 0.004, 0.11, s * 0.096, 1.682, 0.07, "#8a6a2a"); }
    box(0.03, 0.004, 0.004, 0, 1.683, 0.128, "#8a6a2a");
    box(0.052, 0.014, 0.01, 0, 1.59, 0.104, "#b3304a");
    for (let i = 0; i < 22; i++) { const t = (i / 22) * Math.PI * 2, c = Math.cos(t), x = Math.sin(t) * 0.082, y = 1.488 - Math.max(0, c) * 0.06; ball(0.019, x, y, c > 0 ? Math.max(c * 0.07, front(x, y) + 0.012) : c * 0.07, "#f7f4ec", a.root, { shine: true, glow: 0.3 }); }
    const skirt = put(MeshBuilder.CreateLathe("g", { shape: [[0.27, 0.34], [0.245, 0.55], [0.215, 0.78], [0.19, 0.92], [0.152, 1.03]].map(([r, y]) => new Vector3(r, y, 0)), tessellation: 32, sideOrientation: Mesh.DOUBLESIDE }, sc), mat(plum), 0, 0, 0);
    skirt.scaling.z = 0.74;
    torus(0.31, 0.022, 0, 1.025, 0, "#2f1d3e").scaling.z = 0.64;
  } else if (id === "cape") {
    // a cape of well log printout: it flares and folds, with a header, depth grid, a gamma ray track and two resistivity curves
    const at = (u: number, t: number, lift = 0) => new Vector3(u * (0.175 + 0.19 * t), 1.455 - 0.98 * t + 0.022 * t * Math.cos(u * 7), -0.142 - 0.15 * t - 0.03 * t * Math.cos(u * 8) - 0.012 * (1 - u * u) - lift);
    const T = Array.from({ length: 21 }, (_, i) => i / 20), U = Array.from({ length: 25 }, (_, i) => i / 12 - 1);
    sheet(T.map((t) => U.map((u) => at(u, t))), "#f6f1e2", { glow: 0.35 });
    sheet([0.02, 0.07, 0.12].map((t) => U.map((u) => at(u * 0.96, t, 0.004))), "#f4c04a", { glow: 0.3 });   // the header
    const line = (pts: Vector3[], r: number, hex: string) => wire(pts.map((q) => [q.x, q.y, q.z] as [number, number, number]), r, hex, { glow: 0.25 });
    for (let k = 0; k < 9; k++) line(U.map((u) => at(u * 0.96, 0.18 + k * 0.095, 0.004)), 0.0016, "#b9b2a0");   // depth lines
    for (const u of [-0.96, -0.12, 0.12, 0.96]) line(T.filter((t) => t >= 0.14).map((t) => at(u, t, 0.004)), 0.0026, "#5a636d");
    const curve = (mid: number, amp: number, a: number, b: number, hex: string, r = 0.0042) => line(Array.from({ length: 48 }, (_, i) => { const t = 0.15 + (i / 47) * 0.83; return at(mid + amp * (Math.sin(t * a) * 0.6 + Math.sin(t * b + 1.7) * 0.4), t, 0.008); }), r, hex);
    curve(-0.54, 0.34, 31, 73, "#178a3a"); curve(0.5, 0.3, 23, 61, "#c62828"); curve(0.54, 0.34, 41, 17, "#2457b8", 0.0032);
    for (let k = 0; k < 5; k++) { const q = at(0, 0.22 + k * 0.17, 0.006); box(0.05, 0.016, 0.006, q.x, q.y, q.z, "#14100c"); }   // depth numbers
    for (const s of [-1, 1]) {   // over the shoulders, pinned at the front
      sheet([0.03, -0.03].map((dx) => [at(s * 0.82, 0), new Vector3(s * 0.15, 1.495, -0.06), new Vector3(s * 0.14, 1.49, 0.04), new Vector3(s * 0.115, 1.425, front(0.115, 1.425) + 0.018)].map((q) => q.add(new Vector3(dx * s, 0, 0)))), "#f6f1e2", { glow: 0.35 });
      cyl(0.052, 0.052, 0.016, s * 0.115, 1.425, front(0.115, 1.425) + 0.03, "#d9b54a", a.root, { shine: true, glow: 0.3 }).rotation.x = Math.PI / 2;
    }
    const chainY = [-0.115, -0.06, 0, 0.06, 0.115].map((x) => [x, 1.425 - 0.035 * (1 - (x / 0.115) ** 2), front(x, 1.39) + 0.028] as [number, number, number]);
    wire(chainY, 0.004, "#d9b54a", { shine: true, glow: 0.3 });
  } else if (id === "wrench") {
    const g = new TransformNode("wr", sc); g.parent = a.root; g.position.set(0, 1.19, -0.19); g.rotation.z = -0.65;
    box(0.065, 0.74, 0.03, 0, 0, 0, "#aab4c0", g, { shine: true }); box(0.075, 0.2, 0.034, 0, -0.22, 0, "#c62828", g);
    box(0.19, 0.09, 0.034, 0, 0.4, 0, "#aab4c0", g, { shine: true }); for (const s of [-1, 1]) box(0.055, 0.12, 0.034, s * 0.068, 0.49, 0, "#aab4c0", g, { shine: true });
    ball(0.1, 0, -0.39, 0, "#aab4c0", g, { shine: true }).scaling.z = 0.35;
    straps("#3a2a1c");
  } else if (id === "sandsack") {
    // a burlap sack of sand on the back: slumped belly, tied neck, the top folded open with sand showing, a stencil, and a leak
    const sack = new TransformNode("sack", sc); sack.parent = a.root; sack.position.set(0, 0.93, -0.27); sack.rotation.x = -0.07;
    const weave = new DynamicTexture("burlap", { width: 128, height: 128 }, sc, true), w = weave.getContext() as CanvasRenderingContext2D;
    w.fillStyle = "#c29a5e"; w.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 4) { w.fillStyle = "rgba(90,60,25,.35)"; w.fillRect(i, 0, 1.6, 128); w.fillRect(0, i, 128, 1.6); w.fillStyle = "rgba(255,230,180,.28)"; w.fillRect(i + 2, 0, 1, 128); }
    weave.update();
    const burlap = new StandardMaterial("burlapm", sc); burlap.diffuseTexture = weave; burlap.emissiveColor = new Color3(0.14, 0.11, 0.07); burlap.specularColor = Color3.Black(); burlap.backFaceCulling = false;
    const shape: [number, number][] = [[0, 0], [0.13, 0.006], [0.182, 0.06], [0.188, 0.15], [0.165, 0.26], [0.128, 0.35], [0.075, 0.415], [0.058, 0.44], [0.072, 0.47], [0.108, 0.515]];
    const body = put(MeshBuilder.CreateLathe("g", { shape: shape.map(([r, y]) => new Vector3(r, y, 0)), tessellation: 28, sideOrientation: Mesh.DOUBLESIDE }, sc), burlap, 0, 0, 0, sack);
    body.scaling.z = 0.66;
    for (const y of [0.428, 0.446]) torus(0.124, 0.014, 0, y, 0, "#5a3a1a", sack).scaling.z = 0.66;            // the tie
    for (const [x, len] of [[-0.02, 0.1], [0.025, 0.075]]) wire([[x, 1.36, -0.335], [x * 2.6, 1.36 - len * 0.5, -0.36], [x * 3.2, 1.36 - len, -0.355]], 0.006, "#5a3a1a");
    ball(0.17, 0, 0.482, 0, "#e3c489", sack).scaling.set(1, 0.45, 0.66);                                        // the sand at the top
    const tag = new DynamicTexture("sacktag", { width: 256, height: 160 }, sc, true), c2 = tag.getContext() as CanvasRenderingContext2D;
    c2.clearRect(0, 0, 256, 160); c2.fillStyle = "#6e1a10"; c2.textAlign = "center"; c2.font = "900 64px 'Arial Black', Arial"; c2.fillText("SAND", 128, 68); c2.font = "900 40px 'Arial Black', Arial"; c2.fillText("100 MESH", 128, 124); c2.lineWidth = 8; c2.strokeStyle = "#6e1a10"; c2.strokeRect(10, 8, 236, 140); tag.hasAlpha = true; tag.update();
    const ink = new StandardMaterial("sackink", sc); ink.diffuseTexture = tag; ink.useAlphaFromDiffuseTexture = true; ink.emissiveColor = new Color3(0.2, 0.2, 0.2); ink.specularColor = Color3.Black(); ink.zOffset = -4;
    put(MeshBuilder.CreatePlane("g", { width: 0.22, height: 0.138 }, sc), ink, 0, 0.175, -0.129, sack);
    for (const [x, y] of [[0.15, 1.02], [0.158, 0.96], [0.15, 0.9], [0.162, 0.83], [0.154, 0.75], [0.166, 0.66]]) ball(0.018, x, y, -0.3, "#e3c489");   // the leak
    straps("#5a3a1a");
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
