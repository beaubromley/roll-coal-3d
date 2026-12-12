/** The Hump: a careful treater keeps her under control, one who dawdles or screens out lets her go. Run: npm test */
import assert from "node:assert";
import { Stage } from "../src/sim/stage.ts";
import { nowAt } from "../src/sim/design.ts";
import { VolcanoRun } from "../src/sim/volcano.ts";

const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function finale(seed: number, pace: "careful" | "slow" | "greedy") {
  const s = new Stage("simul", { stage: 4, sides: ["A", "B"], rand: rng(seed) }), v = new VolcanoRun();
  for (let i = 0; i < 6000 && !s.done && !v.erupted; i++) {
    const dt = 0.1, live = s.wells.filter((w) => !w.well.screenedOut), lead = s.wells[0], cur = nowAt(s.design, s.progress, lead.well.casing);
    for (const w of s.wells) if (w.shutAt === null && !w.well.tripped) w.rateSet = pace === "slow" ? Math.min(s.maxRate, 40) : s.design.rate;
    if (pace === "greedy") s.setPpa(cur.kind === "ramp" ? Math.min(3, cur.ppa * 2.8) : cur.kind === "end" ? 0 : s.ppa); else if (cur.kind === "ramp") s.setPpa(cur.ppa); else if (cur.kind === "end") s.setPpa(0);
    if (pace !== "greedy") { if (s.blenderJam) s.setPpa(0); if (s.maxRate < 110) s.standbyPump(); if (s.frQuit) s.swapFrPump(); }
    if (pace === "careful") for (const w of s.wells) w.clean = s.mode === "simul" && w.well.bridge > 0.05;
    const events = s.step(dt);
    for (const e of events) if (e.kind === "kickout") s.wells[e.well].well.reset();
    v.step(dt, s, events);
    if (cur.kind === "end") s.wells.forEach((w, n) => { if (w.well.flushBbl >= w.well.casing && w.shutAt === null) s.shutDown(n); });
    void live;
  }
  return { s, v };
}

let carefulWins = 0, slowBlows = 0, greedyBlows = 0, peaks = 0;
for (let seed = 1; seed <= 30; seed++) {
  const a = finale(seed * 31, "careful"), b = finale(seed * 31, "slow"), c = finale(seed * 31, "greedy");
  if (a.s.done && !a.v.erupted && a.v.contained) { carefulWins++; peaks += a.v.peak; }
  if (b.v.erupted) slowBlows++;
  if (c.v.erupted || c.s.wells.some((w) => w.well.screenedOut)) greedyBlows++;
}
assert.ok(carefulWins >= 29, `careful treaters finish under control (${carefulWins} of 30)`);
assert.ok(slowBlows >= 28, `going slow lets her blow (${slowBlows} of 30)`);
assert.ok(greedyBlows >= 10, `being greedy ends in trouble (${greedyBlows} of 30)`);
assert.ok(peaks / Math.max(1, carefulWins) < 0.85, "the careful run never gets close to the edge");
console.log(`volcano ok: careful ${carefulWins} of 30, slow blows ${slowBlows}, greedy trouble ${greedyBlows}, average peak ${(peaks / Math.max(1, carefulWins)).toFixed(2)}`);
