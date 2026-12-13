/** Items: the cell phone (always yours) and the shotgun (a gift from Hank). Keys: 1 phone, 2 shotgun. The gun only fires out where the animals are. */
import { Scene, MeshBuilder, StandardMaterial, Color3, Vector3, Mesh } from "@babylonjs/core";
import type { Game } from "./game";
import { SPECIES_NAME, SPECIES_LB, type Species } from "./wildlife";
import { clockString } from "./sim";
import { drawAnalytics, nextView, tabsHtml, type AnView } from "./analytics";
import { portraitUrl } from "./portraits";
import { buildGolf } from "@rcmh2/engine/golf";
import { owns, gearItem } from "@rcmh2/ui/gear";
import { F } from "./rig";

type Held = "none" | "phone" | "shotgun" | "rod" | "wedge" | "driver";
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const pick = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];

export class Items {
  held: Held = "none";
  private gunBody: Mesh | null = null; private gunCam: Mesh | null = null; private phoneBody: Mesh | null = null; private phoneCam: Mesh | null = null; private cool = 0; private bar: HTMLDivElement;
  private bagged = new Set<string>();
  private golf: ReturnType<typeof buildGolf> | null = null;

  constructor(private g: Game, private scene: Scene) {
    const d = document.createElement("div"); d.id = "itembar";
    d.style.cssText = "position:fixed;right:14px;bottom:150px;z-index:6;display:none;flex-direction:column;gap:6px;font:700 12px system-ui,sans-serif;color:#fff;pointer-events:auto;min-width:136px";
    document.body.appendChild(d); this.bar = d;
    // Q (or the mouse wheel) cycles through what is in your hands; a click uses it
    const ok = () => g.started && !g.paused && !g.ui.panelOpen && !g.veh.riding && !g.astMode && !g.flags.finish && !g.outskirts.isFishing();
    window.addEventListener("keydown", (e) => {
      if (e.repeat || !ok()) return;
      if (e.code === "KeyQ") this.cycle(1);
      else if (e.code === "Digit1") this.select("phone"); else if (e.code === "Digit2") this.select("shotgun"); else if (e.code === "Digit3") this.select("rod"); else if (e.code === "Digit4") this.select("wedge"); else if (e.code === "Digit5") this.select("driver"); else if (e.code === "Digit0") this.select("none");
    });
    window.addEventListener("wheel", (e) => { if (ok() && g.player.locked && Math.abs(e.deltaY) > 4) this.cycle(e.deltaY > 0 ? 1 : -1); }, { passive: true });
    document.addEventListener("mousedown", (e) => { if (e.button === 0 && g.player.locked) this.use(); });
  }
  use() {
    const g = this.g;
    if (this.held === "rod") {   // casts, sets the hook and reels, near the pond only
      if (!g.started || g.paused || g.ui.panelOpen || g.veh.riding) return;
      if (!g.outskirts.canFish()) { g.ui.toast("NO WATER HERE", g.flags.hankFriend ? "The rod is only good near the pond." : "That's Hank's pond. Make friends with him first."); return; }
      const r = g.outskirts.fishClick(); if (r) { g.sfx.click(); g.ui.toast(r[0], r[1]); } return;
    }
    if (!g.started || g.paused || g.ui.panelOpen || g.veh.riding || g.astMode || g.flags.finish || g.outskirts.isFishing()) return;
    if (this.held === "shotgun") this.fire(); else if (this.held === "phone") this.phone(); else if (this.held === "wedge" || this.held === "driver") this.golf?.swing();
  }

