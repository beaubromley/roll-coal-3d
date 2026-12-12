/** A yes/no box in the game's own look. Never use the browser's confirm, alert or prompt. */
export function askBox(title: string, text: string, yes: string, no: string, onYes: () => void) {
  document.getElementById("askbox")?.remove();
  const d = document.createElement("div"); d.id = "askbox";
  d.innerHTML = `<div class="mbox" role="alertdialog" aria-modal="true"><h2></h2><p></p><div class="mrow"><button class="mlater"></button><button class="mgo"></button></div></div>`;
  const [stay, go] = [d.querySelector<HTMLButtonElement>(".mgo")!, d.querySelector<HTMLButtonElement>(".mlater")!];
  d.querySelector("h2")!.textContent = title; d.querySelector("p")!.textContent = text; stay.textContent = no; go.textContent = yes;
  const close = () => { removeEventListener("keydown", key, true); d.remove(); };
  // Enter and Escape both take the safe choice: stay
  const key = (e: KeyboardEvent) => { e.stopPropagation(); if (e.code === "Escape" || e.code === "Enter") { e.preventDefault(); close(); } };
  addEventListener("keydown", key, true);
  d.addEventListener("mousedown", (e) => e.stopPropagation());
  stay.onclick = close;
  go.onclick = () => { close(); onYes(); };
  document.body.appendChild(d);
}
