import { openSlotPicker, openFeedback, openHighScores } from "./titlemenus";
import {
  Engine, Scene, Color4, Color3, Vector3, HemisphericLight, DirectionalLight, ShadowGenerator, GlowLayer, Mesh,
} from "@babylonjs/core";
import { buildRig } from "./rig";
import { Player } from "@rcmh2/engine/player";
import { Sim, WELL } from "./sim";
import { Sfx } from "@rcmh2/engine/audio";
import { UI, $ } from "./ui";
import { Game } from "./game";
import { TitleScene } from "./title";
import { TouchControls, detectTouch } from "./touch";
import { Graphics, QUALITY_NAMES } from "./graphics";
import { Kit } from "@rcmh2/engine/models";
import { CharKit } from "@rcmh2/engine/chars";
import { Tutorial } from "./tutorial";
import { Story } from "./story";
import { Human } from "@rcmh2/engine/npcs";

const isTouch = detectTouch();
document.body.classList.toggle("touch", isTouch);

const canvas = document.getElementById("view") as HTMLCanvasElement;
const engine = new Engine(canvas, true, { preserveDrawingBuffer: false, stencil: false, antialias: !isTouch }, true);

/** Inside the hub's background preloader this page loads like normal, then sits still (no drawing) until the hub reveals it. */
const ASSETS = import.meta.env.BASE_URL + "drill/";   // this game's files (models and the rest) live under /drill/
const framed = window.parent !== window;
let asleep = framed;
addEventListener("message", (e) => {
  if (e.origin !== location.origin) return;
  if (e.data?.type === "rcmh2:wake") { asleep = false; engine.resize(); }
  else if (e.data?.type === "rcmh2:sleep") asleep = true;
});
const tellHub = (type: string) => { if (framed) parent.postMessage({ type, game: "drill" }, location.origin); };
// Phones: render at roughly 1.3x CSS pixels instead of the full device ratio.
engine.setHardwareScalingLevel(isTouch ? Math.max(1.2, window.devicePixelRatio / 1.3) : Math.max(1, window.devicePixelRatio > 1.5 ? 1.25 : 1));
const scene = new Scene(engine);
scene.clearColor = new Color4(0.5, 0.7, 0.9, 1);
scene.fogMode = Scene.FOGMODE_EXP2;
scene.fogDensity = 0.0016;
scene.fogColor = new Color3(0.6, 0.75, 0.9);

const hemi = new HemisphericLight("hemi", new Vector3(0.2, 1, 0.1), scene);
hemi.groundColor = new Color3(0.35, 0.3, 0.25);
hemi.specular = Color3.Black();
const sun = new DirectionalLight("sun", new Vector3(-0.5, -1, -0.45), scene);
sun.position = new Vector3(60, 120, 60);
sun.intensity = 1.1;
sun.shadowMinZ = 1; sun.shadowMaxZ = 400;

// Blender-authored props and jointed crew (falls back to procedural geometry if the models can't load)
// the people and props models download together, not one after the other
const [kit, charKit] = await Promise.all([Kit.load(scene, ASSETS + "models/"), CharKit.load(scene, new URLSearchParams(location.search).get("char") ?? "worker.glb", ASSETS + "models/chars/")]);
Human.kit = kit;
Human.smooth = new URLSearchParams(location.search).get("rigged") === null;
Human.char = charKit;
const rig = buildRig(scene, { bump: !isTouch, kit });
const player = new Player(scene, canvas, rig.colliders);
player.touch = isTouch;
if (isTouch) player.lockFailed = true;      // never show the "mouse capture" hint on a phone
const sim = new Sim();
const sfx = new Sfx();
const ui = new UI();
const game = new Game(scene, rig, player, sim, sfx, ui, { hemi, sun });
game.isTouch = isTouch;
(window as any).__game = { game, sim, player, rig, scene, kit };

// shadows (cheaper on phones)
const sg = new ShadowGenerator(isTouch ? 1024 : 2048, sun);
if (isTouch) sg.usePoissonSampling = true; else sg.usePercentageCloserFiltering = true;
sg.bias = 0.0006; sg.normalBias = 0.02;
sg.transparencyShadow = false;
rig.merged.forEach((m: Mesh) => sg.addShadowCaster(m));
kit?.casters.forEach((m) => sg.addShadowCaster(m));
player.body.setShadow(sg);
game.veh.setShadow(sg);
Object.values(rig.humans).forEach((h) => h.setShadow(sg));
scene.meshes.forEach((m) => { if (m.name === "ground") m.receiveShadows = true; });   // the pad and the road take no shadows: long shadows from the thin rig steel streaked them

