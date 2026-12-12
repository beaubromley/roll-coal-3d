// Every side game runs start to finish on its own: it ends, and drawing never throws.
import assert from "node:assert/strict";
import { SIDE_GAMES, BINS, W, H } from "../src/roles/side/games.ts";

const ctx = new Proxy({}, { get: (_, k) => (k === "createLinearGradient" ? () => ({ addColorStop() {} }) : () => {}), set: () => true }) as unknown as CanvasRenderingContext2D;
for (const [id, def] of Object.entries(SIDE_GAMES)) {
  const g = def.make(() => {});
  for (let i = 0; i < 12000 && !g.over; i++) {
    g.update(1 / 60);
    if (i % 45 === 0) { g.key?.("Space"); g.down?.(Math.random() * W, Math.random() * H); g.move?.(Math.random() * W, Math.random() * H); g.key?.("Digit" + (1 + (i % 6))); g.up?.(); }
    if (i % 30 === 0) g.draw(ctx);
  }
  g.draw(ctx);
  assert.ok(g.over, id + " never ended");
  assert.ok(Number.isFinite(g.score) && g.score >= 0, id + " score " + g.score);
}
assert.equal(BINS.length, 4);
console.log("side games: ok");
