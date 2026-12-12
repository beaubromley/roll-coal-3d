/** The pump schedule for a stage: what the engineer designed. Pure numbers, so the screen can show it and the sim can be tested without one.
 *  Volumes are clean-fluid barrels counted from the start (so the first barrels fill the casing, then the pad breaks the rock down). */
export type Mode = "zipper" | "simul";
export const RAMP_STEPS: { ppa: number; bbl: number }[] = [{ ppa: 0.25, bbl: 1500 }, { ppa: 0.5, bbl: 2000 }, { ppa: 1.0, bbl: 2500 }, { ppa: 1.5, bbl: 2500 }, { ppa: 2.0, bbl: 1000 }];
export const PAD_BBL = 700;                      // water only, after the casing is full

export interface DesignStep { ppa: number; bbl: number; from: number; to: number }
export interface Design {
  mode: Mode;
  rate: number;                                  // bpm per well
  pad: number;                                   // barrels (from the start) where the pad ends and sand starts
  steps: DesignStep[];
  /** clean barrels at which the sand ramp ends (sand is cut here, then the flush) */
  end: number;
  sandLb: number;
  flush: number;                                 // barrels to displace: the casing volume
}

export function designFor(mode: Mode, casing: number): Design {
  const pad = casing + PAD_BBL;
  let at = pad, sandLb = 0;
  const steps = RAMP_STEPS.map((s) => { const d = { ...s, from: at, to: at + s.bbl }; at += s.bbl; sandLb += 42 * s.ppa * s.bbl; return d; });
  return { mode, rate: mode === "zipper" ? 90 : 80, pad, steps, end: at, sandLb: Math.round(sandLb), flush: Math.round(casing) };
}

/** where the design says you should be after `clean` barrels */
export interface Now { kind: "fill" | "pad" | "ramp" | "end"; ppa: number; idx: number; left: number; nextPpa: number | null }
export function nowAt(d: Design, clean: number, casing: number): Now {
  if (clean < casing) return { kind: "fill", ppa: 0, idx: -1, left: casing - clean, nextPpa: null };
  if (clean < d.pad) return { kind: "pad", ppa: 0, idx: -1, left: d.pad - clean, nextPpa: d.steps[0].ppa };
  for (let i = 0; i < d.steps.length; i++) if (clean < d.steps[i].to) return { kind: "ramp", ppa: d.steps[i].ppa, idx: i, left: d.steps[i].to - clean, nextPpa: d.steps[i + 1]?.ppa ?? null };
  return { kind: "end", ppa: 0, idx: d.steps.length, left: 0, nextPpa: null };
}