const glow = new GlowLayer("glow", scene, { mainTextureFixedSize: 512, blurKernelSize: 24 });
glow.intensity = 0.45;

// post-processing / detail level (LOW on phones by default; change it from the pause menu)
const gfx = new Graphics(scene, player.cam, glow, rig);
const gfxLabel = () => { $("pGfx").textContent = "GRAPHICS: " + QUALITY_NAMES[gfx.level]; };
gfx.set(0); gfxLabel();   // the game runs on the LOW setting only
$("pGfx").style.display = "none";
(window as any).__gfx = gfx;

// spawn at the lease-road gate looking at the rig
player.teleport(0, 0.5, 112, Math.PI);

// ---- block page zoom (iOS Safari ignores user-scalable=no): pinch, double-tap zoom and multi-touch page gestures ----
for (const ev of ["gesturestart", "gesturechange", "gestureend"]) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false } as any);
let lastTap = 0;
document.addEventListener("touchend", (e) => { const n = Date.now(); if (n - lastTap < 320 && !(e.target as HTMLElement).closest("input, textarea")) e.preventDefault(); lastTap = n; }, { passive: false });
document.addEventListener("touchmove", (e) => { if ((e as TouchEvent).touches.length > 1) e.preventDefault(); }, { passive: false });
/** if the page did get zoomed (e.g. text-field focus), snap it back by re-applying the viewport */
const resetZoom = () => { const m = document.querySelector('meta[name="viewport"]') as HTMLMetaElement | null; if (!m) return; const c = m.content; m.content = c + ", minimum-scale=1"; setTimeout(() => { m.content = c; }, 60); };
window.visualViewport?.addEventListener("resize", () => { if (window.visualViewport && window.visualViewport.scale > 1.02) resetZoom(); });
resetZoom();

// ---- touch controls ----
let touch: TouchControls | null = null;
if (isTouch) {
  touch = new TouchControls(player, { interact: () => game.interact(), togglePause: (on) => game.togglePause(on), nearestLabel: () => (game.nearest ? game.nearest.label() : null) });
  document.addEventListener("touchmove", (e) => { if (!(e.target as HTMLElement).closest("#panel, .pbox, #controls")) e.preventDefault(); }, { passive: false });
  window.addEventListener("contextmenu", (e) => e.preventDefault());
  $("pressstart").textContent = "TAP START NEW";
  const cl = document.querySelector("#controls .clist");
  if (cl) cl.innerHTML = "<span>STICK</span><em>MOVE</em><span>DRAG</span><em>LOOK</em><span>USE</span><em>INTERACT</em><span>JUMP</span><em>JUMP</em><span>RUN</span><em>SPRINT</em><span>CAM</span><em>1ST / 3RD</em>";
}

