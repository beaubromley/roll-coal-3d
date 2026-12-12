// Pumping hours: honest first, past the belt after a few recalculations, absurd at the end; gear maps to real achievements.
import assert from "node:assert/strict";
import { claim, trueHours, standings, HOUR_METHODS, BELT_HOURS } from "../src/hours.ts";
import { GEAR } from "../src/gear.ts";
import { ACHIEVEMENTS } from "../src/missions.ts";

for (const troubles of [[], [0, 0, 0], [400000, 900000]]) {
  const honest = trueHours(troubles);
  assert.ok(honest > 8 && honest < BELT_HOURS, "honest " + honest);
  assert.ok(claim(troubles, 99).hours > 100, "the end is nonsense");
  assert.ok(HOUR_METHODS.some((_, i) => claim(troubles, i).hours >= BELT_HOURS), "belt reachable");
  assert.equal(HOUR_METHODS.map((_, i) => claim(troubles, i).hours).find((h) => h >= BELT_HOURS), BELT_HOURS);
  assert.equal(standings(honest, false)[0].name, "Fleet 7, daylight savings");
  assert.equal(standings(BELT_HOURS, false)[0].name, "You");
  assert.equal(standings(honest, true)[0].name, "You");
}
// the catalog is shared with the Drilling game: every Completions way to win an item is a real achievement, and every Completions achievement unlocks something
for (const g of GEAR) for (const v of g.via) if (v.game === "frac") assert.ok(ACHIEVEMENTS.some((a) => a.id === v.ach), g.id);
for (const a of ACHIEVEMENTS) assert.ok(GEAR.some((g) => g.via.some((v) => v.game === "frac" && v.ach === a.id)), "nothing to wear for " + a.id);
console.log("hours and gear: ok", trueHours([]).toFixed(1));
