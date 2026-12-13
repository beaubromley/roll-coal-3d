/** Job 1, wireline: shoot perfs. The gun is pulled up the hole; each cluster is a row of notes on six lanes (clock positions around the casing).
 *  Pure simulation: no screen code, deterministic from a seed, so tests and bots can run it. */
export const LANES = 6;
export const CLOCK = ["12", "2", "4", "6", "8", "10"];
export const WINDOW = { perfect: 0.045, great: 0.09, ok: 0.14 };   // seconds either side of a note
export const STAGES = 200, WELL_STAGES = 50;
/** seconds the clock waits after a stage is announced before its perf points start up the hole */
export const STAGE_PAUSE = 1.5;

export interface Shot { lane: number; t: number; hit: "perfect" | "great" | "ok" | "miss" | null }
export interface Cluster { t: number; shots: Shot[] }
export interface Pattern { stage: number; name: string; clusters: Cluster[]; duration: number; lookahead: number; spin: boolean }

const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** how hard a stage is: the smallest gap a player is asked to handle, and how big a chord may be */
export function minGap(stage: number) { return Math.max(0.3, 1.0 - stage * 0.0145); }
export function maxChord(stage: number) { return stage < 6 ? 1 : stage < 16 ? 2 : 3; }
export function patternName(stage: number) {
  if (stage % WELL_STAGES === 0) return ["Preston's Engineered Design v1", "Preston's Engineered Design v2", "The Office's Optimum Design", "The Office's Optimum Design (Final)"][stage / WELL_STAGES - 1];
  return stage < 6 ? "Textbook" : stage < 16 ? "Limited Entry" : stage < 31 ? "Extreme Limited Entry" : stage < 51 ? "Engineered Completion" : stage < 101 ? "Frac Hit Mitigation" : "Optimum Design";
}

export function generate(seed: number, stage: number): Pattern {
  const R = rng(seed * 7919 + stage * 104729 + 1);
  const n = Math.min(14, 3 + Math.floor(stage / 7) + (stage % WELL_STAGES === 0 ? 2 : 0));
  const gap0 = minGap(stage), cmax = maxChord(stage);
  const syncopated = stage > 15;
  let t = 1.6, lane = (R() * LANES) | 0;
  const clusters: Cluster[] = [];
  for (let i = 0; i < n; i++) {
    const k = 1 + (cmax > 1 && R() < Math.min(0.7, 0.2 + stage / 120) ? Math.floor(R() * cmax) : 0);
    const lanes = new Set<number>();
    // neighbors in time are neighbors in space early, and jump around later
    const jump = stage < 6 ? 0 : stage < 16 ? 1 : stage < 31 ? 2 : 3;
    lane = (lane + (jump ? 1 + Math.floor(R() * jump) * (R() < 0.5 ? 1 : -1) : 0) + LANES * 4) % LANES; lanes.add(lane);
    // early chords are two keys side by side on the ring (like Q and W); across-the-ring pairs come later
    while (lanes.size < k) lanes.add(stage < 16 ? (lane + 1) % LANES : (lane + 1 + Math.floor(R() * (LANES - 1))) % LANES);
    clusters.push({ t, shots: [...lanes].sort((a, b) => a - b).map((l) => ({ lane: l, t, hit: null })) });
    const slack = syncopated ? 1 + R() * 0.9 : 1.15 + R() * 0.1;
    t += (gap0 + 0.06 * (k - 1)) * slack;
  }
  return { stage, name: patternName(stage), clusters, duration: t + 0.8, lookahead: Math.max(1.1, 2.2 - stage * 0.008), spin: stage > 100 };
}

export type Judge = "perfect" | "great" | "ok" | "miss" | "wrong" | "spam";
export interface PressResult { judge: Judge; points: number }

/** one run of the job: stages in order until approval hits 0 or stage 200 is cleared */
export class WirelineRun {
  stage = 0; score = 0; approval = 60; streak = 0; best = 0; over = false; cleared = false;
  pattern!: Pattern; t = 0; last: PressResult | null = null;
  seed: number;
  constructor(seed = 1) { this.seed = seed; this.nextStage(); }
  get multiplier() { return this.streak >= 50 ? 4 : this.streak >= 25 ? 3 : this.streak >= 10 ? 2 : 1; }
  nextStage() {
    this.stage++;
    if (this.stage > STAGES) { this.cleared = true; this.over = true; return; }
    this.pattern = generate(this.seed, this.stage); this.t = this.stage > 1 ? -STAGE_PAUSE : 0;
  }
  /** practice: start at a given stage with a full approval bar */
  jumpTo(stage: number) { this.stage = Math.max(1, Math.min(STAGES, stage)) - 1; this.approval = 100; this.nextStage(); }
  private bump(a: number) { this.approval = Math.max(0, Math.min(100, this.approval + a)); if (this.approval <= 0) this.over = true; }
  private miss() { this.streak = 0; this.bump(-10); this.last = { judge: "miss", points: 0 }; }
  press(lane: number): PressResult {
    let bestShot: Shot | null = null, anyNear = false;
    for (const c of this.pattern.clusters) for (const s of c.shots) {
      const d = Math.abs(s.t - this.t); if (d > WINDOW.ok) continue;
      anyNear = anyNear || s.hit === null;
      if (s.lane === lane && s.hit === null && (!bestShot || d < Math.abs(bestShot.t - this.t))) bestShot = s;
    }
    let r: PressResult;
    if (bestShot) {
      const d = Math.abs(bestShot.t - this.t), judge = d <= WINDOW.perfect ? "perfect" : d <= WINDOW.great ? "great" : "ok";
      bestShot.hit = judge; this.streak++; this.best = Math.max(this.best, this.streak);
      const pts = { perfect: 300, great: 200, ok: 100 }[judge] * this.multiplier; this.score += pts;
      this.bump({ perfect: 2, great: 1, ok: 0 }[judge]); r = { judge, points: pts };
    } else if (anyNear) { this.streak = 0; this.bump(-6); r = { judge: "wrong", points: 0 }; }
    else { this.bump(-3); r = { judge: "spam", points: 0 }; }
    this.last = r; return r;
  }
  /** advance time; unhit notes that slip past the window are misses; the stage ends when the gun is out */
  step(dt: number) {
    if (this.over) return;
    this.t += dt;
    for (const c of this.pattern.clusters) for (const s of c.shots) if (s.hit === null && this.t - s.t > WINDOW.ok) { s.hit = "miss"; this.miss(); if (this.over) return; }
    if (this.t >= this.pattern.duration) { this.score += 500 * this.multiplier; this.bump(5); this.nextStage(); }
  }
}
