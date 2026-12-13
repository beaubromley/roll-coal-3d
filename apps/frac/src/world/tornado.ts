/** A tornado comes across location in broad daylight. It wanders after you for a couple of minutes and then lifts; all you have to do is not be where it is.
 *  The funnel is the one from the title screen. */
import type { Scene } from "@babylonjs/core";
import { buildTwister } from "../menu/twister.ts";

export const TORNADO_SECS = 120;
/** slower than a run, a shade faster than a walk */
const SPEED = 6.5, CATCH = 8, GRACE = 8;

export class Tornado {
  active = false; left = 0; x = 0; z = 0;
  private funnel: ReturnType<typeof buildTwister> | null = null;
  private aim = { x: 0, z: 0, t: 0 }; private grace = 0;
  constructor(private scene: Scene) {}

  /** it touches down well off from where you are */
  start(px: number, pz: number) {
    this.funnel ??= buildTwister(this.scene);
    const a = Math.random() * Math.PI * 2;
    this.x = px + Math.sin(a) * 95; this.z = pz + Math.cos(a) * 95;
    this.active = true; this.left = TORNADO_SECS; this.grace = 0; this.aim.t = 0;
    this.funnel.show(true); this.funnel.update(0, 0, this);
  }
  stop() { this.active = false; this.funnel?.show(false); }

  /** call every frame the player is free to move; "hit" when it gets you, "over" when it lifts */
  update(dt: number, px: number, pz: number): "hit" | "over" | null {
    if (!this.active) return null;
    this.left -= dt; this.grace = Math.max(0, this.grace - dt); this.aim.t -= dt;
    if (this.left <= 0) { this.stop(); return "over"; }
    // it does not come straight at you: it picks a spot near you every few seconds, and runs off for a while after catching you
    if (this.aim.t <= 0) {
      this.aim.t = 3 + Math.random() * 3;
      const a = Math.random() * Math.PI * 2, d = this.grace > 0 ? 60 : Math.random() * 16;
      this.aim.x = px + Math.sin(a) * d; this.aim.z = pz + Math.cos(a) * d;
    }
    const dx = this.aim.x - this.x, dz = this.aim.z - this.z, l = Math.hypot(dx, dz);
    if (l > 0.5) { const step = Math.min(l, SPEED * dt); this.x += (dx / l) * step; this.z += (dz / l) * step; }
    this.funnel!.update(dt, 0, this);
    if (this.grace <= 0 && Math.hypot(px - this.x, pz - this.z) < CATCH) { this.grace = GRACE; this.aim.t = 0; return "hit"; }
    return null;
  }
}
