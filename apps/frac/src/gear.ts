/** What you can wear: the catalog is shared with the Drilling game (packages/ui/src/gear.ts), so a hat won there shows up here and the other way round.
 *  The pause screen's GEAR page puts it on. One thing on your head, and the belt on top of that. What is worn is saved here. */
import { GEAR, gearItem, owns, dressBody, unlockedBy, LEGACY_IDS, profile } from "@rcmh2/ui/gear";
export { GEAR, owns, unlockedBy };

export interface Worn { head: string; belt: boolean; float: boolean }
/** the ids this game saved before the catalog was shared */
const OLD: Record<string, string> = { ...LEGACY_IDS, cap: "stanolind" };
export function worn(): Worn {
  if (profile.linked()) { const p = profile.read(); return { head: p.head, belt: p.belt, float: p.float }; }   // the shared character is on
  try { const w = { head: "hardhat", belt: false, float: false, ...JSON.parse(localStorage.getItem("pp.wear") ?? "{}") } as Worn; w.head = OLD[w.head] ?? w.head; return w; } catch { return { head: "hardhat", belt: false, float: false }; }
}
/** put a thing on (or take the belt off) */
export function wear(id: string) {
  const g = gearItem(id); if (!g) return;
  const w = worn(); if (g.float) { w.float = !w.float; if (w.float) w.belt = false; } else if (g.belt) { w.belt = !w.belt; if (w.belt) w.float = false; } else w.head = g.id;   // one thing round the waist at a time
  if (profile.linked()) { profile.write({ head: w.head, belt: w.belt, float: w.float }); return; }
  try { localStorage.setItem("pp.wear", JSON.stringify(w)); } catch { /* storage off */ }
}
/** dress a body in what is worn (only what is actually yours) */
export function dress(body: Parameters<typeof dressBody>[0], _have?: string[]) { const w = worn(); dressBody(body, w.head, w.belt, undefined, w.float); }
