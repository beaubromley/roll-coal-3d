/** The side missions, played out in the 3D world (not as screens over it): fishing the frac pond, the burrito run,
 *  wiping the solar panels, catching the offset well's rods, photographing Watts-Up's arc frac, and picking the junk out of the sand.
 *  Each job puts its own things in the world, a readout at the top of the screen, and E prompts on what you can use. X quits. */
import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, TransformNode, Vector3 } from "@babylonjs/core";
import { FX } from "../roles/sound.ts";
import type { Human } from "@rcmh2/engine/npcs";
import type { Player } from "@rcmh2/engine/player";
import { ARC, SPOTS, POND, HIT_WELL, SOLAR, PILES, pileHeight } from "./land.ts";
import { CATCHES, BURRITOS } from "../roles/side/games.ts";
import { DESKS } from "./rooms.ts";

export interface SidePerson { key: string; name: string; x: number; z: number; face: number; h: Human; spd?: number }
export interface SideCtx {
  scene: Scene;
  player: Player;
  /** you, or your pickup if you are driving it */
  where(): [number, number];
  driving(): boolean;
  /** a box or job screen is up: the world job waits */
  busy(): boolean;
  people: SidePerson[];
  toast(title: string, sub: string): void;
  say(who: string, text: string): void;
}
export interface SideUse { x: number; z: number; r: number; first?: boolean; label(): string; act(): void; ok(): boolean }
type Finish = (score: number | null, line: string) => void;

interface Job {
  title: string; score: number;
  step(dt: number): void;
  /** the readout: a line or two, and an optional bar */
  hud(): { text: string; bar?: { frac: number; color: string; zone?: [number, number]; label?: string } };
  target(): { x: number; z: number; text: string } | null;
  uses: SideUse[];
  /** the job wants E held down (fishing, wiping panels) */
  holdE?: boolean; down?(): void; up?(): void;
  stop(): void;
}

/** how each one plays: shown when you start it */
export const SIDE_HOW: Record<string, string> = {
  hours: "Open the computer in the data van or your trailer, pick Pumping hours and recalculate until you hold the belt.",
  pond: "Jump up on the pond berm and face the water. Hold E (or the mouse) to wind up, let go to cast. When the bobber goes under, press again to set the hook, then hold to pull and let go to ease, keeping the line in the green. Six casts.",
  store: "Grab the bag at the counter, then get fourteen burritos to fourteen people on location before they go cold. Your pickup helps. Walk up to each one and press E.",
  solar: "Walk the panel rows and hold E at a panel to wipe it. The wind keeps dusting them back over. Get the farm past eight watts and the investors will call.",
  jacks: "The offset well is throwing its rod string. Watch for the red ring on the ground and be standing in it when the rod comes down. On foot or in the pickup. Three rods on the ground and the goats file a complaint.",
  arc: "Photograph every capacitor bank and feeder cable on Watts-Up's pad: walk up and press E. Sterling walks the pad. Do not let him catch you: stay out of the red patch in front of him.",
  mine: "Pick the rocks, lunchboxes and work gloves out of the sand piles: walk up and press E. Then press E again to throw it the way you are facing. It only counts if it lands anywhere that is not on a sand pile, so carry it off the edge first. One at a time.",
  drone: "Fly the drone to the gold beam on Mount Pettibone, climb above the rim and keep the camera on what is swimming until the footage is full. Mouse aims, WASD flies, SPACE up, SHIFT down. E sends it home.",
};

export class SideJobs {
  active: string | null = null;
  private job: Job | null = null;
  private finishCb: Finish | null = null;
  private el: HTMLDivElement | null = null;
  private eDown = false;
  private ctx: SideCtx;
  private mats = new Map<string, StandardMaterial>();
  /** the E prompts: a fixed set of slots the game checks every frame; each one points at the running job's uses */
  readonly uses: SideUse[] = [];

  constructor(ctx: SideCtx) {
    this.ctx = ctx;
    for (let i = 0; i < 40; i++) {
      const u = () => this.job?.uses[i];
      this.uses.push({ first: true, get x() { return u()?.x ?? 9999; }, get z() { return u()?.z ?? 9999; }, get r() { return u()?.r ?? 0; }, label: () => u()?.label() ?? "", act: () => u()?.act(), ok: () => !!u() && u()!.ok() });
    }
    addEventListener("keydown", (e) => {
      if (!this.job || e.repeat) return;
      if (e.code === "KeyX" && !this.ctx.busy()) { this.quit(); return; }
      if (e.code === "KeyE" && this.holdsE) { this.eDown = true; this.job.down?.(); }
    });
    addEventListener("keyup", (e) => { if (e.code === "KeyE" && this.eDown) { this.eDown = false; this.job?.up?.(); } });
    addEventListener("mousedown", (e) => { if (e.button === 0 && this.holdsE && document.pointerLockElement) { this.eDown = true; this.job!.down?.(); } });
    addEventListener("mouseup", (e) => { if (e.button === 0 && this.eDown) { this.eDown = false; this.job?.up?.(); } });
  }
  /** E belongs to the job right now (on foot, nothing open) */
  get holdsE() { return !!this.job?.holdE && !this.ctx.driving() && !this.ctx.busy(); }
  /** a touch screen's USE button: a short press and release */
  tap() { if (!this.holdsE) return; this.job!.down?.(); setTimeout(() => this.job?.up?.(), 420); }
  get title() { return this.job?.title ?? ""; }
  target() { return this.job?.target() ?? null; }

