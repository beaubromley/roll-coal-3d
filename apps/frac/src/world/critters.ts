/** The animals, after the drilling game's: turkey vultures and hawks wheeling overhead, grackles on the pad that scatter when you walk up,
 *  jackrabbits and roadrunners that bolt, armadillos that do not, and a few longhorns at Mrs. Pettibone's. Nothing here can be hurt. */
import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, TransformNode } from "@babylonjs/core";

type Kind = "vulture" | "hawk" | "grackle" | "rabbit" | "roadrunner" | "armadillo" | "longhorn";
interface Critter { kind: Kind; n: TransformNode; x: number; z: number; y: number; h: number; cx: number; cz: number; ph: number; rad: number; alt: number; sp: number; t: number; wings: Mesh[]; fly: number; legs: Mesh[] }
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export function buildCritters(scene: Scene, ground: (x: number, z: number) => number) {
  const mats = new Map<string, StandardMaterial>(), all: Critter[] = [];
  const mat = (hex: string) => { let m = mats.get(hex); if (!m) { m = new StandardMaterial("cr" + hex, scene); m.diffuseColor = Color3.FromHexString(hex); m.specularColor = Color3.Black(); mats.set(hex, m); } return m; };
  const box = (p: TransformNode, hex: string, w: number, h: number, d: number, x: number, y: number, z: number) => { const b = MeshBuilder.CreateBox("cr", { width: w, height: h, depth: d }, scene); b.material = mat(hex); b.parent = p; b.position.set(x, y, z); b.isPickable = false; return b; };
  const add = (kind: Kind, x: number, z: number): Critter => { const n = new TransformNode(kind, scene); const c: Critter = { kind, n, x, z, y: 0, h: rnd(0, 6.28), cx: x, cz: z, ph: rnd(0, 6.28), rad: 0, alt: 0, sp: 0, t: rnd(0, 3), wings: [], fly: 0, legs: [] }; all.push(c); return c; };

  // turkey vultures and red-tailed hawks: they circle, high
  const flier = (kind: "vulture" | "hawk", cx: number, cz: number) => {
    const c = add(kind, cx, cz), body = kind === "vulture" ? "#2a2420" : "#8a5a32", span = kind === "vulture" ? 0.9 : 0.6;
    c.alt = kind === "vulture" ? rnd(22, 40) : rnd(14, 26); c.rad = rnd(14, 38); c.cx = cx + rnd(-20, 20); c.cz = cz + rnd(-20, 20);
    box(c.n, body, 0.22, 0.15, 0.5, 0, 0, 0); box(c.n, kind === "vulture" ? "#b04a40" : "#e8d6b0", 0.12, 0.11, 0.16, 0, 0.02, 0.32); box(c.n, body, 0.3, 0.04, 0.22, 0, 0, -0.32);
    for (const s of [-1, 1]) c.wings.push(box(c.n, body, span, 0.03, 0.34, s * (span / 2 + 0.08), 0.03, 0));
  };
  for (const [x, z, n] of [[0, 0, 4], [-112, 92, 3], [-30, 250, 3], [150, 60, 2], [-210, -10, 3], [80, -190, 2]] as [number, number, number][]) for (let i = 0; i < n; i++) flier("vulture", x, z);
  for (const [x, z] of [[120, 170], [-160, 160], [40, -120], [200, -80]] as [number, number][]) flier("hawk", x, z);

  // grackles: on the ground in little groups, up and away when you come close, then back down
  for (const [x, z] of [[30, -40], [-20, 64], [44, 10], [70, -88], [62, -200], [-100, 60], [130, 80]] as [number, number][]) for (let i = 0; i < 5; i++) {
    const c = add("grackle", x + rnd(-5, 5), z + rnd(-5, 5));
    box(c.n, "#141820", 0.14, 0.13, 0.3, 0, 0.16, 0); box(c.n, "#141820", 0.09, 0.09, 0.1, 0, 0.24, 0.16); box(c.n, "#141820", 0.06, 0.03, 0.22, 0, 0.18, -0.24); box(c.n, "#f2d24a", 0.02, 0.02, 0.02, 0.04, 0.26, 0.2);
    for (const s of [-1, 1]) c.wings.push(box(c.n, "#1f2a3a", 0.26, 0.02, 0.18, s * 0.17, 0.2, 0));
  }
  // jackrabbits, with the ears; roadrunners, with the tail
  for (let i = 0; i < 16; i++) {
    const a = rnd(0, 6.28), r = rnd(70, 280), c = add("rabbit", Math.cos(a) * r, Math.sin(a) * r);
    box(c.n, "#9a8466", 0.22, 0.2, 0.42, 0, 0.2, 0); box(c.n, "#9a8466", 0.16, 0.16, 0.18, 0, 0.32, 0.22); box(c.n, "#efe6d6", 0.08, 0.08, 0.06, 0, 0.24, -0.23);
    for (const s of [-1, 1]) box(c.n, "#b39a7a", 0.04, 0.3, 0.06, s * 0.05, 0.52, 0.2);
  }
  for (let i = 0; i < 6; i++) {
    const a = rnd(0, 6.28), r = rnd(80, 260), c = add("roadrunner", Math.cos(a) * r, Math.sin(a) * r);
    box(c.n, "#5a4a3a", 0.14, 0.18, 0.36, 0, 0.42, 0); box(c.n, "#5a4a3a", 0.1, 0.14, 0.12, 0, 0.58, 0.2); box(c.n, "#3a2f26", 0.04, 0.03, 0.14, 0, 0.56, 0.3);
    box(c.n, "#2e2a26", 0.06, 0.04, 0.4, 0, 0.5, -0.36).rotation.x = -0.4; box(c.n, "#2e6aa8", 0.04, 0.06, 0.02, 0.05, 0.6, 0.24);
    for (const s of [-1, 1]) c.legs.push(box(c.n, "#c8a060", 0.03, 0.34, 0.03, s * 0.05, 0.17, 0));
  }
  // armadillos: slow, armored, unbothered
  for (let i = 0; i < 6; i++) {
    const a = rnd(0, 6.28), r = rnd(60, 260), c = add("armadillo", Math.cos(a) * r, Math.sin(a) * r);
    box(c.n, "#8a7a68", 0.3, 0.2, 0.5, 0, 0.16, 0); for (let k = 0; k < 4; k++) box(c.n, "#a39380", 0.32, 0.03, 0.04, 0, 0.27, -0.16 + k * 0.1);
    box(c.n, "#8a7a68", 0.1, 0.1, 0.16, 0, 0.12, 0.3); box(c.n, "#8a7a68", 0.06, 0.06, 0.3, 0, 0.1, -0.36);
  }
  // longhorns in Mrs. Pettibone's pasture
  for (let i = 0; i < 5; i++) {
    const c = add("longhorn", 100 + rnd(-14, 14), 120 + rnd(-10, 10)), coat = ["#8a4a24", "#e9e2d4", "#5a3a24"][i % 3];
    box(c.n, coat, 0.8, 0.8, 1.8, 0, 1.1, 0); box(c.n, coat, 0.44, 0.5, 0.6, 0, 1.3, 1.1); box(c.n, "#efe6d6", 1.9, 0.08, 0.08, 0, 1.55, 1.05);
    for (const s of [-1, 1]) for (const u of [-0.65, 0.65]) c.legs.push(box(c.n, coat, 0.16, 0.7, 0.16, s * 0.28, 0.35, u));
    box(c.n, "#2a2420", 0.06, 0.5, 0.06, 0, 1.1, -0.92);
  }

  let clock = 0;
  return {
    update(dt: number, px: number, pz: number) {
      clock += dt;
      for (const c of all) {
        const dx = c.x - px, dz = c.z - pz, d = Math.hypot(dx, dz);
        if (c.kind === "vulture" || c.kind === "hawk") {
          c.ph += dt * (0.2 + 7 / c.rad);
          c.x = c.cx + Math.cos(c.ph) * c.rad; c.z = c.cz + Math.sin(c.ph) * c.rad; c.y = c.alt + Math.sin(clock * 0.6 + c.ph) * 1.4;
          c.n.position.set(c.x, c.y, c.z); c.n.rotation.y = -c.ph; c.n.rotation.z = 0.18;
          const flap = c.kind === "hawk" && Math.sin(clock * 0.5 + c.ph) > 0.6 ? Math.sin(clock * 12) * 0.5 : Math.sin(clock * 2 + c.ph * 3) * 0.2;
          c.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * flap; });
          continue;
        }
        if (c.kind === "grackle") {
          if (c.fly <= 0 && d < 7) { c.fly = rnd(3, 5); c.h = Math.atan2(dx, dz) + rnd(-0.6, 0.6); }
          if (c.fly > 0) {
            c.fly -= dt; const up = c.fly > 1.2;
            c.x += Math.sin(c.h) * 7 * dt; c.z += Math.cos(c.h) * 7 * dt; c.y = up ? Math.min(6, c.y + 5 * dt) : Math.max(0, c.y - 5 * dt);
            c.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * Math.sin(clock * 30 + c.ph) * 0.8; });
            if (c.fly <= 0) { c.cx = c.x; c.cz = c.z; }
          } else {
            c.t -= dt; if (c.t <= 0) { c.t = rnd(0.6, 2.4); c.h += rnd(-1.2, 1.2); }
            const hop = (clock * 3 + c.ph) % 1 < 0.15; if (hop && Math.hypot(c.x - c.cx, c.z - c.cz) < 4) { c.x += Math.sin(c.h) * 0.6 * dt * 6; c.z += Math.cos(c.h) * 0.6 * dt * 6; }
            c.y = hop ? 0.05 : 0; c.wings.forEach((w) => { w.rotation.z = 0; });
          }
          c.n.position.set(c.x, ground(c.x, c.z) + c.y, c.z); c.n.rotation.y = c.h;
          continue;
        }
        const scared = (c.kind === "rabbit" && d < 14) || (c.kind === "roadrunner" && d < 18) || (c.kind === "longhorn" && d < 4);
        if (scared) { c.h = Math.atan2(dx, dz) + Math.sin(clock * 3 + c.ph) * 0.5; c.sp = c.kind === "rabbit" ? 11 : c.kind === "roadrunner" ? 13 : 2; c.t = 1.5; }
        else { c.t -= dt; if (c.t <= 0) { c.t = rnd(1.5, 5); c.h += rnd(-1.5, 1.5); c.sp = c.kind === "armadillo" ? rnd(0, 0.7) : c.kind === "longhorn" ? rnd(0, 0.5) : c.kind === "roadrunner" ? (Math.random() < 0.3 ? 9 : 0) : rnd(0, 1.5); }
          if (Math.hypot(c.x - c.cx, c.z - c.cz) > (c.kind === "longhorn" ? 18 : 40)) c.h = Math.atan2(c.cx - c.x, c.cz - c.z); }
        c.x += Math.sin(c.h) * c.sp * dt; c.z += Math.cos(c.h) * c.sp * dt;
        const r = Math.hypot(c.x, c.z); if (r > 295) { c.x *= 295 / r; c.z *= 295 / r; c.h += Math.PI; }
        const bob = c.kind === "rabbit" && c.sp > 2 ? Math.abs(Math.sin(clock * 14 + c.ph)) * 0.35 : 0;
        c.n.position.set(c.x, ground(c.x, c.z) + bob, c.z); c.n.rotation.y = c.h;
        c.legs.forEach((l, i) => { l.rotation.x = c.sp > 0.2 ? Math.sin(clock * (c.kind === "roadrunner" ? 30 : 6) + i * Math.PI) * 0.6 : 0; });
      }
    },
  };
}
