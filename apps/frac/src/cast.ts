/** The Completions cast: each person gets a painted portrait (the painter is shared with the Drilling game), keyed by lowercase name. */
import { addPortraits, portraitUrl, type Spec } from "@rcmh2/ui/portraits";

const CAST: Record<string, Spec> = {
  floyd:        { skin: "#e0b48f", hair: "#3b2616", style: "short", hat: "hard", hatCol: "#f4f4f4", glasses: "round", shirt: "#2f5f95", outfit: "coverall", bg: ["#6fa3d8", "#e8c98a"], smile: 0.5 },
  buck:         { skin: "#d8a07a", hair: "#5a3a22", style: "short", beard: "#5a3a22", beardStyle: "stubble", hat: "hard", hatCol: "#c4231c", shirt: "#b3231c", outfit: "vest", bg: ["#7a2a20", "#e8a07a"], age: 1, smile: 0.1, w: 1.1 },
  preston:      { skin: "#e6bd9a", hair: "#3b2a1c", style: "side", glasses: "rect", hat: "hard", hatCol: "#f2f2f4", shirt: "#2b4a66", outfit: "polo", lanyard: true, bg: ["#2a5a6a", "#9ac8cf"], smile: 0.3 },
  dusty:        { skin: "#c9946c", hair: "#6a4a22", style: "short", beard: "#6a4a22", beardStyle: "mustache", hat: "cap", hatCol: "#a88a42", shirt: "#a88a42", outfit: "plaid", bg: ["#b8943f", "#f0dca0"], age: 1, smile: 0.4 },
  gears:        { skin: "#b9805a", hair: "#1a1410", style: "buzz", glasses: "safety", hat: "cap", hatCol: "#3a3a3a", shirt: "#3a3a3a", outfit: "coverall", bg: ["#2a2f3a", "#8a96a8"], smile: 0 },
  boomer:       { skin: "#8a5a3a", hair: "#15110e", style: "buzz", glasses: "shades", hat: "hard", hatCol: "#3a5a9a", shirt: "#333f55", outfit: "coverall", bg: ["#10151f", "#4a5a7a"], smile: 0.3, w: 1.1 },
  hook:         { skin: "#e8bd98", hair: "#6a4a22", style: "short", hat: "hard", hatCol: "#f26a1a", shirt: "#c4561a", outfit: "coverall", bg: ["#44556b", "#a7b6c8"], smile: 0.8, w: 0.95 },
  red:          { skin: "#e6b995", hair: "#a8541f", style: "short", beard: "#a8541f", beardStyle: "full", hat: "hard", hatCol: "#c62828", shirt: "#c4561a", outfit: "coverall", bg: ["#3a2a20", "#a8744a"], smile: 0.2, w: 1.1 },
  doc:          { skin: "#e0b898", hair: "#c9c9c9", style: "bald", beard: "#c9c9c9", beardStyle: "goatee", glasses: "round", shirt: "#f4f4f4", outfit: "labcoat", bg: ["#1d6fb5", "#9ac8e8"], age: 1, smile: 0.2 },
  fumes:        { skin: "#d3a07c", hair: "#2a1d12", style: "short", beard: "#2a1d12", beardStyle: "chops", hat: "bandana", hatCol: "#8a1f1a", shirt: "#8a1f1a", outfit: "coverall", bg: ["#3a1a14", "#b86a4a"], smile: 0 },
  bernice:      { skin: "#e2ae88", hair: "#b5b5b5", style: "bun", glasses: "round", hat: "hard", hatCol: "#f4f4f4", shirt: "#7a3b8a", outfit: "vest", female: true, earrings: true, bg: ["#4a2a5a", "#d8b8e8"], age: 1, smile: 0 },
  mrspettibone: { skin: "#edc7a8", hair: "#e8e8ec", style: "wavy", shirt: "#6a4a8a", outfit: "cardigan", pearls: true, earrings: true, female: true, glasses: "round", bg: ["#6a4a8a", "#e8d8f4"], smile: 0.4, age: 1 },
  houstonoffice:{ skin: "#e6bd9a", hair: "#3b2a1c", style: "side", shirt: "#f2f4f6", outfit: "suit", tie: "#1d2b4d", headset: true, bg: ["#16233b", "#4a6ca3"], smile: 0.1 },
  sterling:     { skin: "#eac09a", hair: "#2a1d12", style: "slick", shirt: "#f7f9fb", outfit: "suit", tie: "#1d7a3a", bg: ["#10301a", "#4aa36c"], smile: 1, w: 1.05 },
  mom:          { skin: "#edc7a8", hair: "#a86a3a", style: "wavy", shirt: "#c26a8a", outfit: "cardigan", pearls: true, earrings: true, female: true, bg: ["#f2c8b8", "#fbe8d8"], smile: 1, age: 1 },
  radio:        { skin: "#d9a982", hair: "#2a2a2e", style: "buzz", shirt: "#4a525b", outfit: "polo", headset: true, bg: ["#10151f", "#4a525b"], smile: 0.1 },
  cashier:      { skin: "#c58a62", hair: "#15110e", style: "bun", hat: "hairnet", hatCol: "#e8e8ea", shirt: "#8a5a3a", outfit: "apron", female: true, earrings: true, bg: ["#c4331c", "#f2b33a"], smile: 0.6 },
  sandy:        { skin: "#e0b08a", hair: "#a88a42", style: "wavy", shirt: "#a88a42", outfit: "polo", lanyard: true, female: true, bg: ["#b8943f", "#f0dca0"], smile: 0.5 },
  smoothie:     { skin: "#d39a74", hair: "#2a1a10", style: "curly", shirt: "#0f766e", outfit: "apron", bg: ["#0f766e", "#9ae8d8"], smile: 1, w: 0.95 },
  // the sand truck drivers
  tater:        { skin: "#d8a07a", hair: "#a8541f", style: "buzz", beard: "#a8541f", beardStyle: "stubble", hat: "cap", hatCol: "#b3231c", shirt: "#6b7f4a", outfit: "plaid", bg: ["#7a5a2a", "#e8c98a"], smile: 0.6, w: 1.1 },
  bigron:       { skin: "#c9946c", hair: "#2a1d12", style: "bald", beard: "#2a1d12", beardStyle: "full", shirt: "#2457b8", outfit: "plaid", bg: ["#22304a", "#7a9ac8"], smile: 0.2, w: 1.1 },
  cletus:       { skin: "#e6b995", hair: "#6a4a22", style: "wavy", beard: "#6a4a22", beardStyle: "mustache", hat: "cap", hatCol: "#1f8a4c", shirt: "#c4561a", outfit: "vest", bg: ["#1f4a2c", "#a8d8a0"], smile: 0.8 },
  lurleen:      { skin: "#e2ae88", hair: "#c4561a", style: "curly", shirt: "#b3457a", outfit: "plaid", female: true, earrings: true, bg: ["#8a2a5a", "#f0b8d0"], smile: 0.7 },
  moose:        { skin: "#8a5a3a", hair: "#15110e", style: "buzz", beard: "#15110e", beardStyle: "goatee", hat: "bandana", hatCol: "#2457b8", shirt: "#3a3a3a", outfit: "vest", bg: ["#2a2a3a", "#9a9ac0"], smile: 0.1, w: 1.1 },
  junior:       { skin: "#edc7a8", hair: "#d8a84a", style: "side", hat: "cap", hatCol: "#e8a21c", shirt: "#e8a21c", outfit: "polo", bg: ["#c48a1c", "#fbe8a8"], smile: 1, w: 0.95 },
  skeeter:      { skin: "#d3a07c", hair: "#5a3a22", style: "short", glasses: "shades", hat: "cap", hatCol: "#6a3fa0", shirt: "#4a525b", outfit: "plaid", bg: ["#3a2a5a", "#c8b8e8"], smile: 0.4, w: 0.95 },
  dottie:       { skin: "#e0b898", hair: "#b5b5b5", style: "bun", glasses: "round", shirt: "#1f8a4c", outfit: "cardigan", female: true, earrings: true, bg: ["#2a6a4a", "#c8e8d0"], smile: 0.5, age: 1 },
  hoss:         { skin: "#b9805a", hair: "#1a1410", style: "slick", beard: "#1a1410", beardStyle: "chops", shirt: "#8a1f1a", outfit: "plaid", bg: ["#5a1a14", "#d8887a"], smile: 0.3, w: 1.1 },
  pickles:      { skin: "#e8bd98", hair: "#2a1a10", style: "curly", glasses: "rect", hat: "cap", hatCol: "#4a8a2a", shirt: "#f2f4f6", outfit: "polo", bg: ["#3a6a1a", "#d0e8a0"], smile: 0.9 },
  tbone:        { skin: "#c58a62", hair: "#15110e", style: "short", glasses: "shades", beard: "#15110e", beardStyle: "stubble", shirt: "#15181d", outfit: "vest", bg: ["#10151f", "#6a7488"], smile: 0.2 },
  earl:         { skin: "#d9a982", hair: "#c9c9c9", style: "bald", beard: "#c9c9c9", beardStyle: "mustache", glasses: "rect", hat: "cap", hatCol: "#2b4a66", shirt: "#a88a42", outfit: "plaid", bg: ["#5a4a2a", "#d8c89a"], smile: 0.1, age: 1 },
};
addPortraits(CAST);

/** a name as the game writes it ("Mrs. Pettibone") to the cast key ("mrspettibone") */
export const castKey = (who: string) => who.toLowerCase().replace(/[^a-z]/g, "");
export const portraitOf = (who: string) => portraitUrl(castKey(who));
