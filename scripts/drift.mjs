// What changed in the two original repos since this folder copied them. Run: npm run drift
import { execFileSync } from "node:child_process";
const run = (...a) => { try { return execFileSync("git", a, { encoding: "utf8" }).trim(); } catch (e) { return "(could not read: " + String(e.message).split("\n")[0] + ")"; } };
const repos = [
  { name: "Drilling (roll-coal-3d)", dir: "../roll-coal-3d", since: "1981c31", path: "." },
  { name: "Completions (floyd-the-frac-hand/time-travel)", dir: "../floyd-the-frac-hand", since: "2dad36b", path: "time-travel" },
];
for (const r of repos) {
  console.log(`\n== ${r.name}, since ${r.since}`);
  const log = run("-C", r.dir, "log", "--oneline", `${r.since}..HEAD`, "--", r.path);
  console.log(log || "no new commits");
  const dirty = run("-C", r.dir, "status", "--short", "--", r.path);
  if (dirty) console.log("\nuncommitted in the original:\n" + dirty);
}
