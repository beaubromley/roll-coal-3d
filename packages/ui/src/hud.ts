/** Toasts, radio messages and the district banner, as the Drilling game made them. The page supplies the elements
 *  (#toast, #district, and a radio box with the class hud-radio); the look lives in hud.css. */
export interface RadioMsg {
  name: string; text: string;
  /** a portrait picture; without one the message gets a colored square with the first letter */
  img?: string; face?: { letter: string; color: string };
  /** a red message (something is going wrong) */
  alarm?: boolean;
}

export class Hud {
  /** while this says true (a catch card is on screen, say) new toasts wait their turn */
  toastGate: (() => boolean) | null = null;
  private toastWait = 0; private toastT = 0; private radioQ: HTMLElement[] = [];
  constructor(private ids: { toast?: string; radio?: string; district?: string } = {}) {}
  private el = (k: "toast" | "radio" | "district") => document.getElementById(this.ids[k] ?? k) as HTMLElement;

  hideToast() { this.el("toast")?.classList.remove("show"); }
  toast(title: string, sub = "") {
    if (this.toastGate && this.toastGate() && this.toastWait < 30) { this.toastWait++; window.setTimeout(() => this.toast(title, sub), 600); return; }
    this.toastWait = 0;
    const t = this.el("toast");
    t.innerHTML = `${title}${sub ? `<small>${sub}</small>` : ""}`;
    t.classList.add("show");
    clearTimeout(this.toastT);
    this.toastT = window.setTimeout(() => t.classList.remove("show"), Math.max(6500, 4500 + sub.length * 60));
  }

  /** at most two messages show at once; each fades after a time that grows with its length */
  radio(m: RadioMsg) {
    const el = document.createElement("div");
    el.className = "rmsg" + (m.alarm ? " alarm" : "");
    const pic = m.img ? `<img src="${m.img}" alt=""/>` : `<i class="face" style="--f:${m.face?.color ?? "#4a525b"}">${m.face?.letter ?? m.name[0] ?? "?"}</i>`;
    el.innerHTML = `${pic}<div><div class="who">${m.name}</div><div class="txt">${m.text}</div></div>`;
    this.el("radio").appendChild(el);
    this.radioQ.push(el);
    while (this.radioQ.length > 2) this.radioQ.shift()!.remove();
    window.setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity .5s"; window.setTimeout(() => el.remove(), 520); }, Math.min(10000, 3500 + m.text.length * 55));
  }

  /** the big place name that fades in at the bottom of the screen */
  district(name: string) {
    const el = this.el("district"); el.textContent = name;
    el.classList.remove("show"); void el.offsetWidth; el.classList.add("show");     // restarts the fade-in / hold / fade-out
  }
}
