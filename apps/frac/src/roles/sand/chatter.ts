/** What the sand truck drivers have to say for themselves: on the radio when they get in trouble, when you walk up,
 *  while they wait, and when you send them on their way. Pure text and timing, so it can be tested without the 3D world. */
import type { Trouble, Truck } from "./sim.ts";

/** one driver to a truck, up to the most trucks a run can have (cast.ts has their portraits) */
export const DRIVERS = ["Tater", "Big Ron", "Cletus", "Lurleen", "Moose", "Junior", "Skeeter", "Dottie", "Hoss", "Pickles", "T-Bone", "Earl"];

export type Beat = "call" | "arrive" | "nag" | "bye";
/** a line is the driver talking, unless it starts with "Name|" */
export const LINES: Record<Trouble, Record<Beat, string[]>> = {
  stuck: {
    call: [
      "I'm not stuck. I am parked very deeply.",
      "Good news, I found the soft spot. All of it.",
      "Truck's in up to the axles. I tried flooring it for twenty minutes. Didn't help.",
      "The app said this was a road. The app has never been here.",
      "I'm hauling sand and I'm stuck in sand. Go ahead. Say it.",
      "Don't send Cletus. Last time Cletus helped, we had two stuck trucks.",
      "I'd dig it out but I'm a driver, not a whatever-digs.",
      "Can you come pull me out? Quietly? Without telling anybody?",
    ],
    arrive: [
      "Before you hook up: none of this was on purpose.",
      "Pull easy. That bumper is mostly zip ties.",
      "I put a floor mat under the tire. It's in the next county now.",
      "That your pickup? Aw, that's adorable. Let's try it.",
      "I've been rocking it. Forward, back, forward. Mostly down.",
      "Don't look at the ruts. Those are from a different me.",
    ],
    nag: [
      "Still stuck. The truck and I are talking about our options.",
      "A cow came to look. Then she left. Even she had somewhere to be.",
      "I've sunk another two inches. I'm calling it the basement.",
      "If I'm down here much longer I'm claiming mineral rights.",
    ],
    bye: [
      "Free at last. I'll be going the exact same way tomorrow.",
      "Thank you. We never speak of this.",
      "Look at that. Came right out. I loosened it for you.",
      "I owe you one. I won't pay it, but I owe it.",
    ],
  },
  asleep: {
    call: [
      "Zzz... no, officer... those are all my burritos...",
      "Dusty|One of mine is snoring into an open mic. Go wake that up.",
      "Zzz... ten more minutes, Mama... the sand ain't going nowhere...",
      "Dusty|He said he was resting his eyes. That was an hour ago.",
      "Zzz... forty seventy... hundred mesh... forty seventy...",
      "Dusty|I called that driver nine times. The tenth time the truck snored.",
      "Zzz... I do, Lurleen... I absolutely do...",
      "Dusty|Truck's parked, hazards on, boots out the window. You know what to do.",
    ],
    arrive: [
      "I'm awake. I was checking my eyelids for leaks.",
      "Whuh. What stage is it. What year is it.",
      "I wasn't asleep. I was in a very still meeting.",
      "You knock like a DOT officer. Don't ever do that to me.",
      "I had a dream I delivered this load. Felt great. Did I not?",
      "My electronic log says I've been sleeping legally. For once.",
    ],
    nag: [
      "Zzz... somebody else... get it...",
      "Dusty|Still sleeping. A bird has started a nest on the mirror.",
      "Zzz... pay me by the hour... this hour too...",
      "Dusty|I can hear the snoring from here, and I am not near a radio.",
    ],
    bye: [
      "Rolling. Eyes open. One of them, anyway.",
      "Thanks. Tell nobody, especially my wife. She thinks I work.",
      "I'm up, I'm up. Somebody owes me the rest of that dream.",
      "Fine. But I'm blinking real slow the whole way.",
    ],
  },
  lost: {
    call: [
      "I am at a cow. Big one. You can't miss it.",
      "GPS says I've arrived. I have arrived at a field.",
      "I took the shortcut. It's been a long shortcut.",
      "I see a pump jack. Is it our pump jack? Do they have names?",
      "Lease road said left at the gate. There are nine gates.",
      "Y'all moved the pad. Don't tell me you didn't move the pad.",
      "I'm not lost. I know exactly where I was.",
      "I passed a mailbox shaped like a fish. Then I passed it again.",
    ],
    arrive: [
      "Oh, thank God, a person. What state is this?",
      "I've been following my own tire tracks. Thought I'd found a friend.",
      "Don't say north. Say it in gas stations.",
      "My phone's at two percent and it spent it all saying 'recalculating'.",
      "I asked a rancher for directions. He asked me to leave.",
      "Left at the water tank? Which one? They're all water tanks.",
    ],
    nag: [
      "The sun has moved. I have also moved. Neither of us is closer.",
      "I'm naming the cow. If nobody comes, we're starting a life.",
      "Update: found a second field.",
      "I can see a tall thing with lights. Could be your rig. Could be a truck stop. Could be God.",
    ],
    bye: [
      "Left at the water tank. Got it. Which left?",
      "Heading there now. Unless that's also wrong.",
      "You're a saint. I'm telling everyone I found it myself.",
      "Copy that. If I'm not there in ten minutes, raise the cow.",
    ],
  },
  flat: {
    call: [
      "Got a flat. It's only flat on the bottom.",
      "Blew a tire. Sounded like a gun. Checked my pants. We're okay.",
      "I've got eighteen tires and picked today to need all of them.",
      "Tire's flat. I kicked it and now my foot is also flat.",
      "I'd air it up myself but my back has a note from a doctor.",
      "Ran over something. Looked like a wrench. Your pump guys missing one?",
      "That retread let go and passed me. It's making better time than I am.",
      "Company says drive on it. The tire says no.",
    ],
    arrive: [
      "I'd help, but I'm supervising.",
      "There's a spare. It's been flat since the spring.",
      "Watch the lug nuts. I only brought most of them.",
      "Put some air in the low one. And that one. You know what, just walk around.",
      "I plugged it with gum. It was a good plan with bad gum.",
      "Take your time. I'm paid for this part.",
    ],
    nag: [
      "Tire's still flat. I've stared at it from every angle.",
      "I blew into the valve stem for a while. Saw stars. No change.",
      "I'm charging detention time and you're paying it in feelings.",
      "A second tire has started looking soft. Out of sympathy.",
    ],
    bye: [
      "Good as new. New to me, which was also used.",
      "That'll hold until somewhere inconvenient.",
      "Appreciate it. I'd shake your hand but I wasn't using mine.",
      "Rolling. If you hear a bang, that wasn't us.",
    ],
  },
  lunch: {
    call: [
      "I'm on my thirty. It started two hours ago.",
      "Federal law says I get a break. It doesn't say how many.",
      "Can't talk. Brisket.",
      "I'll move when this burrito is done. It's a two-hander.",
      "Gas station had a buy one get one. I bought six.",
      "Dusty|That one has stopped for lunch at ten in the morning.",
      "My blood sugar is a safety issue. I'm being safe.",
      "I set up a grill on the fender. You're welcome to a sausage. One.",
    ],
    arrive: [
      "You can have the burrito when you pry it from my cold, greasy hands.",
      "Sit down. There's room on the tailgate.",
      "This is a private meeting between me and a chicken fried steak.",
      "Two more bites. They're big ones.",
      "You look at my jalapenos like that, you're buying your own.",
      "I was gonna bring you one. Then I ate it on the way.",
    ],
    nag: [
      "Dessert has begun.",
      "Still eating. This is now officially dinner.",
      "I unfolded a lawn chair. You did this by taking so long.",
      "Found another burrito under the seat. Vintage.",
    ],
    bye: [
      "You monster. That was the good end.",
      "Going. I'll finish it at seventy miles an hour with my knees on the wheel.",
      "Fine. But the wrapper stays in your pickup.",
      "Rolling. Somebody owes me four dollars and a napkin.",
    ],
  },
};

