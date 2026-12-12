/** Job 3, the zipper manifold, as a memory game on the real valve skids: four wells, six levers each.
 *  LINEUP rounds: study which levers are open, the board closes, open them again.
 *  CALL ORDER rounds (every fourth stage): the levers light one at a time; throw them in the same order.
 *  Later, a change of plans arrives after the board closes. Pure simulation, deterministic from a seed. */
export const LEVERS = ["SWAB", "CROWN", "IN PD", "OUT PD", "UP ZIP", "LOW ZIP"];
export const WELLS = ["RED", "GREEN", "BLUE", "YELLOW"], COLORS = ["#ef4444", "#22c55e", "#3b82f6", "#eab308"];
export const STAGES = 200, CELLS = WELLS.length * LEVERS.length;
export const cellName = (c: number) => `${WELLS[Math.floor(c / LEVERS.length)]} ${LEVERS[c % LEVERS.length]}`;

/** the first stage where the radio can change the plan */
export const CHANGES_AT = 21;
export type Mode = "lineup" | "order";
export const modeAt = (stage: number): Mode => (stage >= 4 && stage % 4 === 0 ? "order" : "lineup");
/** how many levers there are to remember */
export const sizeAt = (stage: number) => (modeAt(stage) === "order" ? Math.min(10, 2 + Math.floor(stage / 4)) : Math.min(14, 2 + Math.ceil(stage / 2.5)));
/** seconds each call is lit for in a call order round */
export const beatAt = (stage: number) => Math.max(0.42, 0.85 - stage * 0.008);
/** seconds to study a lineup */
export const studyAt = (stage: number) => Math.max(1.6, sizeAt(stage) * Math.max(0.35, 1 - stage * 0.012) - 1);   // a second less than it used to be

const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export type Phase = "study" | "recall" | "result";

export class ManifoldRun {
  stage = 1; score = 0; approval = 70; streak = 0; best = 0; over = false; cleared = false;
  mode: Mode = "lineup"; phase: Phase = "study"; t = 0;
  /** what is shown while studying, what has to be thrown (they differ after a change of plans), and what you have thrown */
  show: number[] = []; answer: number[] = []; got: number[] = []; misses = 0;
  change: string | null = null;
  /** the latest lever pulled, and the line after a round */
  last: { cell: number; ok: boolean; at: number } | null = null; result: { ok: boolean; text: string } | null = null;
  private R: () => number;

  constructor(seed = 1) { this.R = rng(seed * 7919 + 5); this.deal(); }
  get multiplier() { return this.streak >= 30 ? 4 : this.streak >= 15 ? 3 : this.streak >= 6 ? 2 : 1; }
  get studyTime() { return this.mode === "order" ? 0.7 + this.show.length * beatAt(this.stage) : studyAt(this.stage) + 0.4; }
  get recallTime() { return 8 + this.answer.length * 2.2; }
  jumpTo(stage: number) { this.stage = Math.max(1, Math.min(STAGES, stage)); this.approval = 100; this.deal(); }

  private pick(from: number[]) { return from.splice(Math.floor(this.R() * from.length), 1)[0]; }
  private deal() {
    const free = Array.from({ length: CELLS }, (_, i) => i);
    this.mode = modeAt(this.stage);
    this.show = Array.from({ length: sizeAt(this.stage) }, () => this.pick(free));
    this.answer = [...this.show]; this.change = null;
    if (this.mode === "lineup" && this.stage >= CHANGES_AT && this.R() < 0.4) {
      if (this.R() < 0.5) { const c = this.answer[Math.floor(this.R() * this.answer.length)]; this.answer = this.answer.filter((x) => x !== c); this.change = `Change of plans: leave ${cellName(c)} SHUT.`; }
      else { const c = this.pick(free); this.answer.push(c); this.change = `Change of plans: open ${cellName(c)} too.`; }
    }
    this.got = []; this.misses = 0; this.t = 0; this.phase = "study"; this.last = null; this.result = null;
  }
  /** the levers lit right now (study only) */
  lit(): number[] {
    if (this.phase !== "study") return [];
    if (this.mode === "lineup") return this.t < 0.4 ? [] : this.show;
    const beat = beatAt(this.stage), i = Math.floor((this.t - 0.5) / beat);
    return this.t > 0.5 && i < this.show.length && (this.t - 0.5) % beat < beat * 0.72 ? [this.show[i]] : [];
  }
  /** you have seen enough */
  ready() {
    if (this.over || this.phase !== "study" || this.mode !== "lineup" || this.t < 0.5) return;
    this.score += Math.max(0, Math.round((this.studyTime - this.t) * 20)) * this.multiplier;
    this.phase = "recall"; this.t = 0;
  }
  /** throw a lever */
  tap(cell: number) {
    if (this.over || this.phase !== "recall" || cell < 0 || cell >= CELLS || this.got.includes(cell)) return;
    const ok = this.mode === "order" ? this.answer[this.got.length] === cell : this.answer.includes(cell);
    this.last = { cell, ok, at: this.t };
    if (!ok) {
      this.streak = 0; this.misses++; this.approval = Math.max(0, this.approval - 12);
      if (this.approval <= 0) this.over = true; else if (this.misses >= 3) this.end(false, "Three wrong levers. Here is what it was.");
      return;
    }
    this.got.push(cell); this.streak++; this.best = Math.max(this.best, this.streak); this.score += 100 * this.multiplier;
    if (this.got.length === this.answer.length) {
      this.score += 50 * this.answer.length * this.multiplier; this.approval = Math.min(100, this.approval + (this.misses ? 6 : 10));
      this.end(true, this.misses ? "Lined up." : "Not one wrong. Buck is suspicious.");
    }
  }
  private end(ok: boolean, text: string) { this.phase = "result"; this.t = 0; this.result = { ok, text }; }

  step(dt: number) {
    if (this.over) return;
    this.t += dt;
    if (this.phase === "study") { if (this.t >= this.studyTime) { this.phase = "recall"; this.t = 0; } }
    else if (this.phase === "recall") {
      if (this.t >= this.recallTime) { this.streak = 0; this.approval = Math.max(0, this.approval - 20); if (this.approval <= 0) this.over = true; else this.end(false, "Too slow. The frac is waiting."); }
    } else if (this.t >= (this.result!.ok ? 1.2 : 2.6)) {
      if (this.result!.ok) { if (this.stage >= STAGES) { this.cleared = true; this.over = true; return; } this.stage++; }
      this.deal();   // a missed round comes round again with a new lineup
    }
  }
}
