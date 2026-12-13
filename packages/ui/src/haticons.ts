/** Little drawings of each hat for the Hard Hats tab, in the same colors as the hats you actually wear. */
import type { HatKind } from "@rcmh2/engine/npcs";

const S = 'stroke="#0b0e12" stroke-width="1.6" stroke-linejoin="round"';
const p = (d: string, fill: string, extra = S) => `<path d="${d}" fill="${fill}" ${extra}/>`;
const e = (cx: number, cy: number, rx: number, ry: number, fill: string, extra = S) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const r = (x: number, y: number, w: number, h: number, fill: string, extra = S) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill}" ${extra}/>`;
const line = (d: string, col: string, w: number) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

const ART: Record<HatKind, string> = {
  hardhat: p("M14 42C14 24 21 15 32 15s18 9 18 27z", "#f4f4f4") + r(28, 12, 8, 14, "#f4f4f4") + e(32, 43, 27, 6, "#dfe3e6") + r(24, 33, 9, 5, "#2fb37a", ""),
  cone: r(8, 49, 48, 8, "#e85f0c") + p("M18 50L28 8h8l10 42z", "#ff6a10") + p("M24.5 23h15l2.2 9H22.3z", "#f4f6f8", "") + p("M20.5 39h23l1.4 6H19.1z", "#f4f6f8", ""),
  beanie: p("M15 42C15 22 23 14 32 14s17 8 17 28z", "#ff6a10") + r(13, 40, 38, 14, "#ee5c08") + line("M19 42v10M26 42v10M33 42v10M40 42v10M46 42v10", "#c94a04", 2) + e(32, 11, 7, 7, "#ff8a30"),
  cowboy: p("M3 33c6 12 15 15 29 15s23-3 29-15c-8 4-12 5-16 5H19c-4 0-8-1-16-5z", "#8a5a32") + p("M18 40c0-18 4-26 9-26 3 0 3 3 5 3s2-3 5-3c5 0 9 8 9 26z", "#8a5a32") + r(18, 33, 28, 6, "#2b1a10", "") + r(29, 33, 6, 6, "#e0bc48", ""),
  cap: p("M12 42C12 24 21 17 32 17s20 7 20 25z", "#c4231c") + p("M30 40c18-2 28 2 30 8-8 2-22 0-30-3z", "#a31a14") + r(24, 27, 14, 9, "#f2f2ee", "") + e(32, 16, 3, 2.5, "#a31a14"),
  helmet: e(32, 29, 22, 22, "#bfe8ff") + line("M18 22c2-6 7-10 13-11", "#ffffff", 3) + r(15, 46, 34, 9, "#cfd8e0"),
  tophat: r(18, 10, 28, 38, "#4a505e", 'stroke="#d5dde8" stroke-width="2"') + r(18, 36, 28, 7, "#e0352c", "") + e(32, 49, 25, 5, "#4a505e", 'stroke="#d5dde8" stroke-width="2"'),
  robot: line("M32 16V7", "#cfd8e0", 2.5) + e(32, 7, 3.5, 3.5, "#ff3ad6") + r(12, 16, 40, 40, "#9aa4b0") + r(17, 26, 30, 11, "#10151c") + e(25, 31.5, 3, 3, "#2ee6ff", "") + e(39, 31.5, 3, 3, "#2ee6ff", "") + r(22, 45, 20, 4, "#2a3446", ""),
  sombrero: e(32, 45, 30, 10, "#e8c860") + line("M5 46c8 9 46 9 54 0", "#2f9e5a", 3) + p("M22 45c0-22 5-31 10-31s10 9 10 31z", "#e8c860") + r(22, 36, 20, 6, "#c4231c", ""),
  fur: p("M14 46C12 24 22 17 27 15l5-10 5 10c5 2 15 9 13 31l4 8-7 3-3-9H20l-3 9-7-3z", "#5a3a22") + e(32, 36, 13, 12, "#b98a62") + r(21, 26, 22, 5, "#3c2615", "") + e(27, 34, 3, 3, "#f4f1e6", "") + e(37, 34, 3, 3, "#f4f1e6", "") + e(27, 34, 1.4, 1.4, "#14100c", "") + e(37, 34, 1.4, 1.4, "#14100c", "") + e(32, 39, 3.4, 2.4, "#6a4630", "") + r(25, 42, 14, 4, "#2a1710", ""),
  bucket: p("M19 36c0-15 4-20 13-20s13 5 13 20z", "#6f7f4a") + p("M19 35h26l11 14c-8 5-40 5-48 0z", "#6f7f4a") + r(19, 30, 26, 6, "#4c5a32", "") + e(40, 30, 3, 3, "#d9342a", "") + e(40, 35, 3, 3, "#f4f4f0", ""),
  party: p("M18 52L32 10l14 42z", "#e8308a") + p("M28 22h8l3 9H25z", "#ffd24a", "") + p("M22.5 39h19l3 8h-25z", "#2ec4e6", "") + e(32, 9, 5, 5, "#ff6ab8") + line("M18 52c7 4 21 4 28 0", "#ffd24a", 4),
  tinfoil: p("M6 42c6-8 16-6 16-6l3-16c4-6 10-7 14-7s10 1 14 7l3 16s10-2 16 6c-10 6-22 8-33 8S16 48 6 42z", "#6b7a43") + line("M22 36c8 4 22 4 30 0", "#3f4a28", 5) + p("M28 20l8 2-3 7-7-3zM42 24l8 1-2 6-8-1zM14 42l9-1 1 5-8 0zM44 43l10 0-4 5-8-2z", "#3a4424"),
  crown: p("M12 50l-3-32 12 13 11-19 11 19 12-13-3 32z", "#f2c230") + e(32, 41, 4, 4, "#c4231c"),
  antlers: line("M26 50C22 38 10 36 10 14M14 30L5 24M20 39l-1-14M38 50C42 38 54 36 54 14M50 30l9-6M44 39l1-14", "#e8dcc0", 4.5) + r(20, 48, 24, 7, "#6a4a30"),
};

