/** The high-score pop-up both games and the hub share: a tab each for Drilling, Completions and Both, and the combined-score post.
 *  The page needs no markup for it (see overlay.ts and menus.css). */
import { overlay, esc } from "./overlay";
import { renderBoard } from "./board";
import { readyPair, spendCampaign } from "./campaign";
import { profile, type GameId } from "./gear";

/** both games' boards in one pop-up, with a tab for each */
export type BoardId = GameId | "both";
interface Row { name: string; sig?: string | null; [k: string]: any }
async function board(game: BoardId): Promise<Row[] | null> {
  try { const r = await fetch("/api/" + game + "/scores", { cache: "no-store" }); if (!r.ok) return null; const j = await r.json(); return Array.isArray(j.scores) ? j.scores : null; } catch { return null; }
}
export function openBoards(first: BoardId = "drill") {
  const d = overlay(`<div class="ttitle">HIGH SCORES</div><div class="ttabs"><button class="ttab on" data-g="drill">DRILLING</button><button class="ttab" data-g="frac">COMPLETIONS</button><button class="ttab" data-g="both">BOTH</button></div><div id="hubboard" class="sboard"></div><div class="trow2"><button class="tbtn2 alt" id="hbx">CLOSE</button></div>`);
  d.querySelector<HTMLElement>("#hbx")!.onclick = () => d.remove();
  const el = d.querySelector<HTMLElement>("#hubboard")!;
  const show = async (g: BoardId) => {
    el.innerHTML = '<div class="thint">Loading the board...</div>';
    const rows = await board(g);
    if (!rows) { el.innerHTML = '<div class="thint">The online board is not reachable right now.</div>'; return; }
    if (g === "drill") {
      const days = (r: Row) => r.hours / 24, money = (n: number) => n >= 1e6 ? "$" + (n / 1e6).toFixed(2) + "M" : "$" + Math.round(n / 1000) + "k";
      renderBoard(el, { title: "TOP HANDS \u00b7 LOWEST COST WINS", rows, columns: [
        { head: "DAYS", cell: (r) => (days(r) > 0 ? days(r).toFixed(1) : "-") }, { head: "COST", cell: (r) => money(r.cost) },
        { head: "FT/DAY", cell: (r) => (days(r) > 0 ? Math.round(r.depth / days(r)).toLocaleString("en-US") : "-") }, { head: "$/FT", cell: (r) => (r.depth > 0 ? "$" + Math.round(r.cost / r.depth).toLocaleString("en-US") : "-") },
      ] });
    } else if (g === "both") {
      renderBoard(el, { title: "BOTH HALVES \u00b7 HIGHEST COMBINED SCORE WINS", empty: "No combined scores yet. Finish a well and a shift, then post them together.", rows, columns: [
        { head: "DRILL", cell: (r) => "top " + Math.max(1, 100 - Math.round(r.drill)) + "%" }, { head: "COMPL.", cell: (r) => "top " + Math.max(1, 100 - Math.round(r.frac)) + "%" },
        { head: "TOTAL", key: true, cell: (r) => Math.round(r.total).toLocaleString("en-US") + " / 1,000" },
      ] });
    } else {
      renderBoard(el, { title: "TOP HANDS \u00b7 HIGHEST SCORE WINS", rows, columns: [
        { head: "STAGES", cell: (r) => String(r.stages) },
        { head: "SCORE", key: true, cell: (r) => (r.total !== undefined ? Math.round(r.total).toLocaleString("en-US") + " pts" : "$" + Math.round(r.cost).toLocaleString("en-US")) },
      ] });
    }
  };
  d.querySelectorAll<HTMLButtonElement>(".ttab").forEach((b) => b.onclick = () => { d.querySelectorAll(".ttab").forEach((x) => x.classList.toggle("on", x === b)); void show(b.dataset.g as BoardId); });
    d.querySelectorAll<HTMLButtonElement>(".ttab").forEach((x) => x.classList.toggle("on", x.dataset.g === first));
  void show(first);
}

/** the combined score: the finished Drilling well plus the finished Completions shift, posted together under the shared character's name. It uses both runs up. */
export function postCombined(onPosted?: () => void) {
  const pair = readyPair(); if (!pair) return;
  const d = overlay(`<div class="ttitle">COMBINED SCORE</div><div class="thint">Your well: $${Math.round(pair.drill.cost / 1000).toLocaleString("en-US")}k, grade ${esc(pair.drill.grade)}. Your shift: ${pair.frac.total.toLocaleString("en-US")} pts. Each is ranked against its own game's board, and the two ranks make your score out of 1,000. Posting uses up both runs: the next combined score needs a new well and a new shift.</div><input id="bn" maxlength="14" placeholder="Your name" autocomplete="off" value="${esc(profile.read().name)}"/><div class="thint" id="bs"></div><div class="trow2"><button class="tbtn2" id="bgo">POST</button><button class="tbtn2 alt" id="bx">CLOSE</button></div>`);
  d.querySelector<HTMLElement>("#bx")!.onclick = () => d.remove();
  const name = d.querySelector<HTMLInputElement>("#bn")!, st = d.querySelector<HTMLElement>("#bs")!, go = d.querySelector<HTMLButtonElement>("#bgo")!; name.focus();
  go.onclick = async () => {
    const n = name.value.trim(); if (!n) { st.textContent = "Type a name first."; name.focus(); return; }
    go.disabled = true; st.textContent = "Posting...";
    try {
      const r = await fetch("/api/both/scores", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: n, drillCost: pair.drill.cost, fracTotal: pair.frac.total, grade: pair.drill.grade }) });
      if (!r.ok) throw new Error("rejected");
      profile.write({ name: n }); spendCampaign(); d.remove(); onPosted?.();
      openBoards("both");
    } catch { go.disabled = false; st.textContent = "The online board is not reachable right now. Your two runs are kept; try again later."; }
  };
}
