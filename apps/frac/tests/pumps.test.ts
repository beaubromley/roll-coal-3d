/** Headless pump row runs: a quick mechanic lasts well past the target stage, a slow one does not. Run: npm test */
import assert from "node:assert";
import { PumpRun, FIX } from "../src/roles/pumps/sim.ts";

function play(seed: number, think: number) {
  const run = new PumpRun(seed); let clock = 0, ready = 0;
  while (!run.over && clock < 4000) {
    if (run.jobs.length < run.crew && clock >= ready) {
      const bad = run.pumps.map((p, i) => ({ p, i })).filter((x) => !run.jobs.some((j) => j.pump === x.i) && x.p.problem && (x.p.problem !== "dead" || run.spares > 0));
      const urgent = run.working < run.need ? bad.find((x) => x.p.problem === "dead") : undefined;
      const pick = urgent ?? bad.filter((x) => x.p.problem !== "dead").sort((a, b) => a.p.left - b.p.left)[0] ?? bad[0];
      if (pick) { run.use(pick.i, FIX[pick.p.problem!].tool); ready = clock + think; }
    }
    run.step(0.05); clock += 0.05;
  }
  return run;
}
const quick = [1, 2, 3].map((s) => play(s, 0.4).stage), slow = [1, 2, 3].map((s) => play(s, 3.5).stage);
assert.ok(quick.every((s) => s >= 20), `a quick mechanic gets well past stage 20 (${quick})`);
assert.ok(slow.every((s, i) => s < quick[i]), `a slow one is moved on sooner (${slow} vs ${quick})`);
console.log(`pumps ok: quick stopped at stages ${quick.join(", ")}, slow at ${slow.join(", ")}`);