/** a small drawing of a hat; a hard hat can be given its own colors (the gold one, the red one, the chrome one) */
export const hatIcon = (id: HatKind, tint?: { shell: string; ridge: string }) => `<svg viewBox="0 0 64 64" width="34" height="34" aria-hidden="true">${tint && id === "hardhat" ? ART[id].split("#f4f4f4").join(tint.shell).split("#dfe3e6").join(tint.ridge) : ART[id]}</svg>`;
/** the championship belt: a dark strap with a gold plate */
export const beltIcon = `<svg viewBox="0 0 64 64" width="34" height="34" aria-hidden="true"><rect x="4" y="24" width="56" height="16" rx="3" fill="#1c1410" stroke="#0b0e12" stroke-width="1.6"/><ellipse cx="32" cy="32" rx="15" ry="13" fill="#f4c04a" stroke="#0b0e12" stroke-width="1.6"/><ellipse cx="32" cy="32" rx="10" ry="8.5" fill="#c8951e"/><circle cx="32" cy="32" r="3.6" fill="#d62839"/></svg>`;
/** the flamingo pool float: a pink ring with a neck and a head */
export const floatIcon = `<svg viewBox="0 0 64 64" width="34" height="34" aria-hidden="true"><ellipse cx="32" cy="42" rx="24" ry="10" fill="none" stroke="#ff6fae" stroke-width="9"/><rect x="40" y="14" width="6" height="22" rx="3" fill="#ff6fae" transform="rotate(14 43 25)"/><circle cx="47" cy="14" r="6" fill="#ff6fae"/><rect x="50" y="13" width="9" height="3" fill="#222"/></svg>`
/** the things that are not hats */
export const slotIcon = (slot: string, color: string) => `<svg viewBox="0 0 64 64" width="34" height="34" aria-hidden="true" fill="${color}" stroke="#0b0e12" stroke-width="2">${({
  bag: '<path d="M40 6 22 46" fill="none" stroke-width="6"/><path d="M24 44c-10 2-16 8-12 13 5 4 14 0 17-8z"/>',
  face: '<circle cx="19" cy="32" r="12"/><circle cx="45" cy="32" r="12"/><path d="M29 28h6" fill="none"/>',
  neck: '<path d="M14 14c4 30 32 30 36 0h-9c-4 16-14 16-18 0z"/><circle cx="32" cy="45" r="8"/>',
  back: '<rect x="18" y="12" width="28" height="40" rx="9"/><path d="M24 12v-5M40 12v-5" fill="none"/>',
  waist: '<rect x="5" y="26" width="54" height="12" rx="4"/><rect x="24" y="22" width="16" height="20" rx="4"/>',
  hands: '<path d="M20 56V30l-6-10 6-4 6 9V10h7v16-18h7v18-14h7v34c0 6-4 10-10 10z"/>',
  feet: '<path d="M20 8h18v30l18 8v10H20z"/>',
  suit: '<path d="M22 8h20l12 10-6 9-5-3v34H35l-3-16-3 16H21V24l-5 3-6-9z"/>',
} as Record<string, string>)[slot] ?? ""}</svg>`;
/** the locked slot */
export const hatLocked = `<svg viewBox="0 0 64 64" width="34" height="34" aria-hidden="true"><rect x="16" y="29" width="32" height="25" rx="4" fill="#6a7688"/><path d="M23 29v-7a9 9 0 0 1 18 0v7" fill="none" stroke="#6a7688" stroke-width="5"/><circle cx="32" cy="41" r="4" fill="#141a24"/></svg>`;
