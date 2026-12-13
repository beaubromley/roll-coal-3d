/** The pause screen's pages, in the Drilling game's layout: a status line, the current job, then a tabbed book of rows
 *  (missions, side missions, scores, achievements, gear, controls), each page with its own count. */
import { MISSIONS, ACHIEVEMENTS, bests, unlocked, visited, type MissionId, type Stat } from "../missions.ts";
import { SIDE_MISSIONS, sideName } from "../sidemissions.ts";
import { GEAR, owns, wear, wearingIt } from "../gear.ts";
import { PERKS, unlockLine } from "@rcmh2/ui/gear";
import { hatIcon, hatLocked, slotIcon } from "@rcmh2/ui/haticons";

export interface PauseData {
  sides: Record<string, number>; current: MissionId; deferred: boolean; touch: boolean;
  shift: Partial<Record<MissionId, Stat | null>>; vanScore: number; vanStages: number;
  activate(): void; sideOn: string | null; goSide(id: string): void; quitSand: (() => void) | null; dress(): void; /** free roam after the finale: what can be played again */ replay: { van(): void; finale(): void } | null; /** run the tornado again, once it has been through */ storm: (() => void) | null;
}
type Tab = "missions" | "side" | "scores" | "ach" | "gear" | "controls";
let tab: Tab = "missions";
const n = (v: number) => Math.round(v).toLocaleString("en-US");
/** one row of the book: a marker, a title and a line under it, then a state or a button on the right */
const row = (cls: "ok" | "now" | "wait", mark: string, title: string, sub: string, right: string) =>
  `<div class="trow ${cls}"><b>${mark}</b><div><div class="tt">${title}</div>${sub ? `<div class="ts">${sub}</div>` : ""}</div>${right}</div>`;
const state = (t: string) => `<em>${t}</em>`;
const btn = (t: string, attrs: string, off = false) => `<button class="tact" ${attrs} ${off ? "disabled" : ""}>${t}</button>`;

