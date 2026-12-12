/** The review sheet both games end on: a sheet of paper with a grade, a row per subject, the worst moment, the best call and a quote (see report.css). */
export interface ReportSheet {
  kicker: string; title: string; sub: string;
  grade: string; headline: string;
  lines: [string, string, string][];
  worst: string; best: string; quote: string; from: string;
}
export const LETTERS = ["F", "D", "C", "B", "A"];
/** 4 = A ... 0 = F: how many of the limits the value stays within */
export const within = (v: number, limits: number[]) => limits.filter((l) => v <= l).length;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

export function sheetHtml(r: ReportSheet): string {
  return `<div class="rcard">
    <div class="rhead"><div><small>${esc(r.kicker)}</small><b>${esc(r.title)}</b><span>${esc(r.sub)}</span></div><i class="rgrade g${r.grade}">${r.grade}</i></div>
    <div class="rline">${esc(r.headline)}</div>
    ${r.lines.map(([k, g, note]) => `<div class="rrow"><span>${esc(k)}</span><em>${esc(note)}</em><i class="g${g}">${g}</i></div>`).join("")}
    <div class="rnote"><small>WORST MOMENT</small>${esc(r.worst)}</div>
    <div class="rnote"><small>BEST CALL</small>${esc(r.best)}</div>
    <div class="rquote">“${esc(r.quote)}” <span>— ${esc(r.from)}</span></div>
  </div>`;
}
