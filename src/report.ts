/** Houston's end-of-well review: one page, made to be screenshotted. */
import { WELL } from "./sim";

export interface ReportInput {
  days: number; cost: number; feet: number; incidents: number; morale: number; approval: number;
  kicks: number; killed: number; cleanKill: boolean; lateShut: boolean; fractured: boolean;
  /** the last incident that had a name */
  worst: string; sides: number; calledMom: boolean; trips: number;
}
export interface Report { grade: string; headline: string; lines: [string, string, string][]; worst: string; best: string; quote: string; days: number; cost: number; feet: number }

const LETTERS = ["F", "D", "C", "B", "A"];
/** 4 = A ... 0 = F: how many of the limits the value stays within */
const within = (v: number, limits: number[]) => limits.filter((l) => v <= l).length;
const money = (v: number) => "$" + (v / 1e6).toFixed(2) + "M";

export function makeReport(d: ReportInput): Report {
  const cost = within(d.cost / WELL.afe, [0.9, 0.95, 1.0, 1.1]);
  const time = within(d.days, [3.7, 4.6, 5.5, 7]);
  const safety = Math.max(0, 4 - d.incidents);
  const crew = within(100 - d.morale, [20, 35, 50, 65]);
  const control = d.fractured ? 0 : d.kicks === 0 ? 3 : d.cleanKill ? 4 : d.lateShut ? 1 : d.killed ? 3 : 2;
  const avg = (cost + time + safety + crew + control) / 5, gi = Math.round(avg), grade = LETTERS[gi];
  const lines: [string, string, string][] = [
    ["Cost", LETTERS[cost], `${money(d.cost)} of ${money(WELL.afe)} AFE`],
    ["Schedule", LETTERS[time], `${d.days.toFixed(1)} days, plan 4.6`],
    ["Safety", LETTERS[safety], d.incidents ? `${d.incidents} incident${d.incidents > 1 ? "s" : ""}` : "no incidents"],
    ["Crew", LETTERS[crew], `morale ${Math.round(d.morale)}%`],
    ["Well control", LETTERS[control], d.kicks ? `${d.kicks} kick${d.kicks > 1 ? "s" : ""}${d.fractured ? ", broke the shoe" : d.cleanKill ? ", textbook kill" : ""}` : "no kicks"],
  ];
  const worst = d.fractured ? "Broke down the shoe. The word 'fractured' was used in an email." : d.worst ? `${d.worst.charAt(0) + d.worst.slice(1).toLowerCase()}. There was a stand-down.` : d.lateShut ? "Cornbread had to shut the well in without you." : d.trips > 2 ? `${d.trips} bit trips. The bit vendor sends their thanks.` : "Nothing on record. Houston assumes it was hidden well.";
  const best = d.cleanKill ? "A textbook kill. Marcus has mentioned it twice." : d.incidents === 0 ? "Sent everybody home the way they came." : d.cost <= WELL.afe ? "Brought it in under AFE." : d.sides >= 3 ? "Handled a lot of things that were not your job." : d.calledMom ? "Called your mother." : "Stayed until the end. That counts.";
  const headline = d.fractured ? "LOCAL WELL NOW CONNECTED TO ADDITIONAL PLACES"
    : d.incidents >= 3 ? "RIG DAYS WITHOUT INCIDENT SIGN WORN OUT FROM FLIPPING"
    : d.cost > WELL.afe ? "AFE EXCEEDED; COMPANY MAN BLAMES FORMATION"
    : gi >= 4 ? "WELL DRILLED SO WELL THAT HOUSTON TAKES CREDIT"
    : gi >= 3 ? "HOLE COMPLETED, MOSTLY IN THE INTENDED DIRECTION"
    : "WELL REACHES TD DESPITE LEADERSHIP";
  const quote = ["We need to talk. Bring your laptop. And your badge.", "There will be a lessons-learned meeting. You are the lesson.", "Acceptable. Please do not tell anyone I said so.", "Good well. Chad would like to know if you can do it for less.", "Outstanding. We have already raised next year's targets because of you."][gi];
  return { grade, headline, lines, worst, best, quote, days: d.days, cost: d.cost, feet: d.feet };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
export function reportHtml(r: Report): string {
  return `<div class="rcard">
    <div class="rhead"><div><small>HOUSTON'S REVIEW · END OF WELL</small><b>ROADRUNNER 107 — COMPANY MAN 1H</b><span>${Math.round(r.feet).toLocaleString("en-US")} ft · ${r.days.toFixed(1)} days · ${money(r.cost)}</span></div><i class="rgrade g${r.grade}">${r.grade}</i></div>
    <div class="rline">${esc(r.headline)}</div>
    ${r.lines.map(([k, g, note]) => `<div class="rrow"><span>${k}</span><em>${esc(note)}</em><i class="g${g}">${g}</i></div>`).join("")}
    <div class="rnote"><small>WORST MOMENT</small>${esc(r.worst)}</div>
    <div class="rnote"><small>BEST CALL</small>${esc(r.best)}</div>
    <div class="rquote">“${esc(r.quote)}” <span>— Brent, Houston</span></div>
  </div>`;
}
