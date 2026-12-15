import { openSlots, resumeRestart } from "@rcmh2/ui/slots";
import { loadStep, paint } from "@rcmh2/ui/loadbar";
/** It'll Frac: walk the location. The frac runs behind you, and HoleTruth in the data van is where you run it. */
import { Color3, Color4, DirectionalLight, Engine, HemisphericLight, Matrix, Scene, ShadowGenerator, Vector3 } from "@babylonjs/core";
import { Player } from "@rcmh2/engine/player";
import { Human } from "@rcmh2/engine/npcs";
import { Kit } from "@rcmh2/engine/models";
import { CharKit } from "@rcmh2/engine/chars";
import { Sfx } from "@rcmh2/engine/audio";
import { buildPad, item, ITEMS } from "./world/pad.ts";
import { TouchControls, detectTouch } from "@rcmh2/ui/touch";
import { KeyCard } from "@rcmh2/ui/keycard";
import { neonLetters } from "@rcmh2/ui/logo";
import { buildLand, ARC, SPOTS, POND, WORLD_EDGE, flamingoAt, pileHeight, LOST } from "./world/land.ts";
import { buildRooms, DESKS } from "./world/rooms.ts";
import { buildSky } from "./world/sky.ts";
import { Tornado } from "./world/tornado.ts";
import { buildVehicles } from "./world/vehicles.ts";
import { items, radio, toast, district, status, type PhoneChoice } from "./hud.ts";
import { Hole, fmt, type StageRows, type FinaleResult } from "./hole.ts";
import { makeOrder, SIDES, WELL_COLORS, type Order } from "./sim/order.ts";
import { TitleScene } from "./menu/title.ts";
import { playStory } from "./menu/story.ts";
import { playWireline } from "./roles/wireline/view.ts";
import { playManifold } from "./roles/manifold/view.ts";
import { SIDE_MISSIONS, sideName, type SideMission } from "./sidemissions.ts";
import { SideJobs, SIDE_HOW } from "./world/sidejobs.ts";
import { DroneJob } from "./roles/side/drone.ts";
import { playPumps } from "./roles/pumps/view.ts";
import { SandJob } from "./roles/sand/world.ts";
import { bests, goalsHTML, mission, recordBest, unlock, unlocked, visit, visited, type MissionId } from "./missions.ts";
import { showMissionCard, showSideCard, showFinaleCard } from "./menu/missioncard.ts";
import { finaleScore, NEED_COOL, NEED_PLUG } from "./sim/volcano.ts";
import type { VolcanoRun } from "./sim/volcano.ts";
import { renderPause } from "./menu/pause.ts";
import { askBox } from "./menu/askbox.ts";
import { playClassic } from "./menu/classic.ts";
import { openVanWall, type VanData } from "./world/vanscreens.ts";
import { claim, standings, drawBelt, BELT_HOURS, RECORD_HOURS, HOUR_METHODS } from "./hours.ts";
import { dress, wear, wearingIt, unlockedBy, owns, GEAR } from "./gear.ts";
import { buildGolf } from "@rcmh2/engine/golf";
import { showControls } from "@rcmh2/ui/controls";
import { sheetHtml } from "@rcmh2/ui/report";
import { recordFrac, readyPair } from "@rcmh2/ui/campaign";
import { openBoards, postCombined } from "@rcmh2/ui/boards";
import { profile } from "@rcmh2/ui/gear";
import { shiftReview } from "./review.ts";
import { setMuted } from "./roles/sound.ts";
import { buildBeacon } from "./world/beacon.ts";
import { buildCritters } from "./world/critters.ts";
import { buildVolcano, HUMP } from "./world/volcano.ts";
import { openHighScores, openFeedback, loadSlot, saveSlot, postScore, showBoard } from "./menu/menus.ts";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const isTouch = detectTouch();
document.body.classList.toggle("touch", isTouch);

const canvas = $<HTMLCanvasElement>("view");
const engine = new Engine(canvas, true, { stencil: false, antialias: !isTouch }, true);

/** Inside the hub's background preloader this page loads like normal, then sits still (no drawing) until the hub reveals it. */
const ASSETS = import.meta.env.BASE_URL + "frac/";   // this game's files (models and the rest) live under /frac/
neonLetters($("l1"), "IT'LL FRAC");   // the title, in the Drilling title lettering
// a page left open across a new deploy asks for files that are gone: reload once for the current ones
addEventListener("vite:preloadError", () => { if (!sessionStorage.getItem("rcmh2.reloaded")) { sessionStorage.setItem("rcmh2.reloaded", "1"); location.reload(); } });
engine.setHardwareScalingLevel(isTouch ? Math.max(1.2, window.devicePixelRatio / 1.3) : Math.max(1, window.devicePixelRatio > 1.5 ? 1.25 : 1));
const scene = new Scene(engine);
scene.clearColor = new Color4(0.55, 0.73, 0.9, 1);
scene.fogMode = Scene.FOGMODE_EXP2; scene.fogDensity = 0.0022; scene.fogColor = new Color3(0.72, 0.77, 0.82);
const hemi = new HemisphericLight("hemi", new Vector3(0.2, 1, 0.1), scene);
hemi.intensity = 0.85; hemi.groundColor = new Color3(0.42, 0.34, 0.26); hemi.specular = Color3.Black();
const sun = new DirectionalLight("sun", new Vector3(-0.5, -1, 0.35), scene);
sun.intensity = 1.05; sun.shadowMinZ = 1; sun.shadowMaxZ = 400;

// the people models download together, not one after the other
loadStep(45);   // the code is here; now the models
const [kit, charKit] = await Promise.all([Kit.load(scene, ASSETS + "models/", ["human_parts"], (done, of) => loadStep(45 + (done / of) * 30)), CharKit.load(scene, "worker.glb", ASSETS + "models/chars/")]);
loadStep(80); await paint();   // building the location is one long step, so show where we are first
Human.kit = kit;
Human.char = charKit;
const pad = buildPad(scene);
const land = buildLand(scene);
const rooms = buildRooms(scene);
const sky = buildSky(scene);
const colliders = [...pad.b.colliders, ...land.b.colliders, ...rooms.b.colliders];
const player = new Player(scene, canvas, colliders, { shirt: "#e6dfc8", pants: "#2f5f95", overalls: "#2f5f95", hat: "#f4f4f4", skin: "#e0b48f", detail: true, hair: "#3b2616", band: false, height: 1.0 });   // Floyd: cream work shirt, denim bib overalls
player.touch = isTouch; if (isTouch) player.lockFailed = true;
// a card or a screen is up: the mouse stays yours, even if a capture asked for just before it lands late
player.canLock = () => !document.body.classList.contains("modal");
// the wireline achievement moved down to stage 40: anyone who has already been that far has it
if ((bests().wireline?.stage ?? 0) >= 40) unlock("engineered");
player.slick = { x0: -9999, x1: -9998, z0: 0, z1: 0, dx: -1, dz: 0, end: 0 };      // no greasy V-door out here
player.bound = WORLD_EDGE;
player.teleport(52.5, 0.3, -99, 0.45);

// ---------------- people ----------------
interface Person { key: string; name: string; x: number; z: number; face: number; h: Human; lines: string[]; spd?: number }
const person = (key: string, name: string, x: number, z: number, face: number, shirt: string, hat: string | null, lines: string[], skin = "#c68b63"): Person => {
  const granny = key === "pettibone";   // stockings and silver hair under her own parts
  const h = new Human(scene, { shirt, pants: granny ? "#cdb29a" : "#2c3e50", hat, skin: granny ? "#edc7a8" : skin, ...(granny ? { hair: "#e8e8ee", band: false as const } : {}) });
  if (granny) { h.setGear(["granny"]); h.root.scaling.x = 0.9; }
  h.root.position.set(x, 0, z); h.root.rotation.y = face;
  return { key, name, x, z, face, h, lines };
};
const E = Math.PI / 2, W = -Math.PI / 2, S = Math.PI;
const people: Person[] = [
  person("bernice", "Bernice", 59.3, -84, W, "#7a3b8a", "#e9ecef", ["In the box. Not near the box.", "Forgot your glove? That is another signature."]),
  person("skeeter", "Buck", 20.6, 8.2, W, "#b3231c", "#e9ecef", ["I have not blinked since stage 4.", "If it is quiet, something is wrong. If it is loud, something is wrong."]),
  person("preston", "Preston", 20.6, 17.6, W, "#2b4a66", null, ["My model shows two perfect wings.", "The rock disagrees. The rock has not read the model.", "It is mathematically optimal. Nobody knows for what."], "#e0b48f"),
  person("red", "Red", 15.8, 7, W, "#c4561a", "#dc2626", ["Everybody calls me Red. I have taken their word for it.", "Twenty-two years on valves. Never a complaint about the colors.", "Blue, purple. I figured that was more of an opinion."], "#d9a77f"),
  person("gears", "Gears", -24.4, 36.2, E, "#3a3a3a", "#e8b923", ["It isn't leaking. It's packing. Leaking is when it gets on me.", "Pump 7 has been down so long it gets mail."], "#8a5a3a"),
  person("smoothie", "Smoothie", -2.5, 60.4, S, "#0f766e", "#e8b923", ["One blender. Two wells. No, I will not be taking a break.", "Do not ask me for a margarita again."]),
  person("dusty", "Dusty", 19.6, 73.2, W, "#c8a862", "#e9ecef", ["Truck is twenty minutes out.", "Still twenty minutes. Different truck.", "We used to rail sand in. Then West Texas looked down."]),
  person("doc", "Doc", -33.4, 68, E, "#1d6fb5", "#e9ecef", ["Not a doctor. Never corrected anybody.", "The friction reducer is fine. Fine is a strong word."], "#e0b48f"),
  person("fumes", "Fumes", 20.5, 39, E, "#8a1f1a", "#e8b923", ["I swap a trailer with four seconds to spare. On principle.", "Big Al does not do free. Big Al does per trailer."], "#d9a77f"),
  person("boomer", "Boomer", -5.4, -30.4, S, "#333f55", "#e9ecef", ["We're on depth. Probably.", "Plug is set. Probably. We heard a thing."]),
  person("hook", "Hook", -12.5, -2.5, S, "#c4561a", "#e8b923", ["I set the lubricator down like a sleeping baby.", "Usually on the right well."], "#8a5a3a"),
  person("pettibone", "Mrs. Pettibone", 64.5, 36, W, "#6a4a8a", null, ["Show your work.", "That well makes eleven barrels a day and I love it like a son.", "Your last plot was a C minus."], "#e0b48f"),
  person("cashier", "Cashier", DESKS.clerk.x, DESKS.clerk.z, W, "#8a5a3a", null, ["Burrito's been under the lamp since stage 2. That's how you know it's done.", "We're out of coffee. We have friction reducer.", "Your company man was in here. Bought sunflower seeds and a receipt for steak."]),
  person("sandy", "Sandy", SPOTS.boss.x, SPOTS.boss.z, S, "#c8a862", "#e8b923", ["It's damp, not wet. Wet costs less.", "Every grain is 40/70. Some grains are 40 pounds.", "We screen it twice. The screen has one hole. It is a big hole."], "#d9a77f"),
  person("sterling", "Sterling", ARC.boss.x, ARC.boss.z, E, "#e9ecef", null, ["Water is legacy. Sand is legacy. Pumps are legacy. We frac with pure electrons.", "The rock does not need to be propped open if it is sufficiently startled.", "We are pre-revenue, pre-production and, as of this morning, pre-eyebrows.", "Is it electric? Yes. That is the whole thing. It really works, and we are as surprised as you are."], "#e0b48f"),
];

// ---------------- sound, radio, panels ----------------
const sfx = new Sfx();
player.onStep = () => sfx.step();
function say(who: string, text: string, alarm = false, secs = 7) {
  radio(who, text, alarm, secs);
  if (alarm) sfx.horn(); else sfx.radio();
}
let releaseTouch = () => {};
function freeze(on: boolean) { player.enabled = !on; document.body.classList.toggle("modal", on); if (on) { player.unlock(); player.keys.clear(); releaseTouch(); } }
interface Choice { label: string; cls?: string; run?: () => void; keep?: boolean }
function panel(eyebrow: string, title: string, body: string, choices: Choice[]) {
  $("p-eyebrow").textContent = eyebrow; $("p-title").textContent = title; $("p-body").innerHTML = body;
  const row = $("p-row"); row.innerHTML = "";
  for (const c of choices) { const b = document.createElement("button"); b.className = "b " + (c.cls ?? ""); b.innerHTML = c.label; b.onclick = () => { sfx.click(); if (!c.keep) closePanel(); c.run?.(); }; row.appendChild(b); }
  $("panel").hidden = false; freeze(true);
  for (const t of [80, 300, 800]) setTimeout(() => { if (!$("panel").hidden) { player.unlock(); document.exitPointerLock?.(); } }, t);   // a pointer lock requested just before can land late: give the mouse back
}
function closePanel() { $("panel").hidden = true; freeze(false); if (!isTouch) player.lock(); }

