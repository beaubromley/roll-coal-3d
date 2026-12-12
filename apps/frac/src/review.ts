/** The Houston office's review of your shift, on the same sheet of paper Drilling ends on. */
import { LETTERS, within, type ReportSheet } from "@rcmh2/ui/report";

export interface ShiftInput {
  /** stages pumped and the money lost to trouble across them */
  stages: number; cost: number;
  incidents: number; morale: number;
  /** main jobs done out of the six, and side jobs done */
  mains: number; sides: number; finale: boolean; signed: boolean;
  /** the dollars lost on the worst stage, and the days on location */
  worstStage: number; days: number;
}
const usd = (v: number) => "$" + Math.round(v).toLocaleString("en-US");

export function shiftReview(d: ShiftInput): ReportSheet {
  const per = d.stages ? d.cost / d.stages : d.cost;
  const cost = d.stages ? within(per, [50_000, 150_000, 400_000, 900_000]) : 2;
  const safety = Math.max(0, 4 - d.incidents);
  const crew = within(100 - d.morale, [20, 35, 50, 65]);
  const jobs = Math.max(0, Math.min(4, Math.round((d.mains / 6) * 4)));
  const sides = d.sides >= 5 ? 4 : d.sides >= 3 ? 3 : d.sides >= 2 ? 2 : d.sides >= 1 ? 1 : 0;
  const avg = (cost + safety + crew + jobs + sides) / 5, gi = Math.round(avg), grade = LETTERS[gi];
  const s = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const lines: [string, string, string][] = [
    ["Cost", LETTERS[cost], `${usd(per)} of trouble a stage`],
    ["Safety", LETTERS[safety], d.incidents ? s(d.incidents, "incident") : "no incidents"],
    ["Crew", LETTERS[crew], `morale ${Math.round(d.morale)}%`],
    ["Main jobs", LETTERS[jobs], `${d.mains} of 6 done${d.finale ? ", and the mountain" : ""}`],
    ["Side jobs", LETTERS[sides], d.sides ? s(d.sides, "side job") + " done" : "none done"],
  ];
  const worst = d.incidents >= 3 ? "Three or more incidents. A sign was updated. Then updated again."
    : d.worstStage > 400_000 ? `One stage cost ${usd(d.worstStage)}. It was described as a learning.`
    : d.incidents ? "An incident. There was a stand-down. There were donuts."
    : !d.signed ? "Started work without signing in. The line is still on the form." : "Nothing, which the office finds suspicious.";
  const best = d.finale ? "Dealt with the mountain, and did not say it was a volcano until it was one."
    : d.incidents === 0 && d.stages >= 3 ? "Sent everybody home the way they came."
    : d.sides >= 3 ? "Took on a lot of things that were not in the scope of work."
    : d.mains >= 5 ? "Got through the main jobs without being asked twice." : "Showed up, which is most of it.";
  const headline = d.incidents >= 3 ? "LOCATION SIGN WORN OUT FROM FLIPPING"
    : gi >= 4 ? "FRAC GOES SO WELL THE OFFICE TAKES CREDIT"
    : gi >= 3 ? "STAGES PUMPED, MOSTLY INTO THE INTENDED ROCK"
    : gi >= 2 ? "SHIFT ENDS; PRESSURE CALLED A SUGGESTION"
    : "HOUSTON REQUESTS A CALL, THEN ANOTHER CALL";
  const quote = ["We need to talk. Bring your laptop. And your badge.", "There will be a lessons-learned meeting. You are the lesson.", "Acceptable. Please do not tell anyone I said so.", "Good shift. Please frac again so I can review it.", "Best shift on record. I will present it as mine."][gi];
  return { kicker: "HOUSTON OFFICE REVIEW · END OF SHIFT", title: "STAGE CREW — YOUR FRAC", sub: `${d.stages} stage${d.stages === 1 ? "" : "s"} · day ${d.days} · ${usd(d.cost)} of trouble`, grade, headline, lines, worst, best, quote, from: "Houston office" };
}
