// Draws layout.svg from layout.json and checks the layout rules. Run: node tools/draw-layout.cjs
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const L = JSON.parse(fs.readFileSync(path.join(root, "layout.json"), "utf8"));
const S = 6, PAD = 40, LEGEND = 300;
const { x0, x1, z0, z1 } = L.bounds;
const W = (x1 - x0) * S + PAD * 2 + LEGEND, H = (z1 - z0) * S + PAD * 2 + 30;
const X = (x) => PAD + (x - x0) * S, Z = (z) => PAD + 30 + (z1 - z) * S;
const out = [];
const rect = (ax0, az0, ax1, az1, a) => out.push(`<rect x="${X(ax0)}" y="${Z(az1)}" width="${(ax1 - ax0) * S}" height="${(az1 - az0) * S}" ${a}/>`);
const text = (x, y, t, size = 11, a = "") => out.push(`<text x="${x}" y="${y}" font-size="${size}" ${a}>${t}</text>`);
const line = (pts, col, wd, dash = "") => out.push(`<polyline points="${pts.map(([x, z]) => X(x) + "," + Z(z)).join(" ")}" fill="none" stroke="${col}" stroke-width="${wd}" stroke-dasharray="${dash}" stroke-linejoin="round"/>`);
const circle = (x, z, r, a) => out.push(`<circle cx="${X(x)}" cy="${Z(z)}" r="${r * S}" ${a}/>`);
const mid = 'text-anchor="middle"';
const FILL = { well: "#1f2937", iron: "#4b5563", pumprow: "#f59e0b", pdrow: "#b45309", blend: "#0d9488", sandbank: "#d6b36a", sand: "#e7cf98", water: "#60a5fa", tank: "#94a3b8", chemrow: "#bfdbfe", chem: "#93c5fd", gasrow: "#ffffff", fuel: "#a855f7", datavan: "#b91c1c", control: "#2563eb", accum: "#374151", crane: "#eab308", wireline: "#16a34a", yard: "#cbd5e1", explosive: "#7f1d1d", camp: "#e5e7eb", parking: "#f3f4f6", muster: "#22c55e", flowback: "#c4b5fd" };
const DARK = new Set(["well", "iron", "blend", "fuel", "datavan", "control", "accum", "wireline", "explosive"]);
const byId = Object.fromEntries(L.items.map((i) => [i.id, i]));
const wells = L.items.filter((i) => i.kind === "well");

out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Segoe UI, Arial, sans-serif" fill="#111827">`);
out.push(`<rect width="${W}" height="${H}" fill="#ffffff"/>`);
text(PAD, 28, "It'll Frac: pad layout (frac phase, drillout gear dashed)", 17, 'font-weight="700"');
rect(x0, z0, x1, z1, 'fill="#efe6d3" stroke="#8b7355" stroke-width="2"');
rect(L.berm.x0, L.berm.z0, L.berm.x1, L.berm.z1, 'fill="#b4532a" fill-opacity="0.75"');

// truck loop
const rw = L.roadWidth * S, pts = L.road.map(([x, z]) => X(x) + "," + Z(z)).join(" ");
out.push(`<polyline points="${pts}" fill="none" stroke="#d3c19c" stroke-width="${rw}" stroke-linejoin="round"/>`);
out.push(`<polyline points="${pts}" fill="none" stroke="#7c6a45" stroke-width="1.5" stroke-dasharray="8 8"/>`);
const arrow = (x, z, deg) => out.push(`<path d="M-7 -6 L8 0 L-7 6 Z" fill="#5b4b2c" transform="translate(${X(x)} ${Z(z)}) rotate(${deg})"/>`);
arrow(40, -20, -90); arrow(40, 40, -90); arrow(40, 90, -90); arrow(4, 96, 180); arrow(-48, 30, 90); arrow(-48, -60, 90); arrow(-14, -80, 0); arrow(52, -86, -90);

// red zones
for (const r of L.redZones) rect(r.x0, r.z0, r.x1, r.z1, 'fill="#ef4444" fill-opacity="0.13" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="6 4"');
for (const w of wells) rect(w.x + L.wellZone.x0, w.z - L.wellZone.halfZ, w.x + L.wellZone.x1, w.z + L.wellZone.halfZ, 'fill="#ef4444" fill-opacity="0.10" stroke="#dc2626" stroke-width="1" stroke-dasharray="3 3"');

