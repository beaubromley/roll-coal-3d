/** HoleTruth: the pumping screen. The stage it runs keeps going when the screen is closed, so you can walk the location.
 *  One second of play is one minute on the job, slowed down for the flush and the shut-in. */
import { Stage, type StageEvent, type StageWell } from "./sim/stage.ts";
import { SAND_DESIGN, KICKOUT, POPOFF, DIVERT_OK_LB, DIVERT_HOLES_PER_LB } from "./sim/well.ts";
import { nowAt, PAD_BBL } from "./sim/design.ts";
import { VolcanoRun, NEED_COOL, NEED_PLUG } from "./sim/volcano.ts";
import { drawVolcanoFeed } from "./world/volcanofeed.ts";
import { SIDES, WELL_COLORS } from "./sim/order.ts";
import { draw, zoomRange, reading, CHANNELS, PLOT_TOP, PLOT_BOTTOM } from "./plot.ts";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

interface Panel { reset: HTMLButtonElement | null; values: HTMLElement[]; totals: HTMLElement; warn: HTMLElement; fill: HTMLElement; label: HTMLElement; meter: HTMLElement; cv: HTMLCanvasElement; rate: HTMLElement; rateBox: HTMLElement; clean: HTMLButtonElement | null }
export type StageRows = ReturnType<Stage["result"]>;
export interface FinaleResult { win: boolean; erupted: boolean; contained: boolean; peak: number; p: number; run: VolcanoRun }
export interface HoleHooks { /** pounds of sand the silo has for each well, if it is limited */ sandLimit?(): number; say(who: string, text: string, alarm?: boolean): void; done(rows: StageRows, lineup: string[], fin?: FinaleResult): void; /** the finale's mountain, every frame */ volcano?(v: VolcanoRun): void; closed(): void }

export class Hole {
  stage: Stage | null = null;
  visible = false;
  lineup: string[] = ["1H", "2H"];
  stageNo = 1;
  private panels: Panel[] = [];
  /** the sides waiting on an ISIP (all of them up at once), and what you have tapped for each */
  private picking: number[] = []; private picks: (number | null)[] = []; private shownKeys = ""; private walling: boolean[] = [];
  private offerDiverter = -1; private calledBack = false;
  /** the finale: Mount Pettibone's summit pressure, alongside the stage */
  volcano: VolcanoRun | null = null; private eruptT = 0;
  private sand = $<HTMLInputElement>("sand");
  private cut = $<HTMLButtonElement>("cut");

  constructor(private hooks: HoleHooks) {
    this.sand.oninput = () => this.setSand();
    $<HTMLInputElement>("fr").oninput = () => { this.stage?.setFr(Number($<HTMLInputElement>("fr").value)); };
    $<HTMLInputElement>("div").oninput = () => { this.stage?.setDiverter(Number($<HTMLInputElement>("div").value)); };
    $("pumpUp").onclick = () => { const s = this.stage; if (!s || s.maxRate >= 110) return; s.standbyPump(); this.say("Gears", "Standby pump is online. Rate is yours again."); };
    $("frSwap").onclick = () => { this.stage?.swapFrPump(); this.say("Doc", "Standby FR pump is on. You never saw that."); };
    document.querySelectorAll<HTMLButtonElement>("#sandRow .kd[data-k], #sandRow .ku[data-k]").forEach((b) => { b.onclick = () => this.nudge(b.dataset.k!, Number(b.dataset.d)); });
    this.cut.onclick = () => { if (!this.stage) return; this.sand.value = "0"; this.setSand(); this.say("Buck", this.stage.flushing ? `Sand is off. Flush ${fmt(this.stage.wells[0].well.casing)} barrels, then shut down.` : "Sand is off. Do not shut down: sweep it, then bring the sand back."); };
    $("quit").onclick = () => this.hide();
    window.addEventListener("keydown", (e) => {
      if (!this.stage || !this.visible) return;
      if (e.code === "ArrowUp" || e.code === "ArrowDown") { e.preventDefault(); this.stage.wells.forEach((_, i) => this.bump(i, e.code === "ArrowUp" ? 10 : -10)); }
      else if (e.code === "ArrowRight" || e.code === "ArrowLeft") { e.preventDefault(); this.nudge("sand", e.code === "ArrowRight" ? 0.25 : -0.25); }
      else if (e.code === "BracketRight" || e.code === "BracketLeft") { e.preventDefault(); this.nudge("fr", e.code === "BracketRight" ? 0.1 : -0.1); }
      else if (e.code === "Period" || e.code === "Comma") { e.preventDefault(); this.nudge("div", e.code === "Period" ? 5 : -5); }
      else if (e.code === "Space") { e.preventDefault(); this.cut.click(); }
      else if (e.code === "Escape" || e.code === "KeyE") this.hide();
    });
  }