// ---------------- the job ----------------
type Phase = "sign" | "wireline" | "manifold" | "pumprow" | "sandtrucks" | "order" | "lineup" | "pump" | "volcano" | "after";
/** what you scored on each main mission this shift */
interface Stat { score: number; stage: number; streak: number }
let ms: { wireline: Stat | null; manifold: Stat | null; pumprow: Stat | null; sandtrucks: Stat | null; vanScore: number; vanStages: number; sides: Record<string, number>; finale: number; hourStep?: number; storm?: number } = { wireline: null, manifold: null, pumprow: null, sandtrucks: null, vanScore: 0, vanStages: 0, sides: {}, finale: 0 };
const bestOf = (a: Stat | null, b: Stat): Stat => (!a || b.score >= a.score ? b : a);
let star = false;   // finished the finale: the save keeps a star
let phase: Phase = "sign", order: Order | null = null, stageNo = 1, cost = 0, redHits = 0;
let lined: Record<"A" | "B", string> = { A: "", B: "" };
let wasAir = false, airOnPile = false, airFor = 0;   // the pickup in the air: did it leave from a sand pile, and for how long
const SHIFT_STAGES = 2;              // how long a shift is in this build
let slot = 1, sig = "", paused = false, started = false, over = false;
let troubles: number[] = [];     // trouble money from each stage pair pumped, for HoleTruth's job page
let jobMin = 0, incidents = 0, lastIncDay = 0, morale = 62, log: string[] = [];
function save() { saveSlot(slot, { stageNo, cost, signed: phase !== "sign", sig, redHits, at: Date.now(), jobMin, incidents, lastIncDay, morale, log, ms, phase, troubles, star }); }
const day = () => Math.floor((360 + jobMin) / 1440) + 1;
const hhmm = () => { const m = Math.floor(360 + jobMin) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
const daysSafe = () => (incidents ? day() - lastIncDay : 86 + day());
function incident(why: string, fine: number) {
  incidents++; lastIncDay = day(); morale = Math.max(0, morale - 8); cost += fine;
  log = [`Day ${day()}, ${hhmm()}: ${why} ($${fmt(fine)})`, ...log].slice(0, 8);
  rooms.setDays(0); toast("INCIDENT", why); const f = $("flash"); f.classList.remove("on"); void f.offsetWidth; f.classList.add("on");
}
const hole = new Hole({
  /** the silo only has what the sand trucks brought: do the job well and there is plenty, skip it and the sand runs out near the end */
  sandLimit: () => { const st = ms.sandtrucks?.stage ?? 0; return st >= 12 ? Infinity : Math.round(400_000 * Math.min(1.1, 0.8 + st * 0.025)); },
  say: (who, text, alarm) => say(who, text, alarm),
  volcano: (v) => finaleTick(v),
  done: report,
  closed: () => freeze(false),
});
let phone: ReturnType<typeof items> | null = null;
let perfOpen = false;   // the wireline job (Oriented Perforations) is on screen
let cardOpen = false, deferred = false;   // a mission card is up; the current mission was put off for later
const busy = () => !started || paused || perfOpen || cardOpen || !$("panel").hidden || hole.visible || !!phone?.open;
const VAN = new Vector3(DESKS.van.x, 0, DESKS.van.z), VAN_DOOR = new Vector3(23, 0, 9.1);
const inVan = () => player.pos.x > 23.4 && player.pos.x < 28.6 && player.pos.z > 7.4 && player.pos.z < 20.6;
const vanPin = () => (inVan() ? VAN : VAN_DOOR);
const accs = ITEMS.filter((i) => i.kind === "accum");
const sideOf = (id: string): "A" | "B" => ((SIDES.A as readonly string[]).includes(id) ? "A" : "B");

const WIRELINE = { x: -5.8, z: -36.4 };   // the foot of the steps up to wireline truck 1's open door
const WIRELINE_MIN = 0, MANIFOLD_MIN = 0, PUMPS_MIN = 0, SAND_MIN = 0;   // no stage is required any more: trying a job is enough to unlock the next one (the goals on the cards are only targets)
const PUMPROW = { x: -22, z: 40 }, SANDSTN = { x: 16, z: 72 };   // by Gears and by Dusty
const MANIFOLD = { x: (accs[0]?.x ?? 11) + 2.6, z: accs[0]?.z ?? -3 };   // the valve skids (the accumulators)
function goal(): { title: string; text: string; at: Vector3 } {
  if (sand.active) { const [px, pz] = where(), n = sand.nearest(px, pz); return n ? { title: n.label, text: n.label === "STUCK" ? "Drive up close and tow it from the cab (E)" : "Drive to the marker, get out and press E", at: new Vector3(n.x, 0, n.z) } : { title: "Sand Trucks", text: "Trucks are rolling. Stand by", at: new Vector3(SANDSTN.x, 0, SANDSTN.z) }; }
  if (side.active) { const tg = side.target(); return { title: side.title, text: tg?.text ?? "Side mission", at: tg ? new Vector3(tg.x, 0, tg.z) : player.pos.clone() }; }
  if (sideOn) return { title: sideOn.title, text: `Side mission at ${sideOn.site.toLowerCase()}. Follow the yellow beam`, at: new Vector3(sideOn.x, 0, sideOn.z) };
  if (tornado.active) return { title: "Tornado", text: `Dodge it. ${Math.floor(tornado.left / 60)}:${String(Math.floor(tornado.left % 60)).padStart(2, "0")} until it lifts`, at: player.pos.clone() };
  if (vanReplay) return { title: "The Data Van", text: "Sit down at HoleTruth", at: vanPin() };
  if (deferred) return { title: "Free Roam", text: "Open the pause menu to activate your next mission", at: player.pos.clone() };
  if (phase === "pumprow") return { title: "Pump Row", text: "Gears is by the pumps. Take over the pump row", at: new Vector3(PUMPROW.x, 0, PUMPROW.z) };
  if (phase === "sandtrucks") return { title: "Sand Trucks", text: "Stand on the yellow pad by Dusty and press E to start the sand truck run", at: new Vector3(16, 0, 75.4) };
  if (phase === "manifold") return { title: "Zipper Manifold", text: "Buck wants you on the valve skids. Remember the lineup and set it", at: new Vector3(MANIFOLD.x, 0, MANIFOLD.z) };
  if (phase === "wireline") return { title: "Wireline", text: "Go in the open door on the wireline truck and shoot some perfs", at: new Vector3(WIRELINE.x, 0, WIRELINE.z) };
  if (phase === "volcano") return { title: "Mount Pettibone", text: "Get to the data van and sit down at HoleTruth. Cool her down before she blows", at: vanPin() };
  if (phase === "after") return { title: "Free Roam", text: "Mount Pettibone is quiet. Do side missions, update your scores, or replay the finale from the data van", at: player.pos.clone() };
  if (phase === "sign") return { title: "Sign In", text: "Check in with Bernice at the gate shack", at: new Vector3(57, 0, -84) };
  return { title: hole.stage?.done ? "Pick the ISIP" : "Pump the Stage", text: "Sit in the chair at HoleTruth in the data van and run the stage", at: vanPin() };
}

function signIn() {
  const SW = 560, SH = 300, SIG = { x: 40, y: 150, w: 330, h: 70 }, INI = { x: 410, y: 130, w: 110, h: 90 };
  type Pt = { x: number; y: number };
  let strokes: Pt[][] = [], cur: Pt[] | null = null;
  panel("Gate shack", "Sign In", `<p>Bernice slides the sheet under the glass with a pen on a chain. "Sign on the line. Initial in the box. In the box."</p><canvas id="sheet" width="${SW}" height="${SH}"></canvas><p class="dim" id="sheetmsg">Sign on the line, then initial in the box.</p>`, [
    { label: "Hand it back", cls: "green", keep: true, run: () => { if (!ready()) return; finish(); } },
    { label: "Clear", cls: "alt", keep: true, run: () => { strokes = []; paint(); } },
  ]);
  const cv = $<HTMLCanvasElement>("sheet"), c = cv.getContext("2d")!;
  const paint = () => {
    c.fillStyle = "#f4efe1"; c.fillRect(0, 0, SW, SH);
    c.strokeStyle = "rgba(60,80,120,.18)"; c.lineWidth = 1; for (let y = 34; y < SH; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(SW, y); c.stroke(); }
    c.fillStyle = "#222"; c.textAlign = "left"; c.font = "bold 17px Georgia, serif"; c.fillText("SITE VISITOR / CONTRACTOR SIGN-IN SHEET", 24, 32);
    c.font = "13px Georgia, serif"; c.fillStyle = "#444"; c.fillText("Big Al's Pressure Pumping · I have read the site safety rules and agree to follow them.", 24, 56);
    c.fillText("Name: ____CONSULTANT____      Date: ________      Badge #: 0002", 24, 90);
    c.fillStyle = "rgba(180,40,30,.85)"; c.font = "bold 22px Georgia, serif"; c.fillText("X", 20, SIG.y + SIG.h - 14);
    c.strokeStyle = "#222"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(SIG.x, SIG.y + SIG.h - 10); c.lineTo(SIG.x + SIG.w, SIG.y + SIG.h - 10); c.stroke(); c.strokeRect(INI.x, INI.y, INI.w, INI.h);
    c.fillStyle = "#444"; c.font = "12px Georgia, serif"; c.fillText("Signature", SIG.x, SIG.y + SIG.h + 8); c.fillText("Initials", INI.x, INI.y + INI.h + 18);
    c.fillStyle = "rgba(180,40,30,.8)"; c.font = "bold 13px Georgia, serif"; c.fillText("SIGN HERE", SIG.x, SIG.y - 6); c.fillText("INITIAL", INI.x, INI.y - 6);
    c.strokeStyle = "#101c4a"; c.lineWidth = 2.6; c.lineCap = "round"; c.lineJoin = "round";
    for (const s of strokes) { c.beginPath(); s.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y))); c.stroke(); }
  };
  const len = (s: Pt[]) => s.reduce((a, q, i) => (i ? a + Math.hypot(q.x - s[i - 1].x, q.y - s[i - 1].y) : 0), 0);
  const inked = (right: boolean) => strokes.filter((s) => (s[0].x >= INI.x - 10) === right).reduce((a, s) => a + len(s), 0);
  const ready = () => {
    const ok = inked(false) > 70 && inked(true) > 18;
    $("sheetmsg").textContent = ok ? "Signed and initialed. Hand it back." : inked(false) > 70 ? "Now initial in the box." : "Sign on the line, then initial in the box.";
    return ok;
  };
  /** how much of the pen stayed where it was told to */
  const neatness = () => { const all = strokes.flat(); if (!all.length) return 0; const inBox = (q: Pt, b: typeof SIG) => q.x >= b.x - 6 && q.x <= b.x + b.w + 6 && q.y >= b.y - 4 && q.y <= b.y + b.h + 4; return all.filter((q) => inBox(q, SIG) || inBox(q, INI)).length / all.length; };
  const finish = () => {
    // the signature goes on the high-score board
    const off = document.createElement("canvas"); off.width = 350; off.height = 70; const o = off.getContext("2d")!;
    o.strokeStyle = "#101c4a"; o.lineWidth = 2.6; o.lineCap = "round"; o.lineJoin = "round"; o.scale(0.7, 0.7); o.translate(-(SIG.x - 10), -(SIG.y - 20));
    for (const s of strokes) { o.beginPath(); s.forEach((q, i) => (i ? o.lineTo(q.x, q.y) : o.moveTo(q.x, q.y))); o.stroke(); }
    sig = off.toDataURL("image/png");
    const n = neatness(); closePanel();
    suitUp(n > 0.85 ? "Neat. Bernice actually nods." : n > 0.55 ? "Legible enough. Go on." : "That signature is all over the page. Welcome aboard.");
  };
  const at = (e: PointerEvent): Pt => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * SW, y: ((e.clientY - r.top) / r.height) * SH }; };
  cv.onpointerdown = (e) => { try { cv.setPointerCapture(e.pointerId); } catch { /* synthetic */ } cur = [at(e)]; strokes.push(cur); e.preventDefault(); };
  cv.onpointermove = (e) => { if (!cur) return; cur.push(at(e)); paint(); };
  cv.onpointerup = cv.onpointercancel = () => { if (cur) { cur = null; sfx.click(); paint(); ready(); } };
  paint();
}
/** signed in: now, and only now, you get a hard hat and safety glasses */
function suitUp(line: string) {
  player.body.setPPE(true); phase = "wireline"; save(); sfx.good();
  say("Bernice", line, false, 5);
  toast("PPE ISSUED", "Bernice hands you a hard hat and safety glasses.");
  setTimeout(() => say("Buck", "Floyd, you're on wireline. Boomer's at the truck south of the wells. Go shoot some perfs.", false, 7), 5200);
  award("signed"); setTimeout(introduce, 7500);
}

/** the shift: a zipper on one side (stage 1), then both sides at once, a simulfrac (stage 2, the last) */
const pairFor = (n: number) => (n === 1 ? ["1H"] : ["3H", "4H"]);
/** a data van stage pumped for its own sake after the finale: it does not move the shift on or add to its bill */
let vanReplay = false;
function replayVan() {
  vanReplay = true; sideOn = null; hole.start(pairFor(SHIFT_STAGES), SHIFT_STAGES);
  toast("THE DATA VAN", "A stage is ready. Sit down at HoleTruth.");
  say("Preston", "One more for the model. Both sides. Get in the van.", false, 7);
}
function startPump(line: string) {
  phase = "pump"; hole.start(pairFor(stageNo), stageNo); save();
  setTimeout(() => say("Buck", line, false, 7), 2200);
}
const COLOR_NAME: Record<string, string> = { "1H": "red", "2H": "green", "3H": "blue", "4H": "yellow", "5H": "purple" };
const MIXUP: Record<string, string> = { "1H": "2H", "2H": "1H", "3H": "5H", "5H": "3H" };      // yellow he always gets right
let lineups = 0;
function accumulator(wells: string[]) {
  if (phase !== "lineup") { say("Red", people.find((p) => p.key === "red")!.lines[(Math.random() * 3) | 0]); return; }
  const need = wells.filter((id) => !lined[sideOf(id)]);
  if (!need.length) { say("Red", "Nothing left to open over here, I think."); return; }
  panel("Accumulator " + wells.map((w) => w[0]).join("+"), "Tell Red which handle", `<p>Calls are by color only. It is a safety initiative.</p>`,
    [...need.map((id) => ({ label: `The ${COLOR_NAME[id]} one<small>${id}</small>`, cls: "handle w" + id[0], run: () => redReaches(id, wells) })), { label: "Not here", cls: "alt" }]);
}
function redReaches(want: string, wells: string[]) {
  const wrong = lineups++ > 0 && wells.includes(MIXUP[want]) && !lined[sideOf(MIXUP[want])] && Math.random() < 0.5 ? MIXUP[want] : null;      // never on the first one
  const goes = wrong ?? want;
  let done = false;
  const open = (id: string) => {
    const side = sideOf(id);
    lined[side] = id; sfx.thud();
    say("Red", `Opened. ${id} on side ${side}. Looks right to me.`, false, 5);
    if (lined.A && lined.B) { phase = "pump"; hole.start([lined.A, lined.B], stageNo); setTimeout(() => say("Buck", "Both sides lined up. Get in the data van and pump."), 2500); }
  };
  panel("Red", `Opening the ${COLOR_NAME[want]} one`, `<p>His hand is heading for this handle:</p><div class="bighandle" style="background:${WELL_COLORS[goes]}">${goes}</div><div class="fuse"><i></i></div>`,
    [{ label: "STOP", cls: "red", run: () => { done = true; if (wrong) { say("Red", "Oh. THAT one. Why didn't anybody say?"); setTimeout(() => open(want), 900); } else say("Red", "That was the right one, boss. Say it again."); } }]);
  setTimeout(() => { if (done) return; done = true; closePanel(); open(goes); }, 2600);
}

