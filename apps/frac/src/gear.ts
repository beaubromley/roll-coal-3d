/** What you can wear: the catalog is shared with the Drilling game (packages/ui/src/gear.ts). Hats are won in Drilling and
 *  everything else here; the character is the same in both, so it all goes on together. */
import { GEAR, gearItem, owns, dressBody, unlockedBy, toggleGear, profile, type Wearing } from "@rcmh2/ui/gear";
export { GEAR, owns, unlockedBy };

export interface Worn { head: string; gear: Wearing }
export function worn(): Worn { const p = profile.read(); return { head: p.head, gear: p.gear }; }
export const wearingIt = (id: string) => { const g = gearItem(id), w = worn(); return !!g && (g.slot ? w.gear[g.slot] === id : w.head === id); };
/** put a thing on (or, for anything but a hat, take it off) */
export function wear(id: string) {
  const g = gearItem(id); if (!g) return;
  if (g.slot) profile.write({ gear: toggleGear(worn().gear, id) }); else profile.write({ head: id });
}
/** dress a body in what is worn (only what is actually yours) */
export function dress(body: Parameters<typeof dressBody>[0], _have?: string[]) { const w = worn(); dressBody(body, w.head, w.gear); }