  /** is iron under pressure right now? (what turns the red zone on) */
  get live() { return !!this.stage && this.stage.wells.some((w) => w.well.rate > 0.5); }

  private say(who: string, text: string, alarm = false) {
    const r = $("radio"); r.innerHTML = `<span><b>${who}:</b> ${text}</span>`; r.classList.toggle("alarm", alarm);
    this.hooks.say(who, text, alarm);
  }
  private setSand() { if (!this.stage) return; this.stage.setPpa(Number(this.sand.value)); }
  /** the up and down toggles beside each slider */
  private nudge(k: string, by: number) {
    const el = $<HTMLInputElement>(k === "sand" ? "sand" : k === "fr" ? "fr" : "div");
    el.value = String(Math.round(Math.max(Number(el.min), Math.min(Number(el.max), Number(el.value) + by)) * 100) / 100);
    el.dispatchEvent(new Event("input"));
  }

  start(lineup: string[], stageNo: number, finale = false, carry?: VolcanoRun) {
    this.lineup = lineup; this.stageNo = stageNo; this.volcano = finale ? new VolcanoRun(carry) : null; this.eruptT = 0;
    $("job").classList.toggle("finale", finale); $("feed").hidden = !finale;
    const sides = lineup.map((id) => (SIDES.A.includes(id as never) ? "A" : "B")) as ("A" | "B")[];
    const stage = (this.stage = new Stage(lineup.length === 1 ? "zipper" : "simul", { stage: stageNo, sides, sandLimit: finale ? Infinity : this.hooks.sandLimit?.() }));
    this.picking = []; this.picks = []; $("plots").classList.remove("picking"); this.shownKeys = "?"; this.walling = stage.wells.map(() => false); this.offerDiverter = -1; this.calledBack = false;
    this.sand.value = "0"; $<HTMLInputElement>("fr").value = "1"; $<HTMLInputElement>("div").value = "0";
    $("ticket").textContent = `Stg ${stageNo} · ${stage.mode === "zipper" ? "zipper" : "simulfrac"} · flush ${fmt(stage.wells[0].well.casing)} bbl`;
    const plots = $("plots"), rates = $("rates"); plots.innerHTML = ""; rates.innerHTML = "";
    this.panels = stage.wells.map((w, i) => {
      const box = document.createElement("div"); box.className = "well"; box.style.setProperty("--c", w.color);
      box.innerHTML = `<div class="stats"><span class="name">${w.name}</span>${SIDES[w.name.endsWith("B") ? "B" : "A"].map((id) => `<span class="chip${id === lineup[i] ? " on" : ""}" style="--w:${WELL_COLORS[id]}"><i></i>${id}</span>`).join("")}<span class="limit">Kickout ${fmt(KICKOUT)} · Pop-off ${fmt(POPOFF)}</span><span class="warn"></span></div>`
        + `<div class="chans">${CHANNELS.map((ch) => `<span style="--k:${ch.color}"><i></i>${ch.short}<b></b></span>`).join("")}</div>`
        + `<canvas></canvas><div class="totals"></div><div class="meter"><i></i><span></span></div>`;
      plots.appendChild(box);
      const rate = document.createElement("div"); rate.className = "rate"; rate.style.setProperty("--c", w.color);
      rate.innerHTML = `<button class="down" aria-label="${w.name} rate down">-</button><span>${w.name} rate<b></b></span><button class="up" aria-label="${w.name} rate up">+</button>${stage.mode === "simul" ? `<button class="clean">Clean ${w.name.slice(-1)}</button>` : ""}<button class="b reset" hidden>RESET ${w.name.toUpperCase()} PUMPS</button>`;
      rates.appendChild(rate);
      rate.querySelector<HTMLButtonElement>(".down")!.onclick = () => this.bump(i, -10);
      rate.querySelector<HTMLButtonElement>(".up")!.onclick = () => this.bump(i, 10);
      const rb = rate.querySelector<HTMLButtonElement>(".reset")!;
      rb.onclick = () => { const sw = this.stage!.wells[i]; sw.well.reset(); this.say("Gears", "Pumps are reset. Ease into it."); };
      const clean = rate.querySelector<HTMLButtonElement>(".clean");
      if (clean) clean.onclick = () => { const sw = this.stage!.wells[i]; sw.clean = !sw.clean; };
      const cv = box.querySelector("canvas")!;
      cv.onpointerdown = (e) => this.choose(i, e); cv.onpointermove = (e) => { if (e.buttons) this.choose(i, e); };
      const q = (s: string) => box.querySelector<HTMLElement>(s)!;
      return { rateBox: rate, reset: rb, values: [...box.querySelectorAll<HTMLElement>(".chans b")], totals: q(".totals"), warn: q(".warn"), fill: q(".meter i"), label: q(".meter span"), meter: q(".meter"), cv, rate: rate.querySelector("b")!, clean };
    });
    if (finale) this.say("Preston", "Floyd: Mount Pettibone is waking up. Cool her with water (at least 80 percent of the design volume), plug her with sand (at least 70 percent), and watch the drone feed. If summit pressure hits 100 percent, she goes."); else
    this.say("Buck", stage.mode === "zipper"
      ? `Zipper: ${stage.wells[0].name} only. The other side is getting its plug and perfs. Follow the design card: ${stage.design.rate} bpm, ${fmt(stage.design.sandLb)} lb of sand.`
      : `Simulfrac: both sides off one blender. ${stage.design.rate} bpm each, ${fmt(stage.design.sandLb)} lb of sand a side. Watch the neighbor.`);
  }