// pipes, hoses, belts and cables
line([[-66, 90], [-33, 90], [-27, 80]], "#2563eb", 3, "7 4");                       // frac pond into the tank
line([[-17, 70], [-14.5, 70]], "#2563eb", 5);                                        // tank to boost
line([[-11.5, 69], [-5, 69], [-5, 66]], "#2563eb", 5);
line([[-35, 64], [-30, 59], [-15, 60.5], [-7, 63]], "#0f766e", 2.5);              // chemicals to the blenders
line([[-5, 76], [1, 71.5], [8, 76]], "#b08a3e", 7); line([[1, 71.5], [-0.5, 66]], "#b08a3e", 7);   // sand belts to one junction, then the one blender
line([[-3.5, 62], [-1.2, 58]], "#0d9488", 5); line([[0.5, 62], [1.2, 58]], "#0d9488", 5);   // two discharges, one per side
line([[24, 44], [22.5, 44]], "#7c3aed", 3); line([[19.5, 44], [16, 44]], "#7c3aed", 3);   // gas to the fleet
line([[28, 60], [16, 55]], "#7c3aed", 2, "5 4");                                       // diesel backup
line([[-25, -13], [-2.8, -13]], "#6b7280", 2.5); line([[-2.8, -19], [-2.8, 19]], "#6b7280", 2.5);   // pump-down iron to the trees
line([[-1.2, 24], [3, 21]], "#4b5563", 4); line([[1.2, 24], [5.8, 21]], "#4b5563", 4);  // manifolds into the missiles
for (const w of wells) line([[w.leg === "A" ? 2 : 4.8, w.z], [1.2, w.z]], w.color, 5);
for (const a of L.items.filter((i) => i.kind === "accum")) for (const [i, id] of a.wells.entries()) { const w = byId[id]; line([[a.x - a.w / 2, a.z - a.d / 2 + (i + 0.5) * a.d / a.wells.length], [8.5, w.z + (a.z > w.z ? 1.2 : -1.2)], [1.2, w.z + (a.z > w.z ? 0.6 : -0.6)]], w.color, 2); }
line([[-9, -31.5], [-6, -18], [-1.2, -9.8]], "#15803d", 1.5, "4 3"); line([[9, -31.5], [9, -9], [1.2, -1]], "#15803d", 1.5, "4 3");

// pickups scattered about
for (const [x, z] of L.pickups) rect(x - 1.1, z - 2.4, x + 1.1, z + 2.4, 'fill="#ffffff" stroke="#6b7280" rx="4"');

const stack = (it, fill, label, tc = "") => {
  const b = it.z - it.d / 2, step = it.d / it.count;
  for (let i = 0; i < it.count; i++) { const zc = b + step * (i + 0.5); rect(it.x - it.w / 2, zc - step * 0.42, it.x + it.w / 2, zc + step * 0.42, `fill="${fill}" stroke="#4b5563"`); text(X(it.x), Z(zc) + 3.5, label(i), 10, `${mid} ${tc}`); }
};
const below = (it, extra = "") => text(X(it.x), Z(it.z - it.d / 2) + 12, it.name, 11, `${mid} ${extra}`);

