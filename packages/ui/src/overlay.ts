/** The full-screen pop-up both games use for menus (save slots, high scores, feedback). The page needs no markup for it:
 *  it is built on demand as #tmenu, styled by menus.css. Clicking outside the box closes it. */
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function overlay(html: string): HTMLDivElement {
  document.getElementById("tmenu")?.remove();
  const d = document.createElement("div"); d.id = "tmenu";
  d.innerHTML = `<div class="tbox">${html}</div>`;
  document.body.appendChild(d);
  d.addEventListener("mousedown", (e) => { if (e.target === d) d.remove(); });
  d.addEventListener("keydown", (e) => e.stopPropagation());   // typing in a menu must not trigger the game's hotkeys
  return d;
}