  show() { if (!this.stage) return; this.visible = true; $("job").hidden = false; this.shownKeys = "?"; }
  hide() { if (!this.visible) return; this.visible = false; $("job").hidden = true; this.hooks.closed(); }

  private bump(i: number, by: number) {
    const w = this.stage?.wells[i];
    if (!w || w.shutAt !== null || w.well.screenedOut || w.well.tripped) return;
    w.rateSet = Math.max(0, Math.min(110, w.rateSet + by));
  }

  /** buttons that only exist when there is something to do */
  private actions() {
    const s = this.stage!;
    const extras: [string, string, () => void][] = [];
    if (s.sweeping) extras.push(["Call the flush early", "amber", () => { s.earlyFlush = true; this.say("Buck", `Calling it early. Flush ${fmt(s.wells[0].well.casing)} barrels, then shut down.`); }]);
    const live = s.wells.map((w, i) => ({ w, i })).filter((x) => x.w.shutAt === null && !x.w.well.screenedOut);
    const picked = this.picking.length > 0;
    const key = extras.map((e) => e[0]).join() + "|" + live.map((x) => x.i).join() + "|" + s.flushing + "|" + picked;
    if (key === this.shownKeys) return;
    this.shownKeys = key;
    const make = (host: HTMLElement, [label, cls, act]: [string, string, () => void]) => { const b = document.createElement("button"); b.className = "b " + cls; b.textContent = label; b.onclick = () => { act(); this.shownKeys = "?"; }; host.appendChild(b); };
    $("extras").innerHTML = ""; extras.forEach((e) => make($("extras"), e));
    const shut = $("shut"); shut.innerHTML = "";
    if (picked) make(shut, [this.picking.length > 1 ? "Those are the ISIPs" : "That is the ISIP", "", () => this.confirmPick()]);
    else if (live.length > 1 && s.flushing) live.forEach(({ w, i }) => make(shut, [`Shut ${w.name}`, "red", () => s.shutDown(i)]));
    else if (live.length) make(shut, [live.length < s.wells.length ? `Shut down ${live[0].w.name}` : "Shut down", "red", () => live.forEach(({ i }) => s.shutDown(i))]);
    $("sandRow").hidden = $("rates").hidden = this.cut.hidden = picked;
  }

