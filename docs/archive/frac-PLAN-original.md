# It'll Frac

A satirical 3D frac job in the browser: five-well pad, zipper, simulfrac, a live treatment data engine, side jobs, tangents and one very stupid ending.

Status: plan only. Nothing is built. Cost and operating figures are game values, loosely checked against published sources. No real companies, wells, vendors or people.

---

## 1. Name

**It'll Frac.** What everybody on location says right before it doesn't. Tagline: "Pound Sand."

The data app is **HoleTruth**. There is no repo yet. The new name has not been searched for conflicts.

---

## 2. The pitch

A frac is six things happening at once, loudly.

- **Core feeling:** spinning plates at 9,000 psi. While you pump one well, wireline is on another, sand trucks are late, pump 7 is leaking and the VP wants to know why you are not simulfracking.
- **Core loop:** pump a stage, call the flush, swap wells, keep the next one ready, put out whatever is on fire.
- **Player:** the consultant, the one person on location who gets blamed for all of it.
- **The job:** five wells, 10,000 ft of lateral each, all plug and perf, **$20 million** for the lot.
- **Length target:** about 70 minutes for the main story, plus about 20 for the two big side jobs. These are targets to tune, not measurements.

### Its own game, same feel

It'll Frac is a separate game in a separate repo. Someone who played the drilling game should feel at home within a minute, and then meet nothing they have seen before.

| Feels familiar | All new |
|---|---|
| Walking and driving an open location in first or third person | Pad and equipment |
| Deadpan radio chatter with portraits | Cast, story and jokes |
| Big job banner and waypoint pins | The jobs themselves |
| A phone you actually use and a live data app | The data engine and its screens |
| Side jobs that turn up as you go, toys and collectibles | Stickers, finale |
| An office report card and a lowest-cost leaderboard | A $20 million, five-well target with job days tracked |
| The same people models | New names, jobs and outfits |
| Sign in at the start, and your signature rides to the leaderboard | Bernice's gate |

### Opening slides

1. "Houston. A brand-new operator where every executive is an AI agent. They drilled five wells and spent all the money."
2. "Getting it back means fracking them. The executives would like this done by Friday."
3. "They then read half of an article. Now they want zipper, simulfrac and synergy."
4. "Five wells. Twenty pumps. One consultant. It'll frac."

### Sign in

Before anything else you walk to the gate and **sign and initial Bernice's sheet**. That signature is kept and shows beside your name on the high-score board at the end. Bernice: "In the box. Not near the box."

### Style rules

American spellings. No emojis. Short pop-ups. Deadpan, never mean to real people. Phone portrait is a first-class screen. No "wing it" shortcuts: every job gets done.

---

## 3. Cast

| Who | Job | Bit |
|---|---|---|
| **Buck** | Frac supervisor (the treater) | Has not blinked since stage 4. Only speaks in understatement. |
| **Preston** | Frac engineer, 26 | Has a model. The model shows two perfect wings. He has never seen the rock. |
| **Boomer** | Wireline engineer | "We're on depth," in a tone that means "probably." |
| **Gears** | Pump mechanic | "It isn't leaking. It's packing. Leaking is when it gets on me." |
| **Dusty** | Sand coordinator | The trucks are always twenty minutes out. |
| **Smoothie** | Runs the blender and babies the spare | Do not ask for a margarita again. |
| **Red** | Accumulator operator | Colorblind. The handles are color-coded. Everybody calls him Red, and he has taken our word for it. |
| **Hook** | Crane operator | Lowers the lubricator like a sleeping baby, onto the wrong well. |
| **Doc** | Runs the friction reducer row | Not a doctor. Has never corrected anybody. |
| **Puddles** | Water transfer | Earned the nickname. Will not say how. |
| **Fumes** | Gas and diesel | Swaps a gas trailer with four seconds to spare, on principle. |
| **Mrs. Pettibone** | Landowner | Retired math teacher. Owns the old well next door and grades your plots in red ink. |
| **Bernice** | Gate guard | Makes you sign and initial. Writes your name down again when you go back for a glove. |
| **Houston AI** | The operator's executives, all AI agents, as in the drilling game. The operator has no name | Says "Great insight!" Wants it simulfracked. |
| **Big Al's Pressure Pumping** | Your service company: fleet and gas | One Big Al. Many invoices. |
| **Zero-ish Completions** | Rival across the fence | All-electric fleet. The electricity comes from diesel generators behind a hay bale. |

---

## 4. Pad layout

![Pad layout](layout.svg)

The map is drawn from `layout.json`, which the game can load directly, so the drawing and the world never disagree. Redraw and check it with `node tools/draw-layout.cjs`. The check covers overlaps, anything parked on the road, non-iron gear inside a red zone, and gun trailer and camp distances.

The pad is 132 m by 194 m, arranged like a real spread and squeezed down so that nothing on location is much more than 10 seconds' run from the data van.

### Why things are where they are

- **Supply at the far end:** sand, water and chemicals feed the blender from the north.
- **Two banks of pumps** run down a central spine of iron from the blender to the wells: an A side (west) and a B side (east), each with its own bank, missile and manifold, both fed by one blender.
- **The wellheads carry on in that same line,** north to south: 5H nearest the pumps, 1H nearest camp.
- **Both manifolds run along the east side of the trees,** with the accumulators and data van beyond them.
- **A crane on each side** of the well row, and wireline units at the south end running cable back up it.
- **Further south:** laydown, shops and camp.
- **Pump-down on the west,** beside the wells, with its own tanks, because the main fleet is busy.
- **Data van east of the trees,** at least 5 m clear of every red zone, with a window on the trees.
- **Gas trailers on the east,** beside the pumps they feed.
- **Gun trailer alone in the southwest,** 61 m from the nearest well and across the road from everything.
- **Wind from the south:** gate and camp are upwind, the flare is downwind.
- **One-way truck loop:** in at the gate, up the east side (gas), across the top (sand), down the west side (chemicals and water), back past camp.
- **Nothing is quite mirrored,** and there are pickups wherever somebody left one.

