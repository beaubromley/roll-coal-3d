/** The key card in the bottom left on a computer: what the keys do right now. It changes with what you are doing; / hides it. */
import type { Game } from "./game";
import { KeyCard as SharedKeyCard, type KeyCardDef } from "@rcmh2/ui/keycard";

type Card = KeyCardDef;
const KEY = "rcmh2.keys.hidden";

const CARDS: Record<string, Card> = {
  foot: { title: "On foot", groups: [["Move", [["W A S D", "walk"], ["SHIFT", "run"], ["SPACE", "jump"]]], ["Do", [["E", "use"], ["Q", "switch item"], ["1 2 3", "phone, gun, rod"]]], ["Look", [["V", "camera"], ["L", "radio log"], ["M", "sound"], ["ESC", "pause"]]]] },
  car: { title: "Driving", groups: [["Drive", [["W A S D", "gas, brake, steer"], ["SPACE", "handbrake"]]], ["Do", [["V", "camera"], ["E", "get out"]]]] },
  hoe: { title: "Backhoe", groups: [["Drive", [["W A S D", "gas, brake, steer"], ["X", "dig / drive"]]], ["Digging", [["W S", "boom"], ["A D", "swing"], ["↑ ↓", "stick"], ["← →", "bucket"]]], ["Do", [["E", "get out"]]]] },
  forklift: { title: "Telehandler", groups: [["Drive", [["W A S D", "gas, brake, steer"]]], ["Boom", [["R F", "up, down"], ["T G", "out, in"], ["Y H", "tilt"], ["SPACE", "pick up, set down"]]], ["Do", [["E", "get out"]]]] },
  lift: { title: "Manlift", groups: [["Drive", [["W A S D", "gas, brake, steer"]]], ["Basket", [["R F", "raise, lower"], ["E", "gate"], ["SPACE", "jump out"]]]] },
  drone: { title: "Drone", groups: [["Fly", [["W A S D", "fly"], ["MOUSE", "aim"], ["SPACE", "climb"], ["SHIFT", "descend"]]], ["Do", [["V", "camera"], ["E", "send home"]]]] },
  driller: { title: "Driller's chair", groups: [["Drill", [["W S", "weight on bit"], ["A D", "pump rate"], ["SPACE", "brake"], ["T", "autodriller"]]], ["Do", [["C", "console"], ["TAB", "DD seat"], ["E", "stand up"]]]] },
  dd: { title: "Directional seat", groups: [["Steer", [["1 2 3", "rotate, slide, oscillate"], ["A D", "toolface"], ["K", "check shot"]]], ["Do", [["CLICK", "a screen"], ["TAB", "driller's chair"], ["E", "stand up"]]]] },
  boat: { title: "Rowboat", groups: [["Row", [["W A S D", "row and turn"]]], ["Do", [["X", "climb out"], ["Q", "switch item"], ["CLICK", "cast"]]]] },
  fishing: { title: "Fishing", groups: [["Line", [["CLICK", "hook, reel"], ["R F", "sink depth"]]], ["Do", [["E", "use"]]]] },
  armadillo: { title: "Armadillo", groups: [["Drive", [["W A D", "gas, steer"], ["SPACE", "thrusters"]]]] },
};

export class KeyCard {
  private card: SharedKeyCard;
  constructor(private g: Game) {
    this.card = new SharedKeyCard({
      cards: CARDS, storageKey: KEY,
      canToggle: () => g.started && !g.ui.panelOpen,
      context: () => (g.started && !g.paused && !g.ui.panelOpen && !g.sleeping && !g.flags.finish && !document.body.classList.contains("touch") ? this.context() : null),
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
  update() { this.card.update(); }
}
