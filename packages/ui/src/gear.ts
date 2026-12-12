/** The hat and gear catalog both games share: one list of everything you can wear, and the achievements (in either game) that unlock it.
 *  A hat that exists in both games (the cone, the beanie, the cowboy hat and so on) is one item with two ways to win it.
 *  Both games keep their achievements in browser storage on the same site, so each can read the other's. */
import type { HatKind } from "@rcmh2/engine/npcs";

export type GameId = "drill" | "frac";
export const GAME_NAME: Record<GameId, string> = { drill: "Drilling", frac: "Completions" };
/** an achievement that unlocks an item */
export interface Via { game: GameId; ach: string; name: string }
export interface HatStyle { shell: string; ridge: string; band: string; shine?: boolean; glow?: boolean; /** flames on top */ fire?: boolean }
export interface GearItem { id: string; name: string; hat?: HatKind; style?: HatStyle; belt?: boolean; /** the flamingo pool float, worn round the waist instead of the belt */ float?: boolean; /** empty: always yours */ via: Via[] }

const WHITE: HatStyle = { shell: "#f4f4f4", ridge: "#dfe3e6", band: "#3a4250" };
const D = (ach: string, name: string): Via => ({ game: "drill", ach, name });
const F = (ach: string, name: string): Via => ({ game: "frac", ach, name });

export const GEAR: GearItem[] = [
  { id: "hardhat", name: "Company Hard Hat", hat: "hardhat", style: WHITE, via: [] },
  { id: "cone", name: "Safety Cone", hat: "cone", via: [D("hardhat", "Hard Hat Harry"), F("tourist", "Sightseer")] },
  { id: "beanie", name: "Safety Orange Beanie", hat: "beanie", via: [D("kill", "Kill Switch"), F("wrench", "Gears Noticed")] },
  { id: "cowboy", name: "Cowboy Hat", hat: "cowboy", via: [D("hunt", "Hank's Wingman"), F("shift", "Whole Hitch")] },
  { id: "cap", name: "Roll Coal Trucker Cap", hat: "cap", via: [D("coal", "Roll Coal")] },
  { id: "stanolind", name: "Stanolind Ball Cap", hat: "cap", via: [F("signed", "In The Box")] },
  { id: "helmet", name: "Space Helmet", hat: "helmet", via: [D("pew", "Pew Pew"), F("volcano", "Saved West Texas")] },
  { id: "tophat", name: "Executive Top Hat", hat: "tophat", via: [D("world", "Saved the World")] },
  { id: "robot", name: "Robot Head", hat: "robot", via: [D("secrets", "Laser Focus")] },
  { id: "sombrero", name: "Taco Tuesday Sombrero", hat: "sombrero", via: [D("taco", "Taco Tuesday"), F("silo", "Never Ran Dry")] },
  { id: "fur", name: "Squatch Fur Hat", hat: "fur", via: [D("bigfoot", "Squatch Watch")] },
  { id: "bucket", name: "Old Sixty Bucket Hat", hat: "bucket", via: [D("sixty", "Old Sixty")] },
  { id: "party", name: "Zero Harm Party Hat", hat: "party", via: [D("zero", "Zero Harm"), F("streak", "Steady Hand")] },
  { id: "tinfoil", name: "Tinfoil Hat", hat: "tinfoil", via: [D("nightcall", "Dead of Night"), F("legal", "Reviewed By Legal")] },
  { id: "antlers", name: "Prize Buck Antlers", hat: "antlers", via: [D("trophy", "Trophy Buck")] },
  { id: "crown", name: "Completions Crown", hat: "crown", via: [F("engineered", "Engineered Completion")] },
  { id: "gold", name: "Gold Hard Hat", hat: "hardhat", style: { shell: "#e8b923", ridge: "#ffe08a", band: "#7a5a08", shine: true }, via: [F("depth", "On Depth")] },
  { id: "red", name: "Red's Red Hard Hat", hat: "hardhat", style: { shell: "#c62828", ridge: "#e35a4f", band: "#2a0d0d" }, via: [F("valves", "Close First")] },
  { id: "chrome", name: "Chrome Hard Hat", hat: "hardhat", style: { shell: "#c9d2dc", ridge: "#ffffff", band: "#5a6470", shine: true }, via: [F("clean", "Clean Stage")] },
  { id: "sand", name: "Sand Hard Hat", hat: "hardhat", style: { shell: "#d9c08a", ridge: "#efe0b4", band: "#7a6636" }, via: [F("ramp", "Sand Wedge")] },
  { id: "lava", name: "Lava Hard Hat", hat: "hardhat", style: { shell: "#2a0d05", ridge: "#ff7a1a", band: "#ff3d00", glow: true, fire: true }, via: [F("lava", "Lava Lamp")] },
  { id: "flamingo", name: "Flamingo Float", float: true, via: [F("flamingo", "Pink Float")] },
  { id: "belt", name: "The Championship Belt", belt: true, via: [F("belt", "Holds The Belt")] },
];
export const gearItem = (id: string) => GEAR.find((g) => g.id === id);
/** the items a given achievement in a given game unlocks */
export const unlockedBy = (game: GameId, ach: string) => GEAR.filter((g) => g.via.some((v) => v.game === game && v.ach === ach));