function report(rows: StageRows, lineup: string[], fin?: FinaleResult) {
  if (fin) { finaleReport(rows, fin); return; }
  if (vanReplay) {
    vanReplay = false;
    const bill = rows.reduce((a, r) => a + r.cost, 0); if (bill === 0) award("clean");
    panel("Stage report", `Replay stage: $${fmt(bill)} of trouble`, rows.map((r, i) => `<article><h3>${r.name} · ${lineup[i]}${r.screenedOut ? " · screened out" : ""}</h3><div class="row"><span>Sand placed</span><b>${Math.round(r.sandPct * 100)}% of design</b></div><div class="row"><span>Your ISIP</span><b>${r.isipErr === null ? "None" : r.isipErr === 0 ? "Dead on" : `${fmt(Math.abs(r.isipErr))} psi ${r.isipErr > 0 ? "high" : "low"}`}</b></div></article>`).join(""), [{ label: "Back to the pad", cls: "green" }]);
    return;
  }
  const wrong = 0;
  const trouble = rows.reduce((a, r) => a + r.cost, 0) + wrong * 50_000;
  cost += trouble; troubles.push(trouble); ms.vanScore += Math.max(0, 5000 - Math.round(trouble / 100)); ms.vanStages++;
  recordBest("pump", { score: ms.vanScore, stage: ms.vanStages, streak: 0 }); if (trouble === 0) award("clean");
  const row = (a: string, b: string) => `<div class="row"><span>${a}</span><b>${b}</b></div>`;
  const body = rows.map((r, i) => {
    const flush = r.flushErr === null ? "No flush" : Math.abs(r.flushErr) <= 10 ? "On the number" : `${Math.abs(r.flushErr)} bbl ${r.flushErr > 0 ? "over" : "short"}`;
    return `<article><h3>${r.name} · ${lineup[i]}${r.screenedOut ? " · screened out" : ""}</h3>` 
      + row("Sand placed", `${fmt(r.sandLb)} of ${fmt(r.sandDesign)} lb (${Math.round(r.sandPct * 100)}%)`) + (r.sandExtra ? row("Extra sand cost", `$${fmt(r.sandExtra)}`) : r.npvSand ? row("Sand short: NPV loss", `$${fmt(r.npvSand)}`) : row("Sand vs design", "On design"))
      + row("Fluid pumped", `${fmt(r.fluid)} of ${fmt(r.fluidDesign)} bbl (${Math.round(r.fluidPct * 100)}%)`) + (r.fluidExtra ? row("Extra fluid cost", `$${fmt(r.fluidExtra)}`) : r.npvFluid ? row("Fluid short: NPV loss", `$${fmt(r.npvFluid)}`) : row("Fluid vs design", "On design"))
      + row("Flush", flush) + row("Your ISIP", r.isipErr === null ? "None" : r.isipErr === 0 ? "Dead on" : `${fmt(Math.abs(r.isipErr))} psi ${r.isipErr > 0 ? "high" : "low"}`) + row("Kickouts", String(r.kickouts)) + row("FR / diverter", `${fmt(r.frGal)} gal · ${fmt(r.diverterLb)} lb`) + `</article>`;
  }).join("") + `<p class="dim">Houston office: ${trouble === 0 ? "\"Clean stage. Why can't they all be like that?\"" : trouble > 200_000 ? "\"We have summarized your trouble as a learning.\"" : "\"Have you considered doing it again, but cheaper?\""}</p>`;
  panel("Stage report", `Stage ${stageNo}: $${fmt(trouble)} of trouble`, body, [{ label: stageNo >= SHIFT_STAGES ? "End of shift" : "Next stage", cls: "green", run: () => { stageNo++; save(); announce(true); if (stageNo > SHIFT_STAGES) startFinale(); else startPump("Both sides this time: a simulfrac. Back in the chair."); } }]);
  save();
}

// ---------------- the finale: Mount Pettibone ----------------
let shakeT = 0, shakeAmp = 0, erupting = false, tremorAt = 240;
const shakeCam = (secs: number, amp: number) => { shakeT = Math.max(shakeT, secs); shakeAmp = Math.max(shakeAmp * 0.5, amp); };
/** the mountain and the sky together: awake (glowing, dark red sky) or asleep */
function mountain(awake: boolean, hard = false) {
  if (hard) hump.setLevel(awake ? 1 : 0.12); else hump.setTarget(awake ? 1 : 0.12);
  setDoom(awake ? 1 : 0, hard);
}
function finaleTick(v: VolcanoRun) {
  if (phase !== "volcano") return;
  hump.setTarget(Math.min(1, 0.55 + v.p * 0.5));
  if (v.shake > 0.6) shakeCam(0.5, 0.05);
  if (v.erupted && !erupting) { erupting = true; hump.erupt(true); setDoom(1); shakeCam(6, 0.14); sfx.thud(); toast("ERUPTION", "Mount Pettibone has let go."); const f = $("flash"); f.classList.remove("on"); void f.offsetWidth; f.classList.add("on"); }
}
/** after the last job: the mountain wakes, the sky goes dark, and then you get the task */
function startFinale(replay = false) {
  vanReplay = false;
  phase = "volcano"; deferred = false; sideOn = null; erupting = false; hump.erupt(false);
  hole.start(["3H", "4H"], 4, true); save();
  mountain(true); sfx.horn(); shakeCam(4, 0.06); toast("MOUNT PETTIBONE", "The mountain is waking up.");
  if (!replay) { setTimeout(() => say("Buck", "Floyd. Look north. That mountain was not doing that this morning.", true, 8), 1500); setTimeout(() => say("Preston", "The model did not predict this. The model has been informed.", true, 7), 7000); }
  setTimeout(finaleBriefing, replay ? 3500 : 12000);
}
function finaleBriefing() {
  if (phase !== "volcano") return;
  if (!started || !$("panel").hidden || perfOpen || hole.visible || paused || cardOpen || phone?.open || cars.active) { setTimeout(finaleBriefing, 1200); return; }
  cardOpen = true; freeze(true);
  const close = () => { cardOpen = false; freeze(false); if (!isTouch) player.lock(); };
  showFinaleCard(() => { close(); toast("THE FINALE", "Get to the data van and sit down at HoleTruth."); }, () => { close(); toast("LATER", "She will hold until you sit down. The plan is at the data van."); });
}
/** back in with a save that was mid-finale (or an older save that finished the shift before there was a finale) */
function resumeFinale() {
  phase = "volcano"; erupting = false; hole.start(["3H", "4H"], 4, true); mountain(true, true);
  say("Buck", "She is still glowing. Get to the data van and sit down at HoleTruth.", true, 7); setTimeout(finaleBriefing, 4000);
}
function finaleReport(rows: StageRows, fin: FinaleResult) {
  const need = `<p class="dim">To put her to sleep: water in ${Math.round(NEED_COOL * 100)} percent of the design, sand plug ${Math.round(NEED_PLUG * 100)} percent.</p>`;
  const trouble = rows.reduce((a, r) => a + r.cost, 0); cost += trouble;
  const sandPct = rows.reduce((a, r) => a + r.sandPct, 0) / rows.length, fluidPct = rows.reduce((a, r) => a + r.fluidPct, 0) / rows.length;
  const score = fin.win ? finaleScore(fin.peak, sandPct, fluidPct, trouble) : 0;
  const row = (a: string, b: string) => `<div class="row"><span>${a}</span><b>${b}</b></div>`;
  const body = `<article><h3>Mount Pettibone</h3>` + row("Highest summit pressure", `${Math.round(fin.peak * 100)}%`) + row("Cooling water in", `${Math.round(fin.run.cool * 100)}% (need ${Math.round(NEED_COOL * 100)}%)`) + row("Sand plug", `${Math.round(fin.run.plug * 100)}% (need ${Math.round(NEED_PLUG * 100)}%)`) + row("Sand placed", `${Math.round(sandPct * 100)}% of design`) + row("Fluid pumped", `${Math.round(fluidPct * 100)}% of design`) + row("Trouble", `$${fmt(trouble)}`) + (fin.win ? row("Finale score", `<big>${fmt(score)}</big> pts`) : "") + `</article>`;
  if (fin.win) {
    erupting = false; hump.erupt(false); mountain(false); sfx.good();
    ms.finale = Math.max(ms.finale, score); const first = !star; star = true; award("volcano"); phase = "after"; save();
    panel("The finale", "Mount Pettibone is quiet", `<p>She vented through the relief fracture on the far flank and went back to sleep. The sky is clearing. Preston wants it noted that this was in the model.</p>` + body + (first ? `<p class="dim">Your save has a star.</p>` : `<p class="dim">${score >= ms.finale ? "A new best for the finale." : "Your best finale score stays."}</p>`), [{ label: "See my score", cls: "green", run: () => endShift() }]);
  } else if (!fin.erupted) {
    // shut down before enough water and sand were in: she is still hot, and she has not stopped building
    sfx.thud(); save();
    panel("The finale", "Not enough yet", `<p>You shut down before the mountain was cooled and plugged. She is still glowing and the summit is at ${Math.round(fin.p * 100)} percent. Another stage will pick up from here, with the water and sand you already got in.</p>` + body + need, [
      { label: "Frac again", cls: "green", run: () => { hole.start(["3H", "4H"], 4, true, fin.run); say("Preston", "New stage. What is in the rock stays in the rock. Do not shut down short again.", true, 7); } },
    ]);
  } else {
    sfx.thud(); save();
    panel("The finale", "She blew", `<p>Summit pressure hit 100 percent and Mount Pettibone let go. Ash is coming down on the pad. Everybody is looking at you.</p>` + body, [
      { label: "Try the finale again", cls: "green", run: () => { erupting = false; hump.erupt(false); hole.start(["3H", "4H"], 4, true); mountain(true); say("Buck", "Back to the van. She is still going. Do it right this time.", true, 7); } },
      { label: "Back to the pad", cls: "alt", run: () => { erupting = false; hump.erupt(false); if (star) { phase = "after"; mountain(false); save(); say("Radio", "She settled down by herself. Free roam. You can replay the finale from the data van.", false, 7); } else { hole.start(["3H", "4H"], 4, true); mountain(true); } } },
    ]);
  }
}
/** the shift is over and the finale is done: back to free roam. Side missions, scores and the finale stay open. */
function keepPlaying() {
  over = false; phase = "after"; mountain(false); save();
  say("Radio", "Free roam. Side missions are open, and you can replay the finale from the data van.", false, 7);
}

/** end of the shift: the score from every main mission, a spot for side missions, the total, and then your name on the board */
function endShift() {
  over = true;
  const done = stageNo - 1, w = ms.wireline, m = ms.manifold, side = Object.values(ms.sides).reduce((a, b) => a + b, 0);
  const pr = ms.pumprow, st = ms.sandtrucks;
  const total = (w?.score ?? 0) + (m?.score ?? 0) + (pr?.score ?? 0) + (st?.score ?? 0) + ms.vanScore + ms.finale + side;
  award("shift"); recordFrac(total, done);   // one half of a combined (Both) score
  const row = (a: string, b: string) => `<div class="row"><span>${a}</span><b>${b}</b></div>`;
  const review = `<article><h3>Main missions</h3>`
    + row("1. Sign in", sig ? "Signed" : "Skipped")
    + row("2. Wireline", w ? `${fmt(w.score)} pts · stage ${w.stage}` : "Skipped")
    + row("3. Zipper manifold", m ? `${fmt(m.score)} pts · stage ${m.stage}` : "Skipped")
    + row("4. Pump row", pr ? `${fmt(pr.score)} pts · stage ${pr.stage}` : "Skipped") + row("5. Sand trucks", st ? `${fmt(st.score)} pts · stage ${st.stage}` : "Skipped")
    + row("6. Data van", `${fmt(ms.vanScore)} pts · ${ms.vanStages} stages · $${fmt(cost)} of trouble`) + row("7. Mount Pettibone", ms.finale ? `${fmt(ms.finale)} pts` : "Not yet")
    + `</article><article><h3>Side missions</h3>` + SIDE_MISSIONS.map((m) => row(sideName(m), ms.sides[m.id] !== undefined ? `${fmt(ms.sides[m.id])} pts` : "Not done")).join("") + row("Side mission points", `${fmt(side)} pts`) + `</article><article><h3>Total score</h3>` + row("TOTAL", `<big>${fmt(total)}</big> pts`) + `</article>`;
  const sheet = sheetHtml(shiftReview({ stages: done, cost, incidents, morale, mains: [!!sig, !!w, !!m, !!pr, !!st, ms.vanStages > 0].filter(Boolean).length, sides: Object.keys(ms.sides).length, finale: ms.finale > 0, signed: !!sig, worstStage: Math.max(0, ...troubles), days: day() }));
  panel("End of shift", `Total score: ${fmt(total)}`, sheet + review + (sig ? `<img class="sig mine" src="${sig}" alt="your signature"/>` : `<p class="dim">You never signed in properly.</p>`) + `<input id="endname" maxlength="14" placeholder="Your name" autocomplete="off" value="${((profile.linked() && profile.read().name) || localStorage.getItem("pp.name") || "").replace(/[^\w .'-]/g, "")}"/><div id="endtop"></div>`, [
    { label: "Post my score", cls: "green", keep: true, run: () => { const n = $<HTMLInputElement>("endname").value.trim(); if (!n || !over) { $("endname").focus(); return; } over = false; try { localStorage.setItem("pp.name", n); if (profile.linked()) profile.write({ name: n }); } catch { /* storage off */ } void postScore({ name: n, cost, stages: done, sig, at: Date.now(), total }).then((ok) => showBoard($("endtop"), ok)); } },
    { label: "All high scores", cls: "alt", keep: true, run: () => openBoards("frac") },
    ...(readyPair() ? [{ label: "Post combined score", cls: "green", keep: true, run: () => postCombined() }] : []),
    { label: "Play Drilling", cls: "alt", keep: true, run: () => { const go = () => { location.href = "../drill/"; }; if (over) askBox("Leave without posting?", "Your score will be lost if you do not post it.", "LEAVE ANYWAY", "STAY AND POST", go); else go(); } },
    { label: "Keep playing", cls: "alt", keep: true, run: () => { const go = () => { closePanel(); keepPlaying(); }; if (over) askBox("Leave without posting?", "Your score will be lost if you do not post it.", "LEAVE ANYWAY", "STAY AND POST", go); else go(); } },
  ]);
  void showBoard($("endtop"));
}

