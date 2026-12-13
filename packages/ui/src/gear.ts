/** The hat and gear catalog both games share: one list of everything you can wear, and the achievements (in either game) that unlock it.
 *  A hat that exists in both games (the cone, the beanie, the cowboy hat and so on) is one item with two ways to win it.
 *  Both games keep their achievements in browser storage on the same site, so each can read the other's. */
import { ck } from "@rcmh2/ui/career";
import type { HatKind } from "@rcmh2/engine/npcs";

export type GameId = "drill" | "frac";
export const GAME_NAME: Record<GameId, string> = { drill: "Drilling", frac: "Completions" };
/** an achievement that unlocks an item */
export interface Via { game: GameId; ach: string; name: string }
export interface HatStyle { shell: string; ridge: string; band: string; shine?: boolean; glow?: boolean }
/** where a thing that is not a hat goes; one thing in each place at a time */
export type Slot = "face" | "neck" | "back" | "waist" | "hands" | "feet" | "suit" | "bag";   // "bag" is carried as an item, never worn
/** a hat has `hat`; everything else has a `slot`. `via` is what unlocks it (empty: always yours) */
export interface GearItem { id: string; name: string; hat?: HatKind; slot?: Slot; color?: string; via: Via[] }
export type Wearing = Partial<Record<Slot, string>>;

const WHITE: HatStyle = { shell: "#f4f4f4", ridge: "#dfe3e6", band: "#3a4250" };
const D = (ach: string, name: string): Via => ({ game: "drill", ach, name });
const F = (ach: string, name: string): Via => ({ game: "frac", ach, name });

/** what some hats do besides looking good */
export const PERKS: Record<string, string> = {
  cowboy: "Perk: you run twice as fast",
  tinfoil: "Perk: animals do not run from you",
  helmet: "Perk: moon gravity, on foot and at the wheel",
  cap: "Perk: the truck's nitrous lasts twice as long",
  bucket: "Perk: fish bite twice as fast",
};

export const GEAR: GearItem[] = [
  // the hats: all won in Drilling
  { id: "hardhat", name: "Company Hard Hat", hat: "hardhat", via: [] },
  { id: "cone", name: "Safety Cone", hat: "cone", via: [D("hardhat", "Hard Hat Harry")] },
  { id: "beanie", name: "Safety Orange Beanie", hat: "beanie", via: [D("kill", "Kill Switch")] },
  { id: "cowboy", name: "Cowboy Hat", hat: "cowboy", via: [D("hunt", "Hank's Wingman")] },
  { id: "cap", name: "Roll Coal Trucker Cap", hat: "cap", via: [D("coal", "Roll Coal")] },
  { id: "helmet", name: "Space Helmet", hat: "helmet", via: [D("pew", "Pew Pew")] },
  { id: "tophat", name: "Executive Top Hat", hat: "tophat", via: [D("world", "Saved the World")] },
  { id: "robot", name: "Robot Head", hat: "robot", via: [D("secrets", "Laser Focus")] },
  { id: "sombrero", name: "Taco Tuesday Sombrero", hat: "sombrero", via: [D("taco", "Taco Tuesday")] },
  { id: "fur", name: "Squatch Fur Hat", hat: "fur", via: [D("bigfoot", "Squatch Watch")] },
  { id: "bucket", name: "Old Sixty Bucket Hat", hat: "bucket", via: [D("sixty", "Old Sixty")] },
  { id: "party", name: "Zero Harm Party Hat", hat: "party", via: [D("zero", "Zero Harm")] },
  { id: "tinfoil", name: "Camo Boonie", hat: "tinfoil", via: [D("nightcall", "Dead of Night")] },
  { id: "antlers", name: "Prize Buck Antlers", hat: "antlers", via: [D("trophy", "Trophy Buck")] },
  // everything else: all won in Completions
  { id: "aviators", name: "Aviator Safety Glasses", slot: "face", color: "#d9b54a", via: [F("signed", "In The Box")] },
  { id: "chain", name: "Gold Chain", slot: "neck", color: "#f2c230", via: [F("depth", "On Depth")] },
  { id: "neckerchief", name: "Red Shop Rag", slot: "neck", color: "#c62828", via: [F("valves", "Close First")] },
  { id: "necktie", name: "Lawyer's Necktie", slot: "neck", color: "#1f3f8f", via: [F("legal", "Reviewed By Legal")] },
  { id: "cape", name: "Well Log Cape", slot: "back", color: "#f4efe0", via: [F("engineered", "Engineered Completion")] },
  { id: "wrench", name: "Gears' Giant Wrench", slot: "back", color: "#aab4c0", via: [F("wrench", "Gears Noticed")] },
  { id: "sandsack", name: "Sand Hourglass", slot: "back", color: "#e8c46a", via: [F("silo", "Never Ran Dry")] },
  { id: "golfclub", name: "The Sand Wedge", slot: "bag", color: "#c9d2dc", via: [F("ramp", "Sand Wedge")] },
  { id: "driver", name: "The Big Driver", slot: "bag", color: "#b5651d", via: [D("teedeck", "Tee Box In The Sky")] },
  { id: "jetpack", name: "Jetpack", slot: "back", color: "#ff8a00", via: [F("volcano", "Saved West Texas")] },
  { id: "fanny", name: "Tourist Fanny Pack", slot: "waist", color: "#8e2fbf", via: [F("tourist", "Sightseer")] },
  { id: "flamingo", name: "Flamingo Float", slot: "waist", color: "#ff6fae", via: [F("flamingo", "Pink Float")] },
  { id: "belt", name: "The Championship Belt", slot: "waist", color: "#f4c04a", via: [F("belt", "Holds The Belt")] },
  { id: "gloves", name: "Leather Work Gloves", slot: "hands", color: "#c89a54", via: [F("streak", "Steady Hand")] },
  { id: "spurboots", name: "Cowboy Boots With Spurs", slot: "feet", color: "#7a4320", via: [F("shift", "Whole Hitch")] },
  { id: "fireboots", name: "Boots On Fire", slot: "feet", color: "#ff5a14", via: [F("lava", "Lava Lamp")] },
  { id: "coveralls", name: "Spotless White Coveralls", slot: "suit", color: "#f4f4f4", via: [F("clean", "Clean Stage")] },
];
export const gearItem = (id: string) => GEAR.find((g) => g.id === id);
/** the items a given achievement in a given game unlocks */
export const unlockedBy = (game: GameId, ach: string) => GEAR.filter((g) => g.via.some((v) => v.game === game && v.ach === ach));

