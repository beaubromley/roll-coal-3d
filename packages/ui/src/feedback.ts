/** The feedback form: sent to the game's own feedback table, then wadded up and thrown in the trash can.
 *  If the online table is not reachable (local play, or not set up yet) the note is kept in this browser instead, and it says so. */
import { esc, overlay } from "./overlay";

export interface FeedbackConfig {
  /** where the note is posted, e.g. "/api/drill/feedback" */
  endpoint: string;
  /** which build or game the note came from */
  version: string;
  /** the browser storage key that keeps a note when the online table cannot be reached */
  backupKey: string;
}

export function openFeedback(cfg: FeedbackConfig) {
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
  send.onclick = async () => {
    const message = msg.value.trim(); if (!message) { st.textContent = "Write something first."; msg.focus(); return; }
    send.disabled = true; st.textContent = "Sending...";
    const note = { kinds: [...d.querySelectorAll<HTMLInputElement>(".checks input:checked")].map((c) => c.value), message, name: (d.querySelector("#fbn") as HTMLInputElement).value, version: cfg.version };
    let online = false;
    try { online = (await fetch(cfg.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(note) })).ok; } catch { /* not reachable */ }
    if (!online) { try { const had = JSON.parse(localStorage.getItem(cfg.backupKey) ?? "[]"); localStorage.setItem(cfg.backupKey, JSON.stringify([...(Array.isArray(had) ? had : []), { ...note, at: Date.now() }])); } catch { /* storage off */ } }
    fileIt(d, message, online);
  };
}

