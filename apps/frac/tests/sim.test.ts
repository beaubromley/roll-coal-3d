/** Headless pumping runs: a careful treater finishes, a greedy one screens out. Run: npm test */
import assert from "node:assert";
import { Stage, type Mode } from "../src/sim/stage.ts";
import { KICKOUT } from "../src/sim/well.ts";
import { makeOrder, SIDES } from "../src/sim/order.ts";

const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

interface Bot { maxPpa: number; careful: boolean }
function run(mode: Mode, bot: Bot, seed: number, trouble = true) {
  const s = new Stage(mode, { rand: rng(seed), trouble });
  let sandOff = false, cool = 0, peak = 0, designP = 0;
  for (let i = 0; i < 4000 && !s.done; i++) {
    const dt = 0.1;
    for (const w of s.wells) if (w.shutAt === null && !w.well.tripped) w.rateSet = s.designRate;
    const live = s.wells.filter((w) => !w.well.screenedOut);
    const placedEnough = live.every((w) => w.well.sandSurface >= 402_000 * (w.clean ? 0.9 : 1));
    if (!sandOff && s.wells.every((w) => w.well.brokeDown || w.well.screenedOut)) {
      const target = Math.min(bot.maxPpa, 0.5 + Math.max(0, s.t - 8) * 0.09);
      if (bot.careful) {
        const worst = Math.max(...live.map((w) => w.well.bridge));
        if (worst > 0.12) cool = 8;
        cool = Math.max(0, cool - dt);
        s.ppa = cool > 0 ? Math.min(target, 1.25) : target;
        for (const w of s.wells) w.clean = s.mode === "simul" && w.well.bridge > 0.05;
      } else s.ppa = target;
      if (placedEnough) { sandOff = true; s.ppa = 0; }
    }
    if (sandOff) s.wells.forEach((w, n) => { if (w.well.flushBbl >= w.well.casing) s.shutDown(n); });
    if (bot.careful && s.frQuit) s.swapFrPump();
    if (bot.careful && s.blenderJam) s.setPpa(0);        // cycle the sand screw
    if (bot.careful && s.maxRate < 110) s.standbyPump();   // bring the standby pump online
    for (const e of s.step(dt)) if (e.kind === "kickout") s.wells[e.well].well.reset();
    for (const w of live) peak = Math.max(peak, w.well.pressure);
    const w0 = s.wells[0].well;
    if (!designP && w0.ppaPerf >= 1.9 && w0.bridge < 0.01) designP = w0.pressure;
  }
  return { s, res: s.result(), peak, designP };
}

let careful = 0, greedy = 0, total = 0, wells = 0;
for (let seed = 1; seed <= 40; seed++) {
  for (const mode of ["zipper", "simul"] as Mode[]) {
    const a = run(mode, { maxPpa: 2.0, careful: true }, seed * 97);
    const b = run(mode, { maxPpa: 3.0, careful: false }, seed * 97);
    careful += a.res.filter((r) => r.screenedOut).length;
    greedy += b.res.filter((r) => r.screenedOut).length;
    wells += a.res.length;
    total += a.s.t;
    assert.ok(a.s.done, `careful ${mode} seed ${seed} finishes`);
    for (const r of a.res) if (!r.screenedOut) {
      assert.ok(r.placed > 0.95, `places the sand (${mode} ${seed}: ${r.sand})`);
      assert.ok(Math.abs(r.flushErr!) <= 12, `flush on the number (${r.flushErr})`);
    }
  }
}
const clean = run("zipper", { maxPpa: 2.0, careful: true }, 5, false);
console.log("design pressure", Math.round(clean.designP), "peak", Math.round(clean.peak), "minutes", Math.round(clean.s.t), "ISIP", clean.s.wells[0].isipTrue, "sand", clean.res[0].sand);
console.log("screenouts: careful", careful, "greedy", greedy, "of", wells, "| average minutes", Math.round(total / 80));
assert.ok(clean.designP > 9900 && clean.designP < 11100, "design pressure near 10,500");
assert.ok(clean.peak < KICKOUT, "a clean job never kicks out");
assert.ok(clean.s.t > 60 && clean.s.t < 130, "about 100 minutes a stage");
assert.ok(careful / wells < 0.08, "careful treating rarely screens out");
assert.ok(greedy / wells > 0.7, "3 ppa into tight rock usually screens out");
for (let seed = 1; seed <= 200; seed++) {
  const o = makeOrder(rng(seed));
  assert.ok((SIDES.A as readonly string[]).includes(o.a) && (SIDES.B as readonly string[]).includes(o.b), "each side only gets its own wells");
  assert.ok(o.clueA && o.clueB, "every well has a clue");
}
console.log("sim tests pass");
