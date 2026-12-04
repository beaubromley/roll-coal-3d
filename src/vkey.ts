/** The oldest errand on a rig: send the new hand for the V-door key. (The V-door is a hole. It has no key.)
 *  Once asked, Jimbo walks the location looking for it for the rest of the game, finding his way round whatever is in the road. */
import { Vector3 } from "@babylonjs/core";
import type { Game } from "./game";

const CELL = 1, MIN = -60, N = 121;   // a one-meter grid over the pad
const NEAR = [
  "Have you seen it, boss? The V-door key?", "Cornbread says Earl has it. Earl says the mud man has it.", "I checked the porta-john. Twice. I regret both visits.",
  "Is it a big key? Nobody will tell me what it looks like.", "Somebody said it's hanging next to the left-handed pipe wrench.", "I asked Tex through the door. The door laughed.",
  "Grub says it's on the monkey board. I am not going up there. ...Am I?", "I'll find it, boss. I'm not letting you down. It's been a while, though.",
];
/** places worth a look: [x, z, what he says when he gets there] */
const SPOTS: [number, number, string][] = [
  [28, 11, "Not by the diesel tank."], [-14, 30, "Not in the pipe racks. Probably."], [4, 52, "Nothing by the tally book."], [30, 42, "Not at the muster point."],
  [22, -18, "Not under the mud sacks."], [-8, 20, "Not by the catwalk."], [14, 22, "Not over here either."], [0, 88, "Roy at the gate says he's never heard of it. Suspicious."], [34, 20, "Not behind the trailers."], [-30, 22, "Nope."],
];

export class VDoorKey {
  private path: Vector3[] = []; private rest = 0; private line = 0; private blocked: Uint8Array | null = null; private last = -1;
  constructor(private g: Game) {}

  talk() {
    const g = this.g;
    if (g.flags.vdoorKey) { g.radio("jimbo", NEAR[this.line++ % NEAR.length], 6000); return; }
    g.say("jimbo", "Yeah, boss? I'm ready. Give me something important.", [
      { label: "Go get me the V-door key", cls: "green", run: () => { g.flags.vdoorKey = true; this.path = []; this.rest = 2; g.gain(0, 3); g.radio("jimbo", "The V-door key. Yes sir. I won't come back without it.", 7000); } },
      { label: "Never mind", cls: "alt", run: () => g.radio("jimbo", "Pipe's pipe, boss.", 4000) },
    ]);
  }

  /** which squares of the pad have something solid in them at walking height */
  private grid(): Uint8Array {
    if (this.blocked) return this.blocked;
    const a = new Uint8Array(N * N);
    for (const c of this.g.rig.colliders) {
      if (c.ramp || c.y1 < 0.45 || c.y0 > 1.6) continue;
      for (let i = Math.max(0, Math.floor((c.x0 - 0.35 - MIN) / CELL)); i <= Math.min(N - 1, Math.floor((c.x1 + 0.35 - MIN) / CELL)); i++)
        for (let k = Math.max(0, Math.floor((c.z0 - 0.35 - MIN) / CELL)); k <= Math.min(N - 1, Math.floor((c.z1 + 0.35 - MIN) / CELL)); k++) a[i * N + k] = 1;
    }
    return (this.blocked = a);
  }
  /** shortest way across the grid (breadth first; the pad is small). Empty if there is none */
  private route(from: Vector3, x: number, z: number): Vector3[] {
    const g = this.grid(), id = (px: number, pz: number) => Math.max(0, Math.min(N - 1, Math.round((px - MIN) / CELL))) * N + Math.max(0, Math.min(N - 1, Math.round((pz - MIN) / CELL)));
    let start = id(from.x, from.z);
    // standing inside something (beside the catwalk, say)? step out to the nearest clear square first
    if (g[start]) { const si = (start / N) | 0, sk = start % N; let best = 1e9; for (let i = Math.max(0, si - 14); i <= Math.min(N - 1, si + 14); i++) for (let k = Math.max(0, sk - 14); k <= Math.min(N - 1, sk + 14); k++) { const d = (i - si) ** 2 + (k - sk) ** 2; if (!g[i * N + k] && d < best) { best = d; start = i * N + k; } } }
    const goal = id(x, z), prev = new Int32Array(N * N).fill(-1), queue = [start]; prev[start] = start;
    for (let h = 0; h < queue.length && prev[goal] < 0; h++) {
      const q = queue[h], i = (q / N) | 0, k = q % N;
      for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const a = i + di, b = k + dk, n = a * N + b;
        if (a < 0 || b < 0 || a >= N || b >= N || prev[n] >= 0 || (g[n] && n !== goal) || (di && dk && (g[a * N + k] || g[i * N + b]))) continue;
        prev[n] = q; queue.push(n);
      }
    }
    if (prev[goal] < 0) return [];
    const out: Vector3[] = [];
    for (let q = goal; q !== start; q = prev[q]) out.unshift(new Vector3(MIN + ((q / N) | 0) * CELL, 0, MIN + (q % N) * CELL));
    if (start !== id(from.x, from.z)) out.unshift(new Vector3(MIN + ((start / N) | 0) * CELL, 0, MIN + (start % N) * CELL));
    return out;
  }

  update(dt: number) {
    const g = this.g, h = g.rig.humans.hand3;
    if (!h) return;
    (h as { searching?: boolean }).searching = !!g.flags.vdoorKey;
    if (!g.flags.vdoorKey || !g.started || g.paused || g.rig.huddleHold.on || !h.root.isEnabled()) return;
    const p = h.root.position;
    if (this.rest > 0) { this.rest -= dt; h.animate(dt, 0); h.root.rotation.y += Math.sin(this.rest * 3) * dt * 1.6; return; }   // looking about
    if (!this.path.length) {
      let i = Math.floor(Math.random() * SPOTS.length); if (i === this.last) i = (i + 1) % SPOTS.length; this.last = i;
      this.path = this.route(p, SPOTS[i][0], SPOTS[i][1]);
      if (!this.path.length) { this.rest = 1; return; }
    }
    const t = this.path[0], dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz), step = 1.35 * Math.min(0.1, dt);
    if (d <= step) {
      p.x = t.x; p.z = t.z; this.path.shift();
      if (!this.path.length) { this.rest = 4 + Math.random() * 3; if (Math.hypot(g.player.pos.x - p.x, g.player.pos.z - p.z) < 14) g.radio("jimbo", SPOTS[this.last][2], 4500); }
    } else { p.x += (dx / d) * step; p.z += (dz / d) * step; h.root.rotation.y = Math.atan2(dx, dz); }
    p.y += (0 - p.y) * Math.min(1, dt * 4);
    h.animate(dt, 1.35);
  }
}
