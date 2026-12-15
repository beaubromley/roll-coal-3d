/** The screen furniture, laid out like the drilling game's: job top-left, clock and bars top-right, radio bottom-left,
 *  a big E prompt, big toasts, a district banner, the item bar and the cell phone. */
import { Hud } from "@rcmh2/ui/hud";
import { portraitOf } from "./cast.ts";
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export const FACES: Record<string, string> = {
  Buck: "#b3231c", Preston: "#2b4a66", Red: "#c4561a", Gears: "#3a3a3a", Dusty: "#a88a42", Doc: "#1d6fb5", Fumes: "#8a1f1a", Boomer: "#333f55", Hook: "#c4561a",
  Bernice: "#7a3b8a", "Mrs. Pettibone": "#6a4a8a", "Houston office": "#1d2b4d", Sterling: "#1d7a3a", Mom: "#b3457a", Radio: "#4a525b", Cashier: "#8a5a3a", Sandy: "#a88a42", Smoothie: "#0f766e",
};
export const face = (who: string) => `<img class="face" src="${portraitOf(who)}" alt=""/>`;

const hud = new Hud({ radio: "hudradio" });
export const toast = (title: string, sub = "") => hud.toast(title, sub);
export const district = (name: string) => hud.district(name);
export const radio = (who: string, text: string, alarm = false, _secs = 7) => hud.radio({ name: who, text, alarm, img: portraitOf(who) });

export interface Status { stage: string; clock: string; day: number; cost: string; morale: number; incidents: number }
let last = "";
export function status(s: Status) {
  const key = JSON.stringify(s);
  if (key === last) return;
  last = key;
  $("clock-h").textContent = s.clock; $("ws-stage").textContent = s.stage; $("ws-day").textContent = String(s.day); $("ws-cost").textContent = s.cost;
  $("moraleFill").style.width = s.morale + "%"; $("moraleVal").textContent = Math.round(s.morale) + "%";
  $("incFill").style.width = Math.min(100, s.incidents * 20) + "%"; $("incVal").textContent = String(s.incidents);
}

// ---------------- items: your hands and the cell phone ----------------
export interface PhoneChoice { label: string; who?: string; cls?: string; run?: () => string | void; menu?: () => void }
export interface PhoneHooks {
  ok(): boolean;
  open(): void;
  closed(): void;
  clock(): string;
  contacts(): { who: string; role: string; hello: string; choices: PhoneChoice[] }[];
  live(): { title: string; rows: [string, string][] };
}

export function items(hooks: PhoneHooks & { wedge(): boolean; driver(): boolean; swing(): void; holding(what: string): void }) {
  let held: "none" | "phone" | "wedge" | "driver" = "none", live = 0;
  const have = () => ["none", "phone", ...(hooks.wedge() ? ["wedge"] : []), ...(hooks.driver() ? ["driver"] : [])] as (typeof held)[];
  const bar = $("itembar"), phone = $("phone"), screen = $("ph-screen");
  const names = { none: "HANDS", phone: "PHONE", wedge: "WEDGE", driver: "DRIVER" };
  const paint = () => {
    const touch = document.body.classList.contains("touch");
    const hint = (s: string) => (s !== held ? "" : s === "phone" ? (touch ? " · tap to call" : " · click to call") : s === "wedge" || s === "driver" ? (touch ? " · tap to swing" : " · click to swing") : "");
    bar.innerHTML = have().map((s) => `<button type="button" data-s="${s}" class="${held === s ? "on" : ""}">${held === s ? "▶ " : ""}${names[s]}${hint(s)}</button>`).join("") + (touch ? "" : `<small><kbd>Q</kbd> or wheel to switch</small>`);
    bar.querySelectorAll<HTMLButtonElement>("[data-s]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const s = b.dataset.s as typeof held; if (s === "phone" && held === "phone") call(); else if ((s === "wedge" || s === "driver") && held === s) hooks.swing(); else set(s); }));
  };
  const set = (s: typeof held) => { held = s; hooks.holding(s); paint(); };
  const next = (d = 1) => { const list = have(); set(list[(list.indexOf(held) + d + list.length) % list.length]); };   // d: which way round the bar
  const drawLive = () => { const d = hooks.live(); $("ph-live").innerHTML = `<h4>${d.title}</h4>` + d.rows.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join(""); $("ph-time").textContent = hooks.clock(); };
  const hang = () => { if (phone.hidden) return; phone.hidden = true; clearInterval(live); hooks.closed(); };
  const menu = () => {
    const list = hooks.contacts();
    screen.innerHTML = `<div class="ph-title">Contacts</div>` + list.map((c, i) => `<button class="ph-row" data-i="${i}">${face(c.who)}<span>${c.who} · ${c.role}</span><em>›</em></button>`).join("") + `<button class="ph-row plain" data-i="-1">Hang up</button>`;
    screen.querySelectorAll<HTMLButtonElement>("[data-i]").forEach((b) => (b.onclick = () => { const i = Number(b.dataset.i); if (i < 0) hang(); else talk(list[i], list[i].hello); }));
  };
  const talk = (c: ReturnType<PhoneHooks["contacts"]>[number], line: string) => {
    screen.innerHTML = `<div class="ph-call">${face(c.who)}<div class="ph-name">${c.who}</div><div class="ph-state">on call</div></div><div class="ph-bubble">${line}</div><div class="ph-replies">`
      + c.choices.map((ch, i) => `<button class="ph-reply ${ch.cls ?? ""}" data-i="${i}">${ch.label}</button>`).join("") + `<button class="ph-reply alt" data-i="-1">Contacts</button><button class="ph-reply alt" data-i="-2">Hang up</button></div>`;
    screen.querySelectorAll<HTMLButtonElement>("[data-i]").forEach((b) => (b.onclick = () => {
      const i = Number(b.dataset.i);
      if (i === -1) return menu();
      if (i === -2) return hang();
      const answer = c.choices[i].run?.();
      if (answer) talk(c, answer); else hang();
    }));
  };
  function call() {
    if (!hooks.ok() || !phone.hidden) return;
    hooks.open(); phone.hidden = false; menu(); drawLive(); live = window.setInterval(drawLive, 500);
  }
  window.addEventListener("keydown", (e) => {
    if (!phone.hidden) { if (e.code === "Escape" || e.code === "KeyQ") { e.preventDefault(); e.stopImmediatePropagation(); hang(); } return; }
    if (e.repeat || !hooks.ok()) return;
    if (e.code === "KeyQ") next(); else if (e.code === "Digit1") set("phone"); else if (e.code === "Digit2" && hooks.wedge()) set("wedge"); else if (e.code === "Digit3" && hooks.driver()) set("driver"); else if (e.code === "Digit0") set("none");
  }, true);
  window.addEventListener("wheel", (e) => { if (hooks.ok() && phone.hidden && document.pointerLockElement && Math.abs(e.deltaY) > 4) next(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  paint();
  return { get held() { return held; }, call, hang, get open() { return !phone.hidden; }, set, repaint: paint };
}
