/** A hand-run pumping event: one well (zipper) or two wells off one blender (simulfrac). */
import { Well, SAND_DESIGN, type HardStreak, type WellEvent } from "./well.ts";
import { designFor, type Design, type Mode } from "./design.ts";
export type { Mode } from "./design.ts";

export interface StageWell {
  name: string;
  color: string;
  well: Well;
  rateSet: number;
  clean: boolean;                 // clean line open: this side gets half the blender's sand
  shutAt: number | null;          // job minute it was shut down by hand
  flushError: number | null;      // barrels long (+) or short (-)
  isipPick: number | null;
  isipTrue: number | null;
  kickouts: number;
  history: { t: number; p: number; q: number; s: number; inline: number; b: number; fr: number; net: number }[];
  cleanBbl: number;
  frGal: number;
}

export type StageEventKind = WellEvent | "frPumpQuit" | "diverterCall" | "blenderJam" | "pumpDown" | "fracHit" | "sandOut";
export interface StageEvent { well: number; kind: StageEventKind }

/** what a gallon of friction reducer and a pound of diverter cost */
const FR_COST = 20, DIVERT_COST = 8;
/** extra sand and extra fluid cost money. Less than the design costs the well some of its value (NPV), per 100 percent short. */
export const SAND_COST_PER_LB = 0.12, FLUID_COST_PER_BBL = 6, NPV_SAND = 160_000, NPV_FLUID = 90_000;

export class Stage {
  readonly mode: Mode;
  readonly wells: StageWell[];
  readonly design: Design;
  t = 0;
  ppa = 0;                        // the one blender: what the player set
  /** friction reducer concentration the player sets (1.0 gpt is the design) and how much of it is actually getting in */
  frSet = 1;
  frQuit = false;
  private frFade = 1;
  diverterOffered = false;
  /** the player has called the flush before the design says to */
  earlyFlush = false;
  /** diverter being pumped, pounds a minute (the same for every well) */
  diverterRate = 0;
  /** complications: the blender's sand screw jams, a pump goes down, the neighbor's frac hits, the silo runs dry */
  blenderJam = false; maxRate = 110; sandLimit: number;
  private frQuitAt: number; private jamAt = Infinity; private pumpAt = Infinity; private hitAt = Infinity;
  private histAt = -1;
  private firedSandOut = new Set<number>();

  constructor(mode: Mode, opts: { stage?: number; rand?: () => number; trouble?: boolean; sides?: ("A" | "B")[]; sandLimit?: number } = {}) {
    const rand = opts.rand ?? Math.random, stage = opts.stage ?? 3, trouble = opts.trouble ?? true;
    this.mode = mode; this.sandLimit = opts.sandLimit ?? Infinity;
    // tight rock late in the sand ramp, where the sand is heavy enough for it to matter: pressure creeps up for minutes before it is a screenout
    const streak = (odds: number): HardStreak[] => { if (!trouble || rand() >= odds) return []; const from = 6300 + rand() * 1200; return [{ from, to: from + 2000 + rand() * 500, factor: 0.5 + rand() * 0.06 }]; };
    const make = (name: string, color: string, streaks: HardStreak[]): StageWell =>
      ({ name, color, well: new Well(stage, streaks), rateSet: 0, clean: false, shutAt: null, flushError: null, isipPick: null, isipTrue: null, kickouts: 0, history: [], cleanBbl: 0, frGal: 0 });
    const sides = opts.sides ?? (mode === "zipper" ? ["A"] : ["A", "B"]);
    const COLORS = { A: "#0d9488", B: "#7c3aed" };
    this.wells = mode === "zipper"
      ? [make(`Side ${sides[0]}`, COLORS[sides[0]], streak(0.55))]
      : [make("Side A", COLORS.A, streak(0.3)), make("Side B", COLORS.B, streak(0.5))];
    this.design = designFor(mode, this.wells[0].well.casing);
    this.frQuitAt = trouble && rand() < 0.45 ? 30 + rand() * 30 : Infinity;
    if (trouble) {
      this.jamAt = this.design.pad + 1200 + rand() * 5200;
      this.pumpAt = this.wells[0].well.casing + 400 + rand() * 6000;
      this.hitAt = mode === "simul" ? this.design.pad + 800 + rand() * 6000 : Infinity;
    }
  }