  private slots(): Held[] { const s: Held[] = ["none", "phone"]; if (this.has("shotgun")) s.push("shotgun"); if (this.has("rod")) s.push("rod"); if (this.has("wedge")) s.push("wedge"); if (this.has("driver")) s.push("driver"); return s; }
  private gunOnLocation = 0;
  cycle(d: number) { const s = this.slots(), i = s.indexOf(this.held); this.setHeld(s[(i + d + s.length) % s.length]); }
  select(h: Held) { if (h === "rod" && !this.has("rod")) { this.g.ui.toast("NO ROD", "There is one on the dock at the pond."); return; } if (h === "shotgun" && !this.has("shotgun")) { this.g.ui.toast("NO SHOTGUN", "You don't have one. Hank might lend you his."); return; } if (h === "wedge" && !this.has("wedge")) { this.g.ui.toast("NO SAND WEDGE", "Jump your pickup off a sand pile in Completions and it is yours."); return; } if (h === "driver" && !this.has("driver")) { this.g.ui.toast("NO DRIVER", "Hit a golf ball off the monkey board and it is yours."); return; } this.setHeld(this.held === h ? "none" : h); }
  private setHeld(h: Held) {
    if (h === this.held) return; this.held = h; this.g.sfx.click();
    if (h === "phone") this.g.ui.toast("PHONE OUT", document.body.classList.contains("touch") ? "Tap CALL to make a call." : "Click to make a call. Q or the mouse wheel changes what you hold.");
    else if (h === "shotgun") this.g.ui.toast("SHOTGUN READY", this.huntOk() ? "Click to fire." : "You are too close to people to fire it. Take it out where the animals are.");
  }
  has(id: "phone" | "shotgun" | "rod" | "wedge" | "driver") {
    if (id === "wedge" || id === "driver") { this.wedgeOwned(); return id === "wedge" ? this.wedge : this.driverWon; }
    return id === "phone" || !!(this.g.flags.items && this.g.flags.items[id]);
  }
  /** the sand wedge is won in Completions and carried in both games. Looked up once a second, not every frame. */
  private wedge = false; private driverWon = false; private wedgeAt = -1e9;
  private wedgeOwned() {
    const now = performance.now();
    if (now - this.wedgeAt > 1000) { this.wedgeAt = now; this.wedge = owns(gearItem("golfclub")!); this.driverWon = owns(gearItem("driver")!); }
    return this.wedge;
  }
  /** the club and the ball, made the first time you have the wedge to carry */
  private makeGolf() {
    const g = this.g, pond = { x: -175, z: 165, rx: 68, rz: 52 };   // Hank's pond, as outskirts.ts digs it
    return buildGolf(this.scene, g.player, {
      say: (who, text) => g.radio(who as never, text, 5000),
      sound: (kind) => (kind === "hit" ? g.sfx.click() : g.sfx.thud()),
      struck: (height) => { if (height > F + 23) { g.award("teedeck"); this.wedgeAt = -1e9; } },   // off the monkey board
      landed: (yards, best, inPond) => g.ui.toast(inPond ? "SPLASH" : yards + " YARDS", inPond ? "That one stays in the pond." : yards >= best ? "Your longest yet." : "Longest so far: " + best + " yards."),
    }, {
      water: (x, z) => (((x - pond.x) / pond.rx) ** 2 + ((z - pond.z) / pond.rz) ** 2 < 1 ? -0.3 : null),
      ground: (x, z) => g.outskirts.baseTerrain(x, z),
      shank: ["earl", "Shank. I am writing that up."],
      wet: ["hank", "That is my pond. That is where the fish live."],
      remarks: [{ at: (x, z) => Math.abs(x) < 30 && Math.abs(z) < 30, who: "earl", text: "Somebody is driving golf balls at my rig. Hard hats, everybody." }],
    });
  }
  give(id: "shotgun" | "rod") {
    (this.g.flags.items ??= {})[id] = true;
    if (id === "rod") this.g.ui.toast("ITEM: FISHING ROD", "It's yours. Q or the mouse wheel takes it out; it only works near the pond.");
    else this.g.ui.toast("ITEM: SHOTGUN", "Hank gave you a shotgun. Press 2 to ready it. It only fires out where the animals are.");
  }

