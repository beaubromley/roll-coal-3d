/** Headless manifold runs: a perfect memory clears all 200 stages; a human-sized memory gets well past the target of 10 and then stalls. */
import assert from "node:assert";
import { ManifoldRun, STAGES, CELLS, sizeAt, modeAt } from "../src/roles/manifold/sim.ts";

assert.equal(sizeAt(1), 3);
assert.ok(sizeAt(10) <= 7 && sizeAt(200) <= 14, "it grows, but stops somewhere");
assert.equal(modeAt(4), "order"); assert.equal(modeAt(5), "lineup");

/** remembers `span` levers; past that it guesses */
function play(seed: number, span: number) {
  const run = new ManifoldRun(seed); let guard = 0, wait = 0;
  while (!run.over && guard++ < 3_000_000) {
    if (run.phase === "recall" && (wait += 0.05) > 0.3) {
      wait = 0;
      const i = run.got.length;
      let cell = run.mode === "order" ? run.answer[i] : run.answer.find((c) => !run.got.includes(c))!;
      if (i >= span) { const open = Array.from({ length: CELLS }, (_, c) => c).filter((c) => !run.got.includes(c)); cell = open[(seed * 31 + guard * 17) % open.length]; }
      run.tap(cell);
    }
    run.step(0.05);
  }
  return run;
}
const perfect = play(1, 99);
assert.ok(perfect.cleared, `a perfect memory clears all ${STAGES} stages (stopped at ${perfect.stage})`);
const human = [1, 2, 3].map((s) => play(s, 7).stage);
assert.ok(human.every((s) => s >= 10 && s < 30), `a memory of seven passes the target and then stalls (${human})`);
const poor = [1, 2, 3].map((s) => play(s, 3).stage);
assert.ok(poor.every((s) => s < 10), `a memory of three does not make the target (${poor})`);
// a change of plans changes what has to be thrown
const late = new ManifoldRun(5); let changed = false;
for (let s = 9; s < 80 && !changed; s += 2) { late.jumpTo(s); changed = !!late.change; if (changed) assert.notDeepEqual([...late.show].sort(), [...late.answer].sort()); }
assert.ok(changed, "plans change");
console.log(`manifold ok: perfect cleared ${STAGES}, a memory of seven stopped at ${human.join(", ")}, of three at ${poor.join(", ")}`);
