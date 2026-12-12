/** The key card in the bottom left on a computer: what the keys do right now. It changes with what you are doing; / hides it.
 *  Each game supplies its cards and says which one applies (or none, to hide the card). */
export type KeyRow = [string, string];                    // keys (space-separated caps), what they do
export interface KeyCardDef { title: string; groups: [string, KeyRow[]][] }
export interface KeyCardOptions {
  cards: Record<string, KeyCardDef>;
  /** the id of the card to show right now, or null to hide the card (title screen, paused, a panel is open, a phone...) */
  context: () => string | null;
  /** whether the / key may toggle the card right now */
  canToggle?: () => boolean;
  /** browser storage key that remembers whether the player hid it */
  storageKey: string;
}

export class KeyCard {
  private el: HTMLDivElement; private sig = ""; private hidden = false;
  constructor(private o: KeyCardOptions) {
    try { this.hidden = localStorage.getItem(o.storageKey) === "1"; } catch { /* private mode */ }
    const el = (this.el = document.createElement("div")); el.id = "keycard"; document.body.appendChild(el);
    window.addEventListener("keydown", (e) => {
      if (e.code !== "Slash" || e.repeat || (o.canToggle && !o.canToggle())) return;
      this.hidden = !this.hidden; this.sig = "";
      try { localStorage.setItem(o.storageKey, this.hidden ? "1" : "0"); } catch { /* private mode */ }
    });
  }
  /** call every frame */
  update() {
    const ctx = this.o.context();
    const sig = ctx ? (this.hidden ? "min" : ctx) : "";
    if (sig === this.sig) return;
    this.sig = sig;
    this.el.style.display = sig ? "block" : "none";
    if (!sig) return;
    if (sig === "min") { this.el.className = "min"; this.el.innerHTML = `<kbd>/</kbd> keys`; return; }
    const c = this.o.cards[sig]; this.el.className = "";
    this.el.innerHTML = `<div class="kc-head"><b>${c.title}</b><span><kbd>/</kbd> hide</span></div>` + c.groups.map(([name, rows]) =>
      `<div class="kc-group"><small>${name}</small>${rows.map(([keys, what]) => `<div class="kc-row"><span class="kc-keys${/^W A (S )?D$/.test(keys) ? " wasd" : ""}">${keys.split(" ").map((k) => `<kbd class="k${k}">${k}</kbd>`).join("")}</span><em>${what}</em></div>`).join("")}</div>`).join("");
  }
}
