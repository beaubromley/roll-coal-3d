/** Something In The Crater: the one side job flown in the real world. Fly out to Mount Pettibone, keep the camera on whatever is swimming
 *  in the lava until there is enough footage, then press E to send the drone home. */
import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, Vector3 } from "@babylonjs/core";

const BATTERY = 150;
/** seconds of footage wanted, and how close (flat, meters) and how high the drone has to be to get it */
export const FILM = { secs: 6, near: 75, floor: 249 };
export class DroneJob {
  active = false;
  private t = 0;
  private film = 0;
  private told = false;
  private beam: Mesh;
  private hud = document.createElement("div");
  private onDone: (score: number | null, line: string) => void = () => {};
  private target: () => Vector3;
  private say: (text: string) => void;
  private ding: () => void;

  constructor(scene: Scene, target: () => Vector3, say: (text: string) => void, ding: () => void) {
    this.target = target; this.say = say; this.ding = ding;
    // a waypoint over the crater: a tall gold beam you can see from the pad
    const bm = new StandardMaterial("wpbeam", scene); bm.diffuseColor = Color3.Black(); bm.emissiveColor = Color3.FromHexString("#ffd24a"); bm.disableLighting = true; bm.alpha = 0.4; bm.backFaceCulling = false; bm.fogEnabled = false;
    this.beam = MeshBuilder.CreateCylinder("wpcrater", { diameter: 5, height: 200, tessellation: 12 }, scene); this.beam.material = bm; this.beam.isPickable = false; this.beam.setEnabled(false);
    this.hud.id = "dronehud"; this.hud.hidden = true; document.body.appendChild(this.hud);
  }

  start(done: (score: number | null, line: string) => void) {
    this.active = true; this.t = BATTERY; this.film = 0; this.told = false; this.onDone = done;
    this.hud.hidden = false; this.beam.setEnabled(true);
  }
  private end(score: number | null, line: string) {
    this.active = false; this.hud.hidden = true; this.beam.setEnabled(false); this.onDone(score, line);
  }
  /** call each frame; `at` is where the drone is, or null once you have sent it home */
  update(dt: number, at: { x: number; z: number; alt: number; yaw: number } | null) {
    if (!this.active) return;
    const full = this.film >= FILM.secs;
    if (!at) {
      if (full) this.end(1000 + Math.round(this.t) * 20, "You have it on video. Nobody will believe it.");
      else this.end(null, "Drone sent home without the footage.");
      return;
    }
    this.t -= dt;
    const p = this.target(), dx = p.x - at.x, dz = p.z - at.z, dist = Math.hypot(dx, dz);
    this.beam.position.set(p.x, p.y + 110, p.z); this.beam.setEnabled(!full);
    let turn = Math.atan2(dx, dz) - at.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const close = dist < FILM.near, high = at.alt > FILM.floor, aimed = dist < 10 || Math.abs(turn) < 0.75;
    if (!full && close && high && aimed) {
      if (!this.told) { this.told = true; this.say("There is something in there. It is wearing safety glasses. Keep the camera on it."); }
      this.film += dt;
      if (this.film >= FILM.secs) { this.ding(); this.say("Got it. It has better PPE than you do. Bring the drone home."); }
    }
    const pct = Math.max(0, Math.round((this.t / BATTERY) * 100));
    const hint = full ? "Press E to bring it home" : !close ? "Fly to the gold beam on Mount Pettibone" : !high ? "Climb above the rim" : !aimed ? "Point the camera at it" : "Recording. Stay out of the lava";
    this.hud.innerHTML = `<b>SOMETHING IN THE CRATER</b><span class="${pct < 20 ? "low" : ""}">BATTERY ${pct}%</span>`
      + `<span class="${full ? "ok" : ""}">FOOTAGE ${Math.min(100, Math.round((this.film / FILM.secs) * 100))}%</span>`
      + (full ? "" : `<span>DISTANCE ${Math.round(dist * 3.281)} ft</span>`) + `<em>${hint}</em>`;
    if (this.t <= 0) this.end(null, "The battery said three percent, then nothing.");
  }
}