  private react(e: StageEvent) {
    const two = `${this.stage!.wells[e.well].name}: `;
    if (e.kind === "seated") this.say("Boomer", `${two}Ball is on seat. We heard a thing.`);
    else if (e.kind === "breakdown") this.say("Buck", `${two}She broke. Start your sand, gently.`);
    else if (e.kind === "kickout") this.say("Buck", `${two}Kickout: the pumps tripped. Press the red RESET button under its rate, bring the rate back up slowly, and ease the sand.`, true);
    else if (e.kind === "popoff") this.say("Gears", `${two}The pop-off lifted, so pressure is too high. Press - on that side's rate before it trips again.`, true);
    else if (e.kind === "screenout") this.say("Buck", `${two}${this.stage!.wells.length > 1 ? "She screened out. That side is done, nothing to press for it. Keep pumping the other one." : "She screened out. That is the stage."}`, true);
    else if (e.kind === "frPumpQuit") this.say("Doc", "Friction reducer pump quit. Press SWAP FR PUMP next to the FR slider, or raise FR to make up for it.", true);
    else if (e.kind === "diverterCall") this.say("Preston", `${two}Cluster efficiency is slipping. A little diverter would open more holes. Do not overdo it.`);
    else if (e.kind === "blenderJam") this.say("Gears", "Blender screw jammed. No sand is going in. Take the sand to zero and bring it back up.", true);
    else if (e.kind === "pumpDown") this.say("Gears", "One of the pumps just went down. Rate is capped at 70. Press + on the PUMPS row to bring the standby online.", true);
    else if (e.kind === "fracHit") this.say("Preston", `${two}Frac hit from the neighbor. Pressure is bumping up. Ease the rate or shut that side in.`, true);
    else if (e.kind === "sandOut") this.say("Dusty", "Silo is dry. That is all the sand there is. Cut sand and flush.", true);
  }

  private nextPick() {
    const s = this.stage!;
    const due = s.wells.map((w, i) => ({ w, i })).filter((x) => x.w.isipPick === null && !x.w.well.screenedOut && x.w.shutAt !== null);
    if (!due.length) { this.finish(); return; }
    if (!this.visible) { if (!this.calledBack) { this.calledBack = true; this.say("Preston", "Pumps are off. Come pick your ISIP in the data van."); } return; }
    if (due.some((x) => s.t - x.w.shutAt! < 5)) return;
    this.picking = due.map((x) => x.i); this.picks = []; this.shownKeys = "?"; $("plots").classList.add("picking");
    this.say("Preston", due.length > 1 ? "Tap each plot where its ISIP is. I have mine." : `Tap the plot where ${due[0].w.name}'s ISIP is. I have mine.`);
  }
  private choose(i: number, e: PointerEvent) {
    if (!this.picking.includes(i)) return;
    const cv = this.panels[i].cv, r = cv.getBoundingClientRect(), [lo, hi] = zoomRange(this.stage!.wells[i]);
    this.picks[i] = Math.round((lo + ((r.bottom - e.clientY - PLOT_BOTTOM) / (r.height - PLOT_TOP - PLOT_BOTTOM)) * (hi - lo)) / 10) * 10;
  }
  private confirmPick() {
    const missing = this.picking.find((i) => this.picks[i] == null);
    if (missing !== undefined) { this.say("Preston", `Tap the plot for ${this.stage!.wells[missing].name} too.`); return; }
    this.picking.forEach((i) => { this.stage!.wells[i].isipPick = this.picks[i]!; }); this.picking = []; $("plots").classList.remove("picking");
  }