  // ---------------------------------------------------------------------------------------------- the shotgun
  /** shooting is only allowed out in the country where the animals are: not on the lease, the farm, the taco truck or the other company's fence */
  huntOk(): boolean {
    const p = this.g.player.pos, o = this.g.outskirts;
    if (this.g.veh.riding) return false;
    return Math.hypot(p.x, p.z) > 130 && !o.nearPeople(p.x, p.z);
  }
  /** a phone: a dark slab with a lit screen on both faces, so it reads whichever way the hand turns it */
  private makePhone(): Mesh {
    const body = new StandardMaterial("phm1", this.scene); body.diffuseColor = Color3.FromHexString("#14171c"); body.specularColor = new Color3(0.4, 0.4, 0.45);
    const scr = new StandardMaterial("phm2", this.scene); scr.emissiveColor = new Color3(0.2, 0.75, 1); scr.diffuseColor = Color3.Black(); scr.disableLighting = true;
    const m = MeshBuilder.CreateBox("phone", { width: 0.1, height: 0.2, depth: 0.018 }, this.scene); m.material = body; m.isPickable = false;
    for (const s of [-1, 1]) { const f = MeshBuilder.CreateBox("phscreen", { width: 0.084, height: 0.17, depth: 0.002 }, this.scene); f.material = scr; f.parent = m; f.position.z = s * 0.0095; f.isPickable = false; }
    m.setEnabled(false); return m;
  }
  private makeGun(): Mesh {
    const dark = new StandardMaterial("gunm1", this.scene); dark.diffuseColor = Color3.FromHexString("#1d2128"); dark.specularColor = new Color3(0.3, 0.3, 0.3);
    const wood = new StandardMaterial("gunm2", this.scene); wood.diffuseColor = Color3.FromHexString("#6a4228"); wood.specularColor = Color3.Black();
    const barrel = MeshBuilder.CreateBox("gunbarrel", { width: 0.05, height: 0.05, depth: 1.0 }, this.scene); barrel.material = dark;
    const pump = MeshBuilder.CreateBox("gunpump", { width: 0.07, height: 0.06, depth: 0.28 }, this.scene); pump.material = wood; pump.parent = barrel; pump.position.set(0, -0.05, 0.12);
    const stock = MeshBuilder.CreateBox("gunstock", { width: 0.06, height: 0.11, depth: 0.42 }, this.scene); stock.material = wood; stock.parent = barrel; stock.position.set(0, -0.04, -0.62);
    for (const m of [barrel, pump, stock]) { m.isPickable = false; } barrel.setEnabled(false); return barrel;
  }
  private fire() {
    const g = this.g, p = g.player;
    if (this.cool > 0 || !g.started || g.paused || g.ui.panelOpen) return;
    if (!this.huntOk()) { g.ui.toast("NOT HERE", "You can't fire a gun around people. Take it out where the animals are."); this.cool = 0.8; return; }
    this.cool = 0.9; g.sfx.gun(); g.stat("shots");
    const o = p.pos.add(new Vector3(0, 1.55, 0)), ray = p.cam.getForwardRay(200), d = ray.direction.clone().normalize();
    let hitAt: Vector3 | null = null;
    const sp = g.outskirts.wild.shoot(o, d);
    const duck = !sp && g.outskirts.shootDuck(o, d);
    const cow = !sp && !duck && g.outskirts.shootCow(o, d), foot = !sp && !duck && !cow && g.outskirts.shootBigfoot(o, d);
    const to = o.add(d.scale(sp || duck || cow || foot ? 30 : 60)); hitAt = sp || duck || cow || foot ? null : to.clone();
    g.outskirts.shotFx(o.add(d.scale(0.8)).add(new Vector3(0, -0.15, 0)), to, hitAt);
    if (sp) this.onBagged(sp);
    if (duck) { g.stat("bagged"); (g.flags.baggedKinds ??= {}).duck = true; if (g.active && g.active.m.id === "hunt") g.flags.huntBag = (g.flags.huntBag ?? 0) + 1; g.ui.toast("BAGGED: DUCK", "3 lb. It was minding its own business."); g.award("bag1"); if (Object.keys(g.flags.baggedKinds).length >= 5) g.award("variety"); }
    if (cow) { g.stat("bagged"); g.flags.cowsShot = (g.flags.cowsShot ?? 0) + 1; g.sim.addCost(5000); g.inc(1, "CATTLE SHOT"); g.gain(0, -2); g.award("cow"); g.ui.toast("BAGGED: COW", "1,100 lb. The neighbor bills the rig $5,000 for it, same as hitting one with a truck."); if (g.flags.cowsShot === 1) g.radio("hank" as any, "Was that one of the Hendersons'? That's a nice cow. WAS a nice cow.", 6000); }
    if (foot) { g.stat("bagged"); g.award("bigfootdown"); g.gain(0.2, 12); g.logBonus("Bigfoot", "+0.2 approval · +12 morale"); g.ui.toast("YOU SHOT BIGFOOT", "Eight feet of legend, down. Nobody is going to believe you."); g.radio("hank" as any, "You… you actually got him? Don't tell anybody. Nobody would believe it. Everyone would show up.", 8000); }
  }
  /** an animal went down */
  onBagged(k: Species) {
    const g = this.g, name = SPECIES_NAME[k], lb = SPECIES_LB[k];
    if (k === "snake" || k === "bird") { g.ui.toast("BAGGED: " + name.toUpperCase(), "Nobody was going to eat that."); return; }
    g.stat("bagged"); this.bagged.add(k); (g.flags.baggedKinds ??= {})[k] = true;
    if (g.active && g.active.m.id === "hunt") g.flags.huntBag = (g.flags.huntBag ?? 0) + 1;
    if (k === "prize") { g.ui.toast("PRIZE BUCK!", "A twelve-point monster, " + lb + " lb. Hank is going to cry."); g.gain(0.3, 10); g.award("trophy"); g.logBonus("The prize buck", "+0.3 approval · +10 morale"); g.radio("hank" as any, "THAT'S… THAT'S HIM. THAT'S THE ONE. THIRTY YEARS. I'M NOT CRYING. IT'S ALLERGIES.", 9000); }
    else g.ui.toast("BAGGED: " + name.toUpperCase(), lb + " lb." + (lb < 10 ? " It was a small one." : lb > 150 ? " That's a lot of freezer." : ""));
    g.award("bag1"); if (Object.keys(g.flags.baggedKinds ?? {}).length >= 5) g.award("variety");
  }