  start(id: string, finish: Finish) {
    if (this.job) this.end(null, "");
    const make = { pond: fishing, store: burritoRun, solar: dustBowl, jacks: rodLaunch, arc: cordAudit, mine: sortSand }[id];
    if (!make) return false;
    this.finishCb = finish; this.active = id;
    this.job = make(this.ctx, makeKit(this.ctx.scene, this.mats), (score, line) => this.end(score, line));
    this.el = document.createElement("div"); this.el.id = "worldjob"; document.body.appendChild(this.el);
    this.el.addEventListener("pointerdown", (e) => e.stopPropagation()); this.el.addEventListener("mousedown", (e) => e.stopPropagation());
    this.el.addEventListener("click", (e) => { if ((e.target as HTMLElement).dataset.a === "quit") this.quit(); });
    this.paint();
    return true;
  }
  quit() { if (this.job) this.end(null, "You walked away from it. It will be there later."); }
  private end(score: number | null, line: string) {
    const job = this.job, cb = this.finishCb; if (!job) return;
    this.job = null; this.active = null; this.finishCb = null; this.eDown = false;
    job.stop(); this.el?.remove(); this.el = null;
    if (cb && line) cb(score, line);
  }
  update(dt: number) {
    if (!this.job || this.ctx.busy()) return;
    this.job.step(dt);
    if (this.job) this.paint();
  }
  private paint() {
    if (!this.job || !this.el) return;
    const h = this.job.hud(), bar = h.bar;
    this.el.innerHTML = `<b>${this.job.title.toUpperCase()}</b><div class="l">${h.text}</div>`
      + (bar ? `<div class="bar">${bar.zone ? `<s style="left:${bar.zone[0] * 100}%;width:${(bar.zone[1] - bar.zone[0]) * 100}%"></s>` : ""}<i style="width:${Math.round(Math.max(0, Math.min(1, bar.frac)) * 100)}%;background:${bar.color}"></i>${bar.label ? `<em>${bar.label}</em>` : ""}</div>` : "")
      + `<button data-a="quit">QUIT (X)</button>`;
  }

}
/** the little builder each job uses: meshes it makes are removed when the job ends */
function makeKit(sc: Scene, mats: Map<string, StandardMaterial>) {
    const made: (Mesh | TransformNode)[] = [];
    const mat = (hex: string, glow = 0, alpha = 1) => {
      const key = hex + glow + alpha; let m = mats.get(key);
      if (!m) { m = new StandardMaterial("sj" + key, sc); m.diffuseColor = Color3.FromHexString(hex); m.specularColor = new Color3(0.08, 0.08, 0.08); if (glow) m.emissiveColor = Color3.FromHexString(hex).scale(glow); if (alpha < 1) { m.alpha = alpha; m.backFaceCulling = false; m.disableDepthWrite = true; } mats.set(key, m); }
      return m;
    };
    const keep = <T extends Mesh | TransformNode>(m: T) => { made.push(m); if (m instanceof Mesh) m.isPickable = false; return m; };
    return {
      mat,
      box: (hex: string, w: number, h: number, d: number, glow = 0) => { const m = keep(MeshBuilder.CreateBox("sjb", { width: w, height: h, depth: d }, sc)); m.material = mat(hex, glow); return m; },
      ball: (hex: string, dia: number, glow = 0) => { const m = keep(MeshBuilder.CreateSphere("sjs", { diameter: dia, segments: 8 }, sc)); m.material = mat(hex, glow); return m; },
      /** a stick from a to b (rods, fishing line, cords) */
      stick: (hex: string, dia: number, glow = 0) => {
        const m = keep(MeshBuilder.CreateCylinder("sjc", { diameter: dia, height: 1, tessellation: 6 }, sc)); m.rotation.x = Math.PI / 2; m.bakeCurrentTransformIntoVertices(); m.material = mat(hex, glow);
        return Object.assign(m, { span(a: Vector3, b: Vector3) { const d = b.subtract(a), len = d.length(); m.position.copyFrom(a.add(d.scale(0.5))); m.scaling.set(1, 1, Math.max(0.01, len)); if (len > 1e-4) m.lookAt(b); } });
      },
      ring: (hex: string, dia: number, glow = 0.8, alpha = 0.85) => { const m = keep(MeshBuilder.CreateTorus("sjr", { diameter: dia, thickness: 0.22, tessellation: 32 }, sc)); m.material = mat(hex, glow, alpha); return m; },
      marker: (hex = "#ffd21a") => { const m = keep(MeshBuilder.CreatePolyhedron("sjm", { type: 1, size: 0.45 }, sc)); m.material = mat(hex, 0.9); return m; },
      node: () => keep(new TransformNode("sjn", sc)),
      wedge: (hex: string, radius: number, arc: number) => { const m = keep(MeshBuilder.CreateDisc("sjw", { radius, arc, tessellation: 24, sideOrientation: Mesh.DOUBLESIDE }, sc)); m.material = mat(hex, 0.6, 0.35); return m; },
      clear: () => { for (const m of made) m.dispose(); made.length = 0; },
    };
  }

type Kit = ReturnType<typeof makeKit>;

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const secs = (t: number) => `${Math.max(0, Math.ceil(t))}s`;
const near = (ctx: SideCtx, x: number, z: number) => { const [px, pz] = ctx.where(); return Math.hypot(px - x, pz - z); };

