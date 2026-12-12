/** Each side of the simulfrac owns its wells. SynergyBot, the company's AI, has "optimized" the order to frac them in.
 *  Every clue can be worked out; none of them should have been written that way. */
export const SIDES = { A: ["1H", "3H", "5H"], B: ["2H", "4H"] } as const;
export const WELL_COLORS: Record<string, string> = { "1H": "#dc2626", "2H": "#16a34a", "3H": "#2563eb", "4H": "#eab308", "5H": "#9333ea" };

const CLUES: Record<string, string[]> = {
  "1H": ["The Side A well that is four less than the biggest one.", "5H minus 4H, expressed as a well.", "Whichever Side A well is neither the middle one nor the one furthest from 1H."],
  "2H": ["Exactly half of the other Side B well.", "The Side B well that 4H is not.", "3H minus 1H, but it lives on Side B."],
  "3H": ["The middle child of Side A.", "The average of the other two Side A wells, rounded to the nearest synergy.", "1H plus the number of sides, on the side that did not ask."],
  "4H": ["2H, optimized by 100 percent.", "The Side B well that is not half of anything on Side B.", "5H minus 1H. Do not frac 5H or 1H."],
  "5H": ["The Side A well furthest from 1H.", "3H plus 2H. Side A only. 2H is not invited.", "The last Side A well, listed first for efficiency."],
};

const REASONS = ["Optimizes stress shadow, morale and the quarterly slide.", "Reduces swaps by adding two.", "Confidence: 104 percent.", "This order was validated against itself.", "Saves 11 minutes if nothing happens, ever."];

export interface Order { id: number; a: string; b: string; clueA: string; clueB: string; reason: string }

export function makeOrder(rand: () => number = Math.random): Order {
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
  const a = pick(SIDES.A), b = pick(SIDES.B);
  return { id: 100 + Math.floor(rand() * 900), a, b, clueA: pick(CLUES[a]), clueB: pick(CLUES[b]), reason: pick(REASONS) };
}