  private finish() {
    const rows = this.stage!.result(), v = this.volcano, fin = v ? { win: !v.erupted && v.contained, erupted: v.erupted, contained: v.contained, peak: v.peak, p: v.p, run: v } : undefined;
    this.stage = null; this.visible = false; $("job").hidden = true; this.volcano = null; $("job").classList.remove("finale"); $("feed").hidden = true;
    this.hooks.done(rows, this.lineup, fin);
  }

  update(real: number) {
    const s = this.stage;
    if (!s) return;
    // the mountain waits for you: away from the screen with the pumps off, the finale's clock does not run
    if (this.volcano && !this.visible && !this.live && !this.volcano.erupted) { if (s.done && !this.picking.length) this.nextPick(); return; }
    if (!this.picking.length) {
      const scale = s.done ? 0.8 : s.flushing ? 0.25 : 1;      // minutes per second
      const evs = s.step(real * scale);
      for (const e of evs) this.react(e);
      if (this.volcano) {
        if (!this.volcano.erupted) { this.volcano.step(real * scale, s, evs); if (this.volcano.erupted) this.eruptT = 3; }
        this.hooks.volcano?.(this.volcano);
        if (this.volcano.erupted) { this.eruptT -= real; this.paintFeed(); if (this.eruptT <= 0) this.finish(); return; }
      }
      if (s.done) { this.nextPick(); if (!this.stage) return; }
    }
    s.wells.forEach((w, i) => this.watch(w, i));
    if (!this.visible) return;
    s.wells.forEach((w, i) => this.paint(w, this.panels[i], i));
    this.paintDesign(); this.paintFeed();
    $("clock").textContent = `${String(Math.floor(s.t / 60)).padStart(2, "0")}:${String(Math.floor(s.t % 60)).padStart(2, "0")}`;
    this.actions();
  }