  get designRate() { return this.design.rate; }
  /** friction reducer actually in the fluid */
  get fr() { return this.frSet * this.frFade; }
  /** the sand the blender is really putting in for this side */
  ppaFor(w: StageWell) {
    if (this.blenderJam || w.well.sandSurface >= this.sandLimit) return 0;
    return w.clean ? this.ppa * 0.5 : this.ppa;
  }
  /** sand has been pumped and the blender is set to none */
  private get sandOff() { return this.ppa === 0 && this.wells.some((w) => w.well.sandSurface > 0); }
  /** the flush: sand off at the end of the ramp (or with the silo dry, or because you called it). Cutting sand before that is a sweep, not the end. */
  get flushing() { return this.sandOff && (this.earlyFlush || this.progress >= this.design.steps[this.design.steps.length - 1].from || this.wells.some((w) => w.well.sandSurface >= this.sandLimit)); }
  /** sand cut in the middle of the stage: keep pumping and bring it back */
  get sweeping() { return this.sandOff && !this.flushing && !this.done; }
  get done() { return this.wells.every((w) => w.shutAt !== null || w.well.screenedOut); }
  /** the lead well's clean barrels: where in the design the stage is */
  get progress() { return Math.max(...this.wells.map((w) => w.cleanBbl)); }

  /** the player sets the sand. Taking it to zero clears a jammed screw. */
  setPpa(v: number) { this.ppa = Math.max(0, Math.min(3, v)); if (this.ppa === 0) this.blenderJam = false; else this.earlyFlush = false; }
  setFr(v: number) { this.frSet = Math.max(0, Math.min(1.6, v)); }
  setDiverter(v: number) { this.diverterRate = Math.max(0, Math.min(60, v)); }

  step(dtMin: number): StageEvent[] {
    const out: StageEvent[] = [];
    this.t += dtMin;
    const lead = this.progress, sanding = this.ppa > 0 && !this.flushing;
    if (!this.frQuit && this.t >= this.frQuitAt && !this.flushing && this.wells.some((w) => w.well.rate > 40)) {
      this.frQuit = true; this.frQuitAt = Infinity; out.push({ well: 0, kind: "frPumpQuit" });
    }
    if (this.frQuit) this.frFade = Math.max(0.55, this.frFade - dtMin * 0.05);      // it fades, so there are a few seconds to act
    if (!this.blenderJam && lead >= this.jamAt && sanding) { this.blenderJam = true; this.jamAt = Infinity; out.push({ well: 0, kind: "blenderJam" }); }
    if (this.maxRate === 110 && lead >= this.pumpAt && this.pumpAt !== Infinity) { this.maxRate = 70; this.pumpAt = Infinity; out.push({ well: 0, kind: "pumpDown" }); }
    if (lead >= this.hitAt && this.hitAt !== Infinity) { this.hitAt = Infinity; const v = Math.random() < 0.5 ? 0 : 1; this.wells[v].well.hitPsi += 600; out.push({ well: v, kind: "fracHit" }); }
    this.wells.forEach((w, i) => {
      if (w.rateSet > this.maxRate) w.rateSet = this.maxRate;
      if (w.well.sandSurface >= this.sandLimit && !this.firedSandOut.has(i) && this.ppa > 0) { this.firedSandOut.add(i); out.push({ well: i, kind: "sandOut" }); }
      for (const kind of w.well.step(dtMin, { rate: w.rateSet, ppa: this.ppaFor(w), fr: this.fr, div: this.diverterRate })) {
        if (kind === "kickout") { w.kickouts++; w.rateSet = 0; }
        if (kind === "screenout") w.isipTrue = null;
        out.push({ well: i, kind });
      }
      const clean = (w.well.rate * dtMin) / (1 + 0.0453 * w.well.ppaSurface);
      w.cleanBbl += clean; w.frGal += (this.fr * clean * 42) / 1000;
      if (!this.diverterOffered && w.well.sandPlaced > 150_000 && !w.well.screenedOut) { this.diverterOffered = true; out.push({ well: i, kind: "diverterCall" }); }
    });
    if (this.t - this.histAt >= 0.08) {
      this.histAt = this.t;
      for (const w of this.wells) w.history.push({ t: this.t, p: w.well.pressure, q: w.well.rate, s: w.well.rate > 0 ? this.ppaFor(w) : 0, inline: w.well.ppaSurface, b: w.well.ppaPerf, fr: w.well.rate > 0 ? this.fr : 0, net: w.well.net });
    }
    return out;
  }