// ---- start / intro ----
$("buildid").textContent = (import.meta.env.VITE_BUILD ?? "dev");
$("loading").style.display = "none";
$("intro").style.display = "grid";
tellHub("rcmh2:ready");
// the title is the real rig in a lightning storm, rendered at chunky pixel resolution
const fx = new TitleScene(scene, engine, rig, hemi, sun, player.cam, isTouch);
fx.onThunder = (delay) => { setTimeout(() => sfx.thunder(), delay * 1000); };
fx.start();
(window as any).__title = fx;
const introOpen = () => $("intro").style.display !== "none";
$("hsBtn").addEventListener("click", () => { sfx.init(); sfx.click(); openHighScores(); });
$("ctrlBack").addEventListener("click", () => { sfx.click(); $("controls").style.display = "none"; $("btnrow").style.visibility = "visible"; $("pressstart").style.visibility = "visible"; });
window.addEventListener("keydown", (e) => {
  if (!introOpen() || e.repeat) return;
  const inControls = $("controls").style.display !== "none";
  if (inControls && (e.code === "Escape" || e.code === "Enter")) $("ctrlBack").click();
  else if (!inControls && (e.code === "Enter" || e.code === "Space")) { e.preventDefault(); $("startBtn").click(); }
});
const tutorial = new Tutorial(game, player, isTouch);
const story = new Story();
($("contBtn") as HTMLButtonElement).disabled = !game.hasSave();
const begin = (cont: boolean, slot = 1) => {
  sfx.init(); sfx.good(); fx.stop();
  game.slot = slot;
  if (cont) game.load(slot); else { game.gatherFromSaves(); game.clearSave(slot); game.issueGear(); }
  $("intro").style.display = "none";
  $("hud").style.display = "block";
  game.started = true;
  player.lock();
  ui.toast(cont ? "WELCOME BACK" : "ROLL COAL, MAKE HOLE 2", cont ? "Progress restored. Pick up where you left off." : isTouch ? "Stick to move, drag to look. Walk to the gate shack." : "Walk to the gate shack and sign in.");
  if (!cont) tutorial.start();
};
$("startBtn").addEventListener("click", () => { sfx.init(); sfx.click(); openSlotPicker(game, "new", (slot) => { $("intro").style.display = "none"; fx.stop(); story.play(() => begin(false, slot)); }); });
$("contBtn").addEventListener("click", () => { sfx.init(); sfx.click(); if (!($("contBtn") as HTMLButtonElement).disabled) openSlotPicker(game, "continue", (slot) => begin(true, slot), (slot) => { $("intro").style.display = "none"; fx.stop(); story.play(() => begin(false, slot)); }); });
for (const id of ["pSwitch", "againswitch"]) { const b = $(id); b.hidden = !framed; b.addEventListener("click", () => { sfx.init(); sfx.click(); tellHub("rcmh2:switch"); }); }   // only inside the hub: hand over to the other half
addEventListener("message", (e) => { if (e.origin === location.origin && e.data?.type === "rcmh2:continue" && !game.started && game.hasSave(e.data.slot)) begin(true, e.data.slot); });   // the hub's Continue button
$("hubBtn").addEventListener("click", () => { sfx.init(); sfx.click(); if (framed) tellHub("rcmh2:hub"); else location.href = "../"; });   // back to the RCMH 2 title (the site root)
$("fbBtn").addEventListener("click", () => { sfx.init(); sfx.click(); openFeedback(String(import.meta.env.VITE_BUILD ?? "dev")); });
player.onLockFailed = () => ui.toast("MOUSE CAPTURE UNAVAILABLE", "Click and drag to look around");
canvas.addEventListener("click", () => { if (game.started && !ui.panelOpen && !game.paused) player.lock(); });
document.getElementById("logbtn")?.addEventListener("click", () => game.openLog());

// ---- pause: Esc / P, lost mouse capture, or the tab going to the background ----
player.onLockLost = () => { if (game.started && !ui.panelOpen && !game.flags.finish) game.togglePause(true); };
document.addEventListener("visibilitychange", () => { if (document.hidden && game.started && !game.flags.finish) game.togglePause(true, { allowPanel: true }); });
let wheelAt = 0;
const handsFree = () => game.started && !game.paused && !ui.panelOpen && (!game.veh.riding || game.veh.inChair()) && !game.astMode;
// left click is E when the reticle has locked onto something you can use
window.addEventListener("mousedown", (e) => { if (e.button === 0 && handsFree() && player.locked) { if (game.nearest) game.interact(true); } });
window.addEventListener("keydown", (e) => {
  if ((e.code === "AltLeft" || e.code === "AltRight") && game.started) { e.preventDefault(); if (!e.repeat && !game.paused) player.unlock(); return; }
  if (e.repeat) return;
  if (e.code === "KeyE") game.interact();
  if (e.code === "KeyL" && game.started && !game.paused && !ui.panelOpen && !e.repeat) game.openLog();
  if (e.code === "KeyM") { sfx.setMuted(!sfx.muted); if (game.paused) $("pSound").textContent = sfx.muted ? "SOUND: OFF" : "SOUND: ON"; }
  if ((e.code === "Escape" || e.code === "KeyP") && game.started && !game.flags.finish) {
    if (game.paused) game.togglePause(false);
    else if (!ui.panelOpen && performance.now() - ui.closedAt > 250) game.togglePause(true);   // Esc that just closed a panel must not also pause
  }
});
window.addEventListener("resize", () => engine.resize());