// ================================================================ the frac pond: fishing, after the drilling game's
function fishing(ctx: SideCtx, k: Kit, finish: Finish): Job {
  type St = "idle" | "charge" | "fly" | "wait" | "bite" | "reel";
  let st: St = "idle", t = 0, power = 0, pdir = 1, casts = 6, tension = 0.5, progress = 0, held = false, line = "Face the water. Hold E to wind up, let go to cast.", reach = 0;
  const caught: string[] = [];
  const x0 = POND.x - POND.w / 2, x1 = POND.x + POND.w / 2, z0 = POND.z - POND.d / 2, z1 = POND.z + POND.d / 2;
  const toWater = (x: number, z: number) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
  const inWater = (x: number, z: number) => x > x0 + 0.8 && x < x1 - 0.8 && z > z0 + 0.8 && z < z1 - 0.8;
  const fline = k.stick("#f4f7fa", 0.018, 0.9), bob = k.node();
  // the rod, built and held like the drilling game's: a tapered pole with a reel and a grip, in his hand, with the arm raised
  const makeRod = () => {
    const m = MeshBuilder.CreateCylinder("heldrod", { diameterTop: 0.012, diameterBottom: 0.035, height: 2.3, tessellation: 6 }, ctx.scene), cm = k.mat("#c9a15a"), dm = k.mat("#2b2f36");
    m.material = cm; m.isPickable = false;
    const reel = MeshBuilder.CreateCylinder("reel", { diameter: 0.1, height: 0.07, tessellation: 10 }, ctx.scene); reel.material = dm; reel.parent = m; reel.position.set(0.05, -0.6, 0); reel.rotation.z = Math.PI / 2; reel.isPickable = false;
    const grip = MeshBuilder.CreateCylinder("grip", { diameter: 0.05, height: 0.45, tessellation: 8 }, ctx.scene); grip.material = dm; grip.parent = m; grip.position.y = -0.95; grip.isPickable = false;
    return m;
  };
  const rodBody = makeRod(), rodCam = makeRod();
  rodBody.parent = ctx.player.body.root; rodBody.position.set(0.28, 1.65, 1.04); rodBody.rotation.set(0.9, 0, 0);
  rodCam.parent = ctx.player.cam; rodCam.position.set(0.42, -0.2, 1.5); rodCam.rotation.set(1.05, -0.12, 0);
  const rodNow = () => (ctx.player.third ? rodBody : rodCam);
  const b1 = k.ball("#e5483b", 0.34, 0.3), b2 = k.ball("#ffffff", 0.22, 0.3); b1.parent = bob; b2.parent = bob; b2.position.y = 0.16;
  const from = new Vector3(), to = new Vector3();
  const fwd = () => new Vector3(Math.sin(ctx.player.yaw), 0, Math.cos(ctx.player.yaw));
  const tip = () => { const r = rodNow(); r.computeWorldMatrix(true); return Vector3.TransformCoordinates(new Vector3(0, 1.15, 0), r.getWorldMatrix()); };
  const reelIn = (why: string, sound = true) => { st = "idle"; line = why; if (sound) FX.bad(); bob.setEnabled(false); fline.setEnabled(false); if (casts <= 0) over(); };
  const over = () => finish(job.score, caught.length ? `Hauled out ${caught.length}: ${caught.join(", ")}. Not one fish.` : "Nothing. The pond keeps what it keeps.");
  bob.setEnabled(false); fline.setEnabled(false);
  const job: Job = {
    title: "What Is In The Pond", score: 0, holdE: true, uses: [],
    target: () => (st === "idle" && toWater(ctx.player.pos.x, ctx.player.pos.z) > 9 ? { x: POND.x + 4, z: z0 - 6, text: "Get to the edge of the frac pond" } : null),
    down() {
      held = true;
      if (st === "idle") {
        if (toWater(ctx.player.pos.x, ctx.player.pos.z) > 9) { line = "Too far from the water. Walk up to the berm."; FX.bad(); return; }
        st = "charge"; power = 0; pdir = 1; line = "Let go to cast.";
      } else if (st === "fly" || st === "wait") reelIn("Too eager. It was only thinking about it.");
      else if (st === "bite") { st = "reel"; tension = 0.5; progress = 0.15; line = "Hold to pull, let go to ease. Stay in the green."; FX.good(); }
    },
    up() {
      held = false;
      if (st !== "charge") return;
      reach = 6 + power * 22;
      const d = fwd(), p = ctx.player.pos;
      to.set(p.x + d.x * reach, 0.42, p.z + d.z * reach); from.copyFrom(tip());
      if (!inWater(to.x, to.z)) { st = "idle"; line = "That landed on the berm. Face the water and try again."; FX.bad(); return; }
      casts--; st = "fly"; t = 0; bob.setEnabled(true); fline.setEnabled(true); FX.click(); line = "Wait for it...";
    },
    step(dt) {
      t += dt;
      // the rod, held out in front of you
      const out = st !== "idle" || toWater(ctx.player.pos.x, ctx.player.pos.z) < 9; rodBody.setEnabled(out && ctx.player.third && !ctx.driving()); rodCam.setEnabled(out && !ctx.player.third && !ctx.driving());
      if (out && !ctx.driving()) { ctx.player.body.root.rotation.y = ctx.player.yaw; ctx.player.body.useHand("rod", 0.4); }
      if (st === "charge") { power += pdir * dt * 0.9; if (power >= 1) { power = 1; pdir = -1; } if (power <= 0) { power = 0; pdir = 1; } }
      else if (st === "fly") {
        const f = Math.min(1, t / 0.7); bob.position.set(from.x + (to.x - from.x) * f, from.y + (to.y - from.y) * f + Math.sin(f * Math.PI) * 4, from.z + (to.z - from.z) * f);
        if (f >= 1) { st = "wait"; t = 0; tension = 1.4 + Math.random() * 3; }
      } else if (st === "wait") { bob.position.set(to.x, 0.42 + Math.sin(t * 3) * 0.04, to.z); if (t > tension) { st = "bite"; t = 0; line = "NOW!"; FX.click(); } }
      else if (st === "bite") { bob.position.set(to.x, 0.2 + Math.sin(t * 30) * 0.08, to.z); if (t > 0.9) reelIn("Gone. It had a head start."); }
      else if (st === "reel") {
        const drift = Math.sin(t * 2.7) * 0.22 + Math.sin(t * 1.3) * 0.14;
        tension += ((held ? 0.62 : -0.55) + drift) * dt;
        progress += (tension > 0.35 && tension < 0.75 ? 0.3 : -0.15) * dt;
        const p = ctx.player.pos; bob.position.set(to.x + (p.x - to.x) * progress * 0.7 + Math.sin(t * 9) * 0.25, 0.3, to.z + (p.z - to.z) * progress * 0.7);
        if (tension >= 1) reelIn("The line snapped. Somewhere, a fish laughs.");
        else if (tension <= 0 || progress <= 0) reelIn("It slipped off.");
        else if (progress >= 1) {
          const what = CATCHES[(Math.random() * CATCHES.length) | 0], pts = Math.round(300 + reach * 20);
          caught.push(what); job.score += pts; FX.perfect(); ctx.toast("YOU CAUGHT " + what.toUpperCase(), `${fmt(pts)} points. The longer the cast, the stranger the catch.`);
          reelIn(`You caught ${what}. Cast again.`, false);
        }
      }
      if (st !== "idle" && st !== "charge") fline.span(tip(), bob.position);
      if (st !== "idle" && st !== "charge" && Math.hypot(ctx.player.pos.x - bob.position.x, ctx.player.pos.z - bob.position.z) > 34) reelIn("You walked off with the line out. It snapped.");
    },
    hud() {
      const head = `Casts left ${casts}  ·  Junk ${caught.length}  ·  ${fmt(job.score)} pts<br>${line}`;
      if (st === "charge") return { text: head, bar: { frac: power, color: "#ffd24a", label: "CAST" } };
      if (st === "reel") return { text: head, bar: { frac: tension, color: tension > 0.35 && tension < 0.75 ? "#3ddc84" : "#ff5a3d", zone: [0.35, 0.75], label: `LINE  ·  REELED ${Math.round(progress * 100)}%` } };
      return { text: head };
    },
    stop: () => { rodBody.dispose(); rodCam.dispose(); k.clear(); },
  };
  return job;
}