const KEYS: Record<GameId, string> = { drill: "rcmh2.ach", frac: "pp.ach" };
const read = (k: string): string[] => { try { const j = JSON.parse(localStorage.getItem(k) ?? "[]"); return Array.isArray(j) ? j : []; } catch { return []; } };
/** every achievement either game has saved */
export const earned = (): Record<GameId, Set<string>> => ({ drill: new Set(read(KEYS.drill)), frac: new Set(read(KEYS.frac)) });
/** whether an item is yours: nothing is needed, or any one of its achievements (in either game) is earned. `extra` adds achievements the page knows about that are not saved yet. */
export function owns(item: GearItem, extra?: Partial<Record<GameId, Iterable<string>>>): boolean {
  if (!item.via.length) return true;
  const e = earned(); for (const g of ["drill", "frac"] as GameId[]) for (const a of extra?.[g] ?? []) e[g].add(a);
  return item.via.some((v) => e[v.game].has(v.ach));
}
/** how to get an item, as a line to show under a locked one: this game's way first, then the other game's */
export function unlockLine(item: GearItem, here: GameId): string {
  if (!item.via.length) return "Company issue";
  const mine = item.via.filter((v) => v.game === here).map((v) => v.name), other = item.via.filter((v) => v.game !== here);
  return "Unlock: " + [...mine, ...other.map((v) => `${v.name} (in ${GAME_NAME[v.game]})`)].join(", or ");
}

interface Wearer { setHat(k: HatKind): void; setHatStyle(s: HatStyle): void; setBelt(on: boolean): void; setFloat(on: boolean): void }
/** put a body in the hat (and belt) it is meant to wear; an item that is not yours is ignored for the company hard hat */
export function dressBody(body: Wearer, headId: string, belt: boolean, extra?: Partial<Record<GameId, Iterable<string>>>, float = false) {
  const item = gearItem(headId), head = item && item.hat && owns(item, extra) ? item : GEAR[0];
  body.setHat(head.hat!); body.setHatStyle(head.style ?? WHITE);
  const b = gearItem("belt")!, f = gearItem("flamingo")!, wf = float && owns(f, extra);
  body.setBelt(belt && !wf && owns(b, extra)); body.setFloat(wf);   // one thing round the waist at a time
}
/** the ids this game used to save, mapped to the catalog's */
export const LEGACY_IDS: Record<string, string> = { white: "hardhat", ash: "helmet" };

/** The shared character: one worn hat, belt and name for both games, in `rcmh2.profile`. The first time it is read it starts from what the game played last was wearing, so nobody loses their hat. */
export interface Profile { linked: boolean; head: string; belt: boolean; float: boolean; name: string }
const PKEY = "rcmh2.profile";
const rawProfile = (): Partial<Profile> => { try { return JSON.parse(localStorage.getItem(PKEY) ?? "{}") || {}; } catch { return {}; } };
const saveProfile = (p: Partial<Profile>) => { try { localStorage.setItem(PKEY, JSON.stringify(p)); } catch { /* storage off */ } };
export const profile = {
  /** always true: the character is shared (kept so the games read the same way either way) */
  linked: () => true,
  read: (): Profile => {
    let p = rawProfile();
    if (p.head === undefined) {   // first run: start from the game played last
      let last: GameId = "drill"; try { if (localStorage.getItem("rcmh2.lastgame") === "frac") last = "frac"; } catch { /* private mode */ }
      const o = ownWorn(last), other = ownWorn(last === "drill" ? "frac" : "drill");
      p = { head: o.head, belt: o.belt || other.belt, name: o.name || other.name }; saveProfile(p);
    }
    return { linked: true, head: LEGACY_IDS[p.head ?? ""] ?? p.head ?? "hardhat", belt: !!p.belt, float: !!(p as { float?: boolean }).float, name: p.name ?? "" };
  },
  write: (patch: Partial<Profile>) => { profile.read(); saveProfile({ ...rawProfile(), ...patch }); },
};
/** what each game had on before the character was shared (read once, to start the shared record) */
export function ownWorn(game: GameId): { head: string; belt: boolean; name: string } {
  try {
    if (game === "frac") { const w = JSON.parse(localStorage.getItem("pp.wear") ?? "{}"); return { head: LEGACY_IDS[w.head] ?? (w.head === "cap" ? "stanolind" : w.head) ?? "hardhat", belt: !!w.belt, name: localStorage.getItem("pp.name") ?? "" }; }
    const g = JSON.parse(localStorage.getItem("rcmh2.gear") ?? "{}"); return { head: LEGACY_IDS[g.hat] ?? g.hat ?? "hardhat", belt: !!g.belt, name: localStorage.getItem("rcmh2.name") ?? "" };
  } catch { return { head: "hardhat", belt: false, name: "" }; }
}