export function renderPause(el: HTMLElement, d: PauseData) {
  // past the six main jobs (the finale, then free roam) there is no current one: they are all done
  const at = MISSIONS.findIndex((m) => m.id === d.current), cur = at < 0 ? MISSIONS.length : at, finale = String(d.current) === "volcano", have = unlocked(), seen = visited(), best = bests();
  const tabs: [Tab, string][] = [["missions", "MISSIONS"], ["side", "SIDE MISSIONS"], ["scores", "SCORES"], ["ach", "ACHIEVEMENTS"], ["gear", "GEAR"], ["controls", "CONTROLS"]];
  let body = "";
  // a main mission keeps its name to itself until you get to it
  const shown = (id: MissionId) => MISSIONS.findIndex((m) => m.id === id) <= cur;
  if (tab === "missions") {
    body = `<div class="tmarks">${Math.max(0, cur)} / ${MISSIONS.length} done</div>` + MISSIONS.map((m, i) => {
      if (i < cur) return row("ok", "+", m.title, m.who, d.replay && m.id === "pump" ? btn("REPLAY", `data-a="replayvan"`) : state("DONE"));
      if (i > cur) return row("wait", "?", "???", "Not found yet.", state("LOCKED"));
      const extra = (d.deferred ? btn("ACTIVATE", `data-a="activate"`) : "") + (d.quitSand ? btn("BACK TO THE PAD", `data-a="quitsand"`) : "");
      return row("now", ">", m.title, m.brief, extra || state(d.deferred ? "WAITING" : "NOW"));
    }).join("");
    if (at < 0) body += row(finale ? "now" : "ok", finale ? ">" : "+", "Mount Pettibone", finale ? "The finale. Get to the data van and sit down at HoleTruth. She waits until you do." : "The finale. She is asleep. Wake her up again here or at the data van.", d.replay ? btn("REPLAY", `data-a="replayfinale"`) : state(finale ? "NOW" : "DONE"));
  }
  if (tab === "missions" && d.storm) body += row("ok", "+", "Tornado", "Weather. Dodge it again.", btn("REPLAY", `data-a="storm"`));
  if (tab === "side") {
    const done = SIDE_MISSIONS.filter((m) => d.sides[m.id] !== undefined).length;
    body = `<div class="tmarks">${done} / ${SIDE_MISSIONS.length} done</div>` + SIDE_MISSIONS.map((m) => {
      if (d.sides[m.id] !== undefined) return row("ok", "+", m.title, m.site, state(d.sides[m.id].toLocaleString("en-US") + " PTS"));
      if (!m.announced) return row("wait", "?", sideName(m), "Not found yet.", state("NOT YET"));
      return row("wait", "o", m.title, `${m.site}. ${m.blurb}`, d.sideOn === m.id ? state("NOW") : btn("ACTIVATE", `data-a="side" data-id="${m.id}"`));
    }).join("");
  }
  if (tab === "scores") {
    const line = (title: string, s: Stat | null | undefined, b: Stat | undefined) => row("wait", "o", title, `${s ? `${n(s.score)} pts · stage ${s.stage} · streak ${s.streak}` : "not played this shift"} · best ever: ${b ? `${n(b.score)} pts, stage ${b.stage}` : "none yet"}`, "");
    body = MISSIONS.filter((m) => m.id !== "sign" && m.id !== "pump").map((m) => line(`${m.n}. ${shown(m.id) ? m.title : "???"}`, d.shift[m.id], shown(m.id) ? best[m.id] : undefined)).join("")
      + row("wait", "o", `6. ${shown("pump") ? "The Data Van" : "???"}`, `${n(d.vanScore)} pts · ${d.vanStages} stages · best ever: ${best.pump ? n(best.pump.score) + " pts" : "none yet"}`, "");
  }
  if (tab === "ach") {
    const got = ACHIEVEMENTS.filter((a) => have.includes(a.id)).length, stage = (id: MissionId) => best[id]?.stage ?? 0;
    const streak = Math.max(0, ...Object.values(best).map((s) => s?.streak ?? 0));
    // how far along the countable ones are: [have, need]
    const PROG: Record<string, [number, number]> = { depth: [stage("wireline"), 15], engineered: [stage("wireline"), 40], streak: [streak, 25], valves: [stage("manifold"), 10], wrench: [stage("pumprow"), 15], silo: [stage("sandtrucks"), 12], tourist: [SIDE_MISSIONS.filter((m) => seen.includes(m.id)).length, SIDE_MISSIONS.length] };
    const bar = (id: string) => { const q = PROG[id]; if (!q || have.includes(id)) return ""; const h = Math.max(0, Math.min(q[1], Math.floor(q[0]))); return `<div class="abar"><i style="width:${Math.round((h / q[1]) * 100)}%"></i></div>${h} / ${q[1]}`; };
    body = `<div class="tmarks">${got} / ${ACHIEVEMENTS.length} earned</div>` + ACHIEVEMENTS.map((a) => row(have.includes(a.id) ? "ok" : "wait", have.includes(a.id) ? "+" : "-", a.name, a.desc + bar(a.id), state(have.includes(a.id) ? "EARNED" : "LOCKED"))).join("");
  }
  if (tab === "gear") {
    const mine = GEAR.filter((g) => owns(g)).length;
    body = `<div class="tmarks">${mine} / ${GEAR.length} hats and gear</div><div class="agrid">` + GEAR.map((g) => {
      const own = owns(g), on = wearingIt(g.id);
      const pic = own ? (g.slot ? slotIcon(g.slot, g.color!) : hatIcon(g.hat!)) : hatLocked;
      const line = own ? (g.slot === "bag" ? "In your item bar: Q or 2" : g.slot ? (on ? "Wearing it. Click to take it off" : "Click to wear") : on ? "Wearing it" : "Click to wear") : unlockLine(g, "frac");
      return `<button class="hatb ${own ? "own" : ""} ${on && own ? "on" : ""}" data-a="wear" data-g="${g.id}" ${own ? "" : "disabled"}><i>${pic}</i><div><div class="tt">${own ? g.name : "???"}</div>${PERKS[g.id] ? `<div class="ts" style="color:#f4c04a">${PERKS[g.id]}</div>` : ""}<div class="ts">${line}</div></div></button>`;
    }).join("") + `</div><div class="ts" style="padding:8px 4px">Hats go on once you have signed in. Press V to see yourself.</div>`;
  }
  if (tab === "controls") {
    const keys: [string, string][] = d.touch
      ? [["STICK", "walk (left thumb)"], ["DRAG", "look (right thumb)"], ["USE", "use, get in and out"], ["JUMP", "jump"], ["RUN", "run"], ["CAM", "camera"]]
      : [["W A S D", "walk"], ["SHIFT", "run"], ["SPACE", "jump"], ["MOUSE", "look"], ["E", "use, get in and out of the truck"], ["Q", "switch item"], ["V", "camera"], ["ESC", "pause"]];
    body = `<div class="pctrl">${keys.map(([k, w]) => `<span>${k}</span><em>${w}</em>`).join("")}</div>` + (shown("sandtrucks") ? `<div class="ts" style="padding:10px 4px">Sand trucks: X goes back to the pad (it counts as finishing once you reach the target stage).</div>` : "");
  }
  void seen;
  el.innerHTML = `<div class="ttabs">${tabs.map(([k, t]) => `<button data-t="${k}" class="ttab ${k === tab ? "on" : ""}">${t}</button>`).join("")}</div><div class="tbody">${body}</div>`;
  el.onclick = (e) => {
    const b = (e.target as HTMLElement).closest("button"); if (!b) return;
    if (b.dataset.t) { tab = b.dataset.t as Tab; renderPause(el, d); }
    if (b.dataset.a === "activate") d.activate();
    if (b.dataset.a === "replayvan") d.replay?.van();
    if (b.dataset.a === "replayfinale") d.replay?.finale();
    if (b.dataset.a === "storm") d.storm?.();
    if (b.dataset.a === "quitsand") d.quitSand?.();
    if (b.dataset.a === "side") d.goSide(b.dataset.id!);
    if (b.dataset.a === "wear") { const at = el.querySelector(".tbody")?.scrollTop ?? 0; wear(b.dataset.g!); d.dress(); renderPause(el, d); el.querySelector(".tbody")!.scrollTop = at; }
  };
}
