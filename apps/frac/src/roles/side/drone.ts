/** Eyes In The Sky: the one side job flown in the real world. Find three things with the drone before the battery gives out,
 *  then press E to send it home. The lost sand truck only exists while you are looking for it. */
import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, TransformNode } from "@babylonjs/core";
import { ARC } from "../../world/land.ts";

const BATTERY = 150;
export class DroneJob {
  active = false;
  private t = 0;
  private spots: { name: string; x: number; z: number; found: boolean; where: () => [number, number] }[] = [];
  private truck: TransformNode;
  private beams: Mesh[] = [];
  private hud = document.createElement("div");
  private onDone: (score: number | null, line: string) => void = () => {};
  private scene: Scene;
  private say: (text: string) => void;
  private ding: () => void;

  constructor(scene: Scene, flamingo: () => [number, number], say: (text: string) => void, ding: () => void, makeTruck: () => TransformNode) {
    this.scene = scene; this.say = say; this.ding = ding;
    const lost: [number, number] = [-112, -122];
    this.spots = [
      { name: "The lost sand truck", x: 0, z: 0, found: false, where: () => lost },
      { name: "What powers Zero-ish", x: 0, z: 0, found: false, where: () => [ARC.bale.x, ARC.bale.z - 4] },
      { name: "Who is on the pond", x: 0, z: 0, found: false, where: flamingo },
    ];
    this.truck = makeTruck();
    this.truck.position.set(lost[0], 0, lost[1]); this.truck.rotation.y = 0.8; this.truck.setEnabled(false);
    // a waypoint over each thing to find: a tall gold beam you can see from the air, gone once it is found
    const bm = new StandardMaterial("wpbeam", scene); bm.diffuseColor = Color3.FromHexString("#ffd24a"); bm.emissiveColor = Color3.FromHexString("#ffd24a"); bm.specularColor = Color3.Black(); bm.alpha = 0.45; bm.backFaceCulling = false;
    this.beams = this.spots.map((_, i) => { const m = MeshBuilder.CreateCylinder("wp" + i, { diameter: 1.6, height: 160, tessellation: 12 }, scene); m.material = bm; m.isPickable = false; m.setEnabled(false); m.position.y = 80; return m; });
    this.hud.id = "dronehud"; this.hud.hidden = true; document.body.appendChild(this.hud);
  }

  start(done: (score: number | null, line: string) => void) {
    this.active = true; this.t = BATTERY; this.onDone = done;
    for (const s of this.spots) s.found = false;
    this.truck.setEnabled(true); this.hud.hidden = false; this.beams.forEach((m) => m.setEnabled(true));
  }
  private end(score: number | null, line: string) {
    this.active = false; this.truck.setEnabled(false); this.hud.hidden = true; this.beams.forEach((m) => m.setEnabled(false)); this.onDone(score, line);
  }
  /** call each frame; `at` is where the drone is, or null once you have sent it home */
  update(dt: number, at: { x: number; z: number } | null) {
    if (!this.active) return;
    const found = this.spots.filter((s) => s.found).length;
    if (!at) {
      if (found === this.spots.length) this.end(1000 + Math.round(this.t) * 20, "All three found, and the drone is coming home.");
      else this.end(null, "Drone sent home early. The truck is still lost.");
      return;
    }
    this.t -= dt;
    this.spots.forEach((s, i) => { const [x, z] = s.where(); this.beams[i].position.x = x; this.beams[i].position.z = z; this.beams[i].setEnabled(!s.found); });
    for (const s of this.spots) {
      const [x, z] = s.where();
      if (!s.found && Math.hypot(at.x - x, at.z - z) < 16) { s.found = true; this.ding(); this.say(`Found: ${s.name.toLowerCase()}.`); }
    }
    const pct = Math.max(0, Math.round((this.t / BATTERY) * 100));
    this.hud.innerHTML = `<b>EYES IN THE SKY</b><span class="${pct < 20 ? "low" : ""}">BATTERY ${pct}%</span>`
      + this.spots.map((s) => { const [x, z] = s.where(); return `<span class="${s.found ? "ok" : ""}">${s.name}: ${s.found ? "FOUND" : Math.round(Math.hypot(at.x - x, at.z - z) * 3.281) + " ft"}</span>`; }).join("")
      + (found === this.spots.length ? "<em>Press E to bring it home</em>" : "");
    if (this.t <= 0) this.end(null, "The battery said three percent, then nothing.");
  }
}