// ================================================================ the gas station: fourteen burritos, fourteen people
function burritoRun(ctx: SideCtx, k: Kit, finish: Finish): Job {
  const OFF = new Set(["cashier", "sandy", "sterling", "pettibone"]);
  const crew = ctx.people.filter((p) => !OFF.has(p.key) && Math.hypot(p.x, p.z) < 140).sort(() => Math.random() - 0.5);
  const orders = Array.from({ length: 14 }, (_, i) => ({ p: crew[i % crew.length], kind: BURRITOS[(Math.random() * BURRITOS.length) | 0][0], done: false, mark: k.marker() }));
  let t = 300, bag = false, given = 0;
  const counter = { x: DESKS.counter.x, z: DESKS.counter.z };
  const bagMesh = k.box("#b07a3a", 0.6, 0.5, 0.4); bagMesh.setEnabled(false);
  orders.forEach((o) => o.mark.setEnabled(false));
  const left = () => orders.filter((o) => !o.done);
  const job: Job = {
    title: "Fourteen Burritos", score: 0,
    uses: [
      { x: counter.x, z: counter.z, r: 4, label: () => "Grab the bag of burritos", act: () => { bag = true; bagMesh.setEnabled(true); orders.forEach((o) => o.mark.setEnabled(true)); FX.good(); ctx.say("Cashier", "Fourteen burritos. Every one of them is steak. Do not check."); }, ok: () => !bag },
      ...orders.map((o) => ({ get x() { return o.p.x; }, get z() { return o.p.z; }, r: 3.2, first: true, label: () => `Hand ${o.p.name} the ${o.kind} burrito`, act: () => {
        o.done = true; o.mark.setEnabled(false); given++; job.score += 100; FX.good();
        if (given >= orders.length) { job.score += Math.round(t) * 5; finish(job.score, `All fourteen delivered with ${Math.round(t)} seconds to spare. The receipt says steak.`); }
      }, ok: () => bag && !o.done && !orders.some((q) => !q.done && q !== o && q.p === o.p && orders.indexOf(q) < orders.indexOf(o)) })),
    ],
    target() {
      if (!bag) return { ...counter, text: "Grab the bag at the gas station counter" };
      const [px, pz] = ctx.where(); let best = left()[0];
      for (const o of left()) if (Math.hypot(o.p.x - px, o.p.z - pz) < Math.hypot(best.p.x - px, best.p.z - pz)) best = o;
      return best ? { x: best.p.x, z: best.p.z, text: `${best.p.name} wants the ${best.kind} burrito` } : null;
    },
    step(dt) {
      if (bag) { t -= dt; if (t <= 0) { finish(job.score, `The burritos went cold. ${given} people got one. The other ${14 - given} are talking about it.`); return; } }
      const p = ctx.player.pos, y = ctx.player.yaw; bagMesh.position.set(p.x + Math.sin(y) * 0.48, p.y + 1.02, p.z + Math.cos(y) * 0.48); bagMesh.rotation.y = y;   // carried out in front, not through your middle
      let i = 0; for (const o of orders) if (!o.done) { o.mark.position.set(o.p.x, 2.7 + Math.sin(performance.now() / 300 + i++) * 0.12, o.p.z); o.mark.rotation.y += dt * 2; }
    },
    hud() {
      const next = left().slice(0, 3).map((o) => `${o.p.name}: ${o.kind}`).join("  ·  ");
      return { text: bag ? `Delivered ${given} of 14  ·  ${secs(t)} before they go cold<br>${next}` : "Fourteen orders are waiting at the counter. Go grab the bag." , bar: bag ? { frac: t / 300, color: t > 90 ? "#ffd24a" : "#ff5a3d", label: "HOT" } : undefined };
    },
    stop: () => k.clear(),
  };
  return job;
}

