/** Move the loading bar (see loadbar.css) to a percentage. It never goes backward. */
let at = 40;
export function loadStep(percent: number) {
  const bar = document.querySelector<HTMLElement>("#loading .ldbar i"); if (!bar) return;
  at = Math.max(at, Math.min(100, percent));
  bar.classList.add("live"); bar.style.width = at + "%";
}
/** let the browser draw the bar before a long piece of work that will not give it another chance */
export const paint = () => new Promise<void>((done) => setTimeout(done, 30));
