/** The frame around a side job: how to play, the board, QUIT TO PAD at any time, and the score at the end. */
import { W, H, type Game, type Play } from "./games.ts";
import { FX } from "../sound.ts";

export function playSide(title: string, how: string, make: (play: Play) => Game, done: (score: number | null) => void) {
  const wrap = document.createElement("div"); wrap.id = "sidejob";
  wrap.innerHTML = `<div class="shead"><b></b><button type="button" class="quit">QUIT TO PAD</button></div>
    <div class="board"><canvas width="${W}" height="${H}"></canvas><div class="card"><p></p><div class="row"><button type="button" class="go">START</button></div></div></div>`;
  document.body.appendChild(wrap);
  wrap.querySelector("b")!.textContent = title;
  const cv = wrap.querySelector("canvas")!, c = cv.getContext("2d")!, card = wrap.querySelector<HTMLElement>(".card")!, text = card.querySelector("p")!, go = card.querySelector<HTMLButtonElement>(".go")!;
  const play: Play = (s) => FX[s]();
  let game: Game | null = null, raf = 0, last = 0, best: number | null = null, shown = false, paused = false;
  text.textContent = how;
  const start = () => { game = make(play); shown = false; card.hidden = true; go.blur(); };
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (!game) return;
    if (!paused) game.update(dt);
    game.draw(c);
    if (game.over && !shown) { shown = true; best = Math.max(best ?? 0, game.score); text.innerHTML = ""; text.append(game.over, document.createElement("br"), `Score ${game.score.toLocaleString("en-US")}`); go.textContent = "PLAY AGAIN"; card.hidden = false; wrap.querySelector(".quit")!.textContent = "BACK TO PAD"; FX.done(); }
  };
  go.onclick = () => { start(); wrap.querySelector(".quit")!.textContent = "QUIT TO PAD"; };
  const close = () => { cancelAnimationFrame(raf); removeEventListener("keydown", down, true); removeEventListener("keyup", up, true); document.removeEventListener("visibilitychange", hidden); wrap.remove(); done(best); };
  wrap.querySelector<HTMLButtonElement>(".quit")!.onclick = close;
  const down = (e: KeyboardEvent) => {
    e.stopPropagation();
    if (e.code === "Escape") { e.preventDefault(); close(); return; }
    if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
    if (e.repeat) return;
    if (!card.hidden) { if (e.code === "Enter" || (e.code === "Space" && !game)) go.click(); return; }
    game?.key?.(e.code);
  };
  const up = (e: KeyboardEvent) => { e.stopPropagation(); game?.key?.(e.code + "Up"); if (e.code === "Space") game?.up?.(); };
  const hidden = () => { paused = document.hidden; };
  addEventListener("keydown", down, true); addEventListener("keyup", up, true); document.addEventListener("visibilitychange", hidden);
  const at = (e: PointerEvent): [number, number] => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  cv.onpointerdown = (e) => { try { cv.setPointerCapture(e.pointerId); } catch { /* synthetic */ } e.preventDefault(); game?.down?.(...at(e)); };
  cv.onpointermove = (e) => game?.move?.(...at(e));
  cv.onpointerup = cv.onpointercancel = () => game?.up?.();
  raf = requestAnimationFrame(tick);
}