  private drawPhoneEdr() {
    const cv = document.querySelector<HTMLCanvasElement>("#panel .ph-edr canvas"); if (!cv) return;
    const now = performance.now(); if (now - this.edrAt < 200) return; this.edrAt = now;
    drawAnalytics(cv.getContext("2d")!, this.g.anView, this.g.analytics(), this.g.scrData);
  }
  private edrAt = 0;
  // ---------------------------------------------------------------------------------------------- the cell phone
  phone() {
    const g = this.g; g.sfx.click();
    const later = (f: () => void) => setTimeout(f, 60);
    // the phone: a handset with the call screen, and beside it the live EDR
    let seq = 0;
    const say = (who: string, text: string, choices: { label: string; cls?: string; run?: () => void; who?: string }[], eyebrow = "") => {
      seq++;
      let p = g.ui.panelOpen && document.querySelector<HTMLElement>("#panel .phonerow") ? document.getElementById("panel")! : null;
      if (!p) {
        p = g.open(`<div class="phonerow"><div class="phone"><div class="ph-top"><span class="ph-time"></span><i></i><span>▂▄▆ 87%</span></div><div class="ph-screen"></div><div class="ph-home"></div></div><div class="phone ph-edr"><div class="ph-top"><span>LIVE</span><i></i><span>Rig 107</span></div><div class="antabs">${tabsHtml(g.anView)}</div><canvas width="900" height="620"></canvas><div class="ph-home"></div></div></div>`, { live: true, tick: () => this.drawPhoneEdr() });
        p.classList.add("phonepanel");
        const panel = p, show = (v: AnView) => { g.anView = v; panel.querySelector(".ph-edr .antabs")!.innerHTML = tabsHtml(v); bind(); this.edrAt = 0; this.drawPhoneEdr(); };
        const bind = () => panel.querySelectorAll<HTMLButtonElement>(".ph-edr .antab").forEach((b) => b.onclick = () => { g.sfx.click(); show(b.dataset.v as AnView); });
        panel.querySelector<HTMLCanvasElement>(".ph-edr canvas")!.onclick = () => { g.sfx.click(); show(nextView(g.anView)); };
        bind();
      }
      p.querySelector(".ph-time")!.textContent = clockString(g.sim.s.t).hhmm;
      const screen = p.querySelector<HTMLElement>(".ph-screen")!, menuView = who === "me";
      const row = (c: { label: string; cls?: string; who?: string }, i: number) => menuView
        ? (c.who ? `<button class="ph-row ${c.cls ?? ""}" data-i="${i}"><img src="${portraitUrl(c.who)}" alt=""/><span>${c.label}</span><em>›</em></button>` : `<button class="ph-row plain ${c.cls ?? ""}" data-i="${i}"><span>${c.label}</span></button>`)
        : `<button class="ph-reply ${c.cls ?? ""}" data-i="${i}">${c.label}</button>`;
      screen.innerHTML = menuView
        ? `<div class="ph-title">Contacts</div><div class="ph-list">${choices.map(row).join("")}</div>`
        : `<div class="ph-call"><img src="${portraitUrl(who)}" alt=""/><div class="ph-name">${eyebrow.replace(" — on the phone", "")}</div><div class="ph-state">on call</div></div><div class="ph-bubble">${text}</div><div class="ph-replies">${choices.map(row).join("")}</div>`;
      screen.querySelectorAll<HTMLButtonElement>("[data-i]").forEach((btn) => btn.onclick = () => {
        const c = choices[Number(btn.dataset.i)], was = seq; g.sfx.click(); c.run?.();
        // hang up unless that opened another screen (or some other panel)
        setTimeout(() => { if (seq === was && document.querySelector("#panel .phonerow")) g.ui.closePanel(); }, 140);
      });
      this.drawPhoneEdr();
    };
    const menu = () => say("me", "Who do you want to call?", [
      { who: "dale", label: "Cornbread · Driller", run: () => later(driller) },
      { who: "marcus", label: "Marcus · Engineer", run: () => later(engineer) },
      { who: "tex", label: "Tex · Directional", run: () => later(dd) },
      { who: "boone", label: "Grub · Derrick hand", run: () => later(derrick) },
      { who: "brent", label: "Houston office", run: () => later(houston) },
      { who: "rusty", label: "Rusty · Diesel", run: () => later(rusty) },
      { who: "wanda", label: "Wanda · Water hauler", run: () => later(wanda) },
      ...(armOn() ? [{ who: "president", label: "The President", cls: "red", run: () => later(president) }] : []),
      ...(g.flags.hankFriend ? [{ who: "hank", label: "Hank · Landowner", run: () => later(hank) }] : []),
      { who: "mom", label: "Mom", run: () => later(mom) },
      { label: "Hang up", cls: "alt" },
    ] as any, "Cell phone");
    const call = () => g.stat("calls");
    const s = g.sim.s;
    const dale = (text: string, back = true) => say("dale", text, [{ label: back ? "Anything else?" : "OK", cls: "alt", run: () => back && later(driller) }, { label: "That's all", cls: "alt" }] as any, "Cornbread — on the phone");
    const driller = () => say("dale", "Cornbread. Go ahead, boss.", [
      { label: "Shut in the well", cls: "red", run: () => { call(); if (!(s.kick.active || s.mode === "drilling")) { later(() => dale("Not much to shut in right now, boss.")); return; } g.cabinAction("shut"); } },
      { label: "More weight on bit (+5)", run: () => { call(); if (s.auto.on) { later(() => dale("The autodriller's running it, boss. Change the set point at the console, or I switch it off first.")); return; } s.wobTarget = clamp(s.wobTarget + 5, 0, 60); later(() => dale("WOB's at " + s.wobTarget + ". Watching the diff pressure.")); } },
      { label: "Less weight on bit (-5)", run: () => { call(); if (s.auto.on) { later(() => dale("The autodriller's running it, boss.")); return; } s.wobTarget = clamp(s.wobTarget - 5, 0, 60); later(() => dale("WOB's at " + s.wobTarget + ".")); } },
      { label: s.auto.on ? "Turn the autodriller off" : "Turn the autodriller on", run: () => { call(); s.auto.on = !s.auto.on; if (s.auto.on) g.flags.laserOn = false; later(() => dale(s.auto.on ? "Autodriller's on. Same set points as before." : "Autodriller's off. I've got the brake.")); } },
      ...(g.flags.laserUnlocked ? [{ label: g.flags.laserOn ? "Turn the laser off" : "Switch to LASER drilling", run: () => { call(); if (g.flags.laserOn) { g.flags.laserOn = false; later(() => dale("Laser's off. Back to the bit.")); return; } if (s.mode !== "drilling") { later(() => dale("Laser only fires while we're drilling, boss. Not while we're " + s.mode + ".")); return; } g.flags.laserOn = true; s.auto.on = false; g.award("pew"); later(() => dale("Laser's firing. Five hundred an hour, nothing wears out. Autodriller's off, I don't need it.")); } }] : []),
      { label: "Trip for a new bit", run: () => { call(); if (s.mode !== "drilling" && !s.needTrip) { later(() => dale("Can't trip right now, boss. Not while we're " + s.mode + ".")); return; } g.cabinAction("trip"); } },
      { label: "Flow check's good: open the BOP", run: () => { call(); if (s.kill.stage !== "flowcheck") { later(() => dale("Nothing to open, boss. We're not at the flow check.")); return; } g.cabinAction("open"); } },
      { label: "Never mind", cls: "alt", run: () => { call(); g.radio("dale", "Okay, boss. I'll be here.", 4000); } },
    ] as any, "Cornbread — Driller");
    const nextStep = (): string => {
      if (s.kick.active && !s.kick.shut) return "You've got a kick. Shut in the well at the driller's console. NOW.";
      if (s.kill.stage === "readings") return "You're shut in. Go to the choke panel and record the pressures.";
      if (s.kill.stage === "weightup") return "Weight the mud up to the kill weight at the mud hopper, then circulate.";
      if (s.kill.stage === "circ") return "Circulate the kick out. Keep the drill pipe pressure on target with the choke, and don't break down the shoe.";
      if (s.kill.stage === "flowcheck") return "Flow check it at the console and open the BOP.";
      if (g.active) { const st = g.active.m.steps[g.active.i]; return "Right now: " + g.active.m.title + ". " + (st ? st.text + "." : ""); }
      if (s.needTrip) return "The bit or the motor is done. Trip out for new ones.";
      if (s.fuel < 1800) return "Diesel's getting low. Order a delivery from the supply note.";
      if (s.depth >= 8300) return "Nearly at TD. Finish up any open jobs, then the big one starts.";
      return "Nothing's on fire. Keep drilling, keep the autodriller sane, and watch the pits for a gain.";
    };
    const engineer = () => say("marcus", "Marcus.", [
      { label: "What should I do next?", run: () => { call(); later(() => say("marcus", nextStep(), [{ label: "Thanks", cls: "green" }] as any, "Marcus — on the phone")); } },
      { label: "Never mind", cls: "alt", run: () => {
        call(); const h = clockString(s.t).hour % 24;
        if (h >= 23 || h < 5) { g.award("nightcall"); g.radio("marcus", "It's " + clockString(s.t).hhmm + ". You woke me up to say nevermind?", 7000); }
        else g.radio("marcus", "No problem. Call any time.", 4000);
      } },
    ] as any, "Marcus — Mud Engineer");
    const dd = () => say("tex", "Tex. Yeah?", [
      { label: "How's the well path?", run: () => { call(); later(() => say("tex", pick(["We're tracking the plan. I'm not going to say 'perfect', because the last time I said that it wasn't.", "A little high, a little right. Nothing a slide won't fix.", "Looking good. The offsets are staying clear of us, if that's what you're asking.", "Pretty close. I've seen worse. I've caused worse."]), [{ label: "Thanks, Tex", cls: "green" }] as any, "Tex — on the phone")); } },
      { label: "Rotate", run: () => { call(); g.dd.mode = "rotate"; g.radio("tex", "Rotating.", 3500); } },
      { label: "Slide", run: () => { call(); g.dd.mode = "slide"; g.radio("tex", "Sliding. It's slow, but it's pointed the right way.", 4500); } },
      { label: "Oscillate", run: () => { call(); g.dd.mode = "osc"; g.radio("tex", "Oscillating. The string's going to wiggle.", 4500); } },
      { label: "Never mind", cls: "alt", run: () => { call(); g.radio("tex", "Alright.", 3000); } },
    ] as any, "Tex — Directional Driller");
    const mudLine = () => "Mud's " + s.mw.toFixed(2) + " in, headed for " + s.mwTarget.toFixed(2) + " ppg.";
    const back = (text: string) => later(() => say("boone", text, [{ label: "Anything else?", cls: "alt", run: () => later(derrick) }, { label: "That's all", cls: "green" }] as any, "Grub — on the phone"));
    const weigh = (d: number) => {
      call();
      if (d > 0 ? s.mwTarget >= 17 : s.mwTarget <= 8.4) { back(d > 0 ? "That's as heavy as I can mix it, boss." : "Any lighter and it's just water, boss."); return; }
      s.mwTarget = Math.round(Math.max(8.4, Math.min(17, s.mwTarget + d)) * 100) / 100; g.sim.addCost(d > 0 ? 30000 * d : 1000);
      back((d > 0 ? "Mixing barite. " : "Cutting it back with water. ") + mudLine() + " Takes a bit to circulate round.");
    };
    const derrick = () => say("boone", "Grub. I'm at the pits.", [
      { label: "Raise MW +0.2 ($6k)", run: () => weigh(0.2) },
      { label: "Raise MW +0.5 ($15k)", run: () => weigh(0.5) },
      { label: "Lower MW −0.2 ($1k)", run: () => weigh(-0.2) },
      { label: "Send an LCM sweep ($5k)", run: () => { call(); const no = g.sim.sweep(); back(no ?? "Sweep's going down. Thirty pounds a barrel. Watch your returns."); } },
      { label: "What's the mud doing?", run: () => { call(); back(mudLine() + " " + s.lcm.toFixed(0) + " lb of LCM in it, " + Math.round(s.pit) + " barrels in the pits."); } },
      { label: "Never mind", cls: "alt", run: () => g.radio("boone", "Alright. Back to it.", 3000) },
    ] as any, "Grub — Derrick Hand");
    const houston = () => say("brent", "Houston office. This is Brent. Please hold. …Never mind, you're already on. How can I help?", [
      { label: "How is the office feeling about me?", run: () => { call(); later(() => say("brent", g.approval >= 4 ? "Chad used the word 'impressive' in a meeting. He used it correctly." : g.approval >= 2.5 ? "Neutral. Which in Houston is a compliment." : "There's a meeting about you. You're not invited.", [{ label: "Thanks, Brent", cls: "green" }] as any, "Brent — Houston Office")); } },
      { label: "Can I get more budget?", run: () => { call(); later(() => say("brent", "No. The AFE is the AFE. Chad said it with his whole face.", [{ label: "Worth a try", cls: "green" }] as any, "Brent — Houston Office")); } },
      { label: "Never mind", cls: "alt", run: () => { call(); g.radio("brent", "You called Houston to say nothing. We do that every day.", 4500); } },
    ] as any, "Houston Office");
    const hank = () => say("hank" as any, "Hank.", [
      { label: "Where's Old Sixty hiding?", run: () => { call(); later(() => say("hank" as any, g.flags.sixty ? "You got him. I'll never forgive you. Or thank you enough." : "Look for bubbles in the deep end of the pond, past five meters. Drop a deep line right in them. He'll hit hard.", [{ label: "Thanks, Hank", cls: "green" }] as any, "Hank — on the phone")); } },
      { label: "Where's the big buck?", run: () => { call(); later(() => say("hank" as any, "Way down in the thick of the south forest, south and west of the camp. Big as a horse. Don't spook him. He's got a mean streak and thirty years on you.", [{ label: "Thanks, Hank", cls: "green" }] as any, "Hank — on the phone")); } },
      { label: "Want to go hunting?", run: () => { call(); if (g.doneIds.has("hunt")) { later(() => say("hank" as any, "You've got my shotgun. Go on without me.", [{ label: "OK", cls: "green" }] as any, "Hank — on the phone")); return; } if (!g.daytime()) { later(() => say("hank" as any, "It's dark. Call me in the morning.", [{ label: "OK", cls: "green" }] as any, "Hank — on the phone")); return; } later(() => { if (!g.startSide("hunt")) g.ui.toast("NOT NOW", "Finish what you're on first."); }); } },
      { label: "Never mind", cls: "alt", run: () => { call(); g.radio("hank" as any, "Hmph.", 3000); } },
    ] as any, "Hank — The Landowner");
    const armOn = () => !!(g.active && g.active.m.id === "armageddon") || g.stack.some((r) => r.m.id === "armageddon") || g.astMode;
    const president = () => {
      call();
      const arm = g.active?.m.id === "armageddon" ? g.active : null;
      // taking the briefing on the cell counts as answering: it moves the job on, and that brings the shuttle down
      if (arm && arm.i === 0) { g.ui.closePanel(); arm.m.steps[0].act?.(() => { if (g.active === arm && arm.i === 0) g.stepDone(); }); return; }
      if (arm && arm.i === 1) g.finale.callShuttle();   // (does nothing if it is already on its way or down)
      say("president","This is the President. I'm told you're the best Company Man we have. I'm told a lot of things. How are you holding up?", [
      { label: "What am I supposed to do now?", run: () => later(() => { const st = g.active ? g.active.m.steps[g.active.i] : null; say("president", g.astMode ? "Drill that hole, son. Harry knows the rock. Listen to Harry." : st ? "Right now: " + st.text + ". The fate of the planet is on a very strict schedule." : "Stay by your phone. Stay brave.", [{ label: "On it, sir", cls: "green" }] as any, "The President — on the phone"); }) },
      { label: "Is the world really ending?", run: () => later(() => say("president", pick(["It's an asteroid the size of Texas. We checked with Texas. They said not to.", "I've been told it's a 'planet-ending event.' That's the technical term. I asked for a better one.", "Not if you do your job. No pressure. Some pressure. A lot of pressure."]), [{ label: "Understood", cls: "green" }] as any, "The President — on the phone")) },
      { label: "Never mind", cls: "alt", run: () => g.radio("president", "Good luck out there. The whole world is… very behind you. At a distance.", 5000) },
      ] as any, "The President");
    };
    const rusty = () => { call(); say("rusty", "Rusty's Fuel. How bad is it out there?", [
      { label: "Send 4,000 gal ($14k)", cls: "green", run: () => g.orderSupply("fuel") },
      { label: "How are we on diesel?", run: () => later(() => say("rusty", "You're showing " + Math.round(s.fuel).toLocaleString("en-US") + " gallons. " + (s.fuel < 1800 ? "I'd have called me yesterday." : "You're alright for now."), [{ label: "Back", cls: "alt", run: () => later(rusty) }, { label: "Thanks, Rusty", cls: "green" }] as any, "Rusty — on the phone")) },
      { label: "Never mind", cls: "alt", run: () => g.radio("rusty", "Alright. I'll be at the truck stop.", 3500) },
    ] as any, "Rusty — Diesel"); };
    const wanda = () => { call(); say("wanda", "Wanda's Water Hauling. We deliver wet or it's free.", [
      { label: "Send 500 bbl ($4k)", cls: "green", run: () => g.orderSupply("water") },
      { label: "How are we on water?", run: () => later(() => say("wanda", "Frac tanks have " + Math.round(s.fracBbl) + " barrels, pits have " + Math.round(s.pit) + ". " + (s.fracBbl < 150 || s.pit < 250 ? "Hon, that's low." : "You're fine, hon."), [{ label: "Back", cls: "alt", run: () => later(wanda) }, { label: "Thanks, Wanda", cls: "green" }] as any, "Wanda — on the phone")) },
      { label: "Never mind", cls: "alt", run: () => g.radio("wanda", "Call before you're dry, not after.", 3500) },
    ] as any, "Wanda — Water Hauler"); };
    const mom = () => { call(); const first = !g.flags.momCalled; g.flags.momCalled = true; if (first) g.gain(0, 4); say("mom" as any, first ? "Oh, honey! Are you wearing your hard hat? Have you eaten? You sound tired. I'm proud of you. Call your father." : pick(["Are you wearing a hard hat? Don't lie.", "I saw an oil rig on the news. Was that yours?", "Your sister's having a baby. Or a dog. I'll call you back.", "Don't work too hard. Work a normal amount."]), [{ label: "Love you, Mom", cls: "green", run: () => { if (first) g.ui.toast("+4 MORALE", "Mom is proud of you."); } }] as any, "Mom"); };
    menu();
  }