// ---------------- computers ----------------
const MAIL: [string, string, string][] = [
  ["Houston office", "Your frac", "I have reviewed your frac. I did not receive your frac. Please frac again so I can review it."],
  ["Houston office", "Synergy opportunity", "Two wells at once is good. Have we considered all five at once, with one sand slider? Please advise by yesterday."],
  ["Big Al Billing", "Invoice 0007", "Line 14: waiting on you. Line 15: waiting on us, billed to you."],
  ["Mrs. Pettibone", "Homework", "Your ISIP pick looked hopeful. Hope is not a pressure."],
];
/** the computer on the desk, the same one in the data van and in your trailer */
let hourStep = 0;
function computer(where: "van" | "trailer") {
  panel(where === "van" ? "Data van computer" : "Company man's computer", "Desktop", `<p>One window is the daily report. The others are asking about the daily report.</p>`, [
    { label: "Pumping hours", cls: "green", run: () => hours(where) },
    { label: "Daily report", run: () => panel("Daily report", `Day ${day()}`, [["Stages pumped", String(stageNo - 1)], ["Cost of trouble", "$" + fmt(cost)], ["Incidents", String(incidents)], ["Red zone near misses", String(redHits)], ["Crew morale", Math.round(morale) + "%"]].map(([a, b]) => `<div class="row"><span>${a}</span><b>${b}</b></div>`).join(""), [{ label: "Back", cls: "alt", run: () => computer(where) }, { label: "Close" }]) },
    { label: "Live screens", run: vanWall },
    { label: "Email", run: () => panel("Inbox", `${MAIL.length} unread`, MAIL.map(([a, b, c]) => `<article><h3>${b}</h3><div class="dim">${a}</div><p>${c}</p></article>`).join(""), [{ label: "Back", cls: "alt", run: () => computer(where) }, { label: "Close" }]) },
    { label: "Close", cls: "alt" },
  ]);
}
function hours(where: "van" | "trailer") {
  const c = claim(troubles, hourStep), last = HOUR_METHODS.length - 1;
  if (c.hours >= BELT_HOURS && !unlocked().includes("belt")) { award("belt"); if (!wearingIt("belt")) wear("belt"); dress(player.body, unlocked()); sfx.good(); setTimeout(() => say("Preston", "Hmm. We may have to take a look at that calculation.", false, 7), 1400); }
  if (c.step === last) award("legal");
  // Houston's question is answered once the number beats the record
  { const job = SIDE_MISSIONS.find((m) => m.id === "hours")!; if (sideOn === job) sideOn = null;
    if (job.announced && ms.sides.hours === undefined && c.hours >= BELT_HOURS) { sideScore(job, 1000 + Math.max(0, HOUR_METHODS.length - c.step) * 100); toast("SIDE MISSION DONE", "Show Your Work. Houston has stopped asking."); setTimeout(() => say("Buck", "That is the number? Great. Whatever you did, do not explain it to anybody.", false, 7), 4200); } }
  const champ = unlocked().includes("belt"), board = standings(c.hours, champ);
  const rows = board.map((r, i) => `<div class="row${r.you ? " you" : ""}"><span>${i + 1}. ${r.name}${i ? "" : r.you ? " (holds the belt)" : " (has the belt)"}</span><b>${r.hours.toFixed(1)} h</b></div>`).join("");
  const verdict = c.step === last ? "This is not a number of hours in a day. Legal has signed it anyway." : c.hours >= BELT_HOURS ? "More than a day. The office is thrilled. The belt is yours." : champ ? "The belt is already yours. This one is just the truth getting in the way." : c.hours > 24 ? "More than a day, and still not enough to beat Fleet 7's daylight savings day." : `Fleet 7 pumped ${RECORD_HOURS} hours on the daylight savings change, a 25-hour day, and holds the belt. See if you can beat it.`;
  panel("Pumping hours per day", `${c.hours.toFixed(1)} hours${c.step ? "*" : ""}`, `<p>${c.step ? "* " : ""}<b>${c.method}</b></p><p class="dim">${verdict}</p><canvas id="beltpic" width="320" height="96"></canvas>${rows}<p class="dim">It never changes the money.</p>`, [
    ...(c.step < last ? [{ label: "Recalculate", cls: "green", keep: true, run: () => { hourStep++; ms.hourStep = hourStep; save(); hours(where); } }] : []),   // nowhere left to go, and no going back
    { label: "Send that one", keep: true, run: () => say("Houston office", c.hours > 100 ? "We have forwarded this to the board. They are weeping." : c.hours > 24 ? "A record day. Please do it again tomorrow." : "Could it be higher?") },
    { label: "Back", cls: "alt", run: () => computer(where) },
  ]);
  const pic = $<HTMLCanvasElement>("beltpic").getContext("2d")!;
  pic.globalAlpha = champ ? 1 : 0.35; drawBelt(pic, 160, 48, 230);
  vanScreens();
}
function safetyLog() {
  panel("Safety computer", `${daysSafe()} days since the last one`, log.length ? log.map((l) => `<div class="row"><span>${l}</span></div>`).join("") : `<p class="dim">No incidents on file. The file is new.</p>`, [{ label: "Close", cls: "green" }]);
}
function vanData(): VanData {
  const s = hole.stage;
  const sides = s ? s.wells.map((w, i) => ({ name: w.name.toUpperCase(), well: hole.lineup[i], color: WELL_COLORS[hole.lineup[i]], psi: w.well.pressure, rate: w.well.rate, sand: w.history[w.history.length - 1]?.s ?? 0, history: w.history })) : null;
  return { sides, fracing: s ? hole.lineup : [], pumping: hole.live, shiftStage: Math.min(stageNo, SHIFT_STAGES), shiftStages: SHIFT_STAGES, troubles, claim: claim(troubles, hourStep), board: standings(claim(troubles, hourStep).hours, unlocked().includes("belt")) };
}
function vanScreens() { rooms.screens(vanData()); }
function vanWall() { perfOpen = true; freeze(true); openVanWall(vanData, closeJob); }

// ---------------- the truck and the drone ----------------
player.terrain = pileHeight;
const critters = buildCritters(scene, pileHeight);
/** The Hump out past the caprock: harmless all game, then it wakes. `doom` darkens the whole world with it. */
const hump = buildVolcano(scene);
let doom = 0, doomTarget = 0, doomStorm = false, flashAt = 3, flashV = 0;
const SKY0 = [0.55, 0.73, 0.9], SKY1 = [0.17, 0.06, 0.05], FOG0 = [0.72, 0.77, 0.82], FOG1 = [0.36, 0.13, 0.09];
const mixc = (a: number[], b: number[], t: number) => new Color3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
function setDoom(target: number, hard = false) { doomTarget = target; if (hard) doom = target; }
/** the sky and the light: the time of day off the job clock (the same curve as the Drilling game), with the end of the world laid over it */
const NIGHT_SKY = [0.03, 0.05, 0.1], DAWN_SKY = [0.93, 0.6, 0.42], NIGHT_FOG = [0.05, 0.07, 0.12], DAWN_FOG = [0.85, 0.62, 0.5];
/** the tornado: once a career by itself, somewhere after the manifold and before the finale; again from the pause menu */
const tornado = new Tornado(scene);
let gloom = 0, stormWait = 0, stormHits = 0;
function startTornado() {
  const [px, pz] = where();
  tornado.start(px, pz); stormHits = 0; sfx.horn(); toast("TORNADO WARNING", "Stay away from the funnel until it lifts.");
  say("Buck", "Tornado on location! Do not stand there admiring it, Floyd. Move!", true, 8);
}
function weather(dt: number) {
  const calm = started && !over && !title.running && !busy() && !standing && !hole.live;
  if (!tornado.active) {
    const due = !ms.storm && ["pumprow", "sandtrucks", "order", "lineup", "pump"].includes(phase);
    if (due && calm && !sand.active && !side.active && !sideOn && !drone.active) stormWait += dt; else stormWait = 0;
    if (stormWait > 40) { stormWait = 0; startTornado(); }
    return;
  }
  if (busy() || standing) return;   // a job or a card up: it holds off until you are back outside
  const [px, pz] = where(), r = tornado.update(dt, px, pz);
  if (r === "over") { ms.storm = 1; save(); say("Buck", stormHits ? "It lifted. We found most of you." : "It lifted, and it never laid a hand on you. Back to work.", false, 8); toast("ALL CLEAR", stormHits ? "Picked up " + stormHits + (stormHits === 1 ? " time." : " times.") : "Not a scratch."); }
  if (r === "hit") {
    stormHits++; sfx.thud(); if (cars.active) cars.eject();
    player.teleport(-30 + Math.random() * 60, 0.1, -78 + Math.random() * 20);
    if (stormHits === 1) incident("Picked up by a tornado.", 2500); else { morale = Math.max(0, morale - 3); toast("AIRBORNE AGAIN", "That one set you down by the trailers too."); }
  }
}
function applyDoom(dt: number) {
  doom += (doomTarget - doom) * Math.min(1, dt * 0.45);
  if (Math.abs(doom - doomTarget) < 0.002) doom = doomTarget;
  if (title.running) return;   // the title screen lights itself
  gloom += ((tornado.active ? 1 : 0) - gloom) * Math.min(1, dt * 0.6);
  const hour = tornado.active ? 13 : started ? ((360 + jobMin) / 60) % 24 : 12, elev = Math.sin(((hour - 6.5) / 13.25) * Math.PI);
  const light = Math.max(0, Math.min(1, elev * 3 + 0.25)), night = Math.max(0, Math.min(1, 1 - (elev + 0.15) / 0.3));
  const dawn = elev > -0.2 ? Math.max(0, Math.min(1, (1 - Math.abs(elev) * 4) * 1.4)) : 0;
  const at = (n: number[], d: number[], day: number[]) => { const base = mixc(n, d, dawn); return mixc([base.r, base.g, base.b], day, light); };
  const c0 = at(NIGHT_SKY, DAWN_SKY, SKY0), f0 = at(NIGHT_FOG, DAWN_FOG, FOG0);
  const c = mixc([c0.r, c0.g, c0.b], SKY1, doom), f = mixc([f0.r, f0.g, f0.b], FOG1, doom);
  scene.clearColor.set(c.r, c.g, c.b, 1); scene.fogColor = f; scene.fogDensity = 0.0022 + doom * 0.0009;
  const hemiDay = 0.48 + 0.37 * light, sunDay = 0.2 + 0.85 * light;
  hemi.intensity = hemiDay + (0.38 - hemiDay) * doom; sun.intensity = sunDay + (0.45 - sunDay) * doom; sun.diffuse = new Color3(1, 1 - doom * 0.45, 1 - doom * 0.62);
  const az = ((hour - 6.5) / 13.25) * Math.PI; sun.direction.set(-Math.cos(az) * 0.8, -Math.max(0.12, elev), -0.45);
  const want = doom > 0.35; if (want !== doomStorm) { doomStorm = want; sky.doom(want); }
  sky.night(night, doom > 0.2);
  if (gloom > 0.01) {   // the tornado's sky: still daytime, under a gray lid
    const g = gloom * 0.65, c2 = mixc([scene.clearColor.r, scene.clearColor.g, scene.clearColor.b], [0.33, 0.36, 0.42], g);
    scene.clearColor.set(c2.r, c2.g, c2.b, 1); scene.fogColor = mixc([scene.fogColor.r, scene.fogColor.g, scene.fogColor.b], [0.4, 0.42, 0.46], g);
    hemi.intensity *= 1 - 0.25 * gloom; sun.intensity *= 1 - 0.55 * gloom; sky.gloom(gloom);
  }
  // lightning in the ash: the whole sky and the ground light up for an instant
  flashAt -= dt; if (doom > 0.5 && flashAt <= 0) { flashV = 1; flashAt = 4 + Math.random() * 6; } flashV = Math.max(0, flashV - dt * 3.2);
  if (flashV > 0) { const k = flashV * 0.5 * doom; scene.clearColor.set(c.r + k * 0.8, c.g + k * 0.6, c.b + k * 0.5, 1); hemi.intensity += k * 0.9; }

}   // the sand piles are ground you can climb
const cars = buildVehicles(scene, player, colliders, {
  toast, busy,
  crash: (v) => { if (standing) return; sfx.thud(); incident("Property damage. The truck found something.", Math.round(v) * 800); },
  struck: (name) => {
    if (standing) return;
    sfx.thud(); sfx.horn();
    incident(`You ran into ${name} with the truck.`, 50_000);
    standDown("STRUCK BY VEHICLE", `${name} was struck by your truck. They are okay, mostly. All work on location is stopped until everyone has talked about it.`, 90);
  },
  people: () => people.map((p) => ({ x: p.x, z: p.z, name: p.name })),
  ground: pileHeight,
  sound: (k) => (k === "thud" ? sfx.thud() : sfx.click()),
}, { truck: [46, -72, 0], drone: [33, 2, -Math.PI / 2] });