### Areas

Coordinates are meters from the middle of the wellhead row; +z is north.

| Area | Where | What is there | What you do there |
|---|---|---|---|
| Wellheads | x 0, z -18 to 18, 9 m apart | 1H to 5H trees, each painted its own color | Grease, check, watch the lubricator |
| Manifolds | x 2 to 7, beside the trees | A feeds 1H, 3H and 5H; B feeds 2H and 4H | See which leg is live |
| Missiles and pumps | z 24 to 58 | Two banks of 10 pumps, a missile each | Listen, tag out, swap in a spare |
| Blender | z 62 to 66 | One blender with two discharges, a parked spare, water boost pump | Clear it, swap to the spare |
| Sand | North | Two silo banks, belts meeting at one junction, sand truck drop | Read levels, break a bridge |
| Water and chemicals | Northwest | One big domed tank, friction reducer trailers, totes, acid | Gauge, bucket test |
| Gas and diesel | East | Six Big Al gas trailers, pressure skid, diesel backup | Read the gauge, call Fumes |
| Pump-down | West of the wells | Six pumps and their own tanks | Keep wireline fed |
| Accumulators | East of the manifolds | One set for 1H + 2H, one for 3H, 4H and 5H | Watch Red |
| Cranes and wireline | Cranes beside the wells, wireline south | Two cranes at the wells, two wireline units set back, lubricators, tool bench | Pump down, move a lubricator |
| Data van | East of the wells | Data van, drone pad | Pump the job, fly |
| Laydown and shops | Southeast | Spare valves and lubricators on stands, shop trailers | Find parts |
| Camp | Southwest | Crew, your trailer, safety, porta-johns, parking | Phone, sleep, stickers |
| Explosives | Far southwest | Gun trailer | Arm guns |
| Flowback | East edge, drillout only | Separator, tanks, flare | Bring the wells on |

Off the pad: Mrs. Pettibone's old well (east, 250 m), Zero-ish Completions (west), the frac pond (northwest), the sand mine road (north) and the lease road to the gas station (south). A red dirt berm runs down the east edge.

### Zones that switch on and off

| Zone | Live when | What it does |
|---|---|---|
| Iron (pumps and missile) | Anything is pumping | Walking in is an incident |
| Both manifolds | Anything is pumping | Same |
| Pump-down iron, from the pump-down pumps to the wells | Pumping down | Same |
| One 5.5 m by 7 m box per tree | That well is being pumped | The well next door stays workable, which is the whole point of a zipper |
| Radio silence, 30 m around the wireline well and gun trailer | Guns armed | Phone locks, radios quiet |
| Crane swing | Crane moving | Stand clear |

### Getting around

| Trip (straight line) | Run time |
|---|---|
| Your trailer to data van | 8 s |
| Data van to the nearer accumulator set | 1 s |
| Data van to the nearer wireline unit | 5 s |
| Data van to the farther wireline unit | 6 s |
| Data van to the blender | 5 s |
| Data van to the pump-down pumps | 6 s |
| Data van to sand | 7 s |
| Data van to gun trailer | 9 s |

Detours around red zones add a few seconds. While the fleet is pumping, east and west connect only **south of the wells** or **north past the blender**. That is deliberate: when something breaks on the far side, you have to pick a way round. A side-by-side parked at your trailer covers the long trips.

### The pad changes with the job

| Phase | What is on it | Feel |
|---|---|---|
| Prep | Five capped wellheads, tanks filling, painted spot marks | Empty and windy |
| Rig In | Equipment drives in; you back two pumps onto their marks; the iron rack empties | Busy |
| Frac | Everything on the map | Red zones, dust, engines |
| Night | Same gear | Light plants and glowing screens |
| Finale | The pad strapped to an asteroid, hoses floating, a crack creeping around it | Low gravity |
| Drillout | Pumps, sand and blender gone; coil unit replaces wireline; flowback gear appears | Quiet and hissing |

### Inside the buildings

- **Data van** (5 m by 13 m): two sets of stairs, a slide-out toward the trees and a roof full of air conditioners. Inside: screen wall, window on the wells, Buck's chair in the middle, yours beside it, Preston's at the far end with the model, coffee, and the pad timeline on a whiteboard.
- **Accumulators:** a bank of bottles and one handle per well, painted to match its tree.
- **Your trailer:** phone, HoleTruth computer, bunk (sleep to skip ahead), sticker drawer, a worse chair.
- **Safety trailer:** sign-in sheet, stand-down huddle, red zone map.
- **Wireline cab:** winch seat with depth, speed and tension.

### Drawing it without melting phones

One pump model drawn 20 times, simple shapes for far gear, interiors shown only when you are close, and light pools painted on the ground in place of six real lamps.

## 5. The job

All **plug and perf**. A five-well pad for the AI-run operator.

