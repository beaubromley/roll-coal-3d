/** The sand wedge: an item you carry. Click and you swing; a ball leaves your feet the way you are looking, bounces off whatever is out there
 *  and gets you a yardage. Look down to hit it low, up to hit it high. Nothing it hits is an incident. */
import { ck } from "@rcmh2/ui/career";
import { Color3, Mesh, MeshBuilder, Quaternion, Scene, StandardMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import type { Player } from "./player";

/** what each game has lying around for a ball to find */
export interface GolfWorld {
  /** the height of the water here, or null on dry land */
  water(x: number, z: number): number | null;
  /** the ground height, where it is not flat */
  ground?(x: number, z: number): number;
  /** somebody has something to say when the ball lands there */
  remarks: { at: (x: number, z: number) => boolean; who: string; text: string }[];
  shank: [who: string, text: string];
  wet: [who: string, text: string];
}

export interface GolfHooks {
  /** the ball has come to rest (or gone in the pond): how far, in yards, and the best so far */
  landed(yards: number, best: number, inPond: boolean): void;
  /** the first notable thing this shot hit */
  say(who: string, text: string): void;
  sound(kind: "hit" | "bounce" | "splash"): void;
  /** the club has just met the ball, `height` meters up */
  struck?(height: number): void;
}

const G = 9.81, BEST = "pp.longdrive";
/** the swing, in seconds: settle over the ball, take it back, come down, follow through, hold the finish */
const T = { back: 0.2, top: 0.85, impact: 1.1, finish: 1.5, done: 2.3 };
/** the swing plane, in the golfer's own space (facing +z, the target on the left at -x): from the chest down to the ball */
const CHEST = new Vector3(0, 1.35, 0.05), DOWN = new Vector3(0, -1.29, 0.66).normalize(), TRAIL = new Vector3(1, 0, 0), OUT = new Vector3(0, 0.455, 0.89).normalize();
const ARMS = 0.62, SHAFT = 0.83, BALL = 0.71;
/** a direction in the swing plane, `a` radians round from the ball toward the trail side */
const inPlane = (a: number) => DOWN.scale(Math.cos(a)).add(TRAIL.scale(Math.sin(a)));
export function buildGolf(scene: Scene, player: Player, hooks: GolfHooks, world: GolfWorld) {
  const mat = (hex: string, glow = 0.15) => { const m = new StandardMaterial("golf" + hex + glow, scene); m.diffuseColor = Color3.FromHexString(hex); m.emissiveColor = m.diffuseColor.scale(glow); return m; };
  const chrome = mat("#c9d2dc", 0.25), grip = mat("#1c1e22"), white = mat("#ffffff", 0.7);
  // the club, built hanging from the hands (the pivot's origin)
  const pivot = new TransformNode("wedge", scene); pivot.parent = player.body.root; pivot.rotationQuaternion = new Quaternion();
  const part = (m: Mesh, material: StandardMaterial, x: number, y: number, z: number) => { m.material = material; m.parent = pivot; m.position.set(x, y, z); m.isPickable = false; return m; };
  part(MeshBuilder.CreateCylinder("shaft", { diameter: 0.028, height: SHAFT }, scene), chrome, 0, -SHAFT / 2, 0);
  part(MeshBuilder.CreateCylinder("grip", { diameter: 0.045, height: 0.28 }, scene), grip, 0, -0.04, 0);
  const head = part(MeshBuilder.CreateBox("head", { width: 0.05, height: 0.085, depth: 0.17 }, scene), chrome, 0, -SHAFT, 0.06);
  // the driver: the same swing with a great big wooden head on it, and it goes a long way further
  const wood = part(MeshBuilder.CreateSphere("driverhead", { diameter: 0.19, segments: 10 }, scene), mat("#7a3c14", 0.2), 0, -SHAFT, 0.06); wood.scaling.set(0.75, 0.75, 1.15);
  let driver = false;
  pivot.setEnabled(false);
  /** point the club from the hands along `dir`, its toe out away from the golfer */
  const aim = (hands: Vector3, dir: Vector3) => {
    const y = dir.scale(-1).normalize(), z = OUT.subtract(y.scale(Vector3.Dot(OUT, y))).normalize(), x = Vector3.Cross(y, z);
    pivot.position.copyFrom(hands); Quaternion.RotationQuaternionFromAxisToRef(x, y, z, pivot.rotationQuaternion!);
  };
  /** held in the right hand at your side, head on the ground ahead */
  const idle = () => aim(new Vector3(0.23, 0.82, 0.05), new Vector3(0, -0.95, 0.32).normalize());
  /** both arms reach from the shoulders to the hands */
  const arms = (hands: Vector3 | null) => {
    for (const [arm, elbow, side] of [[player.body.armL, player.body.elbowL, -1], [player.body.armR, player.body.elbowR, 1]] as const) {
      if (!hands) { arm.rotationQuaternion = null; arm.scaling.y = 1; continue; }
      const to = hands.subtract(new Vector3(side * 0.215, 1.385, 0)), len = to.length();
      arm.rotationQuaternion ??= new Quaternion(); Quaternion.FromUnitVectorsToRef(new Vector3(0, -1, 0), to.scale(1 / len), arm.rotationQuaternion);
      arm.scaling.y = Math.max(0.75, Math.min(1.3, len / 0.6)); if (elbow) elbow.rotation.x = 0;
    }
  };
  const ease = (k: number) => { const u = Math.max(0, Math.min(1, k)); return u * u * (3 - 2 * u); };
  /** where everything is `t` seconds into the swing: arm angle, wrist cock, and how far the body has turned */
  const pose = (t: number) => {
    let a = 0, cock = 0, turn = 0;
    if (t < T.back) { /* at address */ }
    else if (t < T.top) { const k = ease((t - T.back) / (T.top - T.back)); a = 2.2 * k; cock = 1.35 * ease(k * 1.3 - 0.25); turn = 0.45 * k; }
    else if (t < T.impact) { const k = (t - T.top) / (T.impact - T.top), g = k * k; a = 2.2 * (1 - g); cock = 1.35 * (1 - Math.pow(k, 3.5)); turn = 0.45 * (1 - ease(k * 1.4)); }
    else { const k = ease((t - T.impact) / (T.finish - T.impact)); a = -2.25 * k; cock = -1.3 * k; turn = -1.35 * k; }
    const hands = CHEST.add(inPlane(a).scale(ARMS));
    aim(hands, inPlane(a + cock)); arms(hands);
    player.body.root.rotation.y = yaw + Math.PI / 2 + turn;   // side on to the target, left shoulder toward it
  };

  const ball = MeshBuilder.CreateSphere("golfball", { diameter: 0.13, segments: 8 }, scene); ball.material = white; ball.isPickable = false; ball.setEnabled(false);
  const trail = Array.from({ length: 24 }, (_, i) => { const t = MeshBuilder.CreateSphere("golftrail" + i, { diameter: 0.09, segments: 4 }, scene); t.material = white; t.isPickable = false; t.visibility = 0.45; t.setEnabled(false); return t; });

  const floorAt = (x: number, z: number) => world.ground?.(x, z) ?? 0;
  let best = 0; try { best = Number(localStorage.getItem(ck(BEST))) || 0; } catch { /* storage off */ }
  let swing = -1, struck = false, flying = false, age = 0, remarked = false, shank = false, drop = 0, wasThird = false;
  const p = { x: 0, y: 0, z: 0 }, v = { x: 0, y: 0, z: 0 }, from = { x: 0, z: 0 };
  let yaw = 0, loft = 0.75;

  /** the ball at your feet: straight out in front of a golfer standing side on */
  const tee = () => { const face = yaw + Math.PI / 2; p.x = player.pos.x + Math.sin(face) * BALL; p.y = player.pos.y + 0.07; p.z = player.pos.z + Math.cos(face) * BALL; ball.position.set(p.x, p.y, p.z); };
  const strike = () => {
    shank = Math.random() < 0.08;
    const speed = (shank ? 12 + Math.random() * 5 : 23 + Math.random() * 5) * (driver ? 1.81 : 1), dir = yaw + (shank ? (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.4) : (Math.random() - 0.5) * 0.07), up = shank ? 0.25 : loft;
    tee(); from.x = p.x; from.z = p.z;
    v.x = Math.sin(dir) * Math.cos(up) * speed; v.y = Math.sin(up) * speed; v.z = Math.cos(dir) * Math.cos(up) * speed;
    flying = true; age = 0; remarked = false; drop = 0; trail.forEach((t) => t.setEnabled(false)); ball.setEnabled(true); hooks.sound("hit"); hooks.struck?.(player.pos.y);
    if (shank) hooks.say(...world.shank);
  };
  const rest = (inPond: boolean) => {
    flying = false; if (inPond) ball.setEnabled(false);
    const yards = Math.round(Math.hypot(p.x - from.x, p.z - from.z) * 1.0936);
    if (!inPond && yards > best) { best = yards; try { localStorage.setItem(ck(BEST), String(best)); } catch { /* storage off */ } }
    if (inPond) hooks.say(...world.wet);
    hooks.landed(yards, best, inPond);
  };
  const step = (dt: number) => {
    const ox = p.x, oy = p.y, oz = p.z;
    v.y -= G * dt; p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
    // off a box: turn round on whichever face it came through
    for (const c of player.colliders) {
      if (c.y1 <= c.y0 || p.x <= c.x0 || p.x >= c.x1 || p.z <= c.z0 || p.z >= c.z1 || p.y <= c.y0 || p.y >= c.y1) continue;
      if (oy >= c.y1) { p.y = c.y1; v.y = -v.y * 0.4; v.x *= 0.7; v.z *= 0.7; }
      else if (ox <= c.x0 || ox >= c.x1) { p.x = ox; v.x = -v.x * 0.45; }
      else if (oz <= c.z0 || oz >= c.z1) { p.z = oz; v.z = -v.z * 0.45; }
      else continue;   // teed up inside something: let it fly out
      hooks.sound("bounce"); break;
    }
    const water = world.water(p.x, p.z), floor = (world.ground?.(p.x, p.z) ?? 0) + 0.07;
    if (water !== null && p.y <= water + 0.07) { hooks.sound("splash"); rest(true); return; }
    if (water === null && p.y <= floor) {
      p.y = floor;
      if (v.y < -2.5) { v.y = -v.y * 0.35; v.x *= 0.6; v.z *= 0.6; hooks.sound("bounce"); }
      else { v.y = 0; const slow = Math.max(0, 1 - dt * 2.2); v.x *= slow; v.z *= slow; if (Math.hypot(v.x, v.z) < 0.6) rest(false); }
    }
  };

  return {
    get best() { return best; },
    get swinging() { return swing >= 0; },
    /** have a club in your hands, or not: the wedge, or the driver */
    carry(on: boolean, big = false) { driver = big; head.setEnabled(!big); wood.setEnabled(big); if (!on && swing >= 0) { swing = -1; arms(null); player.third = wasThird; ball.setEnabled(false); } pivot.setEnabled(on); if (on && swing < 0) idle(); },
    swing() {
      if (swing >= 0 || (flying && age < 1)) return;
      yaw = player.yaw; loft = Math.max(0.3, Math.min(1.1, 0.75 - player.pitch * 0.8)); swing = 0; struck = false; flying = false;
      wasThird = player.third; player.third = true; trail.forEach((t) => t.setEnabled(false)); tee(); ball.setEnabled(true); pose(0);
    },
    update(dt: number) {
      if (swing >= 0) {
        swing += dt;
        pose(swing);
        if (!struck && swing >= T.impact) { struck = true; strike(); }
        if (swing > T.done) { swing = -1; arms(null); idle(); player.body.root.rotation.y = yaw; player.third = wasThird; }
      }
      if (!flying) {
        // the dots do not stay: once the ball stops they go out one at a time, oldest first
        drop += dt; while (drop > 0.03 && trail.some((t) => t.isEnabled(false))) { drop -= 0.03; const t = trail.shift()!; t.setEnabled(false); trail.push(t); }
        return;
      }
      age += dt;
      for (let i = 0; i < 4 && flying; i++) step(Math.min(dt, 0.05) / 4);
      ball.position.set(p.x, p.y, p.z);
      drop += dt; if (drop > 0.07 && p.y > floorAt(p.x, p.z) + 0.2) { drop = 0; const t = trail.shift()!; t.position.copyFrom(ball.position); t.setEnabled(true); trail.push(t); }
      if (!remarked) { const m = world.remarks.find((s) => p.y < floorAt(p.x, p.z) + 7 && s.at(p.x, p.z)); if (m && Math.hypot(p.x - from.x, p.z - from.z) > 8) { remarked = true; hooks.say(m.who, m.text); } }
      if (flying && age > 20) rest(false);
    },
  };
}
