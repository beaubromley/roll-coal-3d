import { ck } from "@rcmh2/ui/career";
/** The six main missions (their cards and best scores) and the achievements. */
export type MissionId = "sign" | "wireline" | "manifold" | "pumprow" | "sandtrucks" | "pump";
export interface Mission { id: MissionId; n: number; title: string; who: string; brief: string; how: string; goal: number }

export const MISSIONS: Mission[] = [
  { id: "sign", n: 1, title: "Sign In", who: "Bernice, the gate", goal: 0,
    brief: "Nobody sets foot on location until Bernice has a signature and initials. You invented fracking. She does not care.",
    how: "Walk to the gate shack and press E. Sign on the line, initial in the box." },
  { id: "wireline", n: 2, title: "Oriented Perforations", who: "Boomer, wireline", goal: 15,
    brief: "Ride the guns up the wellbore and shoot each perf point on its side of the casing. The completions get more engineered the higher you go.",
    how: "Q W E over A S D, laid out like the ring, or tap a lane. Aim for stage 15, but you can move on whenever you like." },
  { id: "manifold", n: 3, title: "Zipper Manifold", who: "Buck, the supervisor", goal: 10,
    brief: "Four wells, six levers each. Look at the lineup, then do it with the board closed. Sometimes the radio calls them one at a time. Sometimes the plans change.",
    how: "Tap the levers. Hit GOT IT when you have seen enough. Aim for stage 10, but you can move on whenever you like." },
  { id: "pumprow", n: 4, title: "Pump Row", who: "Gears, pumps", goal: 8,
    brief: "The pumps have started having problems, at random, and then all at once. You cannot save them all. Keep enough of them making rate.",
    how: "Pick the matching tool (keys 1 to 6), then tap the pump. Aim for stage 8, but you can move on whenever you like." },
  { id: "sandtrucks", n: 5, title: "Sand Trucks", who: "Dusty, sand", goal: 0,
    brief: "If the silos run dry, the frac stops. The trucks are stuck, asleep, lost, flat, or at lunch. Go get them.",
    how: "Drive your pickup to the markers, get out, press E. Tow the stuck ones from the cab; get out for the rest. Back to the pad whenever you are done." },
  { id: "pump", n: 6, title: "The Data Van", who: "Preston, frac engineer", goal: 0,
    brief: "Sit in the chair and run the stage: rate and sand without screening out, call the flush, and pick the ISIP.",
    how: "Walk into the data van and sit down at HoleTruth. Two stages finishes the shift." },
];
export const mission = (id: MissionId) => MISSIONS.find((m) => m.id === id)!;

export interface Stat { score: number; stage: number; streak: number }
const read = <T,>(k: string, f: T): T => { try { const v = localStorage.getItem(ck(k)); return v ? (JSON.parse(v) as T) : f; } catch { return f; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(ck(k), JSON.stringify(v)); } catch { /* storage off */ } };

/** the best this browser has ever done on each job */
export const bests = () => read<Partial<Record<MissionId, Stat>>>("pp.best", {});
export function recordBest(id: MissionId, s: Stat) {
  const all = bests(), b = all[id] ?? { score: 0, stage: 0, streak: 0 };
  all[id] = { score: Math.max(b.score, s.score), stage: Math.max(b.stage, s.stage), streak: Math.max(b.streak, s.streak) }; write("pp.best", all);
}

export const ACHIEVEMENTS: { id: string; name: string; desc: string }[] = [
  { id: "signed", name: "In The Box", desc: "Sign in at the gate" },
  { id: "depth", name: "On Depth", desc: "Reach wireline stage 15" },
  { id: "engineered", name: "Engineered Completion", desc: "Reach wireline stage 40" },
  { id: "streak", name: "Steady Hand", desc: "A streak of 25 in any job" },
  { id: "valves", name: "Close First", desc: "Reach manifold stage 10" },
  { id: "wrench", name: "Gears Noticed", desc: "Reach pump row stage 15" },
  { id: "silo", name: "Never Ran Dry", desc: "Reach sand truck stage 12" },
  { id: "clean", name: "Clean Stage", desc: "Pump a data van stage with no trouble" },
  { id: "shift", name: "Whole Hitch", desc: "Finish a shift" },
  { id: "tourist", name: "Sightseer", desc: "Play all seven side missions" },
  { id: "volcano", name: "Saved West Texas", desc: "Keep Mount Pettibone from blowing" },
  { id: "belt", name: "Holds The Belt", desc: "Beat Fleet 7's 24.3 pumping hours (their daylight savings day) with a bigger one" },
  { id: "flamingo", name: "Pink Float", desc: "Catch the flamingo in the frac pond" },
  { id: "ramp", name: "Sand Wedge", desc: "Launch your pickup off a sand pile" },
  { id: "lava", name: "Lava Lamp", desc: "Fly the drone down into the lava of Mount Pettibone" },
  { id: "legal", name: "Reviewed By Legal", desc: "Recalculate pumping hours until they mean nothing at all" },
];
export const unlocked = () => read<string[]>("pp.ach", []);
/** returns the achievement if it is new */
export function unlock(id: string) {
  const have = unlocked(); if (have.includes(id)) return null;
  write("pp.ach", [...have, id]); return ACHIEVEMENTS.find((a) => a.id === id) ?? null;
}
/** the achievements you can earn on each job or side mission, by its id (the finale is "volcano") */
const GOALS: Record<string, string[]> = {
  sign: ["signed"], wireline: ["depth", "engineered", "streak"], manifold: ["valves", "streak"], pumprow: ["wrench", "streak"], pumps: ["wrench", "streak"],
  sandtrucks: ["silo", "streak"], pump: ["clean", "shift"], volcano: ["volcano"], drone: ["lava"], hours: ["belt", "legal"],
};
/** what the on-screen reminder says when the achievement's own description would give the game away */
const TEASE: Record<string, string> = { lava: "Don't touch the fire. Unless you want to get an achievement. I mean burned." };
/** the ones still to get, as markup for the screen; empty once they are all earned. `side` adds the one for playing every side mission */
export function goalsHTML(key: string, side = false): string {
  const have = unlocked(), ids = [...(GOALS[key] ?? []), ...(side ? ["tourist"] : [])];
  return ids.filter((id) => !have.includes(id) && !(id === "engineered" && !have.includes("depth")))   // one rung of a ladder at a time
    .map((id) => { const a = ACHIEVEMENTS.find((x) => x.id === id)!; return `<i class="achg"><b>${a.name}</b> ${TEASE[id] ?? a.desc}</i>`; }).join("");
}
export const visited = () => read<string[]>("pp.sites", []);
export function visit(id: string) { const v = visited(); if (!v.includes(id)) write("pp.sites", [...v, id]); return visited().length; }