// ================================================================ the solar farm: wipe the panels while it keeps blowing
function dustBowl(ctx: SideCtx, k: Kit, finish: Finish): Job {
  let t = 90, gust = 5, held = false, calls = 0, rang = false, banked = 0, sound = 0, wiping = -1;
  const watts = () => SOLAR.reduce((a, p) => a + (1 - p.dust), 0) * 0.22;
  const nearest = () => { const p = ctx.player.pos; let best = -1, bd = 1e9; SOLAR.forEach((s, i) => { const dx = Math.abs(p.x - s.x), dz = Math.abs(p.z - s.z); if (dx < 3.4 && dz < 3.8 && dx + dz < bd) { bd = dx + dz; best = i; } }); return best; };
  const job: Job = {
    title: "Dust Bowl", score: 0, holdE: true, uses: [],
    target() { if (wiping >= 0) return null; const [px, pz] = ctx.where(); let best = SOLAR[0], bd = 1e9; for (const s of SOLAR) if (s.dust > 0.4) { const d = Math.hypot(s.x - px, s.z - pz); if (d < bd) { bd = d; best = s; } } return { x: best.x, z: best.z - 2.4, text: "Hold E at a dusty panel to wipe it" }; },
    down() { held = true; }, up() { held = false; },
    step(dt) {
      t -= dt; gust -= dt;
      for (const p of SOLAR) p.set(p.dust + 0.006 * dt);
      if (gust <= 0) { gust = 6 + Math.random() * 4; const rows = [...new Set(SOLAR.map((s) => s.z))], r1 = rows[(Math.random() * rows.length) | 0], r2 = rows[(Math.random() * rows.length) | 0]; for (const p of SOLAR) if (p.z === r1 || p.z === r2) p.set(p.dust + 0.45); FX.click(); ctx.toast("GUST", "Two rows just got West Texas on them again."); }
      wiping = held && !ctx.driving() ? nearest() : -1;
      if (wiping >= 0) { const p = SOLAR[wiping]; p.set(p.dust - 0.9 * dt); sound -= dt; if (sound <= 0 && p.dust > 0) { sound = 0.3; FX.work(); } }
      const w = watts(); banked += w * dt * 10; job.score = Math.round(banked + calls * 500);
      if (w > 8 && !rang) { rang = true; calls++; FX.perfect(); ctx.toast("THE INVESTORS ARE CALLING", `${w.toFixed(1)} watts. They want to talk about scaling.`); } else if (w < 7) rang = false;
      if (t <= 0) finish(job.score, `Peak output ${w.toFixed(1)} watts. The investors called ${calls} time${calls === 1 ? "" : "s"}. The diesel backup is doing great.`);
    },
    hud() {
      const w = watts();
      return { text: `${w.toFixed(1)} WATTS  ·  ${secs(t)}  ·  investor calls ${calls}<br>${wiping >= 0 ? "Wiping..." : "Hold E at a dusty panel. Get past eight watts."}`, bar: { frac: w / 12, color: w > 8 ? "#3ddc84" : "#ffd24a", zone: [8 / 12, 1], label: "OUTPUT" } };
    },
    stop: () => k.clear(),
  };
  return job;
}