| Item | Game value |
|---|---|
| Wells | Five horizontals, 1H to 5H |
| Lateral | 10,000 ft each |
| Landing zone | The Lower Letdown Shale (invented), about 7,400 ft TVD and 18,200 ft total measured depth |
| Stages | 50 a well at 200 ft. **250 in all** |
| Perforations | 8 clusters a stage, 40 holes |
| Plugs | 49 a well, 245 in all. The toe stage uses a toe sleeve |
| Sand | 400,000 lb a stage (2,000 lb per ft), ramped 0.25 to 2.0 ppa. 100 million lb in all |
| Water | 9,000 bbl a stage (45 bbl per ft). 2.25 million bbl in all |
| Rate | Zipper: 90 bpm into one well. Simulfrac: 160 bpm split, 80 into each |
| Treating pressure | About 10,500 psi at design. Pumps kick out at 12,500. Pop-off 14,000 |
| Pumps | 20 on location. Zipper needs about 10, simulfrac about 17 |
| Blender | One, with two discharges, plus a parked spare |
| Wireline | Two units and two cranes |
| Pump-down | Six pumps with their own tanks |
| Accumulators | Two sets: 1H + 2H, and 3H + 4H + 5H |
| Fuel | Natural gas from six trailers, diesel as backup |
| Clock | Hand-run stages: 1 second of play = 1 minute, so about 100 seconds a stage |

### The plug and perf cycle

Every stage after the toe, on every well:

1. Wireline pumps the plug and guns down the lateral.
2. Set the plug.
3. Pull up and shoot each cluster.
4. Pull out and close the well in to wireline.
5. Drop the ball and pump it onto the plug. Watch for the pressure bump when it seats.
6. Frac, flush, shut down.

Then the next stage up the hole, toe to heel. The toe stage is the odd one: a toe sleeve opens with pressure and gives you somewhere to pump, when it feels like it.

### Zipper versus two-well simulfrac

| | Zipper | Two-well simulfrac |
|---|---|---|
| Wells being pumped | One | Two, from one fleet |
| Meanwhile | Wireline plugs and perfs the next well | Wireline plugs and perfs two other wells |
| Rate | Everything into one well (90 bpm) | Split (80 bpm each, 160 total) |
| Wireline and cranes | One of each keeps up | Two of each |
| Surface iron | One pumping path | A pump bank, missile and manifold for each well |
| Blender | One | Still one, feeding both sides from two discharges. Some crews use two |
| Horsepower, sand, water | Baseline | At least 25% more horsepower; sand and water go much faster |
| Stages a day (game) | About 8 | About 14 |
| Data van | One plot | Two plots, one supervisor, twice the noise |
| One well screens out | Pumping stops | Shut that side in and keep pumping the other |

In a zipper the fleet never waits on wireline: it swings to the other well. Simulfrac does the same trick with **pairs**.

