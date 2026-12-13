/** One set of save slots for both games. A slot is a whole career: the Drilling save, the Completions save, and everything they have unlocked
 *  (achievements, gear, what is worn, bests). Career things are kept in browser storage under the slot's own name, so a new slot starts with nothing.
 *  Things about the player rather than the career (graphics, seen how-tos, the name on the score board) stay shared. */

export const SLOTS = [1, 2, 3] as const;
/** every stored key that belongs to a career */
const CAREER = ["rcmh2.ach", "pp.ach", "rcmh2.gear", "pp.wear", "rcmh2.profile", "rcmh2.wins", "rcmh2.fish", "pp.best", "pp.sites", "pp.flamingo", "pp.longdrive", "rcmh2.campaign"];
const CURRENT = "rcmh2.slot", MOVED = "rcmh2.careers", AUTO = "rcmh2.autostart";

export const drillSaveKey = (n: number) => (n === 1 ? "rcmh2.save.v1" : "rcmh2.save.v1." + n);
export const fracSaveKey = (n: number) => "pp.slot" + n;

const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage off */ } };
const del = (k: string) => { try { localStorage.removeItem(k); } catch { /* storage off */ } };

export const currentSlot = () => { const n = Number(get(CURRENT)); return SLOTS.includes(n as 1) ? n : 1; };
export const setSlot = (n: number) => set(CURRENT, String(n));
/** the storage name of a career thing in a slot (the one being played, unless told otherwise) */
export const ck = (key: string, slot = currentSlot()) => `${key}@${slot}`;

/** throw a whole career away: both saves and everything unlocked. Says whether there was anything earned or saved in it (what is merely worn does not count). */
export function eraseSlot(n: number): boolean {
  const had = [...CAREER.filter((k) => k !== "rcmh2.profile").map((k) => ck(k, n)), drillSaveKey(n), fracSaveKey(n)].some((k) => { const v = get(k); return v !== null && v !== "[]"; });
  for (const k of CAREER) del(ck(k, n));
  del(drillSaveKey(n)); del(fracSaveKey(n));
  return had;
}

/** Before careers, unlocks were shared by every save. The first time through, every slot that has a save gets its own copy of all of them,
 *  so nobody loses anything. The old values are left where they were. */
function moveIn() {
  if (get(MOVED)) return;
  const at = (k: string) => { try { return (JSON.parse(get(k) ?? "null")?.at as number) || 0; } catch { return 0; } };
  const used = SLOTS.filter((n) => get(drillSaveKey(n)) || get(fracSaveKey(n)));
  for (const n of used.length ? used : [1]) for (const k of CAREER) { const v = get(k); if (v !== null && get(ck(k, n)) === null) set(ck(k, n), v); }
  // carry on in whichever slot was played last
  const newest = [...used].sort((a, b) => Math.max(at(drillSaveKey(b)), at(fracSaveKey(b))) - Math.max(at(drillSaveKey(a)), at(fracSaveKey(a))))[0];
  setSlot(newest ?? 1);
  set(MOVED, "1");
}
moveIn();

/** switching careers reloads the page so that nothing from the last one is still in hand; this carries the choice across */
export function restartInto(game: string, n: number, cont: boolean) {
  setSlot(n);
  try { sessionStorage.setItem(AUTO, JSON.stringify({ game, n, cont })); } catch { /* the player picks again */ }
  location.reload();
}
export function takeRestart(game: string): { n: number; cont: boolean } | null {
  try {
    const raw = sessionStorage.getItem(AUTO); if (!raw) return null;
    sessionStorage.removeItem(AUTO);
    const a = JSON.parse(raw); return a.game === game ? { n: a.n, cont: !!a.cont } : null;
  } catch { return null; }
}