  /** swap to the standby friction reducer pump */
  swapFrPump() { this.frQuit = false; this.frFade = 1; }
  /** bring the standby pump truck online */
  standbyPump() { this.maxRate = 110; }

  /** pumps off on this well for good. The flush is scored against its casing volume. */
  shutDown(i: number) {
    const w = this.wells[i];
    if (w.shutAt !== null || w.well.screenedOut) return;
    w.shutAt = this.t;
    w.flushError = w.well.sandSurface > 0 ? Math.round(w.well.flushBbl - w.well.casing) : null;
    w.well.shutIn = true; w.rateSet = 0;
    w.isipTrue = Math.round(w.well.isip());
  }

  result() {
    const nominalFr = (this.design.end * 42) / 1000;       // gallons of friction reducer at 1.0 gpt for the whole design
    return this.wells.map((w) => {
      const placed = Math.min(1.25, w.well.sandPlaced / this.design.sandLb);
      const flushErr = w.flushError;
      const isipErr = w.isipPick !== null && w.isipTrue !== null ? w.isipPick - w.isipTrue : null;
      let cost = 0;
      if (w.well.screenedOut) cost += 250_000;
      cost += w.kickouts * 15_000;
      if (flushErr !== null && Math.abs(flushErr) > 10) cost += Math.min(60_000, (Math.abs(flushErr) - 10) * 600);
      const frOver = Math.max(0, w.frGal - nominalFr), diverter = Math.round(w.well.divPumped);
      cost += Math.round(frOver * FR_COST) + diverter * DIVERT_COST;
      // sand and fluid against the design: over costs money, under loses value
      const sandLb = Math.round(w.well.sandPlaced), sandDesign = this.design.sandLb, fluid = Math.round(w.cleanBbl), fluidDesign = Math.round(this.design.end + this.design.flush);
      const sandPct = sandLb / sandDesign, fluidPct = fluid / fluidDesign;
      const sandExtra = Math.round(Math.max(0, sandLb - sandDesign) * SAND_COST_PER_LB), fluidExtra = Math.round(Math.max(0, fluid - fluidDesign) * FLUID_COST_PER_BBL);
      const npvSand = Math.round(Math.max(0, 1 - sandPct) * NPV_SAND), npvFluid = Math.round(Math.max(0, 1 - fluidPct) * NPV_FLUID);
      cost += sandExtra + fluidExtra + npvSand + npvFluid;
      return { name: w.name, screenedOut: w.well.screenedOut, sand: Math.round(w.well.sandPlaced), placed, flushErr, isipErr, kickouts: w.kickouts, cost: Math.round(cost), frGal: Math.round(w.frGal), diverterLb: diverter, sandLb, sandDesign, sandPct, fluid, fluidDesign, fluidPct, sandExtra, fluidExtra, npvSand, npvFluid };
    });
  }
}