What this is based on: simulfrac being typically about 30% faster and 3 to 6% cheaper when each well still gets a comparable rate ([OGJ](https://www.ogj.com/drilling-production/article/14223163/simultaneous-fracturing-increases-completion-efficiency)), a field case of about 13 stages a day against 8 for zipper, with two wireline units ([JPT](https://jpt.spe.org/double-vision-service-companies-aim-save-shale-dollars-simultaneous-completions)), and at least 25% more horsepower ([JPT](https://jpt.spe.org/simul-frac-gains-momentum-in-us-shale-doubles-completion-speeds)).

### Each side owns its wells, and SynergyBot picks the order

Side A is 1H, 3H and 5H. Side B is 2H and 4H. A pump bank never touches the other side's wells.

A running part of the story: the company's AI, **SynergyBot**, has generated the "optimum" frac order, and nobody can read it.

- Each event arrives as two clues, one a side: "Exactly half of the other Side B well." You decode them and tell Red which wells to line up.
- Every clue can be solved. None should have been written that way.
- Get it wrong and you pump the wrong well: a bill, and the order regenerates to be worse.
- The file name grows all game: `Order 412.final.v7`.
- It reorders itself overnight, reorders itself mid-stage, and once schedules 6H, which does not exist.
- Preston: "It is mathematically optimal. Nobody knows for what." Houston AI: "The AI says so, so."
- Payoff: on the asteroid it recommends fracking the two halves, after the split.

### Five is an odd number

Simulfrac likes pairs, so the pad runs as a rotation:

**1H + 2H together, then 3H + 4H together, then 5H alone as a zipper stage, and repeat.**

Whatever is being pumped, both wireline units have other wells to work, and all five advance toward the heel together. Houston AI: "Why did we drill five?"

### 250 stages without 250 sit-downs

- About **18 pumping events are run by hand**, each with one twist: a hard streak of rock, a late sand convoy, a washed-out valve, Houston AI on speakerphone, a dying friction reducer pump, an offset well waking up, a dust storm, a Zero-ish generator hose across your road.
- Everything else is **fast-forwarded a day at a time**. Buck pumps, the timeline fills in, and problems stop the clock for your call.
- Job days and cost keep counting the whole way, and sit in the top corner with stages done out of 250.

### Campaign

| Part | What happens | New thing you learn | Hand-run events | Play time |
|---|---|---|---|---|
| Side job: **Prep** (optional) | Get the pad and wells ready | See section 8 | none | 10 min |
| 1. Sign In and Rig In | Sign the sheet, spot equipment, make up iron, pressure test | Red zone, hammer unions | none | 6 min |
| 2. Toe Stages | First stages on 1H and 2H | Pumping, flush, ISIP | 3 | 12 min |
| 3. Zipper | 1H and 2H trade places | Plug and perf cycle, manifold, radio silence, timeline | 5 | 14 min |
| 4. Simulfrac | 1H + 2H together while wireline readies 3H and 4H | Split rate, second wireline unit | 4 | 12 min |
| 5. The Full Rotation | All five wells to the heel | Logistics, night, weather, fast-forward | 6 | 16 min |
| 6. Unzip It | Finale | Everything, in the wrong place | | 10 min |
| Side job: **Drillout** (optional) | Mill the plugs, bring the wells on | See section 8 | none | 12 min |

### The money: $20 million

A clean job lands near $18.4 million, which leaves about $1.6 million for trouble.

| Item | How it is charged | Clean job |
|---|---|---|
| Frac spread, fuel and rentals | $470,000 a day: one rig-in day plus about 18 pumping days | $8.93M |
| Sand | $45 a ton, 50,000 tons | $2.25M |
| Drillout | $400,000 a well | $2.00M |
| Wireline, guns and pump-down | $6,000 a stage | $1.50M |
| Water | $0.60 a barrel | $1.35M |
| Flowback | $200,000 a well | $1.00M |
| Chemicals | $3,500 a stage | $0.88M |
| Prep | Flat | $0.30M |
| Plugs | $900 each | $0.22M |
| **Total** | | **$18.43M** |

- **Fuel:** the day rate assumes gas. A day on diesel adds $60,000.
- **Trouble:** every extra day is $470,000. A screenout that needs coil is $250,000 plus the time. A slipped plug is $150,000 plus the time. Three bad days plus one screenout and you are over.
- **Zipper-only, for comparison:** a smaller spread at $320,000 a day, but about 31 pumping days. About $19.7 million, so the rotation wins by a few percent and nearly two weeks.
- **Duration:** about 19 days to rig in and frac, and roughly a month with prep and drillout.

---

## 6. Mechanics

### 6.1 Pumping a stage

Steps: drop the ball and **catch the bump** when it seats, break down the perfs with acid, bring rate up, pump a clean pad, ramp sand, **call the flush**, shut down, **pick the ISIP**. On simulfrac you do it for two wells at once.

Controls are deliberately small: **Rate**, **Sand**, **Friction reducer**, a **Diverter** button, and two big ones: **CUT SAND** and **SHUT DOWN**.

On simulfrac one blender feeds both wells, so there is **one Sand control for the pair**, a **Rate** for each well and a **Clean** button per side that thins just that well. Cutting sand at the blender cuts both.

- **Call the flush:** you must displace exactly the casing volume to the top perf. The number changes every stage. Short leaves sand in the well; long pushes it away from the wellbore. Time slows for this call.
- **Pick the ISIP:** pumps stop, the plot rings with water hammer, you tap where the real shut-in pressure is. Preston disagrees. You outrank him.

### 6.2 Wireline pump-down

You run two things: pump rate and line speed. Keep line tension in the green.

- Too much rate: you pump the tools off the line. Now you are fishing, and not the fun kind.
- Too little: the tools stall in the lateral.
- Count collars to get on depth, set the plug, pull up, fire each cluster at its mark, pull out.
- **Radio silence:** before guns are armed, phones and radios go off. Your phone locks, radio chatter stops, and the game goes eerily quiet. Reaching for the phone is an incident. It never locks the data van screens, so you can keep pumping the other wells. Best interactive safety gag in the game.

### 6.3 Manifolds, accumulators and the color code

Each well has a color: **1H red, 2H green, 3H blue, 4H yellow, 5H purple.** The color follows the well everywhere: tree, manifold leg, accumulator handle, timeline bar and plot trace. A new safety initiative requires valves to be called **by color only**.

The man on the accumulators is **Red**, who is colorblind. There are two sets, 1H + 2H and 3H + 4H + 5H, and he walks between them. The first is red and green. The second has blue and purple, his other bad pair, with yellow in the middle.

- You call the color. Red reaches for a handle. You watch his hand and hit **STOP** if it is headed for the wrong one.
- He mixes up red with green, and blue with purple. He gets yellow every time and is very proud of yellow.
- Your insurance is a **lockout tag:** hang it on the wireline well's handle before a swap. Forget it and the one unforgivable move, opening pressure onto a well with wireline in it, is on the table.
- Order still matters: close, equalize, open.
- There are two manifolds, one per pump bank. A tie valve joins them for single-well stages and stays locked shut for simulfrac.
- He is never wrong on the first swap, and there is always a visible tell, so a miss is your fault and not the dice.
- Every color also shows the well number, so a player who is colorblind is not stuck playing as Red.

### 6.4 Logistics

Sand, water, gas, diesel and chemicals each show **hours of supply**, not just a level. Order from your phone. Trucks drive in on the lease road, which can be blocked, stuck or full of cattle.

### 6.5 Pumps

Each pump has a health value and its own personality. Rate available = sum of working horsepower divided by pressure, so losing pumps hurts most exactly when pressure is high. Repairs take time; spares run out during simulfrac.

### 6.6 Problems

| Problem | What you see | What you do | If you botch it |
|---|---|---|---|
| Red picks the wrong color | His hand heads for the wrong handle | Hit STOP | Pressure on the wrong well |
| Screenout | Net pressure slope goes steep | Cut sand, flush | See 6.7 |
| Plug slips | Pressure drops and stays down; rate climbs by itself | Cut sand, shut down | See 6.7 |
| Ball does not seat | No pressure bump | Pump more, drop another | The frac goes into the last stage |
| Pressure out | Spike toward max | Drop rate | Pop-off, long delay |
| Pump failure | Pumps online drops; a hot spot on the drone | Call Gears, bring a spare | Miss design |
| Iron leak | Pressure dip; spray on the drone | Shut down, bleed off, then walk in | Incident |
| Frac hit | Mrs. Pettibone's well pressure climbs | Diverter, less rate, call her | She drives over with the red pen |
| Sand short | Silo hours falling | Hotshot, slow sand | Under-placed stage |
| Gas delivery late | Gas gauge falling | Call Fumes, or switch to diesel | A diesel bill |
| Pump-down pump quits | Pump-down rate sags | Swap pumps | Wireline sits |
| Water short | Tank level dropping | Puddles, more transfer | Shut down mid-stage |
| Blender goes down | Sand and rate fall off on everything | Flush what you can and swap to the spare | Both wells wait |
| FR pump quits | Pressure creeps up | Bucket test, switch pumps | Screenout |
| Plug sets early | Tension jumps short of depth | Perforate around it or fish | Lost lateral |
| Misfire | Clusters quiet | Wait the safe time, pull out | Rerun |
| Lightning | Storm on the radar | Guns down, wait | Do not find out |
| Texas freeze | 104 on Tuesday, 11 on Friday | Drain lines, run heaters | Split iron |
| Earthquake light | State monitor turns yellow | Skip, shorten or slow | The state visits |

### 6.7 The two big complications

**Screenout: you can see it coming.**

1. Net pressure goes steep. You have a few seconds to cut sand and flush.
2. Miss it and the pumps kick out with the well packed full of sand.
3. Flow it back on the choke. Too gentle and nothing moves; too hard and you make a new mess.
4. Try to inject. If it takes fluid, flush and carry on.
5. If not, call coiled tubing to wash it out. Big bill, wireline sits, and the schedule falls apart.
6. On simulfrac, first thin the troubled side with its **Clean** button. If it walls up anyway, shut that side in and keep pumping its partner.

- Buck: "She's walled up. Everybody act normal."
- Houston AI: "Can you simulfrac the screenout?"

**Plug slips: you cannot see it coming.**

1. Mid-stage, pressure falls off and rate climbs on its own. The plug has moved, and your sand is going into the last stage.
2. Cut sand and shut down fast. Every second is sand in the wrong place.
3. Pump a new plug down on top and test it before restarting.
4. Rush the test and the next one is likelier to slip too.

- Boomer: "Plug's set. It is just set somewhere else now."
- Preston: "The model assumes the plug stays."

### 6.8 The drone

**The only thing allowed in a red zone while you pump.** That makes it a working tool, not just a toy.

- **Thermal view:** hot pumps, weeping packing and iron leaks show up before the data does. Spotting one early saves the stage.
- **Looking around:** silo and tank levels, a lost sand truck, whatever is behind that hay bale.
- **Limits:** short battery, and flying it into iron is a bill.
- **Finale:** fly the crack to find where it stalled. There is no air up there. Nobody tell the drone.
- Lines: Buck, "Fly it in there. It has no family." Mrs. Pettibone, "Is that your little helicopter at my window? I own a broom."

---

## 7. Real-time data engine

A pure simulation with no graphics in it, so it can be tested and balanced by running whole jobs in a second.

### 7.1 Model (simplified, but cause and effect are right)

- **Surface pressure** = bottomhole fracturing pressure - hydrostatic + pipe friction + perf friction + near-wellbore friction.
- **Wellbore as a queue:** each slug of fluid carries its sand concentration down the pipe. Changes reach the perfs one casing volume late. This one idea gives lag, flush and bottomhole concentration for free.
- **Slurry density** (ppg) = (8.34 + C) / (1 + 0.0453 C), where C is pounds of sand per gallon. Heavier slurry means more hydrostatic.
- **Pipe friction** rises with rate to about the 1.8 power and with depth to the stage, so it is highest at the toe; friction reducer knocks it down. The flush volume shrinks every stage up the hole.
- **Perf friction** = 0.2369 q^2 rho / (N^2 d^4 Cd^2). Sand erodes the holes, so it slowly falls. Open perfs (N) show up here.
- **Screenout risk** builds when sand at the perfs beats a tolerance set by rate, fluid, tortuosity and luck. Past the limit, net pressure climbs on a unit slope.
- **Shutdown:** friction vanishes, water hammer rings and decays, then pressure falls off.
- **Plug failure:** a new path opens to the previous stage, so pressure and net pressure drop together.
- **Offset well:** pressure responds to volume pumped, with a hidden connection strength per stage.

### 7.2 Channels

Treating pressure per well, slurry and clean rate, surface and bottomhole sand concentration, net pressure, casing annulus pressure, chemical rates, pumps online and horsepower, sand/water/fuel on hand, wireline depth, speed and tension, offset well pressure, quake monitor, job day, stages done of 250, cost against $20 million.

### 7.3 Screens

- **Data van wall:** treatment plot, both wells on simulfrac, chemicals, pumps. Two monitors side by side on desktop.
- **HoleTruth** (computer and phone): Treatment, Net Pressure, **Pad Timeline**, Logistics, Offsets, Pumps, Cost, Well Info.
- **Pad Timeline** is the most important new screen: one bar per well showing pumping, wireline, waiting or broken. It is how you play zipper and simulfrac.
- **Wireline panel:** depth, speed, tension, collar log.
- **Post-job review:** a report card from the office, with a stage-by-stage strip and the worst plot circled.

### 7.4 The pumping hours button

The pumping hours tile in HoleTruth has a **Recalculate** button. Tap until you like the number, then **Use This One**.

| Tap | Method | Reads |
|---|---|---|
| 1 | Hours pumping, out of the whole day | 15.2 h |
| 2 | Excluding weather | 16.4 h |
| 3 | Excluding wireline, which is not our fault | 18.1 h |
| 4 | Excluding anything that was anybody's fault | 20.7 h |
| 5 | Idling counts. The engines were on | 22.9 h |
| 6 | Simulfrac counted once per well | 28.4 h |
| 7 | Houston AI's method: whatever it already told the other agents | 31.0 h |

- After that it makes them up for as long as you keep tapping, from parts: "Excluding Tuesdays, adjusted for morale."
- Past 24 it asks, "This is more hours than a day has. Proceed?" The only button says **Proceed**.
- It never changes cost, job days or your place on the leaderboard.
- The office report card prints your pick with an asterisk and the method in tiny print.
- Houston AI: "Love it. Send that one." Preston: "Statistically, that is a number." Buck: "We pumped fifteen hours." Mrs. Pettibone, in red ink: "Show your work."

---

## 8. Side jobs

### Prep (before the frac)

Optional. Skip it and a contractor does it, for a bill and some surprises later.

1. **Dirt work:** level the pad with a motor grader. One corner will never be level.
2. **Stack up:** bolt on the frac stacks in a star pattern, then paint each its color. Red offers to help. Say no, or two come out swapped.
3. **Casing test:** pressure up and hold. Watch the chart not move.
4. **Bond log:** review the cement. Whoever pumped it has since moved to another state.
5. **Toe prep:** open the toe sleeve. **It does not open.**
   - Pressure up to its rating and hold. Nothing.
   - Go higher, watching the casing limit. Nothing.
   - Cycle the pressure a few times. Bang, bang, nothing.
   - Houston AI: "Have you tried turning it off and back on?"
   - Give up and send guns to the toe on a tractor. With nowhere for the water to go, you cannot pump them down.
   - Just as the guns arrive, the sleeve opens on its own. You are billed for both.
6. **DFIT:** inject a little, shut in, read closure. "It takes three weeks. You have forty seconds."
7. **Water:** drive out the lay-flat hose, then find where the coyote chewed it.
8. **Neighbors:** tell Mrs. Pettibone, and load up her old well so it can take a hit.

Reward: fewer surprises, a better first day and a sticker.

### Drillout (after the frac)

A coiled tubing unit arrives. There are 245 plugs. You mill a handful by hand; the rest run in fast-forward.

- Set weight on the mill and watch motor pressure. Stall it and back off.
- Keep returns coming back on the choke, or the hole loads up with sand.
- Pump sweeps and make short trips. Skip them and you are stuck.
- Near the toe the tubing starts to lock up. Add lube and hope.
- **Dumb doglegs.** A side view of the lateral shows it looking like a lie detector test, and your mill is a dot crawling along it.
  - Each bend eats weight before it reaches the mill and brings lockup closer.
  - Ease through, pump lube, short trip. Push too hard and you are stuck.
  - They have names: The Hiccup, The Sneeze, Lunch Break, and Whoops 1 through 3.
  - "That is not a dogleg. That is the whole dog."
  - "Whoever steered this was ordering lunch."
- Sort what comes over the shaker: "That is a slip. That is half a slip. That is somebody's 9/16 wrench."
- Open the wells to flowback. **First oil.** Mrs. Pettibone gets her royalty check and returns it with corrections.

### More side jobs, on location

- **Bucket test** the chemical pumps before the engineer finds out.
- **Sand bridge** in a silo.
- **Pump fire:** remote shutdown, extinguisher, paperwork.
- **Fiber:** there is a fiber cable behind one well's casing. Aim the guns away from it.
- **Safety consultant:** stop one from walking into the red zone to hang a sign about the red zone.
- **Javelinas** in the blender hopper.

### Off location

- **Lost sand truck:** the driver is following a map app toward a stock tank. Find them with the drone and talk them in.
- **Noise complaint:** move sound walls until Mrs. Pettibone's goats stop screaming.
- **Geophones:** plant the microseismic array. The dots start spelling something.
- **Behind the hay bale:** fly the drone over the fence and find out what really powers the Zero-ish electric fleet.
- **Sand mine run:** go see where the sand comes from. It comes from over there.
- **Royalty meeting:** explain "net revenue interest" to six cousins.

### Off location, a second batch

- **Golf with the Houston AI:** play three holes while your stage runs. Your phone buzzes on the backswing.
- **Find a signal:** drive to the one hill with two bars so HoleTruth can upload.
- **Weigh station:** get an overloaded sand truck to the pad without meeting the scale.
- **Sand mine line:** jump the queue at the mine, politely.
- **Man camp, 2 a.m.:** find your room. They are all the same room.
- **County meeting:** explain the earthquake to people holding photos of their walls.
- **Pettibone's classroom:** pop quiz on frac gradient. Show your work.
- **Wild pigs:** chase them out of the lay-flat line with a side-by-side.
- **Town run:** one gas station, one roller grill, a crew of fourteen with different orders.
- **Zero-ish open house:** tour their command center and count the extension cords.

## 9. Tangents (toys with no objective)

Flying the drone, fishing in the frac pond (nothing lives there; you catch things anyway), drifting on a pool float, riding the sand belt, sliding down a sand pile, side-by-side races around the truck loop, a gas station roller-grill run, cornhole behind the safety trailer, grilling on a pump manifold cover, collecting hard hat stickers.

---

## Running gags and big events

| Idea | How it plays |
|---|---|
| **The office loves simulfrac** | Houston AI asks about trimul-frac, then quadro, then pentafrac: all five wells at once, with one sand slider. Each one is a worse day |
| **VibeFrac** | A switch lets the AI run the stage by itself. It pumps on vibes, narrates its feelings, and hands control back at the worst moment |
| **Digital twin** | A green wireframe of your fleet on a second screen. The twin never screens out. Preston prefers it |
| **E-fleet power struggle** | Turbines trip, the grid sags and you choose which pumps get electricity. Zero-ish asks to borrow a cord |
| **Dissolvable plugs** | They dissolve instantly. Pressure falls and your sand visits every stage you have ever pumped |
| **Rods in orbit** | Hit Mrs. Pettibone's producing well and its rod string leaves the ground. She grades the arc |
| **The 24-hour hunt** | Get past 24 pumping hours in a day by cutting sand short and changing the math. Short sand still bills you |

## 10. Joke bank (starter set)

**Data van**
- "The only air-conditioned room on location. It is for the computers."
- "Fourteen screens. Everyone watches the one with football."

**Pumps**
- "Twenty pumps. Eighteen running, one being repacked, one being discussed."
- "Pump 7 has been down so long it gets mail."

**Sand**
- "400,000 pounds of sand, to hold open a crack thinner than a tortilla."
- "We used to rail sand in from up north. Then West Texas looked down."
- "Wear the mask. Your lungs are not a proppant target."

**Water**
- "Nine thousand barrels a stage, in a desert. The math is fine. Do not do the math."

**Zipper and simulfrac**
- "A zipper manifold: for when you cannot commit to one well."
- "Two wells at once. Twice the sand, twice the data, twice the people saying it was their idea."

**Accumulators**
- Sign on the accumulator: "NEW: COLOR-CODED VALVES. ZERO CONFUSION."
- Red: "Opening the green one." (He is reaching for the red one.)
- Buck: "Red. Which one did you open?" Red: "The brownish one."
- Red: "Blue, purple. I always figured that was more of an opinion."
- Red: "Twenty-two years on valves and not one complaint about the colors. They all look great."

**Gas**
- "Big Al does not do free. Big Al does per trailer."
- Fumes: "Gas is twenty minutes out." Dusty: "That is my line."

**Wireline**
- "Plug set. Probably. We heard a thing."
- "Phones off. Guns are armed. Whoever is texting can stop."

**Engineering**
- "Preston's model shows perfectly symmetrical fractures. The rock was not consulted."
- "Cluster efficiency is 80 percent. We do not discuss the other 20."
- "That is water hammer. Your in-laws' pipes do it too."

**Radio**
- Buck, screenout: "She's walling up. Cut sand. Cut it now, please."
- Mrs. Pettibone, frac hit: "My little well just made more water than the Rio Grande. See me after class."
- Dusty: "Truck's twenty minutes out." (every time, all game)

**Location**
- "Frac crews work 24 hours. So does this porta-john. Nobody cleans it on either shift."
- "Muster point. Also where the sandwiches are."

---

## 11. Finale: Unzip It

The pad is done. The Houston AI calls.

> "Bad news. There is an asteroid, and Harry Stamper's rig release got pushed. His crew will not get there in time."
>
> "Good news. We have an idle frac crew anyway."

NASA wanted a bomb. The bomb is over budget; a frac fleet is only slightly over budget. So: no bomb. **Frac the asteroid in half** and let both halves miss the Earth.

| Beat | What you do | Skill reused |
|---|---|---|
| 1. Rig in on the rock | Back pumps onto tie-downs in low gravity while the iron floats | Rig In |
| 2. Dotted line | Pump down guns and perforate a line around the middle. Radio silence in space is not much of a change | Wireline pump-down |
| 3. Zipper around it | Alternate sides, stage by stage. Microseismic shows the crack creeping around the rock; fly the drone to find where it stalls | Zipper, accumulators |
| 4. Simulfrac the last two | Both lines at once against the clock. A screenout now ends the world | Treatment plot |
| 5. Out of sand | Dusty: "Twenty minutes out." For once the truck shows up. In space | Logistics |
| 6. The last valve | The accumulator is knocked out. Red stays behind to open it by hand | Color code |
| 7. The split | Pressure drops to zero. Preston asks you to pick the ISIP. There is not one | Shutdown |

### The last valve

Every choice you can radio to Red is a color. After a few failed tries, a new one appears: **"Third from the left."** It breaks procedure.

> "Which one?"
>
> "The red one."
>
> (long silence)
>
> "...Third from the left."
>
> "Well, why didn't anybody just say that?"

### The ending

The asteroid parts into two perfectly even halves, and both miss. Preston, whose model has shown two perfect wings all game, wells up: "Two. Perfect. Wings."

Red drifts away on one half. "Don't worry about me. I'm on the red one." Both halves are gray.

### Other endings considered

| Ending | One line |
|---|---|
| The Proppant Must Flow | Twenty pumps wake a giant sandworm; screen it out on purpose |
| Zip California back on | Zipper frac the San Andreas shut, alternating sides while the coast drifts |
| Frac Yellowstone | Bleed off a supervolcano; every shutdown a geyser takes a porta-john |
| Frac the Moon | Water is $40,000 a barrel, sand floats and the Moon starts to split |
| Auto-Frac goes rogue | The company's optimizer app aims the fleet at headquarters; beat it valve by valve |

---

## 12. Score, achievements, stickers

**Leaderboard: lowest total cost wins. The target is $20 million for all five wells.**

Each row shows your name and **your signature from the gate**, job days, total cost, cost per lateral foot and how far over or under you finished. Cost includes a penalty for sand you did not place, so pumping less is never the cheap answer.

The report card also shows pumping hours a day (by your chosen method, with an asterisk), stages a day, percent of sand placed, screenouts, red zone entries, a grade, and what zipper-only would have cost. Warn before leaving with an unposted score.

| Achievement | How |
|---|---|
| Under the Number | Finish under $20 million |
| Creative Accounting | Report more than 24 pumping hours in a day |
| Not Once | No screenouts |
| To The Barrel | Three perfect flushes in a row |
| Radio Silent | Never touch the phone while guns are armed |
| Stay Out | No red zone entries |
| Zip It | A full zipper section with no waiting |
| True Colors | Catch every one of Red's wrong picks |
| Both Barrels | A simulfrac event at full design on both wells |
| Pump 7 Lives | Fix pump 7 |
| Good Neighbor | Mrs. Pettibone's well never moves |
| Hammer Time | A perfect hammer union run |
| Two Perfect Wings | Finish the finale |

You collect **hard hat stickers** and slap them on wherever you like: a smiling sand grain, a pump 7 memorial, "I survived radio silence", a Zero-ish logo holding a gas can, an asteroid in two halves, and a sticker that says RED, printed in green.

---

## 13. Controls and phone

- Portrait first. Plot on top, two sliders and two big buttons below, thumb reach.
- Pad Timeline is one swipe away and also the phone's home screen.
- On simulfrac, both pressures stay on screen, with one sand slider and a rate and clean button for each well.
- Walking, driving and the drone use a drag-anywhere stick; the drone adds up and down buttons.
- Mini-games are designed for one thumb, then adapted to keyboard, not the other way around.
- Desktop gets a key card and two monitors.

---

## 14. Build plan

### Stack

Babylon.js, Vite and TypeScript. Its own repo, `itll-frac`, deployed on Vercel. Leaderboard on its own table with credentials in environment variables only.

### What gets borrowed

Copy the parts that make the drilling game feel the way it does, restyle them, and write all the content new. Files are copied, not shared, so a change to one game never breaks the other.

| Copy and restyle | Write new |
|---|---|
| Mesh builder, movement and camera, driving and drone flight, touch controls, audio, graphics settings, radio and dialog boxes, job banner and waypoints, phone shell, mission flow, **the people models and animation**, the gate signature pad, score service | New characters, pad and equipment, simulation, data screens, mini-games, jobs, story, jokes, finale |

The banner, waypoints and mission flow live inside the drilling game's one very large game file, so they get lifted out piece by piece instead of copied whole.

### Layout

```
src/
  engine/    builder, movement, driving, drone, touch, audio, graphics, hud, radio, phone
  core/      loop, missions as data, interactables, saves, events
  sim/       treatment, wireline, pumps, logistics, schedule, cost   (no 3D imports)
  pad/       layout and equipment
  people/    copied models, new characters and dialogue
  screens/   data van, HoleTruth, phone, timeline, report
  jobs/      main, prep, drillout, side, finale
tests/       headless full-job runs
```

### Lessons to apply from day one

- **One coordinate system.** Rotated local coordinates cause real bugs.
- **A debug jump** (`?jump=zipper`) so any part can be tested without clicking through menus.
- **No giant game file.** Missions are data; each system is its own module.
- **Instance the pumps.** Twenty detailed pump units are the main risk for phone frame rate.
- **Automated sim tests:** a careful job finishes, a reckless one screens out, costs stay in range.

### Milestones

Each ends in something you can play.

| # | Milestone | Done when | Size |
|---|---|---|---|
| 0 | **Pumping prototype:** simulation plus a flat page with the plot and controls, on your phone | Pumping one stage is fun, and abusing it screens out | Small |
| 1 | Graybox pad, player, radio, data van | You can sign in, walk in, sit down and pump 1H | Medium |
| 2 | Wireline, zipper manifold, radio silence, timeline | 1H/2H zipper plays start to finish | Large |
| 3 | Simulfrac, the rotation, fast-forward, logistics, pump failures, days and cost | Whole main story playable with a placeholder ending | Large |
| 4 | Characters, jokes, problems, red zone polish, night | It is funny to someone who does not work in oil, and the drone flies | Medium |
| 5 | Prep and drillout | Both side jobs playable | Large |
| 6 | Asteroid finale | Unzip It is playable on a phone | Medium |
| 7 | Side jobs, tangents, stickers, leaderboard, portrait pass, performance | Ready to send to people | Medium |

**Milestone 0 matters most.** If pumping a stage is not fun on a flat screen, no amount of 3D will save it, and it is cheap to find out.

---

## 15. Risks and cuts

| Risk | Answer |
|---|---|
| 250 stages is a lot of stages | About 18 by hand with one twist each, the rest fast-forwarded. Cut to 12 if playtests say so |
| Too technical for friends | Few controls, real consequences, optional hints from Preston |
| Phone performance | Instancing, simple distant geometry, test on a real phone every milestone |
| Scope | Cut in this order: extra tangents, off-location jobs, fiber and geophones, drillout depth |
| Real data creeping in | Everything is invented. Nothing from anyone's actual job goes into a public game |

---

## 16. Decisions for you

| Decision | My default |
|---|---|
| Your fleet | Natural gas with diesel backup; the "electric" fleet belongs to Zero-ish, for the joke |
| Realism | Real units and cause and effect, simple controls |
| Can the player choose zipper-only? | No. Both are taught; the report card shows the comparison |
| Stages run by hand | About 18 events out of 250 stages |
| First thing built | Milestone 0, the pumping prototype |