/** a galvanized trash can: ribbed sides, rolled bands, side handles, a dented hinged lid with a knob */
const CAN = `<svg viewBox="0 0 120 150" width="110" height="138" aria-hidden="true">
  <defs>
    <linearGradient id="tin" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#3b4452"/><stop offset=".18" stop-color="#9aa8b8"/><stop offset=".34" stop-color="#e9eff6"/><stop offset=".52" stop-color="#a6b3c2"/><stop offset=".78" stop-color="#7f8c9c"/><stop offset="1" stop-color="#363e4a"/></linearGradient>
    <linearGradient id="band" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#2f3744"/><stop offset=".3" stop-color="#c3cfdc"/><stop offset=".55" stop-color="#8f9cac"/><stop offset="1" stop-color="#2f3744"/></linearGradient>
    <radialGradient id="hole" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#05080c"/><stop offset="1" stop-color="#1c2531"/></radialGradient>
    <linearGradient id="grime" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="rgba(40,30,20,0)"/><stop offset="1" stop-color="rgba(40,30,20,.35)"/></linearGradient>
  </defs>
  <ellipse cx="60" cy="144" rx="48" ry="6.5" fill="rgba(0,0,0,.5)"/>
  <path d="M17 44 L26 136 C26 142 42 146 60 146 C78 146 94 142 94 136 L103 44 Z" fill="url(#tin)" stroke="#0f151d" stroke-width="2.5" stroke-linejoin="round"/>
  <g fill="none" stroke-linecap="round"><path d="M18.0 56 L29.0 138" stroke="rgba(15,22,32,.42)" stroke-width="2.2"/><path d="M20.4 56 L30.8 138" stroke="rgba(255,255,255,.32)" stroke-width="1.4"/><path d="M26.4 56 L35.2 138" stroke="rgba(15,22,32,.42)" stroke-width="2.2"/><path d="M28.8 56 L37.0 138" stroke="rgba(255,255,255,.32)" stroke-width="1.4"/><path d="M34.8 56 L41.4 138" stroke="rgba(15,22,32,.42)" stroke-width="2.2"/><path d="M37.2 56 L43.2 138" stroke="rgba(255,255,255,.32)" stroke-width="1.4"/><path d="M43.2 56 L47.6 138" stroke="rgba(15,22,32,.42)" stroke-width="2.2"/><path d="M45.6 56 L49.4 138" stroke="rgba(255,255,255,.32)" stroke-width="1.4"/><path d="M51.6 56 L53.8 138" stroke="rgba(15,22,32,.42)" stroke-width="2.2"/><path d="M54.0 56 L55.6 138" stroke="rgba(255,255,255,.32)" stroke-width="1.4"/><path d="M60.0 56 L60.0 138" stroke="rgba(15,22,32,.42)" stroke-width="2.2"/><path d="M62.4 56 L61.8 138" stroke="rgba(255,255,255,.32)" stroke-width="1.4"/><path d="M68.4 56 L66.2 138" stroke="rgba(15,22,32,.42)" stroke-width="2.2"/><path d="M70.8 56 L68.0 138" stroke="rgba(255,255,255,.32)" stroke-width="1.4"/><path d="M76.8 56 L72.4 138" stroke="rgba(15,22,32,.42)" stroke-width="2.2"/><path d="M79.2 56 L74.2 138" stroke="rgba(255,255,255,.32)" stroke-width="1.4"/><path d="M85.2 56 L78.6 138" stroke="rgba(15,22,32,.42)" stroke-width="2.2"/><path d="M87.6 56 L80.4 138" stroke="rgba(255,255,255,.32)" stroke-width="1.4"/><path d="M93.6 56 L84.8 138" stroke="rgba(15,22,32,.42)" stroke-width="2.2"/><path d="M96.0 56 L86.6 138" stroke="rgba(255,255,255,.32)" stroke-width="1.4"/><path d="M102.0 56 L91.0 138" stroke="rgba(15,22,32,.42)" stroke-width="2.2"/><path d="M104.4 56 L92.8 138" stroke="rgba(255,255,255,.32)" stroke-width="1.4"/></g>
  <path d="M26 136 C26 142 42 146 60 146 C78 146 94 142 94 136 L92 124 C80 128 40 128 28 124 Z" fill="url(#grime)"/>
  <g>
    <path d="M20.5 70 C36 80 84 80 99.5 70 L100.4 80 C84 90 36 90 19.6 80 Z" fill="url(#band)" stroke="#0f151d" stroke-width="1.8"/>
    <path d="M24.2 108 C38 116 82 116 95.8 108 L96.8 118 C82 126 38 126 23.2 118 Z" fill="url(#band)" stroke="#0f151d" stroke-width="1.8"/>
    <g fill="#e9eff6" stroke="#0f151d" stroke-width=".8"><circle cx="34" cy="80" r="1.5"/><circle cx="48" cy="84" r="1.5"/><circle cx="60" cy="85" r="1.5"/><circle cx="72" cy="84" r="1.5"/><circle cx="86" cy="80" r="1.5"/><circle cx="37" cy="116" r="1.5"/><circle cx="50" cy="120" r="1.5"/><circle cx="60" cy="121" r="1.5"/><circle cx="70" cy="120" r="1.5"/><circle cx="83" cy="116" r="1.5"/></g>
  </g>
  <path d="M30 98 q6 -3 13 -1 q-2 6 -8 6 q-4 -1 -5 -5z" fill="rgba(15,22,32,.18)" stroke="rgba(255,255,255,.22)" stroke-width="1"/>
  <ellipse cx="60" cy="44" rx="43.5" ry="10.5" fill="url(#hole)" stroke="url(#band)" stroke-width="5.5"/>
  <ellipse cx="60" cy="44" rx="43.5" ry="10.5" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1" transform="translate(0 -2.4)"/>
  <path d="M15 52 q-14 8 -1 24" fill="none" stroke="#0f151d" stroke-width="7.5" stroke-linecap="round"/><path d="M15 52 q-14 8 -1 24" fill="none" stroke="#b6c2d0" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M105 52 q14 8 1 24" fill="none" stroke="#0f151d" stroke-width="7.5" stroke-linecap="round"/><path d="M105 52 q14 8 1 24" fill="none" stroke="#8f9cac" stroke-width="4.5" stroke-linecap="round"/>
  <g class="lid" style="transform-origin:104px 44px; transform:rotate(58deg)">
    <ellipse cx="60" cy="40" rx="48" ry="11.5" fill="url(#tin)" stroke="#0f151d" stroke-width="2.5"/>
    <ellipse cx="60" cy="38.5" rx="40" ry="8.4" fill="none" stroke="rgba(15,22,32,.5)" stroke-width="2"/>
    <path d="M27 35 C34 20 86 20 93 35 C84 28 36 28 27 35Z" fill="url(#tin)" stroke="#0f151d" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M38 29 C46 23 62 22 74 25" fill="none" stroke="rgba(255,255,255,.65)" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M49 24.5 q11 -15 22 0" fill="none" stroke="#0f151d" stroke-width="7" stroke-linecap="round"/><path d="M49 24.5 q11 -15 22 0" fill="none" stroke="#b6c2d0" stroke-width="4" stroke-linecap="round"/>
    <rect x="98" y="36" width="12" height="8" rx="2" fill="#6b7787" stroke="#0f151d" stroke-width="1.6"/>
  </g>
</svg>`;

