/** The key card in the bottom left on a computer: what the keys do right now. It changes with what you are doing; / hides it. */
import type { Game } from "./game";

type Row = [string, string];                    // keys (space-separated caps), what they do
interface Card { title: string; groups: [string, Row[]][] }
const KEY = "rcmh2.keys.hidden";

const CARDS: Record<string, Card> = {
  foot: { title: "On foot", groups: [["Move", [["W A S D", "walk"], ["SHIFT", "run"], ["SPACE", "jump"]]], ["Do", [["E", "use"], ["Q", "switch item"], ["1 2 3", "phone, gun, rod"]]], ["Look", [["V", "camera"], ["L", "radio log"], ["M", "sound"], ["ESC", "pause"]]]] },
  car: { title: "Driving", groups: [["Drive", [["W", "gas"], ["S", "brake, reverse"], ["A D", "steer"], ["SPACE", "handbrake"]]], ["Do", [["V", "camera"], ["E", "get out"]]]] },
  hoe: { title: "Backhoe", groups: [["Drive", [["W S", "gas, brake"], ["A D", "steer"], ["X", "dig / drive"]]], ["Digging", [["W S", "boom"], ["A D", "swing"], ["↑ ↓", "stick"], ["← →", "bucket"]]], ["Do", [["E", "get out"]]]] },
  forklift: { title: "Telehandler", groups: [["Drive", [["W S", "gas, brake"], ["A D", "steer"]]], ["Boom", [["R F", "up, down"], ["T G", "out, in"], ["Y H", "tilt"], ["SPACE", "pick up, set down"]]], ["Do", [["E", "get out"]]]] },
  lift: { title: "Manlift", groups: [["Drive", [["W S", "gas, brake"], ["A D", "steer"]]], ["Basket", [["R F", "raise, lower"], ["E", "gate"], ["SPACE", "jump out"]]]] },
  drone: { title: "Drone", groups: [["Fly", [["MOUSE", "aim"], ["W S", "forward, back"], ["A D", "slide"], ["SPACE", "climb"], ["SHIFT", "descend"]]], ["Do", [["V", "camera"], ["E", "send home"]]]] },
  driller: { title: "Driller's chair", groups: [["Drill", [["W S", "weight on bit"], ["A D", "pump rate"], ["SPACE", "brake"], ["T", "autodriller"]]], ["Do", [["C", "console"], ["TAB", "DD seat"], ["E", "stand up"]]]] },
  dd: { title: "Directional seat", groups: [["Steer", [["1 2 3", "rotate, slide, oscillate"], ["A D", "toolface"], ["K", "check shot"]]], ["Do", [["CLICK", "a screen"], ["TAB", "driller's chair"], ["E", "stand up"]]]] },
  boat: { title: "Rowboat", groups: [["Row", [["W S", "forward, back"], ["A D", "turn"]]], ["Do", [["X", "climb out"], ["Q", "switch item"], ["CLICK", "cast"]]]] },
  fishing: { title: "Fishing", groups: [["Line", [["CLICK", "hook, reel"], ["R F", "sink depth"]]], ["Do", [["E", "use"]]]] },
  armadillo: { title: "Armadillo", groups: [["Drive", [["W", "gas"], ["A D", "steer"], ["SPACE", "thrusters"]]]] },
};

export class KeyCard {
  private el: HTMLDivElement; private sig = "";
  private hidden = false;
  constructor(private g: Game) {
    try { this.hidden = localStorage.getItem(KEY) === "1"; } catch { /* private mode */ }
    const el = (this.el = document.createElement("div")); el.id = "keycard"; document.body.appendChild(el);
    window.addEventListener("keydown", (e) => {
      if (e.code !== "Slash" || e.repeat || !g.started || g.ui.panelOpen) return;
      this.hidden = !this.hidden; this.sig = "";
      try { localStorage.setItem(KEY, this.hidden ? "1" : "0"); } catch { /* private mode */ }
    });
  }
  private context(): string {
    const g = this.g;
    if (g.astMode && g.finale.mode === "drive") return "armadillo";
    if (g.veh.isSeated(0)) return "driller";
    if (g.veh.isSeated(1) || g.veh.isSeated(2)) return "dd";
    const v = g.veh.active;
    if (v) return v.kind === "drone" ? "drone" : v.kind === "forklift" ? "forklift" : v.kind === "lift" ? "lift" : v.bh ? "hoe" : "car";
    if (g.outskirts.isFishing()) return "fishing";
    if (g.outskirts.boat.aboard) return "boat";
    return "foot";
  }
  update() {
    const g = this.g, show = g.started && !g.paused && !g.ui.panelOpen && !g.sleeping && !g.flags.finish && !document.body.classList.contains("touch");
    const sig = show ? (this.hidden ? "min" : this.context()) : "";
    if (sig === this.sig) return;
    this.sig = sig;
    this.el.style.display = sig ? "block" : "none";
    if (!sig) return;
    if (sig === "min") { this.el.className = "min"; this.el.innerHTML = `<kbd>/</kbd> keys`; return; }
    const c = CARDS[sig]; this.el.className = "";
    this.el.innerHTML = `<div class="kc-head"><b>${c.title}</b><span><kbd>/</kbd> hide</span></div>` + c.groups.map(([name, rows]) =>
      `<div class="kc-group"><small>${name}</small>${rows.map(([keys, what]) => `<div class="kc-row"><span class="kc-keys">${keys.split(" ").map((k) => `<kbd>${k}</kbd>`).join("")}</span><em>${what}</em></div>`).join("")}</div>`).join("");
  }
}