for (const it of L.items) {
  const a = it.x - it.w / 2, b = it.z - it.d / 2, c = it.x + it.w / 2, d = it.z + it.d / 2;
  const dash = it.phase || it.parked ? 'stroke-dasharray="5 3" fill-opacity="0.55"' : "";
  const base = () => rect(a, b, c, d, `fill="${it.color || FILL[it.kind]}" stroke="#374151" ${dash}`);
  if (it.kind === "pumprow") { stack(it, FILL.pumprow, (i) => "P" + (it.first + i)); continue; }
  if (it.kind === "pdrow") { stack(it, FILL.pdrow, (i) => "PD" + (i + 1), 'fill="#fff"'); below(it); continue; }
  if (it.kind === "gasrow") { stack(it, FILL.gasrow, (i) => "Big Al " + (i + 1)); text(X(it.x), Z(d) - 5, "Gas trailers", 11, mid); continue; }
  if (it.kind === "chemrow") { stack(it, FILL.chemrow, (i) => "FR " + (i + 1)); text(X(it.x), Z(d) - 5, "Friction reducer", 11, mid); continue; }
  if (it.kind === "tank") { circle(it.x, it.z, it.w / 2, `fill="${FILL.tank}" stroke="#334155" stroke-width="2"`); circle(it.x, it.z, it.w / 2.7, 'fill="#475569"'); text(X(it.x), Z(it.z) + 4, it.name, 12, `${mid} fill="#fff"`); continue; }
  if (it.kind === "sandbank") { base(); for (let i = 0; i < 6; i++) circle(a + 2 + (i % 3) * 3, b + 3.5 + Math.floor(i / 3) * 5, 1.4, 'fill="#f8fafc" stroke="#8b7355"'); text(X(it.x), Z(d) - 5, it.name, 11, mid); continue; }
  if (it.kind === "muster") { out.push(`<circle cx="${X(it.x)}" cy="${Z(it.z)}" r="9" fill="${FILL.muster}" stroke="#14532d"/>`); below({ ...it, d: 4 }); continue; }
  if (it.kind === "accum") {
    base();
    it.wells.forEach((id, i) => { const h = it.d / it.wells.length; rect(a + 0.3, b + i * h + 0.3, a + 1.5, b + (i + 1) * h - 0.3, `fill="${byId[id].color}" stroke="#fff"`); });
    for (let i = 0; i < 5; i++) circle(c - 0.7, b + 0.5 + i * ((it.d - 1) / 4), 0.32, 'fill="#111827" stroke="#9ca3af"');
    below(it); continue;
  }
  if (it.kind === "datavan") {
    base();
    rect(a - 1.5, it.z - 1.5, a, it.z + 2.5, `fill="${FILL.datavan}" stroke="#374151"`);          // slide-out, toward the trees
    for (const sz of [b + 1.5, d - 2.5]) rect(a - 1.6, sz, a, sz + 1.2, 'fill="#9ca3af" stroke="#374151"');   // stairs
    for (let i = 0; i < 6; i++) rect(c - 1.4, b + 0.8 + i * 2, c - 0.4, b + 1.8 + i * 2, 'fill="#e5e7eb"');   // roof air conditioners
    text(0, 0, it.name, 11, `${mid} fill="#fff" transform="translate(${X(it.x)} ${Z(it.z)}) rotate(-90)"`); continue;
  }
  if (it.kind === "crane") {
    base(); for (const [ox, oz] of [[a + 1, b - 1.2], [a + 1, d + 1.2], [c - 1, b - 1.2], [c - 1, d + 1.2]]) { line([[ox, it.z], [ox, oz]], "#374151", 2); circle(ox, oz, 0.5, 'fill="#374151"'); }
    below(it); continue;
  }
  base();
  const px = it.w * S, py = it.d * S, tc = DARK.has(it.kind) ? 'fill="#ffffff"' : "";
  if (it.kind === "well") text(X(it.x - 2.8), Z(it.z) + 4, it.name, 12, mid + ' font-weight="700"');
  else if (it.kind === "iron" && it.d > it.w) text(0, 0, it.name, 11, `${mid} fill="#fff" transform="translate(${X(it.x) + 4} ${Z(it.z + (it.id.startsWith("zip") ? 12 : 0))}) rotate(-90)"`);
  else if (px >= it.name.length * 6 && py >= 14) text(X(it.x), Z(it.z) + 4, it.name, 11, `${mid} ${tc}`);
  else if (py >= it.name.length * 6 && px >= 14) text(0, 0, it.name, 11, `${mid} ${tc} transform="translate(${X(it.x) + 4} ${Z(it.z)}) rotate(-90)"`);
  else if (it.id === "grease" || it.id === "gateshack" || it.parked) text(X(it.x), Z(d) - 5, it.name, 11, mid);
  else below(it);
}
// crane booms go over everything
for (const c of L.items.filter((i) => i.kind === "crane")) { line([[c.x, c.z], c.boomTo], "#1f2937", 7); line([[c.x, c.z], c.boomTo], "#f8fafc", 4); }
for (const [x, z] of L.lights) out.push(`<path d="M${X(x)} ${Z(z) - 7} L${X(x) + 7} ${Z(z)} L${X(x)} ${Z(z) + 7} L${X(x) - 7} ${Z(z)} Z" fill="#fde047" stroke="#854d0e"/>`);
for (const o of L.offPad) {
  const a = 'font-style="italic" fill="#6b4f1d"';
  if (o.side === "east") text(0, 0, o.name + " &#8594;", 11, `${mid} ${a} transform="translate(${X(x1) - 6} ${Z(o.at)}) rotate(-90)"`);
  if (o.side === "west") text(0, 0, "&#8592; " + o.name, 11, `${mid} ${a} transform="translate(${X(x0) + 13} ${Z(o.at)}) rotate(-90)"`);
  if (o.side === "north") text(X(o.at), Z(z1) + 14, "&#8593; " + o.name, 11, `${mid} ${a}`);
  if (o.side === "south") text(X(o.at) - 40, Z(z0) - 6, o.name + " &#8595;", 11, `${mid} ${a}`);
}

