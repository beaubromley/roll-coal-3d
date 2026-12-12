/** The Drilling cast. The painter is shared with the Completions game. */
import { addPortraits, portraitUrl, type Spec } from "@rcmh2/ui/portraits";

const CAST_SPECS: Record<string, Spec> = {
  me:        { skin: "#e0b48f", hair: "#3a2a1a", style: "short", hat: "hard", hatCol: "#f4f4f4", glasses: "safety", shirt: "#2f5f8f", outfit: "coverall", bg: ["#6fa3d8", "#e8c98a"], smile: 0.3 },
  aj:        { skin: "#e6b995", hair: "#6a4a2a", style: "short", shirt: "#e07010", outfit: "coverall", patch: "#c4231c", bg: ["#1b2a4a", "#55698f"], smile: 0.5 },
  dale:      { skin: "#d9a07a", hair: "#a8541f", style: "short", beard: "#a8541f", beardStyle: "full", hat: "hard", hatCol: "#ffd21a", shirt: "#8a2a1a", outfit: "coverall", bg: ["#3a2a20", "#a8744a"], w: 1.15, smile: 0.2 },
  earl:      { skin: "#d8a888", hair: "#bdbdbd", style: "crop", beard: "#bdbdbd", beardStyle: "mustache", hat: "hard", hatCol: "#ffffff", shirt: "#2a4a7a", outfit: "vest", bg: ["#7a8a99", "#d8c9a8"], age: 1, smile: 0 },
  marcus:    { skin: "#8a5a3a", hair: "#15110e", style: "buzz", glasses: "rect", hat: "hard", hatCol: "#e8e8ea", shirt: "#e8ecef", outfit: "polo", lanyard: true, bg: ["#2a5a6a", "#9ac8cf"], smile: 0.4 },
  tex:       { skin: "#c58f64", hair: "#3a2a1a", style: "short", beard: "#4a3422", beardStyle: "mustache", hat: "cowboy", hatCol: "#8a5a32", shirt: "#b8421f", outfit: "plaid", bg: ["#b8742f", "#f0c27a"], age: 1, smile: 0.1 },
  jimbo:     { skin: "#e8bd98", hair: "#6a4a22", style: "short", beard: "#6a4a22", beardStyle: "stubble", hat: "hard", hatCol: "#f26a1a", shirt: "#3a3f46", outfit: "coverall", bg: ["#44556b", "#a7b6c8"], smile: 0.7, w: 0.95 },
  brent:     { skin: "#e6bd9a", hair: "#3b2a1c", style: "side", shirt: "#f2f4f6", outfit: "suit", tie: "#2a4a8a", headset: true, bg: ["#8a9bb0", "#d6dde6"], smile: 0.2 },
  chad:      { skin: "#eac09a", hair: "#2a1d12", style: "slick", shirt: "#f7f9fb", outfit: "suit", tie: "#c4231c", bg: ["#16233b", "#4a6ca3"], smile: 1, w: 1.05 },
  tyler:     { skin: "#f0c8a5", hair: "#8a4a1f", style: "curly", glasses: "round", shirt: "#7ac0e0", outfit: "polo", lanyard: true, bg: ["#8fc8a8", "#e8e3b0"], smile: 0.6, w: 0.92 },
  nasa:      { skin: "#d9a982", hair: "#2a2a2e", style: "buzz", shirt: "#f2f4f6", outfit: "polo", headset: true, patch: "#2a5bd7", bg: ["#0b1530", "#355a9a"], smile: 0.1 },
  geo:       { skin: "#e0b898", hair: "#c9c9c9", style: "bald", beard: "#c9c9c9", beardStyle: "goatee", glasses: "round", shirt: "#f4f4f4", outfit: "labcoat", bg: ["#5a6a4a", "#c8d4a8"], age: 1, smile: 0.1 },
  roy:       { skin: "#d3a07c", hair: "#5a4a3a", style: "short", beard: "#5a4a3a", beardStyle: "mustache", hat: "cap", hatCol: "#3a4a3a", shirt: "#8a7a4a", outfit: "uniform", bg: ["#5a4a30", "#c9a864"], age: 1, smile: 0, w: 1.05 },
  president: { skin: "#e3b995", hair: "#b5b5b5", style: "side", shirt: "#f4f6f8", outfit: "suit", tie: "#6a1a2a", bg: ["#1a2a5a", "#6a7fb8"], age: 1, smile: 0.1, patch: "#d4a017" },
  harry:     { skin: "#dfa886", hair: "#8a7a66", style: "buzz", beard: "#7a6a5a", beardStyle: "stubble", shirt: "#e07010", outfit: "coverall", patch: "#2a5bd7", bg: ["#3a2418", "#b86a2a"], age: 1, smile: -0.1, brow: 1 },
  chick:     { skin: "#d9a584", hair: "#1a1410", style: "slick", beard: "#2a2018", beardStyle: "chops", glasses: "aviator", shirt: "#7a2a1a", outfit: "coverall", bg: ["#2a2f3a", "#8a96a8"], smile: 0.4 },
  bear:      { skin: "#d8a57e", hair: "#2a1d12", style: "short", beard: "#2a1d12", beardStyle: "full", hat: "bandana", hatCol: "#c4231c", shirt: "#e07010", outfit: "coverall", bg: ["#3a2a1a", "#a8743a"], w: 1.25, smile: 0.2 },
  rockhound: { skin: "#e0b08a", hair: "#2a1a10", style: "wavy", shirt: "#e07010", outfit: "coverall", bg: ["#5a2a4a", "#d89ab8"], smile: 0.9 },
  max:       { skin: "#efc9a6", hair: "#d8b86a", style: "short", beard: "#c9a85a", beardStyle: "goatee", shirt: "#e07010", outfit: "coverall", bg: ["#2a4a6a", "#8ac0e0"], smile: 0.6, w: 0.95 },
  ben:       { skin: "#e6bc98", hair: "#2a1e16", style: "side", shirt: "#1a2a4a", outfit: "polo", patch: "#2a5bd7", bg: ["#0b1530", "#4a78c8"], smile: 0.1, w: 1.08 },
  lev:       { skin: "#dcb090", hair: "#6a6a6a", style: "crop", beard: "#7a7a7a", beardStyle: "stubble", hat: "fur", hatCol: "#6a5a4a", shirt: "#2a4a8a", outfit: "coverall", patch: "#d4a017", bg: ["#0b1030", "#2a3a7a"], age: 1, smile: -0.2 },
  hank:      { skin: "#d8a888", hair: "#d8d8d8", style: "crop", beard: "#e4e4e4", beardStyle: "full", hat: "straw", hatCol: "#d9b86a", shirt: "#3a6aa0", outfit: "plaid", bg: ["#8a6a3a", "#e8d098"], age: 1, smile: -0.2, w: 1.05 },
  super:     { skin: "#d4a07c", hair: "#4a3a2a", style: "short", beard: "#4a3a2a", beardStyle: "mustache", hat: "hard", hatCol: "#ffffff", shirt: "#4a6a3a", outfit: "plaid", bg: ["#4a5a6a", "#b8c8d8"], age: 1, smile: 0.1 },
  rusty:     { skin: "#d39a74", hair: "#7a4a2a", style: "short", beard: "#7a4a2a", beardStyle: "chops", hat: "cap", hatCol: "#c4331c", shirt: "#3a4a62", outfit: "uniform", bg: ["#3a2f20", "#c9923a"], age: 1, smile: 0.5, w: 1.12 },
  wanda:     { skin: "#e2ae88", hair: "#8a3a1a", style: "bun", hat: "cap", hatCol: "#1d6fb5", shirt: "#2f9ab8", outfit: "plaid", female: true, earrings: true, bg: ["#1d5a7a", "#9ad8e8"], age: 1, smile: 0.8 },
  boone:     { skin: "#c9946c", hair: "#2a1d12", style: "short", beard: "#2a1d12", beardStyle: "goatee", hat: "hard", hatCol: "#e8b923", glasses: "safety", shirt: "#c4561a", outfit: "coverall", bg: ["#4a7ab0", "#c8dcee"], smile: 0.4 },
  mom:       { skin: "#edc7a8", hair: "#a86a3a", style: "wavy", shirt: "#c26a8a", outfit: "cardigan", pearls: true, earrings: true, female: true, bg: ["#f2c8b8", "#fbe8d8"], smile: 1, age: 1 },
  taco:      { skin: "#c58a62", hair: "#15110e", style: "bun", hat: "hairnet", hatCol: "#e8e8ea", shirt: "#c4331c", outfit: "apron", female: true, earrings: true, bg: ["#c4331c", "#f2b33a"], smile: 1 },
  rival:     { skin: "#b9c4d0", shirt: "#e6eef6", outfit: "suit", tie: "#2ee6ff", robot: true, bg: ["#05101c", "#12486a"], smile: 0 },
};

addPortraits(CAST_SPECS);
export { portraitUrl };