// ---- main loop ----
let clock = 0;
engine.runRenderLoop(() => {
  if (asleep) return;
  const dt = Math.min(0.05, engine.getDeltaTime() / 1000);
  clock += dt;
  player.update(dt);
  game.veh.update(dt);
  const ts = game.timeScale();
  // asleep, time runs on the real clock even when frames are slow
  let left = (game.sleeping ? Math.min(0.5, engine.getDeltaTime() / 1000) : dt) * ts;
  while (left > 0) { const step = Math.min(1, left); sim.step(step); left -= step; }
  const s = sim.s;
  const frame: any = {
    depth: s.depth, startDepth: WELL.startDepth,
    rotating: s.mode === "drilling" && s.wob > 0 && s.rop > 0,
    laser: sim.laser && s.mode === "drilling" && s.rop > 0, connecting: s.mode === "connection", tripping: s.mode === "tripping" || (s.mode === "casing" && s.casing.phase !== "cement"), tripFrac: 0,
    standsRacked: s.standsRacked, night: game.nightFactor, t: clock, pumpsOn: s.mode !== "idle", flaring: true, kicking: s.kick.active || s.kick.shut || s.mode === "killing",
    nearDesk: Math.hypot(player.pos.x - rig.spots.desk.x, player.pos.z - rig.spots.desk.z) < 14 && player.pos.y < 6,   // the desk in the company man trailer
    near: (Math.hypot(player.pos.x - 4.8, player.pos.z + 3) < 22 && player.pos.y > 4) || (game.astMode && !!game.arm.site && Math.hypot(player.pos.x - game.arm.console.x, player.pos.z - game.arm.console.z) < 40),
    screens: { depth: s.depth, wob: s.wob, rop: s.rop, spp: s.spp, flow: s.flow, pit: s.pit, mw: s.mw, mode: s.mode, rotating: s.mode === "drilling" && s.wob > 0 && s.rop > 0,
      kicking: s.kick.active, dd: game.dd, t: clock, cost: s.cost, simT: s.t,
      wobSet: s.auto.on ? s.auto.wob : s.wobTarget,   // the set point, not the autodriller's moment-to-moment output
      motor: s.motor, dp: s.dp, torque: s.torque, tripping: s.mode === "tripping" || (s.mode === "casing" && s.casing.phase !== "cement"), tripOut: s.mode === "tripping" ? sim.tripGoingOut : s.mode === "casing" && s.casing.phase === "pooh", bitDepth: sim.bitDepth, casing: s.mode === "casing" || s.mode === "done" ? s.casing.phase : "none",
      auto: { on: s.auto.on, limit: s.auto.limit, rop: s.rop, wob: s.wob, dp: s.dp, tq: s.torque, sp: { rop: s.auto.rop, wob: s.auto.wob, dp: s.auto.dp, tq: s.auto.torque ?? 10000 } } },
  };
  if (fx.running) Object.assign(frame, fx.frameOverride());
  game.dd.update(dt);
  game.scrData = frame.screens;
  rig.update(dt, frame);
  game.update(dt, dt);
  fx.update(dt);                       // after game.update so the storm owns sky, fog and light while the title is up
  tutorial.update(dt);
  game.veh.postCamera(dt);
  touch?.update();
  sfx.engine(Math.min(1, s.rop / 200));
  // keep the shadow frustum centerd on the player
  sun.position = player.pos.subtract(sun.direction.scale(110));
  if (!game.paused || !game.started) scene.render();   // nothing moves while paused: keep the last frame on screen instead of redrawing it
});

// dev only: a file changed. Do not reload (that wipes the game); offer it instead.
if (import.meta.hot) {
  import.meta.hot.on("rc-files-changed", () => {
    if (document.getElementById("rcreload")) return;
    const b = document.createElement("button"); b.id = "rcreload"; b.textContent = "New build ready: click to reload (your game is not saved if you are mid-run)";
    b.style.cssText = "position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:99;padding:6px 12px;font:700 12px system-ui,sans-serif;background:#f4c04a;color:#111;border:2px solid #000;cursor:pointer";
    b.onclick = () => location.reload(); document.body.appendChild(b);
  });
}