// ---------------- safety stand-down ----------------
let standing = false;
const HUDDLE: [string, number, number][] = [["bernice", -4.3, -56.7], ["skeeter", -2.6, -56.5], ["red", -0.9, -56.7], ["gears", -4.4, -58], ["smoothie", -4.3, -59.4], ["dusty", -2.6, -59.5], ["boomer", -0.9, -59.4], ["hook", -2.5, -58]];
/** everybody into the safety trailer: work stops, the clock runs, and nobody leaves until Buck has said it */
function standDown(kind: string, why: string, lostMin: number) {
  standing = true; jobMin += lostMin; morale = Math.max(0, morale - 6);
  const wasThird = player.third;
  cars.eject();
  const saved = HUDDLE.flatMap(([key, x, z]) => {
    const p = people.find((q) => q.key === key);
    if (!p) return [];
    const was = { p, x: p.x, z: p.z, face: p.face, y: p.h.root.position.y };
    p.x = x; p.z = z; p.face = Math.atan2(1.4 - x, -58 - z); p.h.root.position.set(x, 1.05, z); p.h.root.rotation.y = p.face;
    return [was];
  });
  player.third = false; player.teleport(1.2, 1.15, -58, -Math.PI / 2);
  toast(kind, "SAFETY STAND-DOWN. All work is stopped.");
  panel("Safety stand-down", kind, `<p>${why}</p><p><b>Buck:</b> "Alright, everybody in here. Sit, stand, I don't care. Days since our last incident: zero. We've been there before. We are lucky nobody was seriously hurt today. Lucky. Let's not make a habit of needing luck. Go home the way you came."</p><p class="dim">${lostMin} minutes lost. Morale is down. The office has been told, twice.</p>`, [
    { label: "Back to work", cls: "green", run: () => {
      for (const s of saved) { s.p.x = s.x; s.p.z = s.z; s.p.face = s.face; s.p.h.root.position.set(s.x, s.y, s.z); s.p.h.root.rotation.y = s.face; }
      player.third = wasThird; player.teleport(-1, 0.3, -52, 0); standing = false; save();
    } },
  ]);
}

// ---------------- the cell phone ----------------
const line = (who: string, role: string, hello: string, choices: PhoneChoice[]) => ({ who, role, hello, choices });
phone = items({
  wedge: () => owns(GEAR.find((g) => g.id === "golfclub")!),
  swing: () => { if (!busy() && !cars.active) golf.swing(); },
  driver: () => owns(GEAR.find((g) => g.id === "driver")!),
  holding: (what) => golf.carry(what === "wedge" || what === "driver", what === "driver"),
  ok: () => started && !paused && $("panel").hidden && !hole.visible && !cars.active,
  open: () => freeze(true), closed: () => { freeze(false); if (!isTouch) player.lock(); },
  clock: hhmm,
  contacts: () => [
    line("Buck", "Frac supervisor", "Buck. Talk fast.", [{ label: "What should I do next?", run: () => `${goal().title}. ${goal().text}.` }, { label: "How are we doing?", run: () => (hole.live ? "Pumping. Nobody look at it too hard." : "Quiet. I hate it.") }]),
    line("Preston", "Frac engineer", "Preston. The model is ready.", [{ label: "What's the plot doing?", run: () => (hole.stage ? hole.stage.wells.map((w, i) => `${hole.lineup[i]}: ${fmt(w.well.pressure)} psi at ${fmt(w.well.rate)} bpm.`).join(" ") : "Nothing is lined up. The model still shows two perfect wings.") }]),
    line("Dusty", "Sand", "Dusty.", [{ label: "Where's the sand?", run: () => "Truck is twenty minutes out. It has been twenty minutes since Tuesday." }]),
    line("Gears", "Pumps", "Gears.", [{ label: "How are the pumps?", run: () => "Eighteen running. One being repacked. One being discussed." }]),
    line("Houston office", "The operator", "How can I help you help me?", [{ label: "How is the office feeling?", run: () => (cost < 100_000 ? "We are delighted and have taken credit." : "There is a meeting about you. You are not invited.") }, { label: "Can I get more budget?", run: () => "No." }]),
    line("Mom", "Mom", "Oh, honey! Are you wearing your hard hat?", [{ label: "Yes, Mom", cls: "green", run: () => { if (morale < 70) { morale += 4; toast("+4 MORALE", "Mom is proud of you."); } return "Good. Eat something that did not come from a gas station."; } }]),
  ],
  live: () => ({ title: "HoleTruth Live", rows: hole.stage ? hole.stage.wells.flatMap((w, i): [string, string][] => [[hole.lineup[i] + " pressure", fmt(w.well.pressure) + " psi"], [hole.lineup[i] + " rate", fmt(w.well.rate) + " bpm"], [hole.lineup[i] + " sand", w.well.ppaPerf.toFixed(2) + " ppa"], [hole.lineup[i] + " sand placed", fmt(w.well.sandSurface) + " lb"]]) : [["Status", "Not lined up"], ["Stage", `${stageNo} of ${SHIFT_STAGES}`]] }),
});

// ---------------- the sand wedge ----------------
const golfMark = (id: string): [number, number] => { const i = item(id); return [i.x, i.z]; };
const golf = buildGolf(scene, player, {
  say: (who, text) => say(who, text, false, 6),
  sound: (kind) => (kind === "hit" ? sfx.click() : sfx.thud()),
  landed: (yards, best, inPond) => toast(inPond ? "SPLASH" : yards + " YARDS", inPond ? "That one stays in the pond." : yards >= best ? "Your longest yet." : "Longest so far: " + best + " yards."),
}, (() => {
  const porta = golfMark("porta"), tank = golfMark("tank"), near = (m: [number, number], r: number) => (x: number, z: number) => Math.hypot(x - m[0], z - m[1]) < r;
  return {
    water: (x: number, z: number) => (Math.abs(x - POND.x) < POND.w / 2 && Math.abs(z - POND.z) < POND.d / 2 ? 0 : null),
    shank: ["Dusty", "Shank. I am going to pretend I did not see that."] as [string, string],
    wet: ["Smoothie", "In the pond. The flamingo saw that."] as [string, string],
    remarks: [
      { at: near(porta, 3.5), who: "Buck", text: "Somebody was in that porta-john. They would like a word." },
      { at: near(tank, 10), who: "Buck", text: "Do not dent the high quality H2O." },
      { at: (x: number, z: number) => x < -165 && Math.abs(z) < 60, who: "Sterling", text: "Is that a ball? We are reporting it as our first production." },
      { at: (x: number, z: number) => x > -6 && x < 9 && z > -23 && z < 60, who: "Buck", text: "Did you just hit a golf ball into my iron? ...Good strike, though." },
    ],
  };
})());

// ---------------- things you can use ----------------
interface Use { x: number; z: number; r: number; label: () => string; act: () => void; ok?: () => boolean; /** wins over plain look-at spots nearby */ first?: boolean }
const uses: Use[] = [];
const quip = (x: number, z: number, r: number, label: string, who: string, lines: string[]) => { let n = 0; uses.push({ x, z, r, label: () => label, act: () => say(who, lines[n++ % lines.length]) }); };
uses.push({ x: 56.8, z: -84, r: 3.6, label: () => "Sign in & suit up", act: signIn, ok: () => phase === "sign" });
// ---------------- main missions ----------------
/** where you are, in the truck or on foot */
function where(): [number, number] { return cars.active ? [cars.active.x, cars.active.z] : [player.pos.x, player.pos.z]; }
const pickupAt = () => ({ x: cars.uses[0].x, z: cars.uses[0].z });
function award(id: string) { const a = unlock(id); if (!a) return; const g = unlockedBy("frac", id)[0]; toast("ACHIEVEMENT", g ? `${a.name}. Unlocked: ${g.name} (${g.slot === "bag" ? "press Q or 2 to pull it out" : "pause menu, GEAR"})` : a.name); phone?.repaint(); }
function record(id: "wireline" | "manifold" | "pumprow" | "sandtrucks", r: Stat) {
  if (!r.stage) return;
  ms[id] = bestOf(ms[id], { ...r }); recordBest(id, r);
  if (r.streak >= 25) award("streak");
  if (id === "wireline") { if (r.stage >= 15) award("depth"); if (r.stage >= 40) award("engineered"); }
  if (id === "manifold" && r.stage >= 10) award("valves");
  if (id === "pumprow" && r.stage >= 15) award("wrench");
  if (id === "sandtrucks" && r.stage >= 12) award("silo");
  save();
}
/** the card for the current mission: ACTIVATE shows the waypoint, LATER leaves you to wander */
function introduce() {
  if (!started || over || phase === "order" || phase === "lineup" || phase === "volcano" || phase === "after") return;
  if (!$("panel").hidden || perfOpen || hole.visible || paused || cardOpen || phone?.open) { setTimeout(introduce, 900); return; }
  cardOpen = true; freeze(true);
  const close = () => { cardOpen = false; sideWait = Math.max(sideWait, AFTER_JOB); freeze(false); if (!isTouch) player.lock(); };
  showMissionCard(mission(phase as MissionId), () => { deferred = false; close(); }, () => { deferred = true; close(); toast("LATER", "Activate it from the pause menu when you are ready."); });
}
function advance(to: Phase, who: string, text: string) { phase = to; deferred = false; sideWait = Math.max(sideWait, AFTER_JOB); save(); announce(true); say(who, text, false, 6); setTimeout(introduce, 1800); }
function openJob() { deferred = false; perfOpen = true; freeze(true); }
/** the 2D game on the trailer computer: the pad waits, and nothing about your mission changes */
function openJob2D() { perfOpen = true; freeze(true); playClassic(closeJob); }
function closeJob() { if (paused) { paused = false; $("pause").hidden = true; } perfOpen = false; freeze(false); if (!isTouch) player.lock(); }
const leftJob = (id: "wireline" | "manifold" | "pumprow") => (r: Stat) => { closeJob(); record(id, r); toast("BACK ON THE PAD", "The job will be there when you want it."); };

