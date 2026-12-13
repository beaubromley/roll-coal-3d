import { ck } from "./career";
/** The "Both" board rule. A combined run is one finished Drilling well plus one finished Completions shift, by the same character, posted together.
 *  Each game leaves its finished run here when its end screen comes up (a newer run replaces an older one). When both halves are present the hub
 *  offers to post them as one combined score, which uses both runs up: the next combined score needs two new runs, so nobody can post their best
 *  two scores again and again. The two games score differently, so the server ranks each half against that game's own board (Drilling by lowest
 *  cost, Completions by highest points) and the combined score is the two ranks added: 0 to 1,000. */
export interface Campaign { drill?: { cost: number; grade: string; at: number }; frac?: { total: number; stages: number; at: number } }
const KEY = "rcmh2.campaign";
export const readCampaign = (): Campaign => { try { return JSON.parse(localStorage.getItem(ck(KEY)) ?? "{}") || {}; } catch { return {}; } };
const save = (c: Campaign) => { try { localStorage.setItem(ck(KEY), JSON.stringify(c)); } catch { /* storage off */ } };
export const recordDrill = (cost: number, grade: string) => save({ ...readCampaign(), drill: { cost: Math.max(0, Math.round(cost)), grade, at: Date.now() } });
export const recordFrac = (total: number, stages: number) => save({ ...readCampaign(), frac: { total: Math.max(0, Math.round(total)), stages, at: Date.now() } });
/** both halves are in: the combined run, ready to post */
export function readyPair(): { drill: NonNullable<Campaign["drill"]>; frac: NonNullable<Campaign["frac"]> } | null {
  const c = readCampaign(); if (!c.drill || !c.frac) return null;
  return { drill: c.drill, frac: c.frac };
}
/** the two runs are used up */
export const spendCampaign = () => { try { localStorage.removeItem(ck(KEY)); } catch { /* storage off */ } };