export const WALKED_OFF = [
  "Where are you going? We were having a moment.",
  "Sure, leave. Everybody leaves. Start over when you're ready.",
  "Hey! You can't half fix a man.",
  "Dusty|You wandered off. That truck didn't. Go back and start over.",
];

/** how long a truck waits before its driver complains, and how close you get before they speak up */
export const NAG_AFTER = 28, ARRIVE_AT = 15;

interface Seen { trouble: Trouble; waited: number; arrived: boolean; nagged: boolean }

export class Chatter {
  private seen = new Map<number, Seen>(); private bags = new Map<string, string[]>();
  private say: (who: string, text: string) => void; private rand: () => number;
  constructor(say: (who: string, text: string) => void, rand: () => number = Math.random) { this.say = say; this.rand = rand; }

  /** every line in a pool comes up once before any of them repeats */
  private draw(key: string, pool: string[]): string {
    let bag = this.bags.get(key);
    if (!bag?.length) { bag = [...pool]; this.bags.set(key, bag); }
    return bag.splice(Math.floor(this.rand() * bag.length), 1)[0];
  }
  private speak(id: number, key: string, pool: string[]) {
    const line = this.draw(key, pool), cut = line.indexOf("|");
    if (cut < 0) this.say(DRIVERS[id % DRIVERS.length], line);
    else this.say(line.slice(0, cut), line.slice(cut + 1));
  }
  private beat(id: number, trouble: Trouble, beat: Beat) { this.speak(id, trouble + beat, LINES[trouble][beat]); }

  walkedOff(id: number) { this.speak(id, "walked", WALKED_OFF); }

  update(dt: number, trucks: Truck[], px: number, pz: number) {
    for (const t of trucks) {
      const s = this.seen.get(t.id);
      if (t.state !== "trouble") { if (s) { this.seen.delete(t.id); this.beat(t.id, s.trouble, "bye"); } continue; }
      if (!s) { this.seen.set(t.id, { trouble: t.trouble!, waited: 0, arrived: false, nagged: false }); this.beat(t.id, t.trouble!, "call"); continue; }
      s.waited += dt;
      if (!s.arrived && Math.hypot(px - t.x, pz - t.z) <= ARRIVE_AT) { s.arrived = true; this.beat(t.id, s.trouble, "arrive"); }
      else if (!s.arrived && !s.nagged && s.waited >= NAG_AFTER) { s.nagged = true; this.beat(t.id, s.trouble, "nag"); }
    }
  }
}