function runWireline() {
  openJob();
  playWireline((r) => { closeJob(); record("wireline", r); if (phase === "wireline") advance("manifold", "Buck", "You're not gonna cut it on wireline. Get outta here. Go work the zipper manifold."); }, leftJob("wireline"), phase === "wireline" ? WIRELINE_MIN : 0);
}
function runManifold() {
  openJob();
  playManifold((r) => { closeJob(); record("manifold", r); if (phase === "manifold") advance("pumprow", "Buck", "Good enough on the valves. Now go see Gears at the pump row."); }, leftJob("manifold"), phase === "manifold" ? MANIFOLD_MIN : 0);
}
function runPumps() {
  openJob();
  playPumps((r) => { closeJob(); record("pumprow", r); if (phase === "pumprow") advance("sandtrucks", "Buck", "Sand is getting low. Go find Dusty."); }, leftJob("pumprow"), phase === "pumprow" ? PUMPS_MIN : 0);
}
function sandDone(r: Stat) {
  record("sandtrucks", r);
  if (phase === "sandtrucks") { hole.start(pairFor(stageNo), stageNo); advance("pump", "Buck", "Sand is covered. Get in the data van and pump."); }
}
const sand = new SandJob(scene, {
  done: sandDone,
  quit: (r) => { record("sandtrucks", r); toast("JOB LEFT", "See Dusty to start the sand trucks again."); },
  failed: (r, stage) => {
    record("sandtrucks", r);
    const enough = phase !== "sandtrucks" || stage >= SAND_MIN;
    panel("Sand Trucks", "The silos ran dry", `<p>Stage ${stage}. Score ${fmt(r.score)}.</p><p class="dim">Dusty: "${enough ? "Nobody is mad. Everybody is mad." : "Nobody leaves my sand before stage " + SAND_MIN + "."}"</p>`,
      enough ? [{ label: "Finish job", cls: "green", run: () => sandDone(r) }] : [{ label: "Try again", cls: "green", run: startSand }, { label: "Back to the pad", cls: "alt" }]);
  },
  say: (t, who = "Dusty") => say(who, t),
}, (b) => cars.addSolid(b));
function briefSand() {
  panel("Sand Trucks", "How this one works", `<p>${mission("sandtrucks").how}</p>`, [{ label: "Start", cls: "green", run: startSand }, { label: "Not yet", cls: "alt" }]);
}
function startSand() {
  deferred = false;
  sand.start(phase === "sandtrucks" ? SAND_MIN : 0);
  cars.driveFrom(SANDSTN.x + 6, SANDSTN.z - 8, 0, people.map((p) => ({ x: p.x, z: p.z })));
  say("Dusty", "You're in your pickup. When a truck gets a marker over it, drive to it, get out and press E.", false, 8);
}
uses.push({ first: true, x: PUMPROW.x + 1, z: PUMPROW.z, r: 2.8, label: () => (phase === "pumprow" ? "Take over the pump row" : "Run the pump row again"), act: runPumps, ok: () => phase !== "sign" && phase !== "wireline" && phase !== "manifold" });
uses.push({ x: 16, z: 75.4, r: 2.6, label: () => (phase === "sandtrucks" ? "Start the sand truck run" : "Run the sand trucks again"), act: briefSand, ok: () => !sand.active && phase !== "sign" && phase !== "wireline" && phase !== "manifold" && phase !== "pumprow" });
/** a sand truck in trouble close to the pickup you are driving */
function cabTruck(): number { if (!sand.active || cars.active?.kind !== "truck") return -1; const c = cars.active; let best = -1, bd = 14; for (let i = 0; i < 12; i++) { const t = sand.truck(i); if (t?.state !== "trouble") continue; const d = Math.hypot(t.x - c.x, t.z - c.z); if (d < bd) { bd = d; best = i; } } return best; }
let cabWarned = -1;
/** what E does from the driver's seat next to a truck in trouble: towing from the cab, everything else on foot */
function cabLabel() {
  const i = cabTruck(); if (i < 0) { cabWarned = -1; return ""; }
  const t = sand.truck(i)!;
  if (t.trouble === "stuck") return sand.run?.work?.id === i ? "Towing... stay close" : "Hook the tow strap from the cab";
  if (cabWarned !== i) { cabWarned = i; toast("GET OUT OF THE TRUCK", "Press E to step out, then walk up to that driver."); }
  return "GET OUT OF THE TRUCK to help (E)";
}
for (let i = 0; i < 12; i++) uses.push({ get x() { return sand.truck(i)?.x ?? 9999; }, get z() { return sand.truck(i)?.z ?? 9999; }, r: 9, label: () => sand.label(i, pickupAt()), act: () => sand.use(i, pickupAt()), ok: () => sand.truck(i)?.state === "trouble" });
// ---------------- side missions ----------------
const ORDER: Phase[] = ["sign", "wireline", "manifold", "pumprow", "sandtrucks", "pump"];
const ALL_SIDES = new URLSearchParams(location.search).has("allsides");      // for trying them out
/** how far into the shift you are: 2 after wireline, 3 after the manifold, 6 once the first pair is pumped */
const progress = () => (phase === "pump" || phase === "order" || phase === "lineup" || phase === "volcano" || phase === "after" ? (stageNo > 1 ? 6 : 5) : ORDER.indexOf(phase));
/** side missions come over the radio one at a time, well apart, and never on the heels of another card (seconds of play) */
const SIDE_GAP = 150, AFTER_JOB = 60;
let sideWait = AFTER_JOB;
const sideQueue: SideMission[] = [];
/** reveal the side missions you have got to: all at once and quietly on loading a save, otherwise queued for the radio */
function announce(call: boolean) {
  if (!call) sideQueue.length = 0;
  for (const m of SIDE_MISSIONS) {
    const on = ALL_SIDES || progress() >= m.at;
    if (!call || !on) m.announced = on;
    else if (!m.announced && !sideQueue.includes(m)) sideQueue.push(m);
  }
  sideQueue.sort((a, b) => a.at - b.at);
}
/** count down to the next call; it only goes out while you are on foot with nothing else going on */
function dripSides(dt: number) {
  if (!started || over || paused || cardOpen) return;
  sideWait -= dt;
  if (tornado.active || sideWait > 0 || !sideQueue.length || phase === "volcano" || busy() || cars.active || side.active || sand.active || drone.active) return;
  const m = sideQueue.shift()!; m.announced = true; sideWait = SIDE_GAP;
  say(m.who, m.call, false, 7); sideCard(m);
}
/** the ACTIVATE / LATER card for a side mission the radio just announced; it waits for anything else on screen */
function sideCard(m: SideMission) {
  if (!started || over) return;
  if (busy() || cars.active || side.active || sand.active) { setTimeout(() => sideCard(m), 1500); return; }
  cardOpen = true; freeze(true);
  const close = () => { cardOpen = false; sideWait = SIDE_GAP; freeze(false); if (!isTouch) player.lock(); };
  showSideCard(m, () => { sideOn = m; close(); toast("SIDE MISSION", `${m.title}. Follow the yellow beam.`); }, () => { close(); toast("LATER", "Activate it from SIDE MISSIONS in the pause menu."); });
}
function sideScore(m: SideMission, score: number) {
  ms.sides[m.id] = Math.max(ms.sides[m.id] ?? 0, score); save();
  visit(m.id); if (SIDE_MISSIONS.every((s) => visited().includes(s.id))) award("tourist");
}
const drone = new DroneJob(scene, () => hump.swimmer(), (t) => say("Buck", t, false, 5), () => sfx.good());
const side = new SideJobs({ scene, player, where, driving: () => !!cars.active, busy: () => paused || standing || perfOpen || cardOpen || !$("panel").hidden || hole.visible || !!phone?.open, people, toast, say: (who, t) => say(who, t, false, 6) });
/** the side mission you activated from the pause menu: the yellow beam points at it until you start it */
let sideOn: SideMission | null = null;
function startSide(m: SideMission) {
  sideOn = null;
  if (m.id === "hours") { sideOn = m; toast("SHOW YOUR WORK", "Recalculate at the data van computer, or the one in your trailer."); return; }
  if (m.id === "drone") {
    if (drone.active || !cars.flyDrone()) return;
    drone.start((score, line) => { if (cars.active) cars.exit(); if (score !== null) { sideScore(m, score); toast("SIDE MISSION DONE", `${fmt(score)} points. ${line}`); } else toast("SIDE MISSION", line); });
    return;
  }
  if (side.active) side.quit();
  side.start(m.id, (score, line) => { if (score !== null) { sideScore(m, score); sfx.good(); toast("SIDE MISSION DONE", `${fmt(score)} points. ${line}`); } else toast("SIDE MISSION", line); });
}
for (const m of SIDE_MISSIONS.filter((s) => s.id !== "hours")) uses.push({ first: true, x: m.x, z: m.z, r: m.r, label: () => (m.announced ? `Side mission: ${m.title}` : "Side mission: ???"), act: () => { if (!m.announced) { say("Radio", "Something is going to happen out here. Not yet."); return; } if (side.active === m.id) { toast("ALREADY ON IT", m.title + " is running. X quits it."); return; } panel(m.site, m.title, `<p>${m.blurb}</p><p><b>How it works:</b> ${SIDE_HOW[m.id] ?? ""}</p>${ms.sides[m.id] !== undefined ? `<p class="dim">Your best: ${fmt(ms.sides[m.id])} points.</p>` : ""}`, [{ label: "Start", cls: "green", run: () => startSide(m) }, { label: "Not yet", cls: "alt" }]); }, ok: () => !!m.announced && phase !== "sign" && !drone.active && side.active !== m.id });   // no prompt until the radio calls it in (the pond is just fishing until then)
uses.push(...side.uses);
// the pond can be fished any time you are at its edge, whatever the radio has or has not said (anything closer, the flamingo included, comes first)
{ const bank = () => Math.hypot(Math.max(Math.abs(player.pos.x - POND.x) - POND.w / 2, 0), Math.max(Math.abs(player.pos.z - POND.z) - POND.d / 2, 0));
  uses.push({ get x() { return player.pos.x + (bank() <= 6 ? 4.9 : 999); }, get z() { return player.pos.z; }, r: 5, label: () => "Fish the frac pond", ok: () => !cars.active && !side.active, act: () => startSide(SIDE_MISSIONS.find((m) => m.id === "pond")!) }); }
uses.push({ x: MANIFOLD.x, z: MANIFOLD.z, r: 3.6, label: () => (phase === "manifold" ? "Work the valve skids" : "Run the valve skids again"), act: runManifold, ok: () => phase !== "sign" && phase !== "wireline" });
uses.push({ x: WIRELINE.x, z: WIRELINE.z, r: 3.4, label: () => (phase === "wireline" ? "Go in the wireline cab" : "Run the perf job again"), act: runWireline, ok: () => phase !== "sign" });
for (const p of people) { let n = 0; uses.push({ x: p.x, z: p.z, r: p.key === "pettibone" ? 7 : 2.6, label: () => "Talk to " + p.name, act: () => say(p.name, p.lines[n++ % p.lines.length]), ok: () => !(p.key === "bernice" && phase === "sign") && !(p.key === "red" && phase === "lineup") }); }
uses.push({ x: VAN.x, z: VAN.z, r: 1.4, label: () => (phase === "pump" ? "Sit down at HoleTruth" : phase === "volcano" ? "Sit down at HoleTruth: the finale" : phase === "after" ? "Replay the finale" : "Data van"),
  act: () => { if (phase === "after" && vanReplay && hole.stage) { freeze(true); hole.show(); } else if (phase === "after") { panel("The finale", "Replay Mount Pettibone?", "<p>She will wake up again. Your best finale score stays unless you beat it.</p>", [{ label: "Wake her up", cls: "green", run: () => startFinale(true) }, { label: "Just pump a stage", run: replayVan }, { label: "Not now", cls: "alt" }]); } else if (phase === "pump" || phase === "volcano") { if (phase === "volcano" && !hole.stage) hole.start(["3H", "4H"], 4, true); freeze(true); hole.show(); } else say("Buck", phase === "sign" ? "Sign in first. Bernice. Gate. In the box." : "Not yet. Finish your other jobs first. Then the van."); } });
uses.push({ x: VAN.x, z: 11.6, r: 1.4, label: () => "Look over the screens", act: vanWall });
uses.push({ x: DESKS.laptop.x, z: DESKS.laptop.z, r: 1.8, label: () => "Use your computer", act: () => computer("trailer") });
uses.push({ x: DESKS.vanpc.x, z: DESKS.vanpc.z, r: 1.3, label: () => "Figure the pumping hours", act: () => computer("van") });
uses.push({ x: DESKS.classic.x, z: DESKS.classic.z, r: 1.7, label: () => "Play the old computer", act: () => { openJob2D(); } });
uses.push({ x: DESKS.safety.x, z: DESKS.safety.z, r: 1.8, label: () => "Check the safety computer", act: safetyLog });
uses.push(...cars.uses);
for (const a of accs) uses.push({ x: a.x + 2.6, z: a.z, r: 3.2, label: () => (phase === "lineup" ? "Call a handle" : "Look at the accumulator"), act: () => accumulator(a.wells!) });
const spot = (id: string, dx: number, dz: number, r: number, label: string, who: string, lines: string[]) => quip(item(id).x + dx, item(id).z + dz, r, label, who, lines);
spot("porta", 0, 1.6, 2.6, "Consider the porta-john", "Porta-john", ["Frac crews work 24 hours. So does this. Nobody cleans it on either shift.", "Hold your breath and trust nothing.", "Somebody has been in there since stage one.", "The only reading material is a safety meeting sign-in sheet. It is not for reading.", "A sign says PLEASE AIM. Someone has added: WITH WHAT CONFIDENCE."]);
spot("pumpsW", -7, 0, 4, "Listen to the pumps", "Frac pumps", ["Twenty pumps. Eighteen running, one being repacked, one being discussed.", "Each one is louder than your last review."]);
spot("tank", 0, -11, 4, "Admire the tank", "Water tank", ["Nine thousand barrels a stage, in a desert. Do not do the math.", "There is a sign about swimming. It is there for a reason with a first name."]);
spot("frrow", 6.5, 0, 4, "Read a label", "Friction reducer", ["Slick Stuff. Makes water slippery. Makes the walkway slippery. Makes invoices slippery.", "Bucket test due. The bucket is missing."]);
spot("blender", 0, -4, 4, "Peer into the blender", "Blender", ["Sand, water, chemicals. Same recipe as the break room coffee.", "Something in the hopper has fur."]);
spot("sandA", 0, -6, 5, "Look up at the sand", "Sand", ["400,000 pounds a stage, to hold open a crack thinner than a tortilla.", "Wear the mask. Your lungs are not a proppant target."]);
spot("cng", -8, 0, 4, "Check the gas trailers", "Big Al Gas", ["You have your choice of gas supplier: Big Al, or Big Al.", "Trailer 4 says empty. Trailer 4 has said empty since Tuesday."]);
quip(24.8, 19.4, 1.6, "Pour a coffee", "Coffee", ["It has been on since rig up. It is load-bearing now."]);
spot("guns", 6, 0, 4, "Read the explosives sign", "Gun trailer", ["Phones off. Radios off. Whoever is texting can stop."]);
spot("pumpdown", 7.5, 0, 4, "Look at pump-down", "Pump-down", ["Six pumps whose whole job is to push a plug somewhere, and not too hard.", "Too fast and you pump the tools off the line. Then you are fishing."]);
spot("crane1", 0, -5, 4, "Look up the crane", "Crane", ["Hook lowers the lubricator like a sleeping baby. Onto a well."]);
spot("shops", -5.5, 0, 4, "Knock on a shop trailer", "Shop", ["A voice says the part is on order. You did not name a part."]);
// Watts-Up and the arc frac
quip(ARC.bale.x, ARC.bale.z + 5, 7, "Peek behind the hay bales", "Behind the bales", ["Capacitor banks the size of a truck, humming. A sticker says TRADE SECRET, KEEP BEHIND HAY."]);
quip(ARC.sign.x + 3, ARC.sign.z, 6, "Read the sign", "Watts-Up", ["No water, no sand, no pumps. The investors have not asked about the oil."]);
quip(ARC.well.x + 4, ARC.well.z, 4, "Inspect the well", "The well", ["It is warm. It smells like a toaster. Surface pressure: surprised.", "Honestly, shocking. Every bit of it."]);
uses.push({ x: ARC.button.x, z: ARC.button.z, r: 2.6, label: () => "Press the DO NOT button", act: () => { land.strike(); say("Sterling", "That button is for investors only! ...Did you like it, though?", false, 6); } });
// out around the section
const out = (p: { x: number; z: number }, r: number, label: string, who: string, lines: string[]) => quip(p.x, p.z, r, label, who, lines);
uses.push({ get x() { return flamingoAt[0]; }, get z() { return flamingoAt[1]; }, r: 5, label: () => "Catch the flamingo", ok: () => land.flamingoHere() && !cars.active, act: () => { land.catchFlamingo(); award("flamingo"); if (!wearingIt("flamingo")) wear("flamingo"); dress(player.body, unlocked()); sfx.good(); say("Smoothie", "You caught the flamingo. It is around your waist now. The pond is just a pond.", false, 7); } });
out(SPOTS.pond, 7, "Look at the frac pond", "Frac pond", ["Something rings the surface. It is not saying what it is.", "The pond has been here longer than the lease."]);
out(SPOTS.mine, 9, "Look at the sand mine", "Local sand", ["A mountain of sand, half a mile from a location waiting on sand."]);
out({ x: SPOTS.wet.x, z: SPOTS.wet.z - 9 }, 6, "Squeeze a handful", "Wet sand", ["It holds a snowball shape. Your blender does not want a snowball.", "Eight percent moisture. You are buying water at sand prices, to add to water."]);
out({ x: SPOTS.rocks.x, z: SPOTS.rocks.z - 5 }, 5, "Pick up a rock", "Oversize", ["Technically proppant. It would prop one perforation open, from the outside.", "This one has a name on it. It has been through two blenders."]);
let jar = 0;
const JARS = [["Drinking water", 4, "Somebody brought their own water to the sand lab."], ["Wash plant outlet", 380, "Chocolate milk. The sand is rinsing in it."], ["Today's load", 610, "You cannot see your thumb through it. The ticket says PASS."], ["Today's load, shaken less", 195, "Passes if nobody touches the jar."]] as const;
uses.push({ x: SPOTS.qc.x, z: SPOTS.qc.z - 1.4, r: 2.4, label: () => "Run a turbidity test", act: () => { const [name, ntu, note] = JARS[jar++ % JARS.length]; panel("Sand QC lab", `${ntu} NTU`, `<p><b>${name}.</b> ${note}</p><p class="dim">The spec says 250 or less. Cloudy water means fines, and fines plug the proppant pack you are paying for.</p>`, [{ label: "Next jar", cls: "alt", keep: true, run: () => uses.find((u) => u.label() === "Run a turbidity test")!.act() }, { label: ntu > 250 ? "Sign it anyway? No." : "Fine", cls: "green" }]); } });
out(SPOTS.jacks, 8, "Watch the pumpjacks", "Offset wells", ["Six old wells nodding along. They have heard about your frac and they are worried."]);
out(SPOTS.goats, 12, "Address the goats", "Goat", ["Meh.", "The goat has reviewed your treatment plot and eaten it."]);
out(SPOTS.windmill, 7, "Check the stock tank", "Solar pump", ["The solar pump is waiting for better weather. The goats are waiting for the solar pump."]);
out({ x: SPOTS.solar.x - 12, z: SPOTS.solar.z - 31 }, 6, "Read the output meter", "Solar farm", ["Four watts. Enough to charge one phone, slowly, if nobody looks at it.", "It was making twelve watts until a tumbleweed parked on it.", "Great news from the manager: the diesel backing it up is running perfectly."]);
quip(DESKS.counter.x, DESKS.counter.z, 2, "Buy a burrito", "Cashier", ["That'll be eleven dollars. The lamp is extra.", "Receipt says steak. You're welcome."]);
out(SPOTS.tower, 8, "Look up at the water tower", "Water tower", ["Population 11. Frac crew on location: 74. They are not counting you."]);
quip(item("musterA").x, item("musterA").z, 3, "Stand at muster", "Muster", ["In an emergency, gather here. In a lunch emergency, also here."]);

