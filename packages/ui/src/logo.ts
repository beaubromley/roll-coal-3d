/** Put text into an element one letter per span (class lt), so each letter of a neon title can flicker on its own. */
export function neonLetters(el: HTMLElement, text: string) {
  el.textContent = "";
  [...text].forEach((ch) => { const sp = document.createElement("span"); sp.className = "lt"; sp.textContent = ch === " " ? " " : ch; el.appendChild(sp); });
}