const KEYS: Record<GameId, string> = { drill: "rcmh2.ach", frac: "pp.ach" };
const read = (k: string): string[] => { try { const j = JSON.parse(localStorage.getItem(k) ?? "[]"); return Array.isArray(j) ? j : []; } catch { return []; } };
/** every achievement either game has saved */
export const earned = (): Record<GameId, Set<string>> => ({ drill: new Set(read(ck(KEYS.drill))), frac: new Set(read(ck(KEYS.frac))) });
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

interface Wearer { setHat(k: HatKind): void; setHatStyle(s: HatStyle): void; setBelt(on: boolean): void; setFloat(on: boolean): void; setGear(ids: string[]): void }
/** put a body in the hat and gear it is meant to wear; anything that is not yours is left off */
export function dressBody(body: Wearer, headId: string, wearing: Wearing, extra?: Partial<Record<GameId, Iterable<string>>>) {
  const item = gearItem(headId), head = item && item.hat && owns(item, extra) ? item : GEAR[0];
  body.setHat(head.hat!); body.setHatStyle(WHITE);
  const on = Object.values(wearing).filter((id): id is string => { const g = id ? gearItem(id) : undefined; return !!g && !!g.slot && g.slot !== "bag" && owns(g, extra); });
  body.setBelt(on.includes("belt")); body.setFloat(on.includes("flamingo"));
  body.setGear(on.filter((id) => id !== "belt" && id !== "flamingo"));
}
/** put an item on, or take it off if it is on (one to a place) */
export function toggleGear(wearing: Wearing, id: string): Wearing {
  const g = gearItem(id); if (!g?.slot || g.slot === "bag") return wearing;
  const next = { ...wearing }; if (next[g.slot] === id) delete next[g.slot]; else next[g.slot] = id;
  return next;
}
/** the ids this game used to save, mapped to the catalog's */
export const LEGACY_IDS: Record<string, string> = { white: "hardhat", ash: "helmet" };

/** The shared character: one worn hat, belt and name for both games, in `rcmh2.profile`. The first time it is read it starts from what the game played last was wearing, so nobody loses their hat. */
export interface Profile { linked: boolean; head: string; gear: Wearing; name: string }
const PKEY = "rcmh2.profile";
const rawProfile = (): Partial<Profile> => { try { return JSON.parse(localStorage.getItem(ck(PKEY)) ?? "{}") || {}; } catch { return {}; } };
const saveProfile = (p: Partial<Profile>) => { try { localStorage.setItem(ck(PKEY), JSON.stringify(p)); } catch { /* storage off */ } };
export const profile = {
  /** always true: the character is shared (kept so the games read the same way either way) */
  linked: () => true,
  read: (): Profile => {
    let p = rawProfile();
    if (p.head === undefined) {   // first run: start from the game played last
      let last: GameId = "drill"; try { if (localStorage.getItem("rcmh2.lastgame") === "frac") last = "frac"; } catch { /* private mode */ }
      const o = ownWorn(last), other = ownWorn(last === "drill" ? "frac" : "drill");
      p = { head: o.head, gear: o.belt || other.belt ? { waist: "belt" } : {}, name: o.name || other.name }; saveProfile(p);
    }
    const old = p as { belt?: boolean; float?: boolean };   // before there were places to wear things
    const gear: Wearing = p.gear ?? (old.float ? { waist: "flamingo" } : old.belt ? { waist: "belt" } : {});
    return { linked: true, head: LEGACY_IDS[p.head ?? ""] ?? p.head ?? "hardhat", gear, name: p.name ?? "" };
  },
  write: (patch: Partial<Profile>) => { profile.read(); saveProfile({ ...rawProfile(), ...patch }); },
};
/** what each game had on before the character was shared (read once, to start the shared record) */
export function ownWorn(game: GameId): { head: string; belt: boolean; name: string } {
  try {
    if (game === "frac") { const w = JSON.parse(localStorage.getItem(ck("pp.wear")) ?? "{}"); return { head: LEGACY_IDS[w.head] ?? (w.head === "cap" ? "stanolind" : w.head) ?? "hardhat", belt: !!w.belt, name: localStorage.getItem("pp.name") ?? "" }; }
    const g = JSON.parse(localStorage.getItem(ck("rcmh2.gear")) ?? "{}"); return { head: LEGACY_IDS[g.hat] ?? g.hat ?? "hardhat", belt: !!g.belt, name: localStorage.getItem("rcmh2.name") ?? "" };
  } catch { return { head: "hardhat", belt: false, name: "" }; }
}
