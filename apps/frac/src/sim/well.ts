/** One well taking one stage. Pure physics: no screen, no 3D. Time is in job minutes, volume in barrels,
 *  pressure in psi, sand concentration in ppa (pounds of sand added per gallon of clean fluid). */

export const TVD = 7400;
export const BBL_PER_FT = 0.02218;      // inside the casing
export const CLOSURE = 6820;
export const MAX_RATE = 110;
export const KICKOUT = 12500;
export const POPOFF = 14000;
export const SAND_DESIGN = 400_000;     // lb a stage
export const TOE_MD = 18200;
export const STAGE_FT = 200;

export const mdOfStage = (stage: number) => TOE_MD - (stage - 1) * STAGE_FT;
export const slurryPpg = (ppa: number) => (8.34 + ppa) / (1 + 0.0453 * ppa);

export interface HardStreak { from: number; to: number; factor: number }   // in barrels of sand-laden fluid at the perfs
export interface WellInput { rate: number; ppa: number; fr: number; div?: number }   // set points; fr in gallons per thousand, diverter in lb a minute
/** how much of the friction reducer's best effect you get at `fr` gpt: it saturates, so a little less than design costs a little, and none costs a lot */
export const frEffect = (fr: number) => (1 - Math.exp(-3.2 * Math.min(1.15, Math.max(0, fr)))) / (1 - Math.exp(-3.2));
export const DIVERT_HOLES_PER_LB = 1 / 75;   // each 75 lb of diverter opens another hole
export const DIVERT_OK_LB = 450;               // past this the fracture starts to plug
export const DIVERT_PSI_PER_LB = 4.5;          // the rise as it lands and plugs the holes taking the most; it bleeds off as fluid finds new ones
export type WellEvent = "seated" | "breakdown" | "kickout" | "popoff" | "screenout";

/** a slug of what went in the top: its sand, how much friction reducer it got, and any diverter riding in it (lb a barrel) */
interface Parcel { bbl: number; ppa: number; fr: number; div: number }

export class Well {
  readonly md: number;
  readonly casing: number;               // barrels from surface to the top perf
  private queue: Parcel[];
  t = 0;
  rate = 0;
  pressure = 0;
  net = 0;
  /** how packed the near-well fracture is: past 1 it is screened out */
  bridge = 0;
  pumped = 0;                            // slurry barrels this stage
  sandSurface = 0;                       // lb put in at the blender
  sandPlaced = 0;                        // lb that has gone through the perfs
  ppaSurface = 0;
  ppaPerf = 0;
  cd = 0.7;
  open = 34;                             // of 40 holes
  seated = false;
  /** diverter that has reached the perfs, and what has gone in at surface (some may still be in the pipe) */
  divLb = 0; divPumped = 0;
  /** the pressure rise from diverter landing, and from the neighbor's frac (a frac hit). Both bleed off. */
  divPsi = 0; hitPsi = 0;
  brokeDown = false;
  screenedOut = false;
  tripped = false;                       // pumps kicked out and not yet reset
  shutIn = false;
  /** barrels pumped since sand was last on at surface (the flush) */
  flushBbl = 0;
  private sandStarted = false;
  private sinceStop = 0;
  private streakBbl = 0;
  private lastQ = 0;
  readonly streaks: HardStreak[];

  constructor(stage: number, streaks: HardStreak[] = []) {
    this.md = mdOfStage(stage);
    this.casing = this.md * BBL_PER_FT;
    this.queue = [{ bbl: this.casing, ppa: 0, fr: 1, div: 0 }];
    this.streaks = streaks;
    this.pressure = this.isip();
    this.net = this.baseNet();
  }

  private baseNet() { return 180 + 130 * Math.pow(this.pumped / 4000, 0.5); }
  private bridgePsi() { return 2600 * Math.pow(Math.max(0, this.bridge), 1.5); }

  /** average slurry weight in the upright part of the well, where it counts for hydrostatic */
  private columnPpg() {
    const vertical = TVD * BBL_PER_FT;
    let left = vertical, sum = 0;
    // the newest fluid is at the end of the queue (surface)
    for (let i = this.queue.length - 1; i >= 0 && left > 0; i--) {
      const take = Math.min(left, this.queue[i].bbl);
      sum += take * slurryPpg(this.queue[i].ppa); left -= take;
    }
    return sum / (vertical - Math.max(0, left));
  }

  /** pipe friction is made along the whole string, so it follows what is in the string now, not what just went in the top */
  private inPipe() {
    let bbl = 0, ppa = 0, fr = 0;
    for (const p of this.queue) { bbl += p.bbl; ppa += p.ppa * p.bbl; fr += frEffect(p.fr) * p.bbl; }
    return bbl > 0 ? { ppa: ppa / bbl, fr: fr / bbl } : { ppa: 0, fr: 1 };
  }

  /** the shut-in pressure: what is left when all friction is gone */
  isip() { return CLOSURE + this.net - 0.052 * (this.queue ? this.columnPpg() : 8.34) * TVD; }

  /** how much sand the rock will take right now */
  tolerance(fr: number) {
    let k = 2.4 * Math.min(1.15, Math.pow(Math.max(1, this.rate) / 80, 0.8)) * (0.75 + 0.25 * Math.min(1.15, Math.max(0, fr)));
    for (const s of this.streaks) if (this.streakBbl >= s.from && this.streakBbl <= s.to) k *= s.factor;
    return k;
  }