let near: Use | null = null;
function useNear() { if (busy()) return; sfx.init(); if (side.holdsE) { if (isTouch) side.tap(); return; }
  { const i = cabTruck(); if (i >= 0 && sand.truck(i)!.trouble === "stuck") { sand.use(i, pickupAt()); return; } } if (cars.active) cars.exit(); else near?.act(); }
let touchLabel: string | null = null;   // what the USE button would do right now (null: nothing in reach)
let touch: TouchControls | null = null;
if (isTouch) { touch = new TouchControls(player, { interact: useNear, togglePause: (on) => togglePause(on), nearestLabel: () => touchLabel }); releaseTouch = () => touch!.release(); }
window.addEventListener("keydown", (e) => {
  if (e.repeat || busy()) return;
  if (e.code === "KeyE") useNear();
  if (e.code === "AltLeft" || e.code === "AltRight") { e.preventDefault(); player.unlock(); }   // your cursor back, without pausing
});
canvas.addEventListener("click", () => { if (!busy() && !isTouch) player.lock(); });
window.addEventListener("mousedown", (e) => { if (e.button !== 0 || !player.locked || busy() || cars.active) return; if (phone!.held === "phone") phone!.call(); else if (phone!.held === "wedge" || phone!.held === "driver") golf.swing(); else useNear(); });
window.addEventListener("resize", () => engine.resize());
for (const ev of ["gesturestart", "gesturechange", "gestureend"]) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });

// ---------------- title, story, saves ----------------
const title = new TitleScene(scene, engine, hemi, sun, player.cam);
title.onSky = (on) => { sky.night(0, true); sky.storm(on); };   // the rolling storm deck over the title, fair weather out on location
title.onThunder = () => setTimeout(() => sfx.thunder(), 400);
loadStep(100);
$("loading").hidden = true; $("intro").hidden = false; freeze(true); title.start();
/** the animated controls, at the start of a new game: it waits underneath */
function teachControls() {
  cardOpen = true; freeze(true);
  showControls(isTouch, () => { cardOpen = false; freeze(false); if (!isTouch) player.lock(); });
}
function begin(n: number, cont: boolean) {
  slot = n;
  const s = cont ? loadSlot(n) : null;
  if (s) { stageNo = s.stageNo; cost = s.cost; sig = s.sig; redHits = s.redHits; jobMin = s.jobMin ?? 0; incidents = s.incidents ?? 0; lastIncDay = s.lastIncDay ?? 0; morale = s.morale ?? 62; log = s.log ?? []; troubles = s.troubles ?? []; if (s.ms) ms = { ...ms, ...(s.ms as typeof ms) }; hourStep = ms.hourStep ?? 0; if (s.signed) { phase = (s.phase as Phase | undefined) ?? "wireline"; if (phase === "order" || phase === "lineup") phase = "pump"; player.body.setPPE(true); player.teleport(30, 0.3, -2, -0.75); if (phase === "pump" && stageNo <= SHIFT_STAGES) hole.start(pairFor(stageNo), stageNo); } star = !!s.star; }   // continue exactly where you were: sign in, wireline, manifold or the data van
  announce(false); dress(player.body, unlocked());
  title.stop(); $("intro").hidden = true; $("hud").hidden = false; document.body.classList.add("playing"); started = true; phone!.repaint(); rooms.setDays(incidents ? day() - lastIncDay : daysSafe()); freeze(false); if (!isTouch) player.lock();
  if (!s) { save(); teachControls(); }
  setTimeout(introduce, 1600);
  if (stageNo > SHIFT_STAGES && phase === "pump") stageNo = SHIFT_STAGES;   // a save from when the shift had a third stage: finish the last one
  if (phase === "volcano" || (stageNo > SHIFT_STAGES && phase !== "after")) { resumeFinale(); return; }
  if (phase === "after") { mountain(false, true); say("Radio", "Welcome back. Mount Pettibone is quiet. Side missions are open, and you can replay the finale from the data van.", false, 7); return; }
  say("Radio", s?.signed ? "Welcome back to the pad." : isTouch ? "Left thumb walks, right thumb looks. Walk up to the gate shack." : "WASD to walk, mouse to look, E to use. Walk up to the gate shack.");
}
$<HTMLButtonElement>("contBtn").disabled = ![1, 2, 3].some((n) => loadSlot(n));
const startIn = (n: number, cont: boolean) => { if (cont) begin(n, true); else { title.stop(); $("intro").hidden = true; playStory(() => begin(n, false)); } };
$("startBtn").onclick = () => { sfx.init(); sfx.click(); openSlots({ game: "frac", mode: "new", start: startIn }); };
$("contBtn").onclick = () => { sfx.init(); sfx.click(); openSlots({ game: "frac", mode: "continue", start: startIn }); };
// the page reloaded to switch to another slot: carry on into it
resumeRestart("frac", (n, cont) => { sfx.init(); startIn(n, cont); });
$("vanbtn").onclick = () => openVanWall(vanData, () => {});
$("hsBtn").onclick = () => { sfx.init(); sfx.click(); openHighScores(); };
$("hubBtn").onclick = () => { sfx.init(); sfx.click(); location.href = "../"; };   // back to the RCMH 2 title (the site root)
$("fbBtn").onclick = () => { sfx.init(); sfx.click(); openFeedback(); };
window.addEventListener("keydown", (e) => { if (!$("intro").hidden && !e.repeat && !document.getElementById("tmenu") && (e.code === "Enter" || e.code === "Space")) { e.preventDefault(); $("startBtn").click(); } });

// ---------------- pause ----------------
/** the status line and the job you are on, at the top of the pause screen */
function pauseHeader() {
  $("pstat").innerHTML = `DAY ${day()} · ${hhmm()}<br/>STAGE ${Math.min(stageNo, SHIFT_STAGES)} · $${fmt(cost)}`;
  const id = (phase === "order" || phase === "lineup" ? "pump" : phase) as MissionId, mm = (["sign", "wireline", "manifold", "pumprow", "sandtrucks", "pump"] as string[]).includes(id) ? mission(id) : undefined;
  $("pjob").innerHTML = sideOn || side.active ? `SIDE MISSION<br/>&gt; ${sideOn?.title ?? ""}` : mm ? `${mm.title.toUpperCase()}<br/>&gt; ${deferred ? "Activate it from the book below" : mm.how}` : phase === "volcano" ? "MOUNT PETTIBONE<br/>&gt; Get to the data van and sit down at HoleTruth" : "NO ACTIVE JOB";
}
function togglePause(on: boolean) {
  if (!started || paused === on) return;
  paused = on; $("pause").hidden = !on;
  if (on) { player.enabled = false; player.unlock(); player.keys.clear(); releaseTouch(); pauseHeader(); renderPause($("pbody"), { dress: () => dress(player.body, unlocked()), sides: ms.sides, storm: (ms.storm || phase === "after") && !tornado.active && !sand.active && !side.active ? () => { togglePause(false); startTornado(); } : null, replay: phase === "after" ? { van: () => { togglePause(false); replayVan(); }, finale: () => { togglePause(false); startFinale(true); } } : null, current: (phase === "order" || phase === "lineup" ? "pump" : phase) as MissionId, deferred, touch: isTouch, shift: ms, vanScore: ms.vanScore, vanStages: ms.vanStages, activate: () => { deferred = false; sideOn = null; togglePause(false); introduce(); }, sideOn: sideOn?.id ?? null, goSide: (id: string) => { sideOn = SIDE_MISSIONS.find((m) => m.id === id) ?? null; togglePause(false); if (sideOn) toast("SIDE MISSION", `${sideOn.title}. Follow the yellow beam.`); }, quitSand: sand.active ? () => { togglePause(false); sand.quit(); } : null }); }
  else if ($("panel").hidden && !hole.visible && !phone!.open) { player.enabled = true; if (!isTouch) player.lock(); }
}
$("pResume").onclick = () => togglePause(false);
$("pSound").onclick = () => { sfx.init(); sfx.setMuted(!sfx.muted); setMuted(sfx.muted); $("pSound").textContent = sfx.muted ? "SOUND: OFF" : "SOUND: ON"; };
$("pQuit").onclick = () => location.reload();
$("pSwitch").hidden = false; $("pSwitch").onclick = () => { sfx.init(); sfx.click(); save(); location.href = "../drill/"; };   // over to the other half (this run is saved first)
window.addEventListener("keydown", (e) => { if (!e.repeat && (e.code === "Escape" || e.code === "KeyP") && !hole.visible && !perfOpen && !cardOpen && $("panel").hidden && !phone!.open) togglePause(!paused); });
player.onLockLost = () => { if ($("panel").hidden && !hole.visible && !perfOpen && !cardOpen && !phone!.open) togglePause(true); };
// a job or a box on screen looks after itself: pausing the pad underneath it would leave PAUSED up, with the mouse locked, when it closes
document.addEventListener("visibilitychange", () => { if (document.hidden && $("panel").hidden && !hole.visible && !perfOpen && !cardOpen && !phone!.open) togglePause(true); });

// ---------------- shadows ----------------
const sg = new ShadowGenerator(isTouch ? 1024 : 2048, sun);
if (isTouch) sg.usePoissonSampling = true; else sg.usePercentageCloserFiltering = true;
sg.bias = 0.0006; sg.normalBias = 0.02; sg.transparencyShadow = false;
pad.merged.forEach((m) => sg.addShadowCaster(m)); cars.casters.forEach((m) => sg.addShadowCaster(m));
player.body.setShadow(sg); people.forEach((p) => p.h.setShadow(sg));

// ---------------- the neighbors' lightning ----------------
let shocked = false;
let rebooted = false;
land.onStrike = (d) => {
  if (!started) return;
  if (d < 260) setTimeout(() => sfx.thunder(), Math.min(700, d * 2.5));
  // somebody has to say it, the first time you see the arc frac up close
  if (!shocked && started && !busy() && player.pos.x < -145 && Math.abs(player.pos.z) < 60) { shocked = true; say("Buck", "Well. I have seen a lot of fracs. That one is shocking.", false, 7); }
  if (!rebooted && hole.live && d > 150) { rebooted = true; setTimeout(() => say("Preston", "Watts-Up just fired and HoleTruth rebooted. My model thinks it is 1970.", true), 1200); }
};

