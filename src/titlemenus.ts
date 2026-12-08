/** Title-screen overlays: the save-slot picker and the feedback form. */
import type { Game } from "./game";
import { fetchScores, renderScores, scoresAreLocal } from "./scores";

function overlay(html: string): HTMLDivElement {
  document.getElementById("tmenu")?.remove();
  const d = document.createElement("div"); d.id = "tmenu";
  d.innerHTML = `<div class="tbox">${html}</div>`;
  document.body.appendChild(d);
  d.addEventListener("mousedown", (e) => { if (e.target === d) d.remove(); });
  return d;
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

/** Pick one of the save slots. mode "new" starts a game in the slot (asking before it overwrites one), "continue" loads one. */
export function openSlotPicker(game: Game, mode: "new" | "continue", pick: (slot: number) => void, fresh?: (slot: number) => void) {
  const rows = [1, 2, 3].map((n) => {
    const info = game.slotInfo(n);
    const stars = info?.stars ? "★".repeat(Math.min(5, info.stars)) : "";
    const star = stars || info?.beaten ? `<i style="color:#ffd24a;font-style:normal">${stars || "★"}${info?.beaten ? " BEATEN" + (info.grade ? " (" + info.grade + ")" : "") : ""}</i> · ` : "";
    const label = info ? `${star}DAY ${info.day} · ${Math.round(info.depth).toLocaleString("en-US")} FT${info.done ? " · " + info.done + " JOBS" : ""}<small>${new Date(info.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</small>` : "EMPTY<small>nothing saved here</small>";
    const off = mode === "continue" && !info;
    return `<button class="tslot" data-n="${n}" ${off ? "disabled" : ""}><b>SLOT ${n}</b><span>${label}</span></button>`;
  }).join("");
  const d = overlay(`<div class="ttitle">${mode === "new" ? "START NEW: PICK A SLOT" : "CONTINUE: PICK A SAVE"}</div>${rows}<div class="thint" id="tmsg">${mode === "new" ? "Starting over a used slot replaces that save." : ""}</div><button class="tbtn2 alt" id="tmx">CANCEL</button>`);
  let armed = 0;
  d.querySelectorAll<HTMLButtonElement>(".tslot").forEach((b) => b.onclick = () => {
    const n = Number(b.dataset.n);
    if (mode === "new" && game.slotInfo(n) && armed !== n) { armed = n; (d.querySelector("#tmsg") as HTMLElement).textContent = "Slot " + n + " has a save. Press it again to replace it."; b.classList.add("warn"); return; }
    // a finished game only has the finale left in it: ask, instead of dropping you back at the asteroid unannounced
    if (mode === "continue" && fresh && game.slotInfo(n)?.beaten) {
      d.querySelector(".tbox")!.innerHTML = `<div class="ttitle">YOU BEAT THIS ONE</div><button class="tbtn2" id="tnew">NEW HITCH (keep your gear)</button><button class="tbtn2 alt" id="tfin">REPLAY THE FINALE</button><button class="tbtn2 alt" id="tback">CANCEL</button>`;
      d.querySelector<HTMLElement>("#tnew")!.onclick = () => { d.remove(); fresh(n); };
      d.querySelector<HTMLElement>("#tfin")!.onclick = () => { d.remove(); pick(n); };
      d.querySelector<HTMLElement>("#tback")!.onclick = () => d.remove();
      return;
    }
    d.remove(); pick(n);
  });
  d.querySelector<HTMLElement>("#tmx")!.onclick = () => d.remove();
}

/** The high-score board, from the main menu. */
export function openHighScores() {
  const d = overlay(`<div class="ttitle">HIGH SCORES</div><div id="hsbody" class="hsbody"><div class="thint">Loading…</div></div><button class="tbtn2 alt" id="hsx">CLOSE</button>`);
  d.querySelector<HTMLElement>("#hsx")!.onclick = () => d.remove();
  fetchScores().then((rows) => { const box = d.querySelector<HTMLElement>("#hsbody"); if (!box) return; if (!rows) { box.innerHTML = '<div class="thint">The board is only available on the live site.</div>'; return; } if (!rows.length) { box.innerHTML = '<div class="thint">No scores yet. Be the first.</div>'; return; } renderScores(box, rows); if (scoresAreLocal) box.insertAdjacentHTML("beforeend", '<div class="thint" style="margin-top:8px">Scores saved in this browser only.</div>'); });
}

/** The feedback form: sent to the game's own feedback table. */
export function openFeedback(version: string) {
  const d = overlay(`<div class="ttitle">SUBMIT FEEDBACK</div>
    <div class="checks">
      <label><input type="checkbox" value="bug"/> A bug</label>
      <label><input type="checkbox" value="idea"/> An idea</label>
      <label><input type="checkbox" value="balance"/> Too hard / too easy</label>
      <label><input type="checkbox" value="other"/> Something else</label>
    </div>
    <textarea id="fbm" maxlength="2000" placeholder="Add a comment"></textarea>
    <input id="fbn" maxlength="30" placeholder="Your name (optional)"/>
    <div class="thint" id="fbs"></div>
    <div class="trow2"><button class="tbtn2" id="fbsend">SEND</button><button class="tbtn2 alt" id="fbx">CLOSE</button></div>`);
  const msg = d.querySelector<HTMLTextAreaElement>("#fbm")!, st = d.querySelector<HTMLElement>("#fbs")!, send = d.querySelector<HTMLButtonElement>("#fbsend")!;
  msg.focus();
  d.querySelector<HTMLElement>("#fbx")!.onclick = () => d.remove();
  d.addEventListener("keydown", (e) => { e.stopPropagation(); });   // typing here must not trigger the title's hotkeys
  send.onclick = async () => {
    const text = msg.value.trim(); if (!text) { st.textContent = "Write something first."; return; }
    send.disabled = true; st.textContent = "Sending…";
    try {
      const r = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kinds: [...d.querySelectorAll<HTMLInputElement>(".checks input:checked")].map((c) => c.value), message: text, name: (d.querySelector("#fbn") as HTMLInputElement).value, version }) });
      if (!r.ok) throw new Error(String(r.status));
      fileIt(d, text);   // it is safely in the table; now show what we think of it
    } catch {
      send.disabled = false; st.innerHTML = `Could not send (the feedback box only works on the live site). Your note: <i>${esc(text.slice(0, 80))}${text.length > 80 ? "…" : ""}</i>`;
    }
  };
}

