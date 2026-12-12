/** Pumping hours per day, as the 2D game figures it: start from the real number, then keep recalculating until you like it.
 *  Every crew competes on it for THE BELT. It never changes the money. */
import { jobHistory, STAGE_DAYS } from "./world/vanscreens.ts";

export const HOUR_METHODS: { name: string; mult: number }[] = [
  { name: "Hours pumping, out of the whole day", mult: 1 },
  { name: "Excluding weather", mult: 1.08 },
  { name: "Excluding wireline, which is not our fault", mult: 1.19 },
  { name: "Excluding anything that was anybody's fault", mult: 1.36 },
  { name: "Idling counts. The engines were on", mult: 1.5 },
  { name: "Simulfrac counted once per well", mult: 1.87 },
  { name: "Only counting Tuesdays", mult: 2.05 },
  { name: "Time spent thinking about pumping", mult: 2.3 },
  { name: "Counting the crew's pumping hours, not the pumps'", mult: 2.65 },
  { name: "Excluding the part where the well disagreed", mult: 3.1 },
  { name: "Normalized to a 36-hour day, per the service company", mult: 3.7 },
  { name: "Including the time we meant to pump", mult: 4.4 },
  { name: "Including the hours saved by not having an incident", mult: 5.3 },
  { name: "Annualized, then divided by a very optimistic 365", mult: 6.6 },
  { name: "Adjusted for the operator's expectations", mult: 8.5 },
  { name: "Final. Reviewed by legal. Not reviewed by physics", mult: 12 },
];
/** Fleet 7's record: 24.3 hours pumped in a day, on the fall daylight savings change (a 25-hour day). To beat it you have to report more. */
export const RECORD_HOURS = 24.3;
export const BELT_HOURS = 24.4;
/** the other crews' best claims. The leader is a tenth short of what takes the belt off them. */
export const RIVALS: [string, number][] = [["Fleet 7, daylight savings", 24.3], ["Big Al Fleet 2", 23.9], ["The crew from Midland", 23.1], ["Fleet 4, days", 21.7]];

/** the honest number: time with pumps running, per day on location, from the same history HoleTruth plots */
export function trueHours(troubles: number[]) {
  const h = jobHistory(troubles), now = h[h.length - 1];
  return Math.min(22.5, (now.stages * STAGE_DAYS * 24 * 0.86) / now.days);
}
export interface Claim { hours: number; method: string; step: number }
export function claim(troubles: number[], step: number): Claim {
  const i = Math.max(0, Math.min(HOUR_METHODS.length - 1, step)), m = HOUR_METHODS[i], base = trueHours(troubles);
  // the first method that beats Fleet 7's daylight savings day reads exactly the number that takes the belt
  const first = i > 0 && base * m.mult >= BELT_HOURS && base * HOUR_METHODS[i - 1].mult < BELT_HOURS;
  return { hours: first ? BELT_HOURS : base * m.mult, method: m.name, step: i };
}
/** everyone's claim, best first; yours is marked. `champ` is true once you have ever taken the belt. */
export function standings(you: number, champ: boolean): { name: string; hours: number; you: boolean }[] {
  const mine = champ ? Math.max(you, BELT_HOURS) : you;
  return [...RIVALS.map(([name, hours]) => ({ name, hours, you: false })), { name: "You", hours: mine, you: true }].sort((a, b) => b.hours - a.hours);
}

/** a wrestling belt, drawn: leather strap, gold plates, one red stone */
export function drawBelt(c: CanvasRenderingContext2D, x: number, y: number, w: number) {
  const u = w / 200, oval = (cx: number, cy: number, rx: number, ry: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x + cx * u, y + cy * u, rx * u, ry * u, 0, 0, 6.3); c.fill(); c.lineWidth = 2 * u; c.strokeStyle = "#5a3d06"; c.stroke(); };
  c.fillStyle = "#1c1410"; c.beginPath(); c.moveTo(x - 100 * u, y - 18 * u); c.quadraticCurveTo(x, y - 32 * u, x + 100 * u, y - 18 * u); c.lineTo(x + 100 * u, y + 18 * u); c.quadraticCurveTo(x, y + 32 * u, x - 100 * u, y + 18 * u); c.closePath(); c.fill();
  for (const sx of [-1, 1]) { oval(sx * 58, 0, 15, 18, "#d9a62a"); oval(sx * 84, 0, 9, 13, "#c8951e"); }
  oval(0, 0, 38, 36, "#f4c04a"); oval(0, 0, 28, 27, "#d9a62a"); oval(0, -7, 8, 8, "#d62839");
  c.fillStyle = "#5a3d06"; c.font = `bold ${8.5 * u}px monospace`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("PUMP HOURS", x, y + 8 * u); c.fillText("CHAMP", x, y + 19 * u);
}