// ================================================================ the offset well: be where the rod comes down
function rodLaunch(ctx: SideCtx, k: Kit, finish: Finish): Job {
  let t = 75, next = 2, capped = 0, bonks = 0, last = { x: HIT_WELL.x - 12, z: HIT_WELL.z + 6 };
  const flying: { rod: ReturnType<Kit["stick"]>; ring: Mesh; fx: number; fz: number; tx: number; tz: number; t: number; T: number }[] = [];
  const down: Mesh[] = [];
  const spout = k.ball("#3a2c1e", 1.4); spout.position.set(HIT_WELL.x, 3.6, HIT_WELL.z); spout.scaling.set(1, 2.2, 1);
  const launch = () => {
    let tx = 0, tz = 0;
    for (let i = 0; i < 20; i++) { const a = Math.random() * Math.PI * 2, r = 6 + Math.random() * 10; tx = last.x + Math.cos(a) * r; tz = last.z + Math.sin(a) * r; const d = Math.hypot(tx - HIT_WELL.x, tz - HIT_WELL.z); if (d > 7 && d < 36) break; }
    last = { x: tx, z: tz };
    const ring = k.ring("#ff3b2e", 6); ring.position.set(tx, 0.12, tz);
    flying.push({ rod: k.stick("#c8d0da", 0.22), ring, fx: HIT_WELL.x, fz: HIT_WELL.z, tx, tz, t: 0, T: 3.2 });
    FX.alarm();
  };
  const job: Job = {
    title: "Rod Launch", score: 0, uses: [],
    target() { const f = flying[0]; return f ? { x: f.tx, z: f.tz, text: "Be in the red ring when the rod comes down" } : { x: last.x, z: last.z, text: "Stand by the offset well. Something is coming up." }; },
    step(dt) {
      t -= dt; next -= dt;
      if (next <= 0 && t > 3) { next = Math.max(2.2, 4 - (75 - t) * 0.025); launch(); }
      for (let i = flying.length - 1; i >= 0; i--) {
        const f = flying[i]; f.t += dt; const u = Math.min(1, f.t / f.T);
        const x = f.fx + (f.tx - f.fx) * u, z = f.fz + (f.tz - f.fz) * u, y = 4 + Math.sin(u * Math.PI) * 26 - u * 3.5, a = f.t * 5;
        const half = new Vector3(Math.cos(a) * 3, Math.sin(a) * 3, 0); f.rod.span(new Vector3(x, y, z).subtract(half), new Vector3(x, y, z).add(half));
        f.ring.scaling.setAll(1.15 - u * 0.5);
        if (u >= 1) {
          flying.splice(i, 1); f.ring.dispose();
          if (near(ctx, f.tx, f.tz) < 3.4) { capped++; job.score += 150; FX.good(); f.rod.dispose(); }
          else { bonks++; FX.bad(); f.rod.span(new Vector3(f.tx - 3, 0.12, f.tz), new Vector3(f.tx + 3, 0.12, f.tz)); down.push(f.rod); ctx.toast("ROD DOWN", bonks >= 3 ? "That's three." : `${3 - bonks} more and the goats file a complaint.`); if (bonks >= 3) { finish(job.score, `A goat has filed a complaint. You capped ${capped}.`); return; } }
        }
      }
      if (t <= 0) finish(job.score + capped * 50, `${capped} rods capped. Mrs. Pettibone gives the arc a B plus.`);
    },
    hud: () => ({ text: `Capped ${capped}  ·  On the ground ${bonks}/3  ·  ${secs(t)}<br>Stand in the red ring before the rod lands.` }),
    stop: () => k.clear(),
  };
  return job;
}

// ================================================================ Watts-Up: photograph how it works while Sterling is not looking
function cordAudit(ctx: SideCtx, k: Kit, finish: Finish): Job {
  const st = ctx.people.find((p) => p.key === "sterling");
  const home = st ? { x: st.x, z: st.z, face: st.face } : null;
  let t = 120, strikes = 0, found = 0, seen = 0, leg = 0, pause = 0;
  const spots: { x: number; z: number; gen: boolean; done: boolean; mark: Mesh }[] = [];
  const add = (x: number, z: number, gen: boolean) => {
    if (!gen) { const n = k.node(); n.position.set(x, 0, z); for (let i = 0; i < 3; i++) { const c = k.stick("#ff7a1a", 0.12, 0.15); c.span(new Vector3(x + i * 0.9 - 1.3, 0.07, z + Math.sin(i * 2 + x) * 0.6), new Vector3(x + i * 0.9 - 0.4, 0.07, z + Math.sin(i * 2 + 2 + x) * 0.6)); } }
    const mark = k.marker("#ffb21a"); mark.position.set(x, 1.6, z); spots.push({ x, z, gen, done: false, mark });
  };
  const B = ARC.bale;
  for (const x of [-6, 0, 6]) add(B.x + x, B.z - 5 + 1.6, true);                       // the capacitor banks behind the hay
  for (let i = 0; i < 6; i++) add(B.x - 10 + i * 4.5, B.z + 4.5 + (i % 2) * 1.2, false); // feeder cables running out from behind the bales
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) if ((i + (s > 0 ? 1 : 0)) % 2 === 0) add(ARC.x - 12 + i * 6.5, ARC.z + s * 17, false);   // and along the electrode bus
  const route = [{ x: ARC.x + 14, z: ARC.z - 8 }, { x: B.x + 2, z: B.z + 9 }, { x: ARC.x - 14, z: ARC.z - 15 }, { x: ARC.x - 14, z: ARC.z + 15 }, { x: ARC.x + 14, z: ARC.z + 12 }];
  const cone = k.node(), HALF = 0.42, RANGE = 15, wedge = k.wedge("#ff2a1a", RANGE, (HALF * 2) / (Math.PI * 2));
  wedge.parent = cone; wedge.rotation.x = Math.PI / 2; wedge.rotation.z = Math.PI / 2 - HALF; wedge.position.y = 0.09;
  const sees = (x: number, z: number) => {
    if (!st) return false;
    const dx = x - st.x, dz = z - st.z, d = Math.hypot(dx, dz); if (d > RANGE) return false;
    let a = Math.atan2(dx, dz) - st.h.root.rotation.y; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
    return Math.abs(a) < HALF;
  };
  const job: Job = {
    title: "Trade Secrets", score: 0,
    uses: spots.map((s) => ({ x: s.x, z: s.z, r: 2.6, label: () => (s.gen ? "Photograph the capacitor bank" : "Photograph the feeder cable"), ok: () => !s.done, act: () => {
      if (sees(ctx.player.pos.x, ctx.player.pos.z)) { strikes++; seen = 1.5; FX.bad(); ctx.say("Sterling", ["Is that a camera? Put it away.", "That hay is proprietary.", "You would not understand it. We barely do."][Math.min(2, strikes - 1)]); if (strikes >= 3) finish(job.score, `Escorted off the arc frac with ${found} pictures.`); return; }
      s.done = true; s.mark.setEnabled(false); found++; job.score += s.gen ? 200 : 100; s.gen ? FX.perfect() : FX.good();
      if (spots.every((q) => q.done)) finish(job.score + Math.round(t) * 5, `All ${found} shots. Houston stared at them for an hour and asked what a capacitor is.`);
    } })),
    target() { const [px, pz] = ctx.where(); let best: (typeof spots)[number] | null = null, bd = 1e9; for (const s of spots) if (!s.done) { const d = Math.hypot(s.x - px, s.z - pz); if (d < bd) { bd = d; best = s; } } return best ? { x: best.x, z: best.z, text: "Photograph the banks and cables. Stay out of Sterling's red patch." } : null; },
    step(dt) {
      t -= dt; seen = Math.max(0, seen - dt);
      for (const s of spots) if (!s.done) { s.mark.rotation.y += dt * 2; }
      if (st) {
        const goal = route[leg % route.length], dx = goal.x - st.x, dz = goal.z - st.z, d = Math.hypot(dx, dz);
        if (pause > 0) { pause -= dt; st.spd = 0; st.face += dt * 0.9 * (leg % 2 ? 1 : -1); }
        else if (d < 0.5) { leg++; pause = 1.5 + Math.random() * 2; }
        else { const v = Math.min(d, 1.7 * dt); st.x += (dx / d) * v; st.z += (dz / d) * v; st.face = Math.atan2(dx, dz); st.spd = 1.7; }
        st.h.root.position.set(st.x, 0, st.z); st.h.root.rotation.y = st.face;
        cone.position.set(st.x, 0, st.z); cone.rotation.y = st.face;
      }
      if (t <= 0) finish(job.score, `Time. You got ${found} pictures. Houston says it is not enough to copy.`);
    },
    hud: () => ({ text: `Photos ${found} of ${spots.length}  ·  Strikes ${strikes}/3  ·  ${secs(t)}<br>${seen > 0 ? "STERLING SAW THE CAMERA" : "Shoot where Sterling is not looking. His red patch shows where he is."}` }),
    stop() { k.clear(); if (st && home) { st.x = home.x; st.z = home.z; st.face = home.face; st.spd = 0; st.h.root.position.set(home.x, 0, home.z); } },
  };
  return job;
}

