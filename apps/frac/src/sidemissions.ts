/** Side missions: one for each site off location. Each stays ??? until the radio announces it, part way through the shift.
 *  The tone is the drilling game's: a little ridiculous, and played straight. */
import { ARC, SPOTS } from "./world/land.ts";

export interface SideMission { id: string; site: string; title: string; blurb: string; x: number; z: number; r: number; /** set true to reveal it; until then the game shows ??? */ announced?: boolean; /** how far into the shift it is announced */ at: number; who: string; call: string }
/** what the player is allowed to see of a side mission's name */
export const sideName = (m: SideMission) => (m.announced ? m.title : "???");

export const SIDE_MISSIONS: SideMission[] = [
  { id: "arc", at: 6, who: "Preston", call: "Watts-Up just fracked a stage with no water, and it worked. Houston wants to know how. Go get pictures.", site: "Watts-Up Completions", title: "Trade Secrets", x: ARC.bale.x, z: ARC.bale.z + 8, r: 5,
    blurb: "The arc frac really works, and Watts-Up is not saying how. Photograph the capacitor banks behind the hay bales and the feeder cables before Sterling catches you at it." },
  { id: "pond", at: 4, who: "Smoothie", call: "There is something in the frac pond and the flamingo knows. Go fish it out.", site: "The frac pond", title: "What Is In The Pond", x: SPOTS.pond.x + 4, z: SPOTS.pond.z - 4, r: 6,
    blurb: "Fish the frac pond from the berm. Reel in anything except a fish. Do not tell the flamingo what the pond is made of." },
  { id: "mine", at: 3, who: "Dusty", call: "The sand mine is shipping whatever falls off the belt. Go screen it for them.", site: "The sand mine", title: "Sort The Sand", x: SPOTS.qc.x, z: SPOTS.qc.z - 4, r: 7,
    blurb: "The mine ships whatever falls off the belt. Screen it into the right sizes (100 mesh, 40/70, 30/50), throw out the rocks, the boulders and somebody's lunch, and get the trucks out before Sandy calls it damp." },
  { id: "solar", at: 4, who: "Buck", call: "The solar farm called. Their panels are under an inch of West Texas.", site: "The solar farm", title: "Dust Bowl", x: SPOTS.solar.x - 12, z: SPOTS.solar.z - 26, r: 7,
    blurb: "The panels make four watts under an inch of West Texas. Wipe them clean as the dust cloud rolls in and covers them again. Anything over six watts and the investors will want a call." },
  { id: "jacks", at: 6, who: "Mrs. Pettibone", call: "Your frac is in my well and my rods are in the sky. Come get them.", site: "The offset pumpjacks", title: "Rod Launch", x: SPOTS.jacks.x - 5, z: SPOTS.jacks.z + 6, r: 7,
    blurb: "An offset well takes the hit and its whole rod string leaves the ground. Cap it before it clears the goats. Mrs. Pettibone is grading the arc." },
  { id: "hours", at: 3, who: "Buck", call: "Floyd, Houston is on the other line asking how we calculate pumping hours. How ARE we calculating that?", site: "The data van", title: "Show Your Work", x: 26.9, z: 14, r: 1.4,
    blurb: "Houston wants to know how the pumping hours are figured. Sit down at the computer in the data van or your trailer and keep recalculating until the number beats Fleet 7's record. Then nobody will ask again." },
  { id: "drone", at: 5, who: "Buck", call: "There is something swimming in the top of Mount Pettibone. Put the drone up and get it on video.", site: "The drone", title: "Something In The Crater", x: 36, z: 4, r: 3,
    blurb: "Something is doing laps in the lava on Mount Pettibone. Fly the drone out past the caprock, climb over the rim and keep the camera on it. Don't touch the fire. Unless you want to get an achievement. I mean burned. Get the footage home before the battery says three percent." },
  { id: "store", at: 2, who: "Cashier", call: "Your crew called in fourteen burritos. Somebody has to come get them.", site: "The gas station", title: "Fourteen Burritos", x: SPOTS.store.x - 2, z: SPOTS.store.z + 6, r: 6,
    blurb: "The whole crew gave you an order: fourteen people, fourteen different burritos, one roller grill, and the cashier says everything is steak. Get them all back to location before the data van goes cold." },
];
