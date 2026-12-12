/** Job 5, the sand trucks. Trucks run from the sand mine to the silos. They get stuck, fall asleep, get lost, go flat and stop for lunch, and you drive out and sort it.
 *  Approval is how full the silos are. Pure simulation: the 3D side only draws it and tells it when you are helping a truck. */
/** the long way round: out of the sand mine, west past the frac pond, down past Zero-ish, back along the lease road and up the west side of the pad */
export const ROUTE: [number, number][] = [[-30, 214], [-30, 196], [-170, 196], [-170, 124], [-262, 124], [-262, -80], [-66, -80], [-66, 96], [-27, 96], [-12, 91], [4, 89]];
const SEG = ROUTE.slice(1).map((p, i) => Math.hypot(p[0] - ROUTE[i][0], p[1] - ROUTE[i][1]));
export const ROUTE_LEN = SEG.reduce((a, b) => a + b, 0);
export function posAt(d: number): { x: number; z: number; yaw: number } {
  let left = Math.max(0, Math.min(ROUTE_LEN, d));
  for (let i = 0; i < SEG.length; i++) {
    if (left <= SEG[i] || i === SEG.length - 1) { const t = SEG[i] ? left / SEG[i] : 0, a = ROUTE[i], b = ROUTE[i + 1]; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
    left -= SEG[i];
  }
  return { x: ROUTE[0][0], z: ROUTE[0][1], yaw: 0 };
}

export type Trouble = "stuck" | "asleep" | "lost" | "flat" | "lunch";
export const TROUBLE: Record<Trouble, { label: string; action: string; secs: number; color: string; needsPickup?: boolean }> = {
  stuck: { label: "STUCK", action: "Hook the tow strap and pull", secs: 2.6, color: "#ef4444", needsPickup: true },
  asleep: { label: "ASLEEP", action: "Bang on the door and wake the driver", secs: 1.0, color: "#a855f7" },
  lost: { label: "LOST", action: "Give directions: left at the water tank", secs: 1.2, color: "#38bdf8" },
  flat: { label: "FLAT TIRE", action: "Air up the tire", secs: 2.2, color: "#f59e0b" },
  lunch: { label: "AT LUNCH", action: "Confiscate the burrito", secs: 0.8, color: "#22c55e" },
};
export const STAGES = 200, STAGE_SECS = 20, SPEED = 22;
export const truckCount = (stage: number) => Math.min(12, 5 + Math.floor(stage / 3));
export const drain = (stage: number) => 0.8 + Math.min(1.5, stage * 0.045);   // percent of silo per second
export const troubleGap = (stage: number) => Math.max(9, 20 - stage * 0.5);   // seconds between breakdowns: you have to drive all over to get to them

export interface Truck { id: number; d: number; state: "driving" | "unloading" | "away" | "trouble"; t: number; trouble: Trouble | null; x: number; z: number; yaw: number }
const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export class SandRun {
  stage = 1; stageT = 0; score = 0; approval = 75; streak = 0; best = 0; over = false; cleared = false;
  trucks: Truck[] = []; work: { id: number; left: number; total: number } | null = null;
  private next = 5; private R: () => number; private scoreAcc = 0;
  constructor(seed = 1) { this.R = rng(seed * 7919 + 23); this.grow(); }
  get multiplier() { return this.streak >= 20 ? 4 : this.streak >= 10 ? 3 : this.streak >= 4 ? 2 : 1; }
  private grow() {
    while (this.trucks.length < truckCount(this.stage)) {
      const id = this.trucks.length, p = posAt(0);
      // spread the first trucks out along the road so the silos get fed from the start
      const d = this.stage === 1 ? ROUTE_LEN * (0.9 - id * 0.18) : 0;
      this.trucks.push({ id, d, state: "driving", t: 0, trouble: null, ...(this.stage === 1 ? posAt(d) : p) });
    }
  }
  /** start helping a truck that is in trouble */
  help(id: number): boolean { const t = this.trucks[id]; if (this.over || this.work || !t || t.state !== "trouble") return false; const s = TROUBLE[t.trouble!].secs; this.work = { id, left: s, total: s }; return true; }
  cancel() { this.work = null; }
  step(dt: number) {
    if (this.over) return;
    this.stageT += dt;
    if (this.stageT >= STAGE_SECS) { this.stageT = 0; this.stage++; this.score += 300 * this.multiplier; if (this.stage > STAGES) { this.stage = STAGES; this.cleared = true; this.over = true; return; } this.grow(); }
    this.approval = Math.max(0, this.approval - drain(this.stage) * dt);
    if (this.approval <= 0) { this.over = true; return; }
    this.scoreAcc += dt * (this.approval > 70 ? 20 : 8); if (this.scoreAcc >= 10) { this.score += 10; this.scoreAcc -= 10; }
    for (const t of this.trucks) {
      if (t.state === "driving") { t.d += SPEED * dt; if (t.d >= ROUTE_LEN) { t.d = ROUTE_LEN; t.state = "unloading"; t.t = 3; } Object.assign(t, posAt(t.d)); }
      else if (t.state === "unloading") { t.t -= dt; if (t.t <= 0) { this.approval = Math.min(100, this.approval + 11); t.state = "away"; t.t = 3 + this.R() * 4; } }
      else if (t.state === "away") { t.t -= dt; if (t.t <= 0) { t.state = "driving"; t.d = 0; Object.assign(t, posAt(0)); } }
    }
    this.next -= dt;
    if (this.next <= 0) {
      const can = this.trucks.filter((t) => t.state === "driving" && t.d > 40 && t.d < ROUTE_LEN - 30);
      if (can.length) {
        const t = can[Math.floor(this.R() * can.length)], kinds: Trouble[] = ["stuck", "asleep", "lost", "flat", "lunch"];
        t.trouble = kinds[Math.floor(this.R() * kinds.length)]; t.state = "trouble";
        if (t.trouble === "lost") { const a = this.R() * Math.PI * 2, r = 60 + this.R() * 220; t.x = Math.cos(a) * r; t.z = Math.sin(a) * r; t.yaw = this.R() * Math.PI * 2; }   // lost: could be anywhere at all
        else { const side = this.R() < 0.5 ? -1 : 1, off = t.trouble === "stuck" ? 6 : 3.5; t.x += Math.cos(t.yaw) * side * off; t.z -= Math.sin(t.yaw) * side * off; }
        this.next = troubleGap(this.stage) * (0.7 + this.R() * 0.6);
      } else this.next = 1;
    }
    if (this.work) {
      this.work.left -= dt;
      if (this.work.left <= 0) {
        const t = this.trucks[this.work.id]; this.work = null; t.trouble = null; t.state = "driving"; Object.assign(t, posAt(t.d));
        this.streak++; this.best = Math.max(this.best, this.streak); this.score += 400 * this.multiplier;
      }
    }
  }
}