// ---------------- what shows up in the sand ----------------
const SAND_TROUBLE: [string, boolean][] = [
  ["Rock in the hopper. A big one. Sand is off while I fish it out. Bring it back when you're ready.", true],
  ["That load is wet. It's coming off the belt in clods. Watch your concentration.", false],
  ["QC says the turbidity on this sand is 600. I say don't look at it.", false],
  ["There's a glove in the sand. Just the glove. I checked.", false],
  ["Screen at the mine had a hole. We're getting gravel. Sand is off, boss, clearing the auger.", true],
];
let sandStage = 0, sandWait = 0;
function sandTrouble(dt: number) {
  const s = hole.stage;
  if (!s || s.done || s.ppa < 0.5) return;
  if (sandStage !== stageNo) { sandStage = stageNo; sandWait = 12 + Math.random() * 25; }
  if (sandWait <= 0) return;
  sandWait -= dt;
  if (sandWait > 0) return;
  const [text, jams] = SAND_TROUBLE[(Math.random() * SAND_TROUBLE.length) | 0];
  say("Smoothie", text, jams, 9);
  if (jams) { const sl = $<HTMLInputElement>("sand"); sl.value = "0"; sl.dispatchEvent(new Event("input")); }
}

// ---------------- the key card (desktop, bottom left): what the keys do right now ----------------
const keyCard = new KeyCard({
  storageKey: "pp.keys.hidden",
  canToggle: () => started && $("pause").hidden && !document.body.classList.contains("modal"),
  context: () => {
    if (!started || isTouch || !player.enabled || !$("pause").hidden || document.body.classList.contains("modal")) return null;
    const v = cars.active; return v ? (v.kind === "drone" ? "drone" : "truck") : "foot";
  },
  cards: {
    foot: { title: "On foot", groups: [["Move", [["W A S D", "walk"], ["SHIFT", "run"], ["SPACE", "jump"]]], ["Do", [["E", "use"], ["Q", "switch item"], ["1 0", "phone, hands"]]], ["Look", [["V", "camera"], ["ESC", "pause"]]]] },
    truck: { title: "Your truck", groups: [["Drive", [["W A S D", "gas, brake, steer"], ["SPACE", "handbrake"]]], ["Do", [["V", "camera"], ["E", "get out"]]]] },
    drone: { title: "Drone", groups: [["Fly", [["W A S D", "fly"], ["MOUSE", "aim"], ["SPACE", "climb"], ["SHIFT", "descend"]]], ["Do", [["V", "camera"], ["E", "send home"]]]] },
  },
});

// ---------------- every frame ----------------
let clock = 0, inRed = false, foundTruck = false;
let here = "THE PAD", paintT = 0;
const areaAt = (x: number, z: number) => x < -140 && Math.abs(z) < 70 ? "WATTS-UP COMPLETIONS" : x < -80 && z > 60 && z < 135 ? "THE FRAC POND" : z > 190 && x < 80 ? "LOCAL SAND CO." : x > 80 && z > 135 ? "SUNBEAM RANCH SOLAR" : x > 100 && z > 40 && z <= 135 ? "THE PETTIBONE PLACE" : x > 125 && z <= 40 && z > -80 ? "OFFSET FIELD" : x > 45 && x < 100 && z < -175 ? "STOP-N-FLOWBACK" : x > -75 && x < 75 && z > -95 && z < 105 ? "THE PAD" : "";
const beacon = buildBeacon(scene);
/** the achievements still to get on whatever you are doing now, under the job title and in the data van's header */
let goalsShown = "";
function paintGoals() {
  const side1 = side.active ?? (sideOn && !sand.active ? sideOn.id : null);
  const key = sand.active ? "sandtrucks" : side1 ? side1 : deferred || phase === "after" ? "" : phase === "order" || phase === "lineup" ? "pump" : phase;
  const html = goalsHTML(key, !!side1), van = goalsHTML(phase === "volcano" ? "volcano" : "pump");
  if (html + "|" + van === goalsShown) return;
  goalsShown = html + "|" + van; $("g-ach").innerHTML = html; $("v-ach").innerHTML = van;
}
function hud(dt: number) {
  paintGoals();
  keyCard.update();
  const g = goal();
  $("g-count").textContent = (sideOn || side.active) && !sand.active ? "Side mission" : phase === "sign" ? "Main mission 1 of 6" : phase === "wireline" ? "Main mission 2 of 6" : phase === "manifold" ? "Main mission 3 of 6" : phase === "pumprow" ? "Main mission 4 of 6" : phase === "sandtrucks" ? "Main mission 5 of 6" : `Main mission 6 of 6 · stage ${Math.min(stageNo, SHIFT_STAGES)} of ${SHIFT_STAGES}`; $("g-title").textContent = g.title; $("g-text").textContent = g.text;
  status({ stage: String(Math.min(stageNo, SHIFT_STAGES)), clock: hhmm(), day: day(), cost: "$" + fmt(cost), morale: Math.round(morale), incidents });
  const s = hole.stage;
  $("mini").innerHTML = s ? s.wells.map((w, i) => `<div style="--c:${WELL_COLORS[hole.lineup[i]]}"><b>${hole.lineup[i]}</b>${fmt(w.well.pressure)} psi · ${fmt(w.well.rate)} bpm · ${w.well.ppaPerf.toFixed(1)} ppa</div>`).join("") : "";
  const area = areaAt(player.pos.x, player.pos.z); if (area && area !== here) { here = area; district(area); }
  paintT -= dt; if (paintT <= 0 && (Math.hypot(player.pos.x - VAN.x, player.pos.z - VAN.z) < 30 || Math.hypot(player.pos.x - DESKS.laptop.x, player.pos.z - DESKS.laptop.z) < 20)) { paintT = 0.4; vanScreens(); }
  // waypoint
  const pin = $("pin"), d = Math.hypot(g.at.x - player.pos.x, g.at.z - player.pos.z);
  const vp = player.cam.viewport.toGlobal(window.innerWidth, window.innerHeight);
  const p = Vector3.Project(new Vector3(g.at.x, 3.2, g.at.z), Matrix.Identity(), scene.getTransformMatrix(), vp);
  const to = new Vector3(g.at.x - player.cam.position.x, 0, g.at.z - player.cam.position.z), ahead = Vector3.Dot(to, player.cam.getForwardRay().direction) > 0;
  const mx = 40, my = 120, off = !ahead || p.x < mx || p.x > window.innerWidth - mx || p.y < my || p.y > window.innerHeight - my;
  let x = p.x, y = p.y;
  if (off) { const turn = Math.atan2(g.at.x - player.pos.x, g.at.z - player.pos.z) - player.yaw; x = Math.sin(turn) > 0 ? window.innerWidth - mx : mx; y = window.innerHeight * 0.45; }
  pin.style.transform = `translate(${Math.max(mx, Math.min(window.innerWidth - mx, x))}px, ${Math.max(my, Math.min(window.innerHeight - my, y))}px) translate(-50%,-50%)`;
  pin.hidden = d < 3 || drone.active; pin.classList.toggle("edge", off);
  beacon.update(g.at.x, g.at.z, (!deferred || !!sideOn || !!side.active) && !drone.active && d >= 2.5, clock);
  pin.innerHTML = `<em>${g.title}</em><i></i><span>${off ? (x > window.innerWidth / 2 ? "› " : "‹ ") : ""}${Math.round(d * 3.281)} ft</span>`;
  // what is in reach
  near = null; let best = 1e9;
  for (const u of uses) { const raw = Math.hypot(u.x - player.pos.x, u.z - player.pos.z), dd = raw - (u.first ? 100 : 0); if (raw < u.r && dd < best && (!u.ok || u.ok())) { best = dd; near = u; } }
  const label = cars.active ? (busy() ? "" : cabLabel()) : near && !busy() ? near.label() : "";
  $("itembar").hidden = !!cars.active;
  $("prompt").hidden = !label; $("prompt-label").textContent = label;
  touchLabel = label || (cars.active ? "" : null); touch?.update();
}
/** the crew pumps behind you while you work the valves, the pump row and the sand; in the van it is you pumping */
const crewPumping = () => started && (hole.live || phase === "manifold" || phase === "pumprow" || phase === "sandtrucks");
let wasPumping = false, grace = 0;
function redZones(dt: number) {
  const live = crewPumping() && !standing;
  for (const z of pad.zones) z.mesh.setEnabled(live && (z.id === "wells" || z.id === "iron"));   // one area: everything under pressure, whichever well is up
  $("redbadge").hidden = !live || !!cars.active && cars.active.name.includes("Drone");
  const p = player.pos;
  const inside = live && !(cars.active && cars.active.name.includes("Drone")) && p.y < 4 && pad.zones.some((z) => z.mesh.isEnabled() && p.x > z.x0 && p.x < z.x1 && p.z > z.z0 && p.z < z.z1);
  if (live && !wasPumping && !standing) { toast("PUMPS ARE ON", "The red zone is live. Walk around it."); if (inside) { grace = 5; say("Buck", "We are pumping and you are standing in it. You have five seconds.", true); } }
  wasPumping = crewPumping();
  if (grace > 0) { if (!inside) { grace = 0; inRed = false; return; } grace -= dt; if (grace > 0) return; inRed = false; }
  if (inside && !inRed && !busy()) {
    redHits++; sfx.horn();
    incident("Near miss: in the red zone while pumping.", 25_000);
    standDown("NEAR MISS", `${redHits > 1 ? "Again. " : ""}You walked into the red zone while we were pumping. If a line had let go, we would be having a very different meeting.`, 45);
  }
  inRed = inside;
}
engine.runRenderLoop(() => {
  const dt = Math.min(0.05, engine.getDeltaTime() / 1000);
  clock += dt;
  if (!paused) { if (!title.running) { player.update(dt); cars.update(dt); if (started) jobMin += dt; } if (!standing) { hole.update(dt); if (started) sandTrouble(dt); if (sand.active) sand.update(dt, ...where()); if (side.active) side.update(dt); } dripSides(dt); golf.update(dt); if (drone.active) drone.update(dt, cars.active ? { x: cars.active.x, z: cars.active.z, alt: cars.active.alt, yaw: cars.active.yaw } : null); }
  title.update(dt);
  { const c = cars.active; if (c && c.kind === "truck") { if (c.air && !wasAir) { airOnPile = pileHeight(c.x, c.z) > 0.4; airFor = 0; } if (c.air) airFor += dt; if (!c.air && wasAir && airOnPile && airFor >= 0.6) award("ramp"); wasAir = c.air; } else wasAir = false; }   // off the top of a sand pile and back down
  { const c = cars.active; if (!foundTruck && c && c.kind === "drone" && Math.hypot(c.x - LOST.x, c.z - LOST.z) < 55) { foundTruck = true; sfx.good(); toast("FOUND SOMETHING", "The lost sand truck."); say("Dusty", "Is that my truck? Is he in a lawn chair? Tell him he is still on the clock.", false, 8); } }
  { const c = cars.active; if (c && c.kind === "drone" && c.alt <= HUMP.height - 13 && c.alt >= HUMP.height - 70 && Math.hypot(c.x - HUMP.x, c.z - HUMP.z) < HUMP.top / 2 + 2) { award("lava"); toast("DRONE IN THE LAVA", "It lasted about a second. You are out of it, and it flies itself home."); sfx.thud(); const f = $("flash"); f.classList.remove("on"); void f.offsetWidth; f.classList.add("on"); cars.exit(); } }   // down into the crater and onto the lake (not just flying high over it)
  if (shakeT > 0 && !paused) { shakeT -= dt; const k = shakeAmp * Math.min(1, shakeT); player.cam.position.x += (Math.random() - 0.5) * k; player.cam.position.y += (Math.random() - 0.5) * k * 0.7; } else if (shakeT <= 0) shakeAmp = 0;
  // early clues: from the pump row on, the ground now and then moves, and nobody wants to talk about it
  if (started && !paused && !over && !busy() && phase !== "volcano" && phase !== "after" && progress() >= 3) { tremorAt -= dt; if (tremorAt <= 0) { tremorAt = 200 + Math.random() * 180; shakeCam(1.4, 0.035); const q = ["Did the ground just move?", "That is the third one this week.", "Preston says it is the model. The model is not that big.", "Sterling says it is his machine. It is not his machine."]; toast("TREMOR", "The ground just moved."); say(["Buck", "Gears", "Preston", "Dusty"][(Math.random() * 4) | 0], q[(Math.random() * q.length) | 0], false, 6); } }
  if (!paused) weather(dt);
  applyDoom(paused ? 0 : dt); hump.update(paused ? 0 : dt);
  sky.update(paused ? 0 : dt, title.running ? title.lightning : 0);
  pad.animate(clock, paused ? 0 : dt, crewPumping() && !standing);
  land.animate(clock, paused ? 0 : dt, player.pos.x, player.pos.z);
  { const [cx, cz] = where(); critters.update(paused ? 0 : dt, cx, cz); }
  for (const p of people) {
    p.h.animate(dt, p.spd ?? 0);
    const dx = player.pos.x - p.x, dz = player.pos.z - p.z;      // turn to look at whoever walks up
    const want = Math.hypot(dx, dz) < 5 ? Math.atan2(dx, dz) : p.face;
    let d = want - p.h.root.rotation.y; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    p.h.root.rotation.y += d * Math.min(1, dt * 5);
  }
  redZones(paused ? 0 : dt);
  if (started) hud(dt);
  sfx.engine(crewPumping() && !standing ? 0.9 : 0.1);
  sun.position = player.pos.subtract(sun.direction.scale(110));
  if (!hole.visible) scene.render();
});
if (import.meta.env.DEV) Object.assign(window, { __pp: () => hole.stage, __w: { hump, setDoom, startFinale, finaleBriefing, player, scene, pad, land, hole, cars, sand, side, people, phone, rooms, sandTrouble, incident, uses, use: useNear, state: () => ({ phase, lined, cost, order }) } });
(window as any).__game = { player, endShift, playPumps, playWireline, playManifold };   // a handle for checking the game from the console, as Drilling has
