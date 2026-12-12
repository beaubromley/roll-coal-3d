/** Headless wireline runs: every pattern is playable, a perfect bot clears 200 stages, a sloppy bot is run out early. Run: npm test */
import assert from "node:assert";
import { generate, minGap, maxChord, WirelineRun, STAGES, LANES } from "../src/roles/wireline/sim.ts";

const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// 1. every pattern is deterministic and humanly playable
for (let stage = 1; stage <= STAGES; stage++) for (const seed of [1, 2, 3, 4, 5]) {
  const a = generate(seed, stage), b = generate(seed, stage);
  assert.deepStrictEqual(a, b, "deterministic");
  assert.ok(a.clusters.length >= 3 && a.clusters.length <= 14, "cluster count");
  let prev = -1;
  for (const c of a.clusters) {
    assert.ok(c.t > prev, "sorted"); if (prev >= 0) assert.ok(c.t - prev >= minGap(stage) - 1e-9, `gap too small at stage ${stage}`); prev = c.t;
    assert.ok(c.shots.length >= 1 && c.shots.length <= maxChord(stage), "chord size");
    assert.strictEqual(new Set(c.shots.map((s) => s.lane)).size, c.shots.length, "distinct lanes");
    for (const s of c.shots) assert.ok(s.lane >= 0 && s.lane < LANES);
  }
}

// 2. a bot plays a whole run
function play(seed: number, jitter: number, missRate: number) {
  const run = new WirelineRun(seed), R = rng(seed + 99), dt = 0.01;
  const queue: { at: number; lane: number; stage: number }[] = [];
  let planned = 0, guard = 0;
  while (!run.over && guard++ < 4_000_000) {
    if (planned !== run.stage) {   // schedule this stage's presses once
      planned = run.stage;
      for (const c of run.pattern.clusters) for (const s of c.shots) if (R() >= missRate) queue.push({ at: s.t + (R() - 0.5) * 2 * jitter, lane: s.lane, stage: run.stage });
    }
    for (let i = queue.length - 1; i >= 0; i--) if (queue[i].stage === run.stage && queue[i].at <= run.t) { run.press(queue[i].lane); queue.splice(i, 1); }
    run.step(dt);
  }
  return run;
}
const perfect = play(1, 0.02, 0);
assert.ok(perfect.cleared && perfect.approval > 0, `perfect bot should clear all ${STAGES} stages (stopped at ${perfect.stage})`);
assert.ok(perfect.best > 100, "a perfect run builds a long streak");
const sloppy = [1, 2, 3, 4, 5].map((s) => play(s, 0.16, 0.18).stage);
const mean = sloppy.reduce((a, b) => a + b, 0) / sloppy.length;
assert.ok(mean > 2 && mean < 60, `a sloppy bot is moved on early (mean stage ${mean.toFixed(1)})`);
console.log(`wireline ok: perfect cleared ${STAGES}, sloppy stopped at stages ${sloppy.join(", ")}`);
