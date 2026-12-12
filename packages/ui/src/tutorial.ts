/** First-run guide shared by both games: look, walk, run, then whatever the game adds (use something, and a closing line).
 *  Each step completes itself when you do it. The page needs the #tut box (see tutorial.css). */
import type { Player } from "@rcmh2/engine/player";

export interface TutStep { text: () => string; done: () => boolean }
export interface TutOptions {
  /** where "done" is remembered */
  key: string;
  player: Player;
  touch: boolean;
  /** true while a pause screen, panel or card is up (the guide waits) */
  blocked: () => boolean;
  click: () => void;
  good: () => void;
  /** the steps after RUN; `used` has gone true once you have pressed USE */
  after: (tut: Tutorial) => TutStep[];
}

export class Tutorial {
  private i = -1;
  private el: HTMLElement;
  private lookAcc = 0; private walkAcc = 0; private runT = 0; private doneT = 0;
  private ly = 0; private lp = 0; private lx = 0; private lz = 0;
  /** set by the game when the player uses something */
  used = false;
  /** seconds spent on the closing step */
  get closing() { return this.doneT; }

  constructor(private o: TutOptions) {
    this.el = document.getElementById("tut")!;
    document.getElementById("tutSkip")!.addEventListener("click", () => { this.finish(false); o.player.lock(); });
    window.addEventListener("keydown", (e) => { if (this.i >= 0 && e.code === "KeyK" && !e.repeat && !o.blocked()) { this.finish(false); o.click(); } });
  }

  seen(): boolean { try { return localStorage.getItem(this.o.key) === "1"; } catch { return false; } }

  start() {
    if (this.seen()) return;
    const p = this.o.player;
    this.i = 0; this.used = false; this.lookAcc = this.walkAcc = this.runT = this.doneT = 0;
    this.ly = p.yaw; this.lp = p.pitch; this.lx = p.pos.x; this.lz = p.pos.z;
    this.el.style.display = "block"; this.render();
  }

  private steps(): TutStep[] {
    const t = this.o.touch;
    return [
      { text: () => t ? "LOOK: drag your finger on the right side of the screen" : "LOOK: move the mouse (click the game first). Hold ALT to free the cursor, K skips this guide", done: () => this.lookAcc > 1.0 },
      { text: () => t ? "WALK: hold the left thumb stick" : "WALK: W A S D", done: () => this.walkAcc > 8 },
      { text: () => t ? "RUN: tap the RUN button (it lights up while on)" : "RUN: hold SHIFT while you walk", done: () => this.runT > 1.2 },
      ...this.o.after(this),
    ];
  }

  private render() {
    const s = this.steps(), n = s.length;
    (this.el.querySelector(".tt") as HTMLElement).textContent = s[this.i].text();
    (this.el.querySelector(".ts") as HTMLElement).textContent = `TUTORIAL ${Math.min(this.i + 1, n)} / ${n}`;
    document.getElementById("tb-run")?.classList.toggle("tuthi", this.o.touch && this.i === 2);
  }

  finish(auto: boolean) {
    this.i = -1; this.el.style.display = "none"; document.getElementById("tb-run")?.classList.remove("tuthi");
    try { localStorage.setItem(this.o.key, "1"); } catch { /* private mode */ }
    if (auto) this.o.good();
  }

  update(dt: number) {
    if (this.i < 0 || this.o.blocked()) return;
    const p = this.o.player;
    this.lookAcc += Math.abs(p.yaw - this.ly) + Math.abs(p.pitch - this.lp); this.ly = p.yaw; this.lp = p.pitch;
    this.walkAcc += Math.min(2, Math.hypot(p.pos.x - this.lx, p.pos.z - this.lz)); this.lx = p.pos.x; this.lz = p.pos.z;
    if (p.sprinting) this.runT += dt; else this.runT = Math.max(0, this.runT - dt * 0.5);
    const s = this.steps();
    if (this.i === s.length - 1) this.doneT += dt;
    if (s[this.i].done()) {
      this.i++;
      if (this.i >= s.length) { this.finish(true); return; }
      this.o.click();
    }
    this.render();
  }
}