/** The note is wadded up and thrown in the trash can. */
function fileIt(d: HTMLDivElement, text: string) {
  d.querySelector(".tbox")!.innerHTML = `<div class="ttitle">PROCESSING</div>
    <div class="fbstage">
      <div class="fbcan"><svg viewBox="0 0 80 96" width="80" height="96" aria-hidden="true"><ellipse cx="40" cy="16" rx="34" ry="9" fill="#232b36" stroke="#c9d2dc" stroke-width="3"/><path d="M6 16l8 72c0 4 12 7 26 7s26-3 26-7l8-72c-6 6-20 9-34 9S12 22 6 16z" fill="#7d8898" stroke="#0b0e12" stroke-width="2"/><path d="M22 28l3 60M40 30v62M58 28l-3 60" stroke="#566274" stroke-width="4" fill="none"/></svg></div>
      <div class="fbpaper"><p>${esc(text.slice(0, 220))}${text.length > 220 ? "…" : ""}</p></div>
      <div class="fbball"><svg viewBox="0 0 60 60" width="58" height="58" aria-hidden="true"><path d="M9 22L17 8l14 3 12-6 10 15 4 13-9 7-3 13-16 3-11-5-12-8 4-11z" fill="#f1ede0" stroke="#0b0e12" stroke-width="2" stroke-linejoin="round"/><path d="M17 8l8 17 18-20M25 25L10 33m15-8l14 14 18-6M39 39l-10 17m10-17l9 1M25 25l-5 23" stroke="#a9a48f" stroke-width="1.6" fill="none"/></svg></div>
    </div>
    <div class="thint" id="fbfiled"></div><button class="tbtn2" id="fbdone">CLOSE</button>`;
  d.querySelector<HTMLElement>("#fbdone")!.onclick = () => d.remove();
  const q = (s: string) => d.querySelector<HTMLElement>(s)!;
  const stage = q(".fbstage"), paper = q(".fbpaper"), ball = q(".fbball"), can = q(".fbcan");
  const filed = () => { if (!d.isConnected) return; paper.style.display = ball.style.display = "none"; q(".ttitle").textContent = "THANK YOU"; q("#fbfiled").textContent = "Your feedback has been filed."; };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { filed(); return; }
  // twelve points each, so the sheet can fold from one outline to the next
  const shape = (p: string) => "polygon(" + p + ")";
  const flat = shape("0% 0%, 33% 0%, 66% 0%, 100% 0%, 100% 33%, 100% 66%, 100% 100%, 66% 100%, 33% 100%, 0% 100%, 0% 66%, 0% 33%");
  const bent = shape("8% 12%, 31% 3%, 60% 16%, 94% 5%, 84% 36%, 98% 63%, 88% 92%, 63% 82%, 36% 97%, 6% 86%, 17% 62%, 3% 30%");
  const wad = shape("22% 24%, 40% 14%, 58% 27%, 79% 18%, 71% 42%, 85% 58%, 74% 80%, 57% 68%, 41% 85%, 20% 73%, 31% 55%, 15% 40%");
  const crush = paper.animate([
    { clipPath: flat, transform: "scale(1) rotate(0deg)" },
    { clipPath: flat, transform: "scale(1) rotate(0deg)", offset: 0.35 },
    { clipPath: bent, transform: "scale(.7) rotate(-7deg)", offset: 0.62 },
    { clipPath: wad, transform: "scale(.4) rotate(12deg)", offset: 0.84 },
    { clipPath: wad, transform: "scale(.2) rotate(40deg)" },
  ], { duration: 1500, easing: "ease-in", fill: "forwards" });
  crush.onfinish = () => {
    if (!d.isConnected) return;
    // from the middle of where the sheet was (measured while it is still there), up and over into the can
    const x0 = paper.offsetLeft + paper.offsetWidth / 2 - 29, y0 = paper.offsetTop + paper.offsetHeight / 2 - 29;
    paper.style.display = "none"; ball.style.display = "block";
    const x1 = can.offsetLeft + can.offsetWidth / 2 - 29, y1 = can.offsetTop - 10, lift = Math.min(112, stage.clientHeight * 0.42);
    const arc = Array.from({ length: 13 }, (_, i) => { const u = i / 12; return { opacity: 1, transform: `translate(${x0 + (x1 - x0) * u}px, ${y0 + (y1 - y0) * u - lift * 4 * u * (1 - u)}px) rotate(${u * 640}deg) scale(${1 - 0.3 * u})` }; });
    const drop = { transform: `translate(${x1}px, ${y1 + 44}px) rotate(700deg) scale(.45)`, opacity: 0 };
    ball.animate([...arc.map((k, i) => ({ ...k, offset: (i / 12) * 0.85 })), drop], { duration: 1000, easing: "linear", fill: "forwards" }).onfinish = () => {
      if (!d.isConnected) return;
      can.animate([0, -9, 7, -4, 2, 0].map((r) => ({ transform: `rotate(${r}deg)` })), { duration: 520 });
      filed();
    };
  };
}