  // ---------------------------------------------------------------------------------------------- per frame
  update(dt: number) {
    const g = this.g, p = g.player; this.cool -= dt;
    const show = g.started && !g.astMode && !g.flags.finish && !g.veh.riding;
    // the item bar: your hands, the phone and the shotgun down the right side. Click one to take it out (a second click on the phone calls)
    const names: Record<Held, string> = { none: "HANDS", phone: "PHONE", shotgun: "SHOTGUN", rod: "FISHING ROD", wedge: "SAND WEDGE", driver: "DRIVER" };
    const touch = document.body.classList.contains("touch");
    const useName = this.held === "phone" ? "CALL" : this.held === "shotgun" ? (this.huntOk() ? "FIRE" : "NOT HERE") : this.held === "rod" ? "CAST / REEL" : this.held === "wedge" || this.held === "driver" ? "SWING" : "";
    const html = show && touch ? `<button type="button" data-cycle><small>TAP TO SWITCH</small>${names[this.held]}</button>` + (useName ? `<button type="button" data-use>${useName}</button>` : "") : show ? this.slots().map((s) => `<div data-s="${s}" style="cursor:pointer;padding:6px 10px;background:rgba(10,16,24,.88);border:2px solid ${this.held === s ? "#f4c04a" : "#3a4a62"};opacity:${this.held === s ? 1 : 0.75}">${this.held === s ? "▶ " : ""}${names[s]}${this.held === s && s === "shotgun" ? (this.huntOk() ? " · click to fire" : " · not here") : this.held === s && s === "phone" ? " · click to call" : this.held === s && (s === "wedge" || s === "driver") ? " · click to swing" : ""}</div>`).join("") + `<div style="font-size:10px;opacity:.75;text-align:center"><kbd>Q</kbd> or wheel to switch</div>` : "";
    if (this.bar.dataset.h !== html) {
      this.bar.dataset.h = html; this.bar.innerHTML = html; this.bar.style.display = html ? "flex" : "none";
      this.bar.querySelectorAll("kbd").forEach((k) => ((k as HTMLElement).style.cssText = "background:#f1f4f7;color:#111;padding:1px 5px;border-radius:3px;font:700 11px ui-monospace,Consolas,monospace"));
      const cyc = this.bar.querySelector<HTMLElement>("[data-cycle]"), use = this.bar.querySelector<HTMLElement>("[data-use]");
      if (cyc) cyc.onclick = () => { if (!g.paused && !g.ui.panelOpen && !g.outskirts.isFishing()) this.cycle(1); };
      if (use) use.onclick = () => this.use();
      this.bar.querySelectorAll<HTMLElement>("[data-s]").forEach((el) => { el.onclick = () => { const s = el.dataset.s as Held; if (this.held === s && s === "phone") this.phone(); else this.setHeld(s); }; });
    }
    const club = this.held === "wedge" || this.held === "driver";
    if (!show && (this.held === "shotgun" || club)) this.held = "none";
    if (this.held === "wedge" || this.held === "driver") this.golf ??= this.makeGolf();
    this.golf?.carry(this.held === "wedge" || this.held === "driver", this.held === "driver"); this.golf?.update(dt);
    // the gun in hand: on the camera in first person, on the body in third
    if (this.held === "shotgun") {
      if (!this.gunBody) { this.gunBody = this.makeGun(); this.gunBody.parent = p.body.root; this.gunBody.position.set(0.19, 1.035, 0.5); this.gunBody.rotation.set(0.13, 0, 0); }   // the stock tucked under the right arm, the hand on its wrist, muzzle a little down
      if (!this.gunCam) { this.gunCam = this.makeGun(); this.gunCam.parent = p.cam; this.gunCam.position.set(0.42, -0.42, 0.75); this.gunCam.rotation.set(0.3, -0.1, 0); }   // resting low at the side
      this.gunBody.setEnabled(p.third); this.gunCam.setEnabled(!p.third);
      p.body.useHand("gun", 0.4);   // forearm forward, holding it against the ribs
      // walking onto the lease with a shotgun out is a safety violation
      const onLoc = Math.hypot(p.pos.x, p.pos.z - 10) < 85 && !g.astMode;
      if (!onLoc) this.gunOnLocation = 0;
      else { if (this.gunOnLocation === 0) { g.sfx.bad(); g.ui.toast("PUT IT AWAY", "A shotgun on location. You have three seconds (Q or the mouse wheel)."); } this.gunOnLocation += dt; }
      if (onLoc && this.gunOnLocation >= 3) { this.gunOnLocation = 0; this.held = "none"; g.sim.addCost(10000); g.sfx.bad(); g.ui.toast("FINED $10,000", "A shotgun out on location. Earl wrote it up. The shotgun goes back under your arm, and into your pocket."); g.radio("earl", "A SHOTGUN? On MY location? That's ten thousand dollars and a safety stand-down. Put it away.", 8000); }
    } else {
      this.gunBody?.setEnabled(false); this.gunCam?.setEnabled(false);
      // the phone in hand: held up in front of you, on the camera in first person and in the hand in third
      if (this.held === "phone" && p.body.elbowR) {
        if (!this.phoneBody) { this.phoneBody = this.makePhone(); this.phoneBody.parent = p.body.elbowR; this.phoneBody.position.set(0, -0.3, 0.07); this.phoneBody.rotation.set(0.5, 0, 0); }
        if (!this.phoneCam) { this.phoneCam = this.makePhone(); this.phoneCam.parent = p.cam; this.phoneCam.position.set(0.17, -0.2, 0.5); this.phoneCam.rotation.set(-0.45, -0.15, 0); }
        this.phoneBody.setEnabled(p.third); this.phoneCam.setEnabled(!p.third);
        p.body.root.rotation.y = p.yaw; p.body.useHand("tally", 0.4);
      }
    }
    if (this.held !== "shotgun") this.gunOnLocation = 0;
    if (this.held !== "phone") { this.phoneBody?.setEnabled(false); this.phoneCam?.setEnabled(false); }
  }
}