  /** put the ball on seat, shut-down hammer and everything else, in small steps */
  step(dtMin: number, input: WellInput): WellEvent[] {
    const events: WellEvent[] = [];
    for (let left = dtMin; left > 1e-9; left -= 0.05) this.tick(Math.min(0.05, left), input, events);
    return events;
  }

  private tick(dt: number, input: WellInput, events: WellEvent[]) {
    this.t += dt;
    const stopped = this.shutIn || this.tripped || this.screenedOut;
    const target = stopped ? 0 : Math.max(0, Math.min(MAX_RATE, input.rate));
    // the pumps do what you tell them, at once: rate changes hit the pressure instantly
    this.rate = target;
    const q = this.rate;
    const ppa = q > 0 ? input.ppa : 0;
    this.ppaSurface = ppa;
    const vol = q * dt;

    if (vol > 0) {
      this.pumped += vol;
      const sandRate = ppa * 42 * (vol / (1 + 0.0453 * ppa));
      this.sandSurface += sandRate;
      if (ppa > 0) { this.sandStarted = true; this.flushBbl = 0; } else if (this.sandStarted) this.flushBbl += vol;

      // down the pipe: in at the surface, the same volume out through the perfs
      const lbDiv = Math.max(0, input.div ?? 0) * dt, div = lbDiv / vol, fr = input.fr;
      this.divPumped += lbDiv;
      const top = this.queue[this.queue.length - 1];
      if (top && top.ppa === ppa && Math.abs(top.fr - fr) < 0.02 && Math.abs(top.div - div) < 0.005 && top.bbl < 4) top.bbl += vol; else this.queue.push({ bbl: vol, ppa, fr, div });
      let out = vol, perfSand = 0, perfBbl = 0, landed = 0;
      while (out > 1e-9 && this.queue.length) {
        const p = this.queue[0], take = Math.min(out, p.bbl);
        perfSand += p.ppa * take; perfBbl += take; landed += p.div * take; p.bbl -= take; out -= take;
        if (p.bbl <= 1e-9) this.queue.shift();
      }
      this.ppaPerf = perfBbl > 0 ? perfSand / perfBbl : 0;
      const lb = this.ppaPerf * 42 * (perfBbl / (1 + 0.0453 * this.ppaPerf));
      this.sandPlaced += lb;
      if (this.ppaPerf > 0.05) this.streakBbl += perfBbl;
      // diverter does its work where it lands: a rise first, then more holes open
      this.divPsi = this.divPsi * Math.exp(-dt / 8) + landed * DIVERT_PSI_PER_LB;
      this.divLb += landed; this.open = Math.min(40, 34 + this.divLb * DIVERT_HOLES_PER_LB);
      this.cd = Math.min(0.9, this.cd + lb * 4e-7);
      if (!this.seated && this.pumped >= this.casing - 15) { this.seated = true; events.push("seated"); }
      if (this.seated && !this.brokeDown && this.pumped >= this.casing + 25) { this.brokeDown = true; events.push("breakdown"); }
      this.sinceStop = 0;
    } else this.sinceStop += dt;

    // packing: builds when the rock is being asked to take more than it will, clears with clean fluid
    if (!this.screenedOut && vol > 0) {
      const over = this.ppaPerf - this.tolerance(input.fr);
      if (over > 0) this.bridge += over * dt * 0.22 + this.bridge * 0.05 * dt;
      else this.bridge = Math.max(0, this.bridge - dt * (this.ppaPerf < 0.3 ? 0.22 : 0.07));
    }
    if (this.divLb > DIVERT_OK_LB && !this.screenedOut && vol > 0) this.bridge += (this.divLb - DIVERT_OK_LB) * 6e-5 * dt;
    this.hitPsi *= Math.exp(-dt / 2.5);
    this.net = this.baseNet() + this.bridgePsi();

    // surface pressure
    const hydro = 0.052 * this.columnPpg() * TVD;
    const base = CLOSURE + this.net - hydro;
    if (q > 0) {
      const string = this.inPipe(), frEff = 0.72 * string.fr;
      const pipe = 4850 * (this.md / TOE_MD) * Math.pow(q / 90, 1.8) * ((1 - frEff) / 0.28) * (1 + 0.008 * string.ppa);
      const perf = (0.2369 * q * q * slurryPpg(this.ppaPerf)) / (this.open ** 2 * 0.4 ** 4 * this.cd ** 2);
      const nwb = (this.brokeDown ? 45 : 140) * Math.sqrt(q);
      const seatBump = this.seated && !this.brokeDown ? 700 : 0;
      // sand reaching the perfs adds a little friction through the holes and near the wellbore; the weight of the column (above) is the bigger effect
      const sandPsi = 40 * Math.pow(this.ppaPerf, 0.9) * Math.sqrt(q / 90);
      this.pressure = base + pipe + perf + nwb + seatBump + sandPsi + this.divPsi + this.hitPsi;
      this.lastQ = q;
    } else if (this.lastQ > 0) {
      // water hammer, then a slow leak-off
      const s = this.sinceStop;
      const hammer = 700 * Math.exp(-s / 1.1) * Math.cos(s * 7) * Math.min(1, this.lastQ / 60);
      this.pressure = base + hammer - Math.min(260, s * 22);
    } else this.pressure = base;

    if (q > 0 && this.pressure >= KICKOUT) {
      if (this.pressure >= POPOFF) events.push("popoff");
      this.tripped = true; this.rate = 0;
      events.push("kickout");
      if (this.bridge >= 0.75) { this.screenedOut = true; events.push("screenout"); }
    }
  }

  /** bring the pumps back after a kickout */
  reset() { if (!this.screenedOut) this.tripped = false; }
}
