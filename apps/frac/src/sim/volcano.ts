/** Mount Pettibone, the finale: summit pressure against your frac. It climbs on its own the longer the stage takes. Cooling water, a sand plug and a little diverter pull it down; screenouts,
 *  kickouts and frac hits push it up. Reach 100 percent and she goes. Finish the stage with it under control and she vents safely instead. Pure numbers: no screen. */
import type { Stage, StageEvent } from "./stage.ts";
import { DIVERT_OK_LB } from "./well.ts";

export const START_P = 0.42, GROWTH_PER_MIN = 0.0066, ERUPT_AT = 1.0;
/** to put her to sleep you have to get this much of the cooling water and this much of the sand plug in. Shut down short of it and she is still going. */
export const NEED_COOL = 0.8, NEED_PLUG = 0.7;

export class VolcanoRun {
  /** summit pressure, 0 to 1 (1 is eruption) and the highest it got */
  p = START_P; peak = START_P;
  erupted = false;
  /** how far each of your tools has got, 0 to 1: water pumped, sand placed, diverter in the sweet spot, and how far the fractures have run */
  cool = 0; plug = 0; vent = 0; crack = 0;
  /** penalties from trouble, and a camera shake that dies down */
  private bumps = 0; shake = 0;
  /** what just happened, for the radio */
  last: "none" | "bump" = "none";
  /** a second stage carries on from the first: what is already in the mountain, the trouble so far and the minutes that have passed */
  private cool0 = 0; private plug0 = 0; private elapsed = 0; private t = 0;
  constructor(prev?: VolcanoRun) {
    if (prev) { this.cool0 = prev.cool; this.plug0 = prev.plug; this.bumps = prev.bumps; this.elapsed = prev.elapsed + prev.t + 6; this.p = Math.min(0.97, prev.p + 0.06); this.peak = Math.max(prev.peak, this.p); this.cool = prev.cool; this.plug = prev.plug; }
  }
  /** enough water and sand in: the mountain can settle */
  get contained() { return this.cool >= NEED_COOL && this.plug >= NEED_PLUG; }

  step(dtMin: number, s: Stage, events: StageEvent[]) {
    if (this.erupted) return;
    const n = s.wells.length, d = s.design;
    this.t = s.t;
    const cool = Math.min(1, s.wells.reduce((a, w) => a + w.cleanBbl, 0) / (n * (d.end + d.flush))), plug = Math.min(1, s.wells.reduce((a, w) => a + w.well.sandPlaced, 0) / (n * d.sandLb));
    this.cool = Math.min(1, this.cool0 + (1 - this.cool0) * cool); this.plug = Math.min(1, this.plug0 + (1 - this.plug0) * plug);
    const lb = s.wells.reduce((a, w) => a + w.well.divLb, 0) / n;
    this.vent = lb > DIVERT_OK_LB ? -Math.min(1, (lb - DIVERT_OK_LB) / 300) : Math.min(1, lb / 300);
    this.crack = Math.min(1, s.progress / d.end);
    for (const e of events) {
      if (e.kind === "kickout") this.bumps += 0.03;
      else if (e.kind === "screenout") this.bumps += 0.15;
      else if (e.kind === "fracHit") this.bumps += 0.06;
      else if (e.kind === "popoff") this.bumps += 0.02;
      else continue;
      this.shake = 1; this.last = "bump";
    }
    // the mountain keeps building while the stage drags on; your work pulls it back down; trouble puts some back
    const target = START_P + GROWTH_PER_MIN * (this.elapsed + s.t) - 0.42 * this.cool - 0.30 * this.plug - 0.14 * this.vent + this.bumps;
    this.p += (target - this.p) * Math.min(1, dtMin * 0.9);
    this.p = Math.max(0.05, this.p); this.peak = Math.max(this.peak, this.p);
    this.shake = Math.max(0, this.shake - dtMin * 0.6);
    if (this.p >= ERUPT_AT) this.erupted = true;
  }
}

/** the finale's score: how safe you kept her, how close the sand and fluid were to the design, less what the trouble cost */
export function finaleScore(peak: number, sandPct: number, fluidPct: number, trouble: number) {
  const margin = Math.max(0, 1 - peak) * 30_000, accuracy = Math.max(0, 1 - Math.abs(1 - sandPct) * 2 - Math.abs(1 - fluidPct)) * 20_000;
  return Math.max(0, Math.round(10_000 + margin + accuracy - trouble / 8));
}
