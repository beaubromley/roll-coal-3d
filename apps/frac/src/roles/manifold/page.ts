/** Standalone test page for the zipper manifold job (open /manifold.html). ?stage=20 starts there. */
import { mountManifold } from "./view.ts";
mountManifold(document.getElementById("c") as HTMLCanvasElement, null);