// ================================================================ the sand mine: pick the junk out of the piles and throw it clear
function sortSand(ctx: SideCtx, k: Kit, finish: Finish): Job {
  type Kind = "rock" | "lunch" | "glove";
  const KINDS: Record<Kind, { name: string; pts: number }> = { rock: { name: "rock", pts: 100 }, lunch: { name: "lunchbox", pts: 150 }, glove: { name: "work glove", pts: 120 } };
  const onPile = (x: number, z: number) => pileHeight(x, z) > 0.05;
  /** real-looking junk built from a few parts, with its origin at the bottom */
  const build = (kind: Kind) => {
    const n = k.node(), put = <T extends Mesh | TransformNode>(m: T, x: number, y: number, z: number, parent: TransformNode = n) => { m.parent = parent; m.position.set(x, y, z); return m; };
    if (kind === "rock") {
      for (const [dx, dy, dz, sz, hex] of [[0, 0.3, 0, 0.7, "#6b6f76"], [0.28, 0.2, 0.12, 0.45, "#7d828a"], [-0.22, 0.18, -0.15, 0.4, "#585c63"], [0.05, 0.5, 0.05, 0.38, "#8a8f96"]] as [number, number, number, number, string][]) { const b = k.ball(hex, sz); b.scaling.set(1.1, 0.8, 0.95); put(b, dx, dy, dz); }
    } else if (kind === "lunch") {
      put(k.box("#b3231c", 0.72, 0.42, 0.3, 0), 0, 0.23, 0); put(k.box("#e9ecef", 0.72, 0.05, 0.31, 0), 0, 0.27, 0); put(k.box("#c9ced4", 0.12, 0.1, 0.34, 0.2), 0, 0.36, 0);   // body, white stripe, steel latch
      put(k.box("#8a8f96", 0.05, 0.16, 0.05, 0), -0.18, 0.52, 0); put(k.box("#8a8f96", 0.05, 0.16, 0.05, 0), 0.18, 0.52, 0); put(k.box("#8a8f96", 0.41, 0.05, 0.05, 0), 0, 0.62, 0);   // the handle
      put(k.box("#8e1a14", 0.74, 0.05, 0.32, 0), 0, 0.44, 0);
    } else {
      put(k.box("#e8b923", 0.3, 0.07, 0.32, 0), 0, 0.08, 0);                                          // palm
      [[-0.105, 0.2, 0.05], [-0.035, 0.24, 0.0], [0.035, 0.23, 0.0], [0.105, 0.19, 0.04]].forEach(([fx, len, tilt], i) => { const f = k.box("#e8b923", 0.062, 0.06, len, 0); f.rotation.y = (i - 1.5) * 0.1 + tilt; put(f, fx, 0.08, 0.16 + len / 2); });   // four fingers, a little curled and spread
      const th = k.box("#d9a817", 0.07, 0.06, 0.16, 0); th.rotation.y = 0.9; put(th, 0.2, 0.09, 0.05);   // the thumb
      put(k.box("#4a6a8a", 0.34, 0.1, 0.12, 0), 0, 0.08, -0.2);                                         // cuff
    }
    return n;
  };
  type Item = { kind: Kind; n: TransformNode; x: number; z: number; mark: Mesh; held: boolean; gone: boolean; fly: { vx: number; vy: number; vz: number; t: number } | null };
  const junk: Item[] = Array.from({ length: 12 }, (_, i) => {
    const [px, pz, d] = PILES[i % PILES.length], a = Math.random() * Math.PI * 2, r = (0.2 + Math.random() * 0.6) * d / 2, x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
    const kind: Kind = (["rock", "lunch", "glove"] as Kind[])[i % 3], n = build(kind); n.position.set(x, pileHeight(x, z), z); n.rotation.y = Math.random() * 6.28;
    const mark = k.marker("#ffb21a"); mark.position.set(x, pileHeight(x, z) + 2.2, z);
    return { kind, n, x, z, mark, held: false, gone: false, fly: null };
  });
  let t = 150, carry: Item | null = null, cleared = 0, line = "";
  const fwd = () => new Vector3(Math.sin(ctx.player.yaw), 0, Math.cos(ctx.player.yaw));
  const throwIt = () => {
    const it = carry; if (!it) return; carry = null; it.held = false;
    const d = fwd(), p = ctx.player.pos;
    it.x = p.x + d.x * 0.8; it.z = p.z + d.z * 0.8; it.n.position.set(it.x, p.y + 1.4, it.z);
    it.fly = { vx: d.x * 15, vy: 6.5, vz: d.z * 15, t: 0 }; FX.click();
  };
  const job: Job = {
    title: "Sort The Sand", score: 0,
    uses: [
      ...junk.map((j) => ({ x: j.n.position.x, z: j.n.position.z, r: 2.4, label: () => `Pick up the ${KINDS[j.kind].name}`, ok: () => !j.gone && !j.held && !j.fly && !carry && Math.hypot(ctx.player.pos.x - j.x, ctx.player.pos.z - j.z) < 2.4, act: () => { carry = j; j.held = true; j.mark.setEnabled(false); FX.click(); line = `Got the ${KINDS[j.kind].name}. Throw it off the piles (E).`; } })),
      { get x() { return ctx.player.pos.x; }, get z() { return ctx.player.pos.z; }, r: 5, label: () => `Throw the ${carry ? KINDS[carry.kind].name : ""} (E). Not onto a pile`, ok: () => !!carry, act: throwIt },
    ],
    target() {
      if (carry) { const p = ctx.player.pos; let best = PILES[0], bd = 1e9; for (const q of PILES) { const dd = Math.hypot(q[0] - p.x, q[1] - p.z) - q[2] / 2; if (dd < bd) { bd = dd; best = q; } } return bd < 0 ? { x: p.x - (best[0] - p.x) * 0.5, z: p.z - (best[1] - p.z) * 0.5, text: `Throw the ${KINDS[carry.kind].name} anywhere that is not a sand pile` } : { x: p.x, z: p.z, text: `Throw the ${KINDS[carry.kind].name}: face open ground and press E` }; }
      const [px, pz] = ctx.where(); let best: Item | null = null, bd = 1e9; for (const j of junk) if (!j.gone) { const d = Math.hypot(j.x - px, j.z - pz); if (d < bd) { bd = d; best = j; } } return best ? { x: best.x, z: best.z, text: `There is a ${KINDS[best.kind].name} in the sand` } : null;
    },
    step(dt) {
      t -= dt;
      if (carry) { const p = ctx.player.pos, d = fwd(); carry.n.position.set(p.x + d.x * 0.75 + d.z * 0.35, p.y + 0.95, p.z + d.z * 0.75 - d.x * 0.35); carry.n.rotation.y = ctx.player.yaw; }
      for (const j of junk) {
        if (!j.gone && !j.held && !j.fly) j.mark.rotation.y += dt * 2;
        const f = j.fly; if (!f) continue;
        f.t += dt; f.vy -= 20 * dt;
        const pos = j.n.position; pos.x += f.vx * dt; pos.y += f.vy * dt; pos.z += f.vz * dt; j.n.rotation.x += dt * 9; j.n.rotation.z += dt * 5;
        const g = pileHeight(pos.x, pos.z);
        if (pos.y <= g && f.t > 0.1) {
          j.fly = null; j.x = pos.x; j.z = pos.z; pos.y = g; j.n.rotation.x = 0; j.n.rotation.z = 0;
          if (onPile(j.x, j.z)) { line = "That landed on a pile. Pick it up and throw it farther."; FX.bad(); ctx.toast("STILL ON THE PILE", "Carry it off the pile before you throw."); j.mark.setEnabled(true); j.mark.position.set(j.x, g + 2.2, j.z); const u = job.uses[junk.indexOf(j)]; u.x = j.x; u.z = j.z; }
          else { j.gone = true; cleared++; job.score += KINDS[j.kind].pts; FX.good(); line = `Clear of the pile. ${cleared} of ${junk.length}.`;
            if (cleared >= junk.length) { finish(job.score + 500 + Math.round(t) * 4, "All twelve thrown clear of the piles. Sandy looks around and calls the sand \"damp\"."); return; } }
        }
      }
      if (t <= 0) finish(job.score, `${cleared} pieces of junk thrown clear. The trucks left with the rest. Sandy calls it damp.`);
    },
    hud: () => ({ text: `Thrown clear ${cleared} of ${junk.length}  ·  ${secs(t)}<br>${line || "Pick the junk out of the piles (E), then throw it (E) anywhere that is not a sand pile."}` }),
    stop: () => k.clear(),
  };
  return job;
}