  /** pulse the controls the instruction strip is talking about, and nothing else */
  private applyHints(els: (Element | null)[]) {
    document.querySelectorAll("#job .hint").forEach((e) => e.classList.remove("hint"));
    for (const e of els) if (e && !(e as HTMLElement).hidden) e.classList.add("hint");
  }
  /** the drone footage, in the finale */
  private paintFeed() {
    const v = this.volcano; if (!v || !this.visible) return;
    const cv = $<HTMLCanvasElement>("feed"), dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const c = cv.getContext("2d")!; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawVolcanoFeed(c, W, H, { needCool: NEED_COOL, needPlug: NEED_PLUG, p: v.p, cool: v.cool, plug: v.plug, vent: Math.max(0, v.vent), crack: v.crack, shake: v.shake, erupted: v.erupted }, performance.now() / 1000);
  }
  /** the design card: what was planned, where you are in it, and the one thing to do next */
  private paintDesign() {
    const s = this.stage!, d = s.design, casing = s.wells[0].well.casing, cur = nowAt(d, s.progress, casing), w0 = s.wells[0];
    const total = d.end, pct = (n: number) => `${(n / total) * 100}%`, COL = ["#ffe9a8", "#ffd36b", "#ffb347", "#ff8c3a", "#ff5a3d"];
    const segs = [`<div class="seg${cur.kind === "fill" ? " cur" : ""}" style="width:${pct(casing)};background:#9fb3c8">FILL</div>`, `<div class="seg${cur.kind === "pad" ? " cur" : ""}" style="width:${pct(PAD_BBL)};background:#7fe3ff">PAD</div>`,
      ...d.steps.map((st, i) => `<div class="seg${cur.idx === i ? " cur" : ""}" style="width:${pct(st.bbl)};background:${COL[i]}">${st.ppa} ppa</div>`)].join("");
    const pin = Math.min(100, (s.progress / total) * 100);
    const lead = s.wells.reduce((a, w) => (w.well.ppaPerf > a ? w.well.ppaPerf : a), 0), perfs = lead.toFixed(2);
    // the one thing to do next
    const rates = s.wells.filter((w) => w.shutAt === null && !w.well.screenedOut), minRate = rates.length ? Math.min(...rates.map((w) => w.rateSet)) : 0;
    let hintEls: (Element | null)[] = [];
    const q = (sel: string) => document.querySelector(sel);
    const wallingAt = s.wells.findIndex((w, i) => this.walling[i] && w.shutAt === null && !w.well.screenedOut);
    const psiAt = s.wells.findIndex((w) => w.shutAt === null && !w.well.screenedOut && !w.well.tripped && w.well.rate > 0.5 && w.well.pressure >= KICKOUT * 0.94);
    let text = "", cls = "", small = `Blender ${s.ppa.toFixed(2)} ppa · at the perfs ${perfs} ppa · FR ${s.frSet.toFixed(1)} gpt` + (this.volcano ? ` · summit ${Math.round(this.volcano.p * 100)}%` : "");
    const hit = s.wells.find((w) => w.well.hitPsi > 150), dry = s.wells.find((w) => w.well.sandSurface >= s.sandLimit);
    if (this.picking.length) { text = this.picking.length > 1 ? "Pumps are off. Tap BOTH plots where the pressure levels off, then confirm." : "Pumps are off. Tap the plot where the pressure levels off, then confirm the ISIP."; cls = "act"; }
    else if (s.wells.some((w) => w.well.tripped && !w.well.screenedOut && w.shutAt === null)) { const i = s.wells.findIndex((w) => w.well.tripped && !w.well.screenedOut && w.shutAt === null); text = `PUMPS TRIPPED on ${s.wells[i].name}. DO THIS: press the red RESET button under its rate, then bring the rate back up slowly.`; cls = "bad"; hintEls = [this.panels[i].reset]; }
    else if (wallingAt >= 0) { const nm = s.wells[wallingAt].name; text = `${nm.toUpperCase()} IS WALLING UP: net pressure is climbing. DO THIS NOW: press CUT SAND${s.mode === "simul" ? ` and CLEAN ${nm.slice(-1)}` : ""}, hold the rate steady, and bring sand back (below design) only once the pressure stops climbing.`; cls = "bad"; hintEls = [q("#cut"), this.panels[wallingAt].clean]; }
    else if (psiAt >= 0) { const w = s.wells[psiAt]; text = `PRESSURE HIGH on ${w.name}: ${fmt(w.well.pressure)} psi, and she kicks out at ${fmt(KICKOUT)}. DO THIS NOW: press - on its rate, or raise FR toward 1.0, or ease the sand.`; cls = "bad"; hintEls = [this.panels[psiAt].rateBox.querySelector(".down"), q("#kFr")]; }
    else if (s.maxRate < 110) { text = "A PUMP IS DOWN: rate is capped. DO THIS: press + on the flashing PUMPS row to bring the standby online."; cls = "bad"; hintEls = [q("#pumpUp")]; }
    else if (s.blenderJam) { text = `BLENDER SCREW JAMMED. DO THIS: drag the SAND slider (or press its - button) down to 0 to clear it, then back up to ${cur.kind === "ramp" ? cur.ppa : 0.25} ppa.`; cls = "bad"; hintEls = [q("#kSand")]; }
    else if (dry && s.ppa > 0) { text = "SILO IS DRY. DO THIS: press CUT SAND (space), then flush the casing volume and shut down."; cls = "bad"; hintEls = [q("#cut")]; }
    else if (s.frQuit) { text = "FR PUMP QUIT. DO THIS: press SWAP FR PUMP next to the FR slider, or raise FR to make up for it."; cls = "bad"; hintEls = [q("#frSwap"), q("#kFr")]; }
    else if (this.volcano && this.volcano.p > 0.85) { text = `SUMMIT AT ${Math.round(this.volcano.p * 100)} PERCENT. Keep the rate up and get water and sand in faster, and stay out of trouble.`; cls = "bad"; }
    else if (hit) { text = `FRAC HIT on ${hit.name}: the neighbor's frac is pushing pressure up. DO THIS: press - on that side's rate until the pressure comes back, or shut that side in.`; cls = "bad"; hintEls = [this.panels[s.wells.indexOf(hit)]?.rateBox.querySelector(".down") ?? null]; }
    else if (s.done) { text = this.volcano && !this.volcano.contained ? "Shut down short: she is not cooled and plugged yet. Pick the ISIP and you will get another stage." : "Both sides are done. Wait for the shut-in, then pick the ISIP."; cls = "ok"; }
    else if (s.sweeping) { text = `SWEEP: sand is off in the middle of the stage. Keep pumping and do not shut down. Bring the sand back${cur.kind === "ramp" ? ` to ${cur.ppa} ppa` : ""} once the pressure settles.`; cls = "act"; hintEls = [q("#kSand")]; }
    else if (this.volcano && (cur.kind === "end" || s.flushing) && !this.volcano.contained) { text = `NOT ENOUGH YET: water ${Math.round(this.volcano.cool * 100)} of ${Math.round(NEED_COOL * 100)} percent, sand plug ${Math.round(this.volcano.plug * 100)} of ${Math.round(NEED_PLUG * 100)} percent. Keep pumping.`; cls = "bad"; }
    else if (s.flushing) { const f = rates.find((w) => w.well.sandSurface > 0); text = f ? `FLUSH: ${fmt(f.well.flushBbl)} of ${fmt(f.well.casing)} bbl. Shut down at the number (plus or minus 10).` : "Flush done."; cls = "act"; }
    else if (minRate < d.rate - 5 && cur.kind !== "end") { text = `Bring the rate up to ${d.rate} bpm${s.mode === "simul" ? " on each side" : ""} (arrow up, or the + buttons).`; cls = "act"; }
    else if (cur.kind === "fill") { text = `Hold ${d.rate} bpm. Water only: ${fmt(cur.left)} bbl until the ball is on seat and she breaks.`; cls = "ok"; }
    else if (cur.kind === "pad") { text = `PAD: water only, ${fmt(cur.left)} bbl to go. Then sand to ${cur.nextPpa} ppa.`; cls = "ok"; }
    else if (cur.kind === "ramp") {
      const off = Math.abs(s.ppa - cur.ppa) > 0.13;
      text = off ? `SET SAND TO ${cur.ppa} ppa (it is ${s.ppa.toFixed(2)}).` : `Sand ${cur.ppa} ppa is on. ${fmt(cur.left)} bbl until ${cur.nextPpa === null ? "the end of the ramp" : `${cur.nextPpa} ppa`}.`;
      cls = off ? "act" : "ok";
    } else { text = "Ramp is done. CUT SAND (space), then flush."; cls = "act"; }
    this.applyHints(hintEls);
    $("design").innerHTML = `<div class="dtop"><b>DESIGN</b><span>${d.rate} bpm${s.mode === "simul" ? " each" : ""}</span><span>Sand ${fmt(d.sandLb)} lb</span><span>Flush ${fmt(d.flush)} bbl</span><span>FR 1.0 gpt</span><span class="dmode">${this.volcano ? "FINALE: MOUNT PETTIBONE" : s.mode === "zipper" ? `ZIPPER: ${w0.name.toUpperCase()}` : "SIMULFRAC: BOTH SIDES"}</span></div>`
      + `<div class="ramp">${segs}<i class="pin" style="left:${pin}%"></i></div><div class="now ${cls}"><span>${text}</span><small>${small}</small></div>`;
    // the controls tell you where they stand against the design
    const set = (id: string, t: string, c = "") => { const el = $(id); el.textContent = t; el.className = c; };
    $("sandOut").textContent = `${s.ppa.toFixed(2)} ppa`; $("frOut").textContent = `${s.frSet.toFixed(1)} gpt`; $("divOut").textContent = `${s.diverterRate} lb/min`;
    set("sandNote", s.blenderJam ? "SCREW JAMMED: take to 0" : dry && s.ppa > 0 ? "SILO DRY" : cur.kind === "ramp" ? `design ${cur.ppa} ppa` : cur.kind === "end" ? "design: off" : "design: 0 (water)", s.blenderJam || (dry && s.ppa > 0) ? "bad" : cur.kind === "ramp" && Math.abs(s.ppa - cur.ppa) <= 0.13 ? "on" : "warn");
    set("frNote", s.frQuit ? "PUMP QUIT: fading" : s.frSet > 1.15 ? "extra FR costs money" : s.frSet < 0.85 ? "low: pressure up, screenout risk" : "design 1.0", s.frQuit ? "bad" : s.frSet > 1.15 || s.frSet < 0.85 ? "warn" : "on");
    const lb = Math.max(...s.wells.map((w) => w.well.divLb));
    const inPipe = Math.max(...s.wells.map((w) => w.well.divPumped - w.well.divLb));
    set("divNote", lb > DIVERT_OK_LB ? `${fmt(lb)} lb: PLUGGING` : lb >= 1 ? `${fmt(lb)} lb landed, +${(lb * DIVERT_HOLES_PER_LB).toFixed(1)} holes` : inPipe >= 1 ? `${fmt(inPipe)} lb on the way down` : "off: opens holes, costs $8/lb", lb > DIVERT_OK_LB ? "bad" : lb >= 1 ? "on" : inPipe >= 1 ? "warn" : "");
    $("frSwap").hidden = !s.frQuit;
    // the pumps: ten lit pips while all are up, fewer when one goes down; + brings the standby online
    const online = Math.round(s.maxRate / 11);
    $("pumpPips").innerHTML = Array.from({ length: 10 }, (_, n) => `<i class="${n < online ? "" : "off"}"></i>`).join("");
    $("pumpOut").textContent = `${online} of 10`;
    $("kPump").classList.toggle("alert", s.maxRate < 110);
    set("pumpNote", s.maxRate < 110 ? `capped at ${s.maxRate} bpm: press +` : "all up", s.maxRate < 110 ? "bad" : "on");
  }