/** The note is wadded up and thrown in the trash can. */
export function fileIt(d: HTMLDivElement, text: string, online: boolean) {
  d.querySelector(".tbox")!.innerHTML = `<div class="ttitle">PROCESSING</div>
    <div class="fbstage">
      <div class="fbcan">${CAN}</div>
      <div class="fbpaper"><p>${esc(text.slice(0, 220))}${text.length > 220 ? "..." : ""}</p></div>
      <div class="fbball"><svg viewBox="0 0 60 60" width="58" height="58" aria-hidden="true"><path d="M9 22L17 8l14 3 12-6 10 15 4 13-9 7-3 13-16 3-11-5-12-8 4-11z" fill="#f1ede0" stroke="#0b0e12" stroke-width="2" stroke-linejoin="round"/><path d="M17 8l8 17 18-20M25 25L10 33m15-8l14 14 18-6M39 39l-10 17m10-17l9 1M25 25l-5 23" stroke="#a9a48f" stroke-width="1.6" fill="none"/></svg></div>
    </div>
    <div class="thint" id="fbfiled"></div><button class="tbtn2" id="fbdone">CLOSE</button>`;
  d.querySelector<HTMLElement>("#fbdone")!.onclick = () => d.remove();
  const q = (s: string) => d.querySelector<HTMLElement>(s)!;
  const stage = q(".fbstage"), paper = q(".fbpaper"), ball = q(".fbball"), can = q(".fbcan"), lid = d.querySelector<SVGGElement>(".lid")!;
  const filed = () => { if (!d.isConnected) return; paper.style.display = ball.style.display = "none"; lid.style.transform = "rotate(0deg)"; q(".ttitle").textContent = "THANK YOU"; q("#fbfiled").textContent = online ? "Your feedback has been filed." : "Filed in this browser. The online box is not hooked up yet."; };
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
    const x1 = can.offsetLeft + can.offsetWidth / 2 - 29, y1 = can.offsetTop + 14, lift = Math.min(112, stage.clientHeight * 0.42);
    const arc = Array.from({ length: 13 }, (_, i) => { const u = i / 12; return { opacity: 1, transform: `translate(${x0 + (x1 - x0) * u}px, ${y0 + (y1 - y0) * u - lift * 4 * u * (1 - u)}px) rotate(${u * 640}deg) scale(${1 - 0.3 * u})` }; });
    const drop = { transform: `translate(${x1}px, ${y1 + 36}px) rotate(700deg) scale(.45)`, opacity: 0 };
    ball.animate([...arc.map((k, i) => ({ ...k, offset: (i / 12) * 0.85 })), drop], { duration: 1000, easing: "linear", fill: "forwards" }).onfinish = () => {
      if (!d.isConnected) return;
      // the lid slams and the can rocks
      lid.animate([{ transform: "rotate(58deg)" }, { transform: "rotate(-6deg)", offset: 0.6 }, { transform: "rotate(4deg)", offset: 0.8 }, { transform: "rotate(0deg)" }], { duration: 380, easing: "ease-in", fill: "forwards" }).onfinish = () => {
        can.animate([0, -9, 7, -4, 2, 0].map((r) => ({ transform: `rotate(${r}deg)` })), { duration: 520 });
        filed();
      };
    };
  };
}
