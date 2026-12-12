/** Job 4, the pump row. Pumps start having problems at random. You start with one mechanic; a second and a third join
 *  as it gets faster, and it keeps getting faster than the number you had before could ever handle. Pick the right tool, go to the right pump, and choose which ones to save.
 *  Approval follows the rate the fleet can still deliver. Pure simulation, deterministic from a seed. */
export const TOOLS = ["WRENCH", "OIL", "FAN", "RESET", "FUEL", "SPARE"];
export type Problem = "packing" | "oil" | "heat" | "fault" | "fuel" | "dead";
export const FIX: Record<Problem, { tool: number; secs: number; label: string }> = {
  packing: { tool: 0, secs: 1.3, label: "PACKING LEAK" },
  oil: { tool: 1, secs: 1.0, label: "LOW OIL" },
  heat: { tool: 2, secs: 1.5, label: "RUNNING HOT" },
  fault: { tool: 3, secs: 0.8, label: "ENGINE FAULT" },
  fuel: { tool: 4, secs: 1.7, label: "LOW FUEL" },
  dead: { tool: 5, secs: 3.0, label: "TRIPPED" },
};
export const STAGES = 200, STAGE_SECS = 14;
export const pumpCount = (stage: number) => Math.min(20, 6 + Math.floor((stage - 1) * 0.8));
export const faultGap = (stage: number) => Math.max(0.42, 3.8 - stage * 0.12);
/** how many mechanics you have, and so how many pumps can be worked on at once */
export const SECOND_AT = 5, THIRD_AT = 12;
export const crewAt = (stage: number) => (stage >= THIRD_AT ? 3 : stage >= SECOND_AT ? 2 : 1);
export const tripTime = (stage: number) => Math.max(5, 14 - stage * 0.12);

export interface Pump { problem: Problem | null; left: number }
const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export class PumpRun {
  stage = 1; stageT = 0; score = 0; approval = 70; streak = 0; best = 0; over = false; cleared = false;
  spares = 3; private spareT = 0; private next = 1.5; private R: () => number;
  pumps: Pump[] = []; jobs: { pump: number; left: number; total: number }[] = []; note = "";
  constructor(seed = 1) { this.R = rng(seed * 7919 + 11); this.grow(); }
  get crew() { return crewAt(this.stage); }
  get multiplier() { return this.streak >= 30 ? 4 : this.streak >= 15 ? 3 : this.streak >= 6 ? 2 : 1; }
  /** pumps still making rate: everything that has not tripped */
  get working() { return this.pumps.filter((p) => p.problem !== "dead").length; }
  /** what the job needs: four pumps in five */
  get need() { return Math.ceil(this.pumps.length * 0.8); }
  jumpTo(stage: number) { this.stage = Math.max(1, Math.min(STAGES, stage)); this.approval = 100; this.grow(); }
  private grow() { while (this.pumps.length < pumpCount(this.stage)) this.pumps.push({ problem: null, left: 0 }); }
  private bump(a: number) { this.approval = Math.max(0, Math.min(100, this.approval + a)); if (this.approval <= 0) this.over = true; }
  /** take a tool to a pump */
  use(pump: number, tool: number): "ok" | "busy" | "wrong" | "nospare" {
    if (this.over || this.jobs.length >= this.crew || this.jobs.some((j) => j.pump === pump)) return "busy";
    const p = this.pumps[pump];
    if (!p || !p.problem || FIX[p.problem].tool !== tool) { this.streak = 0; this.bump(-3); this.note = "Wrong tool."; return "wrong"; }
    if (p.problem === "dead" && this.spares - this.jobs.filter((j) => this.pumps[j.pump].problem === "dead").length < 1) { this.note = "No spares. Gears is looking."; return "nospare"; }
    this.jobs.push({ pump, left: FIX[p.problem].secs, total: FIX[p.problem].secs }); this.note = ""; return "ok";
  }
  step(dt: number) {
    if (this.over) return;
    this.stageT += dt;
    if (this.stageT >= STAGE_SECS) {
      this.stageT = 0; this.stage++; this.score += 300 * this.multiplier; this.bump(4);
      if (this.stage > STAGES) { this.stage = STAGES; this.cleared = true; this.over = true; return; }
      this.grow();
    }
    this.next -= dt;
    if (this.next <= 0) {
      const ok = this.pumps.map((p, i) => (p.problem ? -1 : i)).filter((i) => i >= 0);
      if (ok.length) {
        const kinds: Problem[] = ["packing", "oil", "heat", "fault", "fuel"];
        const p = this.pumps[ok[Math.floor(this.R() * ok.length)]]; p.problem = kinds[Math.floor(this.R() * kinds.length)]; p.left = tripTime(this.stage);
      }
      this.next = faultGap(this.stage) * (0.7 + this.R() * 0.6);
    }
    this.pumps.forEach((p, i) => {
      if (!p.problem || p.problem === "dead" || this.jobs.some((j) => j.pump === i)) return;
      p.left -= dt;
      if (p.left <= 0) { p.problem = "dead"; p.left = 0; this.streak = 0; this.bump(-4); }
    });
    for (const job of [...this.jobs]) {
      job.left -= dt; if (job.left > 0) continue;
      const p = this.pumps[job.pump], early = p.problem !== "dead" && p.left > tripTime(this.stage) * 0.5;
      if (p.problem === "dead") this.spares--;
      p.problem = null; p.left = 0; this.jobs.splice(this.jobs.indexOf(job), 1);
      this.streak++; this.best = Math.max(this.best, this.streak); this.score += (200 + (early ? 100 : 0)) * this.multiplier; this.bump(1);
    }
    this.spareT += dt; if (this.spareT >= 10) { this.spareT = 0; if (this.spares < 4) this.spares++; }
    const short = this.need - this.working;
    if (short > 0) this.bump(-short * 1.6 * dt); else this.bump(0.6 * dt);
  }
}