  private climbing(w: StageWell) { const back = w.history[w.history.length - 40]; return !!back && w.well.bridge > 0.08 && w.well.net - back.net > 25; }
  private watch(w: StageWell, i: number) {
    const c = this.climbing(w);
    if (c && !this.walling[i]) this.say("Buck", `${w.name}: She is walling up, net pressure is climbing. Press CUT SAND, then CLEAN for that side if you have it, and hold the rate.`, true);
    this.walling[i] = c;
  }

  private paint(w: StageWell, p: Panel, i: number) {
    const s = this.stage!, well = w.well;
    p.warn.textContent = well.screenedOut ? "SCREENED OUT" : w.shutAt !== null ? "SHUT IN" : well.tripped ? "PUMPS TRIPPED" : this.walling[i] ? "NET CLIMBING" : "";
    const now = w.history[w.history.length - 1];
    CHANNELS.forEach((ch, n) => { const v = now ? reading(now, ch.key, ch.noise) : 0; p.values[n].textContent = ch.digits ? v.toFixed(ch.digits) : fmt(v); });
    p.totals.textContent = `Clean ${fmt(w.cleanBbl)} bbl · Sand ${fmt(well.sandSurface)} lb · FR ${w.frGal.toFixed(0)} gal`;
    const flushing = s.flushing && well.sandSurface > 0 && w.shutAt === null;
    const off = flushing ? well.flushBbl - well.casing : 0;
    p.meter.className = "meter" + (flushing ? (Math.abs(off) <= 10 ? " on" : " flush") : "");
    p.fill.style.width = `${Math.min(100, flushing ? (well.flushBbl / well.casing) * 100 : (well.sandSurface / SAND_DESIGN) * 100)}%`;
    p.label.textContent = flushing ? `Flush ${fmt(well.flushBbl)} of ${fmt(well.casing)} bbl` : `Sand pumped ${fmt(well.sandSurface / 1000)}k of 400k lb`;
    p.reset && (p.reset.hidden = !(well.tripped && !well.screenedOut && w.shutAt === null));
    p.rate.textContent = String(w.rateSet) + (s.maxRate < 110 ? ` (max ${s.maxRate})` : "");
    p.clean?.classList.toggle("on", w.clean);
    draw(p.cv, w, s.t, { isipZoom: s.done, pick: this.picking.includes(i) ? this.picks[i] ?? null : null, tint: WELL_COLORS[this.lineup[i]], label: `${this.lineup[i]} Stg ${this.stageNo}` });
  }
}
