/** Buildings you can walk into, the computers inside them, and the days-since board.
 *  Same idea as the drilling game: real walls with a doorway, steps up to it, and screens that show live data. */
import { Color3, DynamicTexture, Mesh, MeshBuilder, Scene, StandardMaterial, Vector3 } from "@babylonjs/core";
import { Builder } from "@rcmh2/engine/builder";
import { drawVan, drawHours, VAN_W, VAN_H, type VanData } from "./vanscreens.ts";

export const DESKS = {
  van: { x: 26.9, z: 16.5 },
  laptop: { x: -12.9, z: -63.4 },
  classic: { x: -15.2, z: -63.5 },
  vanpc: { x: 26.9, z: 14.0 },
  safety: { x: 1.4, z: -58.4 },
  counter: { x: 79.6, z: -197 },
  clerk: { x: 82.4, z: -197 },
};

export interface Rooms { b: Builder; merged: Mesh[]; setDays(n: number): void; screens(d: VanData): void }

type Side = "n" | "s" | "e" | "w";
interface Door { side: Side; at: number; w: number }

export function buildRooms(scene: Scene): Rooms {
  const b = new Builder(scene);
  for (const [k, c, o] of [
    ["red", "#b3231c"], ["offwhite", "#cfd4d8"], ["white", "#e9ecef"], ["steel", "#9aa4ad"], ["dsteel", "#4a525b"], ["black", "#17191c"], ["wood", "#8a6a42"], ["tan", "#d9d2bd"], ["glass", "#7fb2d4"],
    ["floorv", "#4a4f57", { emissive: "#15171a" }], ["floorw", "#8f7350", { emissive: "#231c14" }], ["inner", "#c9c4b4", { emissive: "#2b2a26" }], ["lamp", "#fff2c8", { emissive: "#fff2c8" }],
    ["green", "#1f8a4c"], ["blue", "#2457b8"], ["yellow", "#e8b923"],
  ] as [string, string, { emissive?: string }?][]) b.defMat(k, c, o ?? {});
  const V = (x: number, y: number, z: number) => new Vector3(x, y, z); void V;
  const box = (m: string, x: number, y0: number, z: number, w: number, h: number, d: number, solid = false) => b.slab(m, x - w / 2, y0, z - d / 2, x + w / 2, y0 + h, z + d / 2, solid);
  const sign = (text: string, x: number, y: number, z: number, w: number, h: number, rotY: number, bg = "#14253a", fg = "#f4c04a", px = 48) => b.label(text, x, y, z, w, h, rotY, bg, fg, px);

  /** four walls with doorways, a floor you step up onto, a ceiling, lights, and steps outside each door */
  const room = (m: string, floorMat: string, x0: number, x1: number, z0: number, z1: number, floor: number, H: number, doors: Door[]) => {
    const T = 0.14, top = floor + H, DH = 2.15;
    b.slab(floorMat, x0, Math.max(0, floor - 0.2), z0, x1, floor, z1, true);
    b.slab("inner", x0, top, z0, x1, top + 0.12, z1, true); b.slab(m, x0 - 0.05, top + 0.12, z0 - 0.05, x1 + 0.05, top + 0.22, z1 + 0.05);
    for (const side of ["n", "s", "e", "w"] as Side[]) {
      const alongX = side === "n" || side === "s", a = alongX ? x0 : z0, z = alongX ? x1 : z1;
      const fixed = side === "n" ? z1 - T : side === "s" ? z0 : side === "e" ? x1 - T : x0;
      const wall = (from: number, to: number, y0: number, y1: number) => { if (to - from < 0.02) return; if (alongX) b.slab(m, from, y0, fixed, to, y1, fixed + T, true); else b.slab(m, fixed, y0, from, fixed + T, y1, to, true); };
      let cur = a;
      for (const d of doors.filter((q) => q.side === side).sort((p, q) => p.at - q.at)) {
        wall(cur, d.at - d.w / 2, floor, top); wall(d.at - d.w / 2, d.at + d.w / 2, floor + DH, top); cur = d.at + d.w / 2;
        // steps down from the sill
        const out = side === "n" || side === "e" ? 1 : -1, edge = side === "n" ? z1 : side === "s" ? z0 : side === "e" ? x1 : x0, n = Math.ceil(floor / 0.36) - 1;
        for (let k = 0; k < n; k++) {
          const h = floor * (n - k) / (n + 1), n0 = edge + out * 0.38 * k, n1 = edge + out * 0.38 * (k + 1);
          if (alongX) b.slab("steel", d.at - d.w / 2, 0, Math.min(n0, n1), d.at + d.w / 2, h, Math.max(n0, n1), true); else b.slab("steel", Math.min(n0, n1), 0, d.at - d.w / 2, Math.max(n0, n1), h, d.at + d.w / 2, true);
        }
      }
      wall(cur, z, floor, top);
    }
    for (let x = x0 + 1.4; x < x1; x += 3.2) for (let zz = z0 + 1.4; zz < z1; zz += 3.2) box("lamp", x, top - 0.05, zz, 0.9, 0.04, 0.3);
  };
  const chair = (x: number, floor: number, z: number, backDx: number) => { box("black", x, floor + 0.45, z, 0.55, 0.1, 0.55); box("black", x + backDx, floor + 0.55, z, 0.1, 0.6, 0.55); box("dsteel", x, floor, z, 0.12, 0.45, 0.12); };

  // ---------------- the data van ----------------
  room("red", "floorv", 23.5, 28.5, 7.5, 20.5, 0.8, 2.6, [{ side: "w", at: 9.1, w: 1.4 }, { side: "w", at: 18.3, w: 1.4 }]);
  box("dsteel", 26, 0.4, 14, 5, 0.2, 13);
  for (let i = 0; i < 6; i++) box("offwhite", 26.8, 3.62, 8.7 + i * 2.1, 1.2, 0.35, 1.1);
  for (const z of [11.4, 12.8, 16.4]) box("glass", 23.47, 2.0, z, 0.05, 0.7, 0.9);
  sign("DATA VAN", 23.38, 3.15, 14, 3.4, 0.6, Math.PI / 2, "#14253a", "#f4c04a", 90);
  sign("HOLETRUTH LIVES HERE", 26, 2.4, 7.42, 4.2, 0.8, 0, "#e9eef3", "#b3231c", 44);
  box("wood", 27.85, 1.5, 14, 0.95, 0.07, 6.4, true); for (const z of [11, 14, 17]) box("dsteel", 28.1, 0.8, z, 0.1, 0.7, 0.1);
  for (const z of [11.2, 12.6, 14.0, 15.4, 16.8]) { box("black", 28.28, 1.9, z, 0.06, 0.9, 1.4); box("black", 27.6, 1.58, z, 0.35, 0.03, 0.85); }   // five monitors across the wall: the pumping hours one is in the middle
  chair(26.55, 0.8, 14, -0.26); chair(26.55, 0.8, 11.9, -0.26); chair(26.55, 0.8, 16.6, -0.26);
  box("white", 24.3, 0.8, 19.6, 0.9, 1.3, 1.2, true); box("black", 24.3, 2.1, 19.6, 0.45, 0.4, 0.4);
  sign("COFFEE IS FOR\nPEOPLE WHO PUMP", 24.3, 2.9, 20.34, 1.6, 0.6, 0);

  // ---------------- safety trailer ----------------
  room("white", "floorw", -5.2, 3.2, -60.2, -55.8, 1.05, 2.5, [{ side: "n", at: -1, w: 1.4 }]);
  box("dsteel", -1, 0.55, -58, 8.4, 0.3, 4.4);
  for (const x of [-3.4, -1.6]) { box("wood", x, 1.5, -58.6, 0.45, 0.07, 2.2, true); box("dsteel", x, 1.05, -58.6, 0.1, 0.45, 1.6); }
  sign("SAFETY MEETING\nSTOP WORK AUTHORITY\nDON'T DIE", -2.2, 2.5, -60.03, 3.4, 1.4, 0, "#e8e4d4", "#1d3a5a", 38);
  box("wood", 2.5, 1.75, -58.4, 0.8, 0.07, 1.4, true); box("black", 2.75, 1.86, -58.4, 0.06, 0.5, 0.8); box("glass", 2.7, 1.9, -58.4, 0.03, 0.42, 0.7); chair(1.55, 1.05, -58.4, -0.26);
  sign("SAFETY\nDON'T DIE", -3.6, 3.9, -55.72, 2.6, 0.8, Math.PI);

  // ---------------- your trailer ----------------
  room("offwhite", "floorw", -23, -11, -65, -61, 1.05, 2.5, [{ side: "n", at: -17, w: 1.4 }]);
  box("dsteel", -17, 0.55, -63, 12, 0.3, 4);
  box("wood", -21.4, 1.05, -63.6, 2.6, 0.45, 2.2, true); box("blue", -21.4, 1.5, -63.6, 2.5, 0.18, 2.1); box("white", -22.3, 1.68, -63.6, 0.55, 0.16, 1.2);
  box("wood", -11.62, 1.68, -63, 0.9, 0.07, 3.7, true); for (const z of [-64.6, -63, -61.4]) box("dsteel", -11.4, 1.05, z, 0.1, 0.63, 0.1);
  for (const z of [-64.22, -63, -61.78]) box("black", -11.17, 1.98, z, 0.05, 0.74, 1.18);
  box("black", -11.75, 1.75, -63, 0.32, 0.03, 0.8); box("black", -11.75, 1.75, -63.62, 0.14, 0.04, 0.09); chair(-12.7, 1.05, -63, -0.26);
  box("white", -19, 1.05, -61.5, 0.8, 0.9, 0.6, true); box("black", -19, 1.95, -61.5, 0.35, 0.4, 0.3);
  sign("DAYS WITHOUT SLEEP: 3", -15.5, 2.7, -64.83, 2.6, 0.55, 0, "#e8e4d4", "#1d3a5a", 40);
  // the old computer: a beige tower and a fat monitor on its own desk
  box("wood", -15.2, 1.75, -64.4, 1.6, 0.07, 0.8, true); for (const x of [-15.9, -14.5]) box("dsteel", x, 1.05, -64.4, 0.08, 0.7, 0.6);
  box("tan", -15.35, 1.82, -64.6, 0.92, 0.74, 0.34); box("tan", -15.35, 1.82, -64.28, 0.7, 0.06, 0.3); box("black", -15.35, 1.83, -64.02, 0.72, 0.03, 0.22);
  box("tan", -14.55, 1.82, -64.45, 0.26, 0.6, 0.55); box("green", -14.55, 2.28, -64.17, 0.05, 0.05, 0.02);
  sign("CONSULTANT", -20.4, 3.9, -60.92, 3, 0.8, Math.PI);

  // ---------------- the gas station ----------------
  room("tan", "floorw", 75, 85, -204, -188, 0.12, 3.5, [{ side: "w", at: -197, w: 1.8 }]);
  box("red", 80, 3.84, -196, 10.6, 0.4, 16.6);
  for (const z of [-202.5, -192, -190]) box("glass", 74.96, 1.1, z, 0.05, 1.5, 2.0);
  box("wood", 80.9, 0.12, -197, 0.8, 1.05, 4.4, true); box("black", 80.8, 1.17, -196, 0.4, 0.35, 0.5); box("yellow", 80.9, 1.17, -198.2, 0.5, 0.35, 0.9);
  for (const z of [-202.4, -192.4, -190]) { box("dsteel", 79.6, 0.12, z, 4, 1.5, 0.6, true); for (let k = 0; k < 8; k++) box(["red", "blue", "yellow", "green"][k % 4], 77.9 + k * 0.48, 1.62, z, 0.3, 0.3, 0.3); }
  sign("BURRITOS\nUNDER THE LAMP SINCE STAGE 2", 84.82, 2.4, -197, 4.6, 1.2, Math.PI / 2, "#b3231c", "#ffffff", 36);

  const merged = b.finish();

  // ---------------- live screens ----------------
  const screen = (name: string, z: number, x = 28.23, y = 2.37, w = 1.66) => {
    const tex = new DynamicTexture(name, { width: VAN_W, height: VAN_H }, scene, true); tex.anisotropicFilteringLevel = 8;
    const m = new StandardMaterial(name + "m", scene); m.emissiveTexture = tex; m.diffuseColor = Color3.Black(); m.specularColor = Color3.Black(); m.disableLighting = true;
    const p = MeshBuilder.CreatePlane(name, { width: w, height: w * 0.5625 }, scene); p.material = m; p.position.set(x, y, z); p.rotation.y = Math.PI / 2; p.isPickable = false;
    return tex;
  };
  // left to right as you sit facing them: side A, side B, the valves, the job
  const mon = [screen("monA", 16.8, 28.23, 2.37, 1.3), screen("monB", 15.4, 28.23, 2.37, 1.3), screen("monHours", 14.0, 28.23, 2.37, 1.3), screen("monC", 12.6, 28.23, 2.37, 1.3), screen("monD", 11.2, 28.23, 2.37, 1.3)];
  const vanpc = mon[2];
  // the trailer's three: pumping hours in front of the chair, the job and the valves either side
  const trailer = [screen("tmJob", -61.78, -11.2, 2.35, 1.1), screen("tmValves", -64.22, -11.2, 2.35, 1.1)];
  const tHours = screen("tmHours", -63, -11.2, 2.35, 1.1);

  // what is on the old computer: the 2D game, waiting
  { const tex = new DynamicTexture("oldpc", { width: 384, height: 288 }, scene, true);
    const m = new StandardMaterial("oldpcm", scene); m.emissiveTexture = tex; m.diffuseColor = Color3.Black(); m.specularColor = Color3.Black(); m.disableLighting = true;
    const p = MeshBuilder.CreatePlane("oldpcscreen", { width: 0.78, height: 0.58 }, scene); p.material = m; p.position.set(-15.35, 2.21, -64.42); p.rotation.y = Math.PI; p.isPickable = false;
    const c = tex.getContext() as CanvasRenderingContext2D;
    const paint = (icon?: HTMLImageElement) => {
      c.fillStyle = "#0b1024"; c.fillRect(0, 0, 384, 288);
      if (icon) c.drawImage(icon, 102, 14, 180, 180);
      c.textAlign = "center"; c.fillStyle = "#f4c04a"; c.font = "bold 30px monospace"; c.fillText("FLOYD (2D)", 192, 232); c.fillStyle = "#7bff7b"; c.font = "bold 22px monospace"; c.fillText("PRESS E TO PLAY", 192, 268);
      tex.update();
    };
    paint(); const img = new Image(); img.onload = () => paint(img); img.src = "icon-512.png"; }

  const days = new DynamicTexture("daysSign", { width: 512, height: 160 }, scene, true);
  { const m = new StandardMaterial("daysm", scene); m.emissiveTexture = days; m.diffuseColor = Color3.Black(); m.specularColor = Color3.Black(); m.disableLighting = true;
    const p = MeshBuilder.CreatePlane("days", { width: 3.4, height: 1.06 }, scene); p.material = m; p.position.set(1.4, 2.7, -55.7); p.rotation.y = Math.PI; p.isPickable = false; }

  return {
    b, merged,
    setDays(n) {
      const c = days.getContext() as CanvasRenderingContext2D;
      c.fillStyle = "#101418"; c.fillRect(0, 0, 512, 160); c.strokeStyle = "#ffffff"; c.lineWidth = 8; c.strokeRect(6, 6, 500, 148);
      c.fillStyle = "#ffffff"; c.font = "bold 30px Arial"; c.textAlign = "center"; c.fillText("DAYS SINCE LAST INCIDENT", 256, 44);
      c.fillStyle = n === 0 ? "#ff5a3d" : "#7dff7d"; c.font = "bold 92px monospace"; c.fillText(String(n).padStart(3, "0"), 256, 132);
      days.update();
    },
    screens(d) {
      mon.forEach((tex, i) => { drawVan([0, 1, 4, 2, 3][i], tex.getContext() as CanvasRenderingContext2D, d); tex.update(); });
      trailer.forEach((tex, i) => { drawVan(i ? 2 : 3, tex.getContext() as CanvasRenderingContext2D, d); tex.update(); });
      { const c = tHours.getContext() as CanvasRenderingContext2D; drawHours(c, d); tHours.update(); }
    },
  };
}