// key
const lx = PAD + (x1 - x0) * S + 24;
let ly = PAD + 40;
const key = (col, label, a = "") => { out.push(`<rect x="${lx}" y="${ly - 11}" width="18" height="13" fill="${col}" ${a.includes("stroke=") ? "" : "stroke=\"#374151\""} ${a}/>`); text(lx + 26, ly, label, 12); ly += 20; };
text(lx, ly - 18, "Key", 13, 'font-weight="700"');
key(FILL.iron, "High-pressure iron"); key(FILL.pumprow, "Frac pumps"); key(FILL.pdrow, "Pump-down pumps"); key(FILL.blend, "Blender, spare and boost pump");
key(FILL.sandbank, "Sand silos and belts"); key(FILL.tank, "Water"); key(FILL.chemrow, "Chemicals"); key(FILL.gasrow, "Gas trailers"); key(FILL.fuel, "Gas skid and diesel");
key(FILL.datavan, "Data van"); key(FILL.accum, "Accumulators (colored by well)"); key(FILL.crane, "Cranes"); key(FILL.wireline, "Wireline"); key(FILL.yard, "Yards"); key(FILL.explosive, "Explosives"); key(FILL.camp, "Camp and shops"); key(FILL.flowback, "Drillout and flowback", 'stroke-dasharray="4 2"');
key("#fecaca", "Red zone", 'stroke="#dc2626" stroke-dasharray="4 2"'); key("#d3c19c", "One-way truck loop"); key("#b4532a", "Dirt berm"); key("#fde047", "Light plant"); key("#22c55e", "Muster point");
ly += 8;
text(lx, ly, "Well colors", 12, 'font-weight="700"'); ly += 20;
wells.forEach((w, i) => { out.push(`<rect x="${lx + i * 44}" y="${ly - 11}" width="13" height="13" fill="${w.color}" stroke="#374151"/>`); text(lx + i * 44 + 16, ly, w.name, 11); });
ly += 28;
text(lx, ly, "North is up", 12, 'font-weight="700"'); ly += 18;
text(lx, ly, "Wind: usually from the south", 12); ly += 18;
out.push(`<path d="M${lx + 20} ${ly + 44} L${lx + 20} ${ly + 6} M${lx + 11} ${ly + 17} L${lx + 20} ${ly + 4} L${lx + 29} ${ly + 17}" fill="none" stroke="#0369a1" stroke-width="3"/>`); ly += 76;
out.push(`<line x1="${lx}" y1="${ly}" x2="${lx + 20 * S}" y2="${ly}" stroke="#111827" stroke-width="3"/>`); text(lx, ly + 16, "20 m (about 2 s at a run)", 12);
out.push("</svg>");
fs.writeFileSync(path.join(root, "layout.svg"), out.join("\n"));

// ---------------- checks ----------------
const box = (i) => ({ x0: i.x - i.w / 2, x1: i.x + i.w / 2, z0: i.z - i.d / 2, z1: i.z + i.d / 2 });
const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
const dist = (a, b) => Math.hypot(byId[a].x - byId[b].x, byId[a].z - byId[b].z);
const bad = [];
L.items.forEach((a, i) => L.items.slice(i + 1).forEach((b) => { if (hit(box(a), box(b))) bad.push(`overlap: ${a.id} and ${b.id}`); }));
for (const it of L.items) {
  const b = box(it);
  if (b.x0 < x0 || b.x1 > x1 || b.z0 < z0 || b.z1 > z1) bad.push(`off pad: ${it.id}`);
  for (let k = 1; k < L.road.length; k++) {
    const [ax, az] = L.road[k - 1], [bx, bz] = L.road[k], h = L.roadWidth / 2;
    if (hit(b, { x0: Math.min(ax, bx) - h, x1: Math.max(ax, bx) + h, z0: Math.min(az, bz) - h, z1: Math.max(az, bz) + h })) { bad.push(`on the road: ${it.id}`); break; }
  }
  if (!["well", "iron", "pumprow", "pdrow"].includes(it.kind)) {
    if (L.redZones.some((r) => hit(b, r))) bad.push(`inside red zone: ${it.id}`);
    if (wells.some((w) => hit(b, { x0: w.x + L.wellZone.x0, x1: w.x + L.wellZone.x1, z0: w.z - L.wellZone.halfZ, z1: w.z + L.wellZone.halfZ }))) bad.push(`inside a well zone: ${it.id}`);
  }
}
for (const w of wells) { if (dist("guns", w.id) < 45) bad.push(`gun trailer within 45 m of ${w.id}`); if (dist("yours", w.id) < 45) bad.push(`camp within 45 m of ${w.id}`); }
for (const c of ["bunk", "yours", "safety"]) if (dist("guns", c) < 30) bad.push(`gun trailer within 30 m of ${c}`);
console.log("straight-line distances (walk 6 m/s, run 10.5 m/s):");
for (const [a, b] of [["yours", "datavan"], ["datavan", "acc345"], ["datavan", "wireline2"], ["datavan", "wireline1"], ["datavan", "blender"], ["datavan", "sandB"], ["datavan", "pumpdown"], ["datavan", "guns"], ["guns", "1H"], ["yours", "3H"]]) {
  const d = dist(a, b); console.log(`  ${a} to ${b}: ${d.toFixed(0)} m, walk ${(d / 6).toFixed(0)} s, run ${(d / 10.5).toFixed(0)} s`);
}
console.log(bad.length ? "PROBLEMS:\n  " + bad.join("\n  ") : "layout checks pass");
