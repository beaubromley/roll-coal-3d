/** A high score table in the Drilling game's look: rank, name with the player's signature, then the columns the game chooses. */
import { esc } from "./overlay";

export interface BoardColumn<R> { head: string; cell: (r: R) => string; /** the column that decides the ranking: drawn in gold */ key?: boolean }
export interface BoardOptions<R> { title: string; rows: R[]; columns: BoardColumn<R>[]; /** the rank to highlight (the player's own) */ mine?: number; empty?: string }

const SIG = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/;
export function renderBoard<R extends { name: string; sig?: string | null }>(el: HTMLElement, o: BoardOptions<R>) {
  const tag = (c: BoardColumn<R>, inner: string) => (c.key ? `<em>${inner}</em>` : `<i>${inner}</i>`);
  el.innerHTML = `<div class="sbh">${esc(o.title)}</div>` + (o.rows.length
    ? `<div class="sbr head"><span>#</span><b>NAME · SIGNATURE</b>${o.columns.map((c) => tag(c, esc(c.head))).join("")}</div>`
      + o.rows.map((r, i) => `<div class="sbr${o.mine === i + 1 ? " me" : ""}"><span>${i + 1}</span><b>${esc(r.name)}${r.sig && SIG.test(r.sig) ? ` <img class="sig" src="${r.sig}" alt="signature and initials"/>` : ""}</b>${o.columns.map((c) => tag(c, c.cell(r))).join("")}</div>`).join("")
    : `<div class="sbr"><b>${esc(o.empty ?? "No scores yet. Be the first.")}</b></div>`);
}
