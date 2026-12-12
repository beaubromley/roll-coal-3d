/** Headless sand runs: helping trucks promptly keeps the silos up well past the target stage, ignoring them does not. Run: npm test */
import assert from "node:assert";
import { SandRun, ROUTE_LEN, posAt } from "../src/roles/sand/sim.ts";

assert.ok(ROUTE_LEN > 100 && Number.isFinite(posAt(ROUTE_LEN / 2).x));
/** `travel` is how long it takes to get to a truck */
function play(seed: number, travel: number) {
  const run = new SandRun(seed); let clock = 0, arrive = -1, target = -1;
  while (!run.over && clock < 5000) {
    if (!run.work) {
      if (target < 0) { const t = run.trucks.find((x) => x.state === "trouble"); if (t) { target = t.id; arrive = clock + travel; } }
      else if (clock >= arrive) { run.help(target); target = -1; }
    }
    run.step(0.05); clock += 0.05;
  }
  return run;
}
const quick = [1, 2, 3].map((s) => play(s, 25).stage), never = [1, 2, 3].map((s) => play(s, 100000).stage);
assert.ok(quick.every((s) => s >= 10), `driving out promptly gets past stage 10 (${quick})`);
assert.ok(never.every((s) => s < 8), `ignoring the trucks empties the silos early (${never})`);
console.log(`sand ok: prompt help reached stages ${quick.join(", ")}, ignored ${never.join(", ")}`);
