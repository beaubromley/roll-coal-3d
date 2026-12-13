/** The drilling game's clouds: lumpy white puffs drifting by day, and the rolling storm deck behind the title. */
import { Color3, DynamicTexture, Mesh, MeshBuilder, Scene, StandardMaterial, Texture, TransformNode, VertexBuffer } from "@babylonjs/core";

export function buildSky(scene: Scene) {
  let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // ---------------- fair weather ----------------
  const white = new StandardMaterial("cloudm", scene); white.diffuseColor = Color3.Black(); white.specularColor = Color3.Black(); white.emissiveColor = new Color3(1, 1, 1); white.alpha = 0.9; white.fogEnabled = false; white.disableLighting = true;
  const base = MeshBuilder.CreateSphere("cloudbase", { diameter: 1, segments: 6 }, scene); base.material = white; base.isPickable = false; base.setEnabled(false);
  const puffs: { root: TransformNode; speed: number }[] = [];
  for (let i = 0; i < 16; i++) {
    const root = new TransformNode("cloud", scene); root.position.set((R() - 0.5) * 1500, 150 + R() * 110, (R() - 0.5) * 1500);
    const n = 4 + ((R() * 4) | 0), W = 50 + R() * 70;
    for (let k = 0; k < n; k++) { const p = base.createInstance("cp"); p.parent = root; p.isPickable = false; const r = W * (0.35 + R() * 0.4); p.scaling.set(r * 1.5, r * 0.55, r); p.position.set((k - n / 2) * W * 0.32 + (R() - 0.5) * 12, (R() - 0.3) * 8, (R() - 0.5) * W * 0.4); }
    puffs.push({ root, speed: 2 + R() * 3 });
  }
  // ---------------- the storm over the title ----------------
  const deck: { mesh: Mesh; tex: DynamicTexture; mat: StandardMaterial; speed: number }[] = [];
  const make = (name: string, y: number, radius: number, speed: number, density: number) => {
    const S = 512, tex = new DynamicTexture(name + "T", S, scene, true, Texture.TRILINEAR_SAMPLINGMODE);
    tex.wrapU = Texture.WRAP_ADDRESSMODE; tex.wrapV = Texture.WRAP_ADDRESSMODE; tex.hasAlpha = true;
    const c = tex.getContext() as CanvasRenderingContext2D; c.clearRect(0, 0, S, S);
    for (let i = 0; i < density; i++) {
      const x = R() * S, yy = R() * S, r = 28 + R() * 90, a = 0.1 + R() * 0.22, tone = 150 + ((R() * 70) | 0);
      for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
        const px = x + ox * S, py = yy + oy * S; if (px + r < 0 || px - r > S || py + r < 0 || py - r > S) continue;
        const g = c.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${tone},${tone},${tone + 14},${a})`); g.addColorStop(1, `rgba(${tone},${tone},${tone + 14},0)`);
        c.fillStyle = g; c.fillRect(px - r, py - r, r * 2, r * 2);
      }
    }
    tex.update(); tex.uScale = 3; tex.vScale = 3;
    const mat = new StandardMaterial(name + "M", scene);
    mat.diffuseTexture = tex; mat.useAlphaFromDiffuseTexture = true; mat.disableLighting = true; mat.backFaceCulling = false; mat.fogEnabled = false;
    mat.emissiveColor = new Color3(0.1, 0.1, 0.14); mat.diffuseColor = Color3.Black();
    // the rim fades out, so the layer has no visible edge
    const mesh = MeshBuilder.CreateGround(name, { width: radius * 2, height: radius * 2, subdivisions: 56, updatable: true }, scene);
    const gp = mesh.getVerticesData(VertexBuffer.PositionKind)!, cols: number[] = [];
    for (let i = 0; i < gp.length; i += 3) { const r = Math.hypot(gp[i], gp[i + 2]) / radius, s = Math.max(0, Math.min(1, (r - 0.45) / 0.45)); cols.push(1, 1, 1, 1 - s * s * (3 - 2 * s)); }
    mesh.setVerticesData(VertexBuffer.ColorKind, cols); mesh.hasVertexAlpha = true;
    mesh.position.y = y; mesh.material = mat; mesh.isPickable = false; mesh.alwaysSelectAsActiveMesh = true; mesh.setEnabled(false);
    deck.push({ mesh, tex, mat, speed });
  };
  make("cloudLow", 78, 700, 0.006, 420); make("cloudHigh", 120, 900, -0.003, 360);

  // ---------------- sunrise behind the title: a gradient dome, with the fair-weather puffs lit warm ----------------
  const dome = MeshBuilder.CreateSphere("skydome", { diameter: 1800, segments: 24, sideOrientation: Mesh.BACKSIDE }, scene);
  {
    const tex = new DynamicTexture("domeT", { width: 8, height: 256 }, scene, false), c = tex.getContext() as CanvasRenderingContext2D;
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#2f3f86"); g.addColorStop(0.25, "#6b5a9e"); g.addColorStop(0.38, "#d9769a"); g.addColorStop(0.46, "#ff9a62"); g.addColorStop(0.5, "#ffd28a"); g.addColorStop(0.56, "#ffc47a"); g.addColorStop(1, "#d08a5a");
    c.fillStyle = g; c.fillRect(0, 0, 8, 256); tex.update();
    const mat = new StandardMaterial("domeM", scene); mat.diffuseColor = Color3.Black(); mat.specularColor = Color3.Black(); mat.emissiveTexture = tex; mat.disableLighting = true; mat.fogEnabled = false; mat.backFaceCulling = false;
    dome.material = mat; dome.isPickable = false; dome.infiniteDistance = true; dome.setEnabled(false);
  }
  const warm = new Color3(1, 0.8, 0.66);

  // ---------------- night: stars on a dome and a moon ----------------
  const starDome = MeshBuilder.CreateSphere("stardome", { diameter: 1700, segments: 16, sideOrientation: Mesh.BACKSIDE }, scene);
  {
    const tex = new DynamicTexture("starsT", { width: 2048, height: 1024 }, scene, false), c = tex.getContext() as CanvasRenderingContext2D;
    c.clearRect(0, 0, 2048, 1024);
    for (let i = 0; i < 900; i++) { const x = R() * 2048, y = R() * 560, s = R() < 0.06 ? 3 : R() < 0.35 ? 2 : 1; c.fillStyle = R() < 0.2 ? "#ffd8a0" : "#ffffff"; c.globalAlpha = 0.4 + R() * 0.6; c.fillRect(x, y, s, s); }
    tex.update(); tex.hasAlpha = true;
    const mat = new StandardMaterial("starsM", scene); mat.diffuseColor = Color3.Black(); mat.specularColor = Color3.Black(); mat.emissiveTexture = tex; mat.opacityTexture = tex; mat.disableLighting = true; mat.fogEnabled = false; mat.backFaceCulling = false;
    starDome.material = mat; starDome.isPickable = false; starDome.infiniteDistance = true; starDome.setEnabled(false);
  }
  const moon = MeshBuilder.CreateSphere("moon", { diameter: 46, segments: 12 }, scene);
  { const mat = new StandardMaterial("moonM", scene); mat.diffuseColor = Color3.Black(); mat.specularColor = Color3.Black(); mat.emissiveColor = new Color3(0.92, 0.93, 0.85); mat.disableLighting = true; mat.fogEnabled = false; moon.material = mat; moon.isPickable = false; moon.infiniteDistance = true; moon.position.set(-420, 430, 520); moon.setEnabled(false); }
  const nightCloud = new Color3(0.1, 0.13, 0.2), dayCloud = new Color3(1, 1, 1);

  return {
    /** 0 is broad day, 1 is the middle of the night: stars and moon come out and the clouds go dark. \`hide\` while the sky is doing something else. */
    night(k: number, hide = false) {
      const show = !hide && k > 0.15; starDome.setEnabled(show); moon.setEnabled(show); starDome.visibility = Math.min(1, k * 1.2);
      Color3.LerpToRef(dayCloud, nightCloud, Math.min(1, k * 1.15), white.emissiveColor);
    },
    /** 0 to 1: the fair-weather clouds turn heavy and gray for a daytime storm */
    gloom(k: number) { Color3.LerpToRef(white.emissiveColor, new Color3(0.32, 0.34, 0.4), k, white.emissiveColor); },
    /** sunrise behind the title: gradient sky, warm puffs, no storm deck */
    dawn(on: boolean) { dome.setEnabled(on); for (const d of deck) d.mesh.setEnabled(false); for (const p of puffs) p.root.setEnabled(true); white.emissiveColor = on ? warm : new Color3(1, 1, 1); },
    /** true behind the title screen, false out on location */
    storm(on: boolean) { dome.setEnabled(false); white.emissiveColor = new Color3(1, 1, 1); for (const d of deck) d.mesh.setEnabled(on); for (const p of puffs) p.root.setEnabled(!on); },
    /** the end-of-the-world sky: no cloud deck to hide the mountain, no white puffs, just the dark red the scene is cleared to */
    doom(on: boolean) { dome.setEnabled(false); for (const d of deck) d.mesh.setEnabled(false); for (const p of puffs) p.root.setEnabled(!on); },
    /** `flash` is the lightning, 0..1 */
    update(dt: number, flash = 0) {
      for (const p of puffs) { p.root.position.x += p.speed * dt; if (p.root.position.x > 800) p.root.position.x = -800; }
      for (const d of deck) { d.tex.uOffset += dt * d.speed; d.mat.emissiveColor.set(0.09 + flash * 0.75, 0.1 + flash * 0.8, 0.14 + flash * 0.95); }
    },
  };
}
