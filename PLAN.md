# RCMH 2: Capital Discipline - integration plan

Status: scaffold done (2026-12-11). Both games build and play under one site. Nothing is pushed anywhere; there is no remote.

## Decisions (from the owner)

- Two separate games on one site: **Drilling** (Roll Coal, Make Hole 2: Company Man) and **Completions** (It'll Frac, starring Floyd). Each stands alone.
- The only thing they share is the **character**, and only as an **option** (opt-in link, not forced). Players can swap back and forth between the halves.
- Where the two overlap, **RCMH's finishing touches win** (toasts, high score screen, items, phone options, desktop controls display, and more). Exception: **keep the overalls from FTFH / It'll Frac.**
- Hub cards read exactly **Drilling** and **Completions**.
- The combined game is named **RCMH 2: Capital Discipline** (drilling and completions are about 80% of a well's capital budget). On the hub title screen it is written **Capital InDiscipline**, with the IN in red and flickering, so it reads as Capital Discipline with something inserted.
- Three high score boards were floated (Drilling, Completions, Both). Tentative: the Both board needs a rule first (see Phase 4).
- Do not push to GitHub yet.

## What exists now

```
apps/hub     the two-card start page, served at /
apps/drill   Drilling, copied from roll-coal-3d @ 1981c31, served at /drill/
apps/frac    Completions, copied from floyd-the-frac-hand/time-travel @ 2dad36b, served at /frac/
api/drill    scores + feedback functions for Drilling   (/api/drill/scores, /api/drill/feedback)
api/frac     scores + feedback functions for Completions (/api/frac/scores, /api/frac/feedback)
```

```
npm install
npm run build        hub, then drill, then frac, all into ./dist
npm run preview      serve ./dist at http://127.0.0.1:4173
npm test             Completions headless tests (8 files, all pass)
npm run typecheck    tsc on all three apps
npm run drift        what changed in the original repos since this copy was made
```

Changes made to the copies so far (nothing else was touched): base paths (`/drill/`, `/frac/`), build output folders, API routes renamed per game, the Completions test-page links made relative, one Babylon version for both (resolves to 9.39.0; they were 9.21 and 9.38 before), `@libsql/client` moved to the root.

The originals keep living where they are. Until cutover this folder is a fork: run `npm run drift` to see what to port. The 2D Floyd game at the root of `floyd-the-frac-hand` is **not** included. `pump-and-pray/` is identical to `floyd-the-frac-hand/time-travel/` as of the copy (src, tests, api, index.html, package.json all matched).

## What the scan found

Sizes: Drilling is 46 source files, 14,294 lines, 4.3 MB with assets. Completions is 51 files, 7,967 lines, 18 MB with assets (the models dominate).

**The engine is already shared by copy.**

| File | Drilling vs Completions |
|---|---|
| audio, builder, chars | byte-identical |
| models | 2 lines differ |
| player | 1 line differs (Floyd's outfit: cream shirt, denim, `overalls` set) |
| npcs | Completions adds the `overalls` option (bib, straps, brass buttons, rolled cuffs, no belt), the championship belt (`setBelt`), and a taller seat for overalls. Drilling has the newer party hat (elastic chin strap); Completions has the older one |

So the engine is cheap to unify: one shared copy, taking Completions' `npcs.ts` additions (overalls, belt) and Drilling's newer hats.

**Completions rebuilt a smaller version of Drilling's HUD.** Its own header says it is "laid out like the drilling game's". That is the main polish gap:

| Surface | Drilling (keep) | Completions (replace) |
|---|---|---|
| Toasts and radio | `ui.ts` (256 lines) | `hud.ts` toast/radio (about 20 lines) |
| Items and phone | `items.ts` (297 lines; live EDR and HoleTruth, contacts) | `hud.ts` `items()` (hands and phone only) |
| Desktop controls card | `keys.ts` (context-sensitive, `/` hides) | none |
| Touch controls | `touch.ts` (133 lines; stick anywhere, portrait and landscape rules) | `world/touch.ts` (45 lines) |
| High score screen | `scores.ts` + `titlemenus.ts` (signatures, local fallback, unposted-score warning) | `menu/menus.ts` (basic table; it already has the crumpled-feedback animation ported) |
| Achievements | about 52 achievements, hat unlocks, "includes a hat" toasts | about 25 achievements, 14 gear items (`gear.ts`) |
| Hat icons | `haticons.ts` | none |
| Graphics quality setting | `graphics.ts` | none |
| Tutorial | `tutorial.ts` | none |
| End-of-run report card | `report.ts` | partial (stage review) |
| Save slots | 3 slots, replace-confirm, "you beat this one" flow | 3 slots, replace-confirm |

Things Completions does that Drilling does not: pixel-art title scene, story cards, the four role mini-games (wireline, manifold, pumps, sand), the volcano finale, side jobs, the pumping-hours belt.

**Storage keys** (browser storage is per site address, not per path, so one site can share them):

- Drilling: `rcmh2.save.v1` (slot 1), `rcmh2.save.v1.2`, `rcmh2.save.v1.3`, `rcmh2.ach`, `rcmh2.gear`, `rcmh2.wins`, `rcmh2.name`, `rcmh2.localscores`, `rcmh_gfx`.
- Completions: `pp.slot1` to `pp.slot3`, `pp.scores`, `pp.feedback`, `pp.best`, `pp.ach`, `pp.sites`, `pp.wear`.

**Database.** Same Turso database variables (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`) for both, separate tables: `roll_coal_scores` and `roll_coal_feedback` (Drilling, lowest cost wins), and Completions' own score and feedback tables (highest total wins).

**Other findings**

- Both games already load models through `import.meta.env.BASE_URL`, which is why sub-path hosting worked with no code changes.
- Both have a `HoleTruth`: Drilling's made-up analytics app, and Completions' main treatment screen. Same name, different jobs. Decide whether that is a deliberate shared joke (the same vendor's software) or one needs renaming.
- Drilling's main bundle is over 500 kB after minification and warns on build. Splitting it matters more once the hub sits in front of two games.
- The "SUBMIT FEEDBACK" title button text overflows its button at about 800 px wide in both games.

## Phases

**Phase 0. Scaffold (done).** One site, hub at `/`, games at `/drill/` and `/frac/`, tests and builds pass, both games start and load their models under their paths.

**Phase 1. Shared code, in this order.** Create `packages/shared` and move things in one surface at a time. After each, build, run `npm test`, and compare screenshots of both games.

1. **Done (2026-12-11).** Engine: `packages/engine` (`@rcmh2/engine`) now holds audio, builder, chars, models, player and npcs (with overalls, belt and the new party hat). Both games import it as `@rcmh2/engine/<file>`. Each game still chooses its own look and assets: `new Player(scene, canvas, colliders, look)` takes the player's outfit (Floyd's overalls for Completions, the drilling hand by default) and `Kit.load(scene, base, files)` takes the list of models to load (Completions loads only `human_parts`). Both games build, type-check and play; the Completions tests pass.
2. UI kit from Drilling (`packages/ui`, `@rcmh2/ui`). **Toasts, radio messages and the district banner are done (2026-12-11):** `Hud` in `hud.ts` and the look in `hud.css`, used by both games (Completions gets the Drilling toast, radio box and phone layout; radio messages without a portrait get a colored square with a letter; `--radio-bottom` moves the radio box until the shared key card exists). **The menu pop-up styles, the feedback form (with the crumple-and-trash animation) and the score table with signatures are done too (2026-12-11):** `overlay.ts`, `feedback.ts`, `board.ts` and `menus.css`. Each game keeps its own score data and columns and passes them to `renderBoard`; each game gives `openFeedback` its own endpoint and browser-storage backup key. The feedback form is the Completions version (galvanized can with a slamming lid), which was the better of the two. Offline, both games now keep the note in this browser and say so, where Drilling used to show an error. Both title screens also got a MAIN TITLE button that returns to the hub. The pixel-art drawing helpers moved to `packages/ui/src/pixelart.ts` (the Completions job cards import them; Drilling's `cards.ts` and `story.ts` still carry their own copies to merge later), and the hub cards now show pixel-art scenes of a rig and a frac truck drawn with them.
3. Controls. **The desktop key card is done (2026-12-11):** `keycard.ts` and `keycard.css` in `packages/ui`; each game gives it its own cards and says which applies (Drilling keeps its ten; Completions has On foot, Your truck and Drone, and the radio now sits above it). **Touch controls and the phone layout are done too (2026-12-11):** `touch.ts` and `touch.css` in `packages/ui` (Drilling's controls; the steering strip, lift buttons and hint are optional elements) and Completions' phone HUD rebuilt in the Drilling arrangement: pause top center, goal top left, figures top right, held item above RUN, big round USE / JUMP / RUN / CAM, the radio under the goal. Each game gives `TouchControls` a small host (`interact`, `togglePause`, `nearestLabel`). Checked in portrait and landscape on emulated phones, plus a stick drag and the pause button; not yet tried on a real phone, and Completions has no driving pedals (its truck still drives with the stick).
4. Items and phone. **The portrait painter is shared (2026-12-11):** `packages/ui/src/portraits.ts` paints a face, hair, hat and clothes from a spec; each game registers its own cast (Drilling's in `apps/drill/src/portraits.ts`, Completions' in `apps/frac/src/cast.ts`, 19 people), so the Completions radio and phone contacts now show painted portraits instead of colored letters. Already near parity: the handset-style phone with a contacts list and a live panel (Completions copied Drilling's layout earlier), and the held-item bar (restyled with the touch layout). **Deliberately not shared:** Drilling's `Items` class (the shotgun, fishing rod, hunting rules and 3D phone model are game-specific) and the phone's live panel (Drilling's is the HoleTruth analytics app with tabs; Completions' live panel is its own pumping numbers, and its real HoleTruth is the main screen).
5. Pause screen. **The pause screen styles are shared (2026-12-11):** `packages/ui/src/pause.css` (the green-framed box, title, status lines, tab grid, rows, buttons; scoped to `#pause`), and Completions' pause pages are rebuilt in the Drilling layout: the status line and current job at the top, a 3-column tab grid, rows with a marker, title, line and state, an `n / m` count on each page, the controls page as a key list. Both games checked on desktop; Completions also on a phone size. **Also done (2026-12-11):** the hat icons moved to `packages/ui/src/haticons.ts` (a hard hat can take its own colors, plus a belt icon), Completions' gear page is now Drilling's hat grid with icons and locks, and its achievements page shows progress bars for the countable ones (wireline stage 15 and 50, manifold stage 10, pump row stage 15, sand trucks stage 12, a streak of 25, seven side sites). Bars appear once the job that unlocks the achievement has been reached, as the names do. The graphics quality setting is a no-op in Drilling today (forced to LOW, button hidden), so there is nothing to share there.
- **Done (2026-12-11): one hat and gear catalog.** `packages/ui/src/gear.ts` lists all 20 things you can wear. Drilling's 14 hats plus Completions' crown, ball cap, gold, red and chrome hard hats and the belt. A hat that exists in both games is one item with two ways to win it: the cone (Hard Hat Harry or Sightseer), the beanie (Kill Switch or Gears Noticed), the cowboy hat (Hank's Wingman or Whole Hitch), the space helmet (Pew Pew or Saved West Texas), the sombrero (Taco Tuesday or Never Ran Dry), the party hat (Zero Harm or Steady Hand) and the tinfoil hat (Dead of Night or Reviewed By Legal). The two caps stay separate (Roll Coal Trucker Cap, Stanolind Ball Cap). Each game reads the other's saved achievements (`rcmh2.ach`, `pp.ach`), so a hat won in one shows as yours in the other, and a locked item says how to get it in either game. Drilling's hat page is now HATS & GEAR (it can wear the belt and the colored hard hats too); Completions' gear page lists the same 20. What is worn is still saved per game (`rcmh2.gear`, `pp.wear`); Completions' old saved ids are mapped (white to the company hard hat, cap to the Stanolind cap, ash to the space helmet). Names for the merged hats use Drilling's wording, easy to change in the catalog. The Completions tests check the catalog against its achievements.
6. Tutorial and end-of-run report card. **Done (2026-12-11):** `packages/ui/src/tutorial.ts` (+ `tutorial.css`) is the shared first-run guide (look, walk, run are common; each game adds its own use-something and closing steps). Completions had none and now has one (key `pp.tutorial.done`, starts on a new game only). `packages/ui/src/report.ts` (+ `report.css`) is the shared review sheet; Drilling's Houston review uses it unchanged, and Completions gets its own review (`apps/frac/src/review.ts`: Cost, Safety, Crew, Main jobs, Side jobs, with a headline, worst moment, best call and a quote) at the top of the End of shift panel. Completions also exposes `window.__game` for checking, as Drilling does. Phase 1 is complete.

**Phase 2. Shared character (optional). Built 2026-12-11 except signature:** `rcmh2.profile` holds linked, worn hat, belt and name (`packages/ui/src/gear.ts`, `profile`). **Decision (2026-12-11): it is always on, not an option, so there is no hub switch.** The first read starts the record from the game played last. Both games read and write it for hat, belt and the name on the high-score form. Signature stays per run (it is drawn at sign-in). A game already open in the hub picks the change up on its next gear action (Drilling within a second). Original plan: One profile record (`rcmh2.profile`: name, signature, worn hat, belt, overalls) read by both games when the player turns on "use my character in both halves" on the hub. With it off, each game keeps its own. Migrate `rcmh2.gear` and `pp.wear` into it on first run. Achievements stay per game; the character screen shows both lists.

**Phase 3. Hub features. Built 2026-12-11:** a save summary line on each card (`packages/ui/src/saves.ts` reads both games' saves), a CONTINUE button for the newest unfinished save in either game (the hub opens that game and sends `rcmh2:continue` with the slot once it is awake), the character badge (hat, belt, name), HIGH SCORES (a pop-up with a tab per game) and FEEDBACK (goes to the Drilling table, marked rcmh2-hub), and PLAY COMPLETIONS / PLAY DRILLING on each pause menu and end screen (`rcmh2:switch`; only shown inside the hub, and nothing is lost because the game just sleeps). Not checked: phone layout beyond a narrow window, and the online boards (the static preview has no API). Original plan: A "continue last played" button, a one-line save summary on each card (day and depth, or stage), the character badge, high scores and feedback, and "Switch to the other half" on each game's pause menu and end screen. Keep the card labels as plain Drilling and Completions.

**Phase 4. Scores. Built 2026-12-11 with a proposed rule (the owner can change it):** the Drilling and Completions boards stay in their own tables, so no `game` field was needed. The Both board is a third table (`api/both/scores.ts`, `rcmh_both_scores`, highest combined total wins). **Revised (same day): the two games score differently (Drilling's internal score runs 0 to about 1,300 and is never shown; Completions totals reach tens of thousands), so the combined score is not a sum.** The server ranks each half against that game's own board at posting time (Drilling: lowest cost; Completions: highest points), as the share of existing runs beaten, and the combined score is the two shares added, scaled to 0 to 1,000. The client sends only the raw results (Drilling cost, Completions total). The rule: a combined run is one finished Drilling well plus one finished Completions shift by the same character, posted together from the hub. Each game leaves its finished run in `rcmh2.campaign` when its end screen comes up (`packages/ui/src/campaign.ts`; a newer run replaces an older one); when both are present the hub shows POST COMBINED SCORE, and posting uses both runs up, so the next combined score needs two new runs. Combined score = Drilling points + Completions points (the server adds them, so the client cannot send a bigger total). The hub high-scores pop-up has a BOTH tab. Not checked online (no API in the static preview). Original plan: Add a `game` field so the boards are Drilling, Completions and (maybe) Both. The Both board only exists if there is a rule that stops people adding their best two scores: for example only a run where the same character drilled and then completed in one session. Until that rule exists, hide the tab.

**Phase 5. Deploy. DONE 2026-12-11:** the owner chose to take over the existing `rcmh2` Vercel project (rcmh2.vercel.app, repo beaubromley/roll-coal-3d, same database env vars). The combined site was pushed to that repo's main as one fast-forward commit on top of the old Drilling history (no force), and it deployed as production deployment dpl_CiDe1BigAbEkQQhE5okvPEeG29mJ. Verified live: hub, /drill/, /frac/, both APIs, the real Completions board loads. Saves are unchanged (same address and keys). The old live Drilling build is deployment dpl_A15cUUiNUfVUe8x8Fm8eZU5rxhfd if a rollback is ever needed. The ftfh project is to be deleted by the owner (Vercel only gives a link). Original plan: A new Vercel project, environment variables copied, hub at the root and games under `/drill/` and `/frac/`. To keep existing saves, serve it from the **same address** the Drilling game uses today, because saves live under the site address. A new address means every player's saves vanish. Add redirects so old links land in the right place.

## Open questions for the owner

1. Is Completions' arcade-style (pixel title, orange type) meant to stay visibly different from Drilling's (blue neon title), or should the shared UI kit make them look like one family?
2. Does "share the character" include achievements, or only name, signature, hat and gear? (Assumed: not achievements.)
3. HoleTruth in both games: deliberate shared joke, or rename one?
4. Which existing address should the combined site take over, and when (Phase 5)?
5. What counts as a legitimate Both run, if there is a Both board?

## Known issues in the copies (not fixed yet)

- (Fixed) The title-screen button label overflow: long labels now widen their button.
- The Completions title screen cuts off "IT'LL FRAC" on narrow screens (seen at 560 px wide).
- (Fixed) `apps/frac/PLAN.md` was stale; it is now `docs/archive/frac-PLAN-original.md`.
- In `npm run preview`, `/api/*` answers with the page instead of JSON (there are no functions in a static preview). Both games treat that as "board not reachable" and fall back to this browser's scores, which is the intended behavior.

## Story and mission cards: comparison (2026-12-11)

- **Story intro cards are at parity.** Drilling has 5 slides (boardroom, contract, rig, you), each with a deadpan caption. Completions has 7 slides (Tulsa 1947, Klepper No. 1 with Floyd and the team, and so on) and a "based on real events" line. Completions' are drawn at a higher resolution with real characters; no upgrade needed.
- **Mission cards are where Completions is behind.** Drilling's art is 12 detailed scenes: sky gradients with scanlines, layered depth, specific subjects (a deer with antlers, a comet with a tail, a robot, a shark, a laser tower). Completions has 6 main + 7 side + 1 finale scenes (14 in all), mostly flat color blocks with the same stick figure repeated, and a flat three-band sky.
- **Card layout.** Drilling's card has a "MAIN JOB 1 OF 5" label, a large heading, a one-line brief, a "FIRST:" step line and an ESC hint. Completions' card has the brief and a separate how-to that only shows after you start.
- **Fonts:** the owner wants the RCMH lettering kept (Orbitron for titles, Press Start 2P for buttons and menus). The hub subtitle already uses it.
- **Proposed upgrade:** redraw the 14 Completions mission scenes to the Drilling standard (gradient skies, scanlines, layered detail, Floyd in his overalls instead of a generic figure), and move the card to the shared mission card layout with the step line. This is Phase 1 step 2 in the plan above.

## Loading speed (2026-12-11)

- **Measured:** each game ships its own main script of about 5.4 MB (Drilling) and 5.1 MB (Completions), mostly Babylon, plus a 1.4 MB character model that both download. Both games used to fetch their two model packs one after the other, then build the scene, all after you clicked.
- **Done:** the two model packs now download together; the hub starts loading a game in the background while you are on the main title (a hidden frame that finishes loading, builds its scene and then sits still, with no drawing), and picking a card just reveals it. If you pick before it is ready, you see that game's own loading screen for what is left. The game you played last loads first; a desktop then loads the other one quietly, a phone loads only the first until you reach for the other card. Skipped entirely on data-saver or 2 GB devices. The card button says LOADING until its game is ready. The MAIN TITLE button inside a frame tells the hub to close the frame.
- **Done (shared bundle):** the whole site is now one Vite build (`vite.config.ts` at the root, pages in `apps/`, public files in `apps/public/{,drill/,frac/}`), so Babylon and the shared engine and UI land in shared chunks. Before, each game shipped its own ~5 MB script; now the shared chunk is about 4.8 MB, downloaded once and cached, and the game-only code is 0.64 MB (Drilling) and 0.28 MB (Completions). `npm run dev` serves everything on one port; `npm run build` type-checks then builds. Games pass their own asset folder to the model loaders (`Kit.load(scene, base, files)`, `CharKit.load(scene, file, base)`).
- **Next options:** split the biggest game-only code (finale, analytics, the role mini-games) so it loads after the title; check the scene build (`buildRig` / `buildPad`) for work that can wait until after the first frame; a manual chunk for Babylon so its cache entry survives game-only changes.


## Owner answers to the open questions (2026-12-11)

1. One family, one look: Completions should look like Drilling everywhere.
2. Share the character, the achievements and the save slots.
3. HoleTruth stays in both (deliberate shared joke).
4. The address is rcmh2.vercel.app (done).
5. A legitimate Both run is judged by seeing the high scores at the end.

## Next work (planned from those answers)

- **One look:** audit Completions' in-game panels, HUD, phone and job screens against Drilling's; bring them to the shared kit.
- **Shared achievements:** one achievement set across both games (ids do not collide), each pause screen lists both, and either game can unlock either.
- **Shared save slots:** slot N holds one character's run through both halves (to be designed with the owner).
- **Scores at the end (DONE, not yet deployed):** the board pop-up moved into `packages/ui/src/boards.ts`; both end screens have ALL HIGH SCORES and, when a well and a shift are both recorded, POST COMBINED SCORE. The old text:  each end screen shows all three boards (Drilling, Completions, Both) with the combined-score button when both runs are in.

## Completions changes (2026-12-11, after launch)

- The data van shift is now two stages: stage 1 is the zipper on Side A (1H), stage 2 is the simulfrac (3H and 4H), then the finale. Old saves that were in the third stage finish stage 2 instead.
- New achievement Sand Wedge (launch the pickup off a sand pile, in the air at least 0.6 s) unlocks the Sand Hard Hat.

## Loading, redone (2026-12-12)

The hidden-frame preloading is gone: it put two games in one page, left cards stuck on LOADING and errored when switching. The cards are now plain links, each game loads as its own page with its own loading screen, and the hub only asks the browser to fetch the likely game's files into cache. The bigger fault was the bundle: each game page made about 550 requests for tiny Babylon files. `vite.config.ts` now groups Babylon into one file (about 25 to 40 requests a page). A page left open across a deploy reloads once if a file is gone. Switching halves saves the run first; the end screens warn about an unposted score.

## Hats and gear split (2026-12-12)

Drilling unlocks every hat; Completions unlocks everything else, one item to a place (face, neck, back, waist, hands, feet, suit): aviator glasses, gold chain, red shop rag, necktie, well log cape, giant wrench, sand sack, golf club, jetpack, fanny pack, flamingo float, championship belt, work gloves, spur boots, boots on fire, white coveralls. No recolored hard hats. The character is shared, so hats and gear are worn together in both games. Item shapes are in `packages/engine/src/gearparts.ts`, the catalog in `packages/ui/src/gear.ts`.
