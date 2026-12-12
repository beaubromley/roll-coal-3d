/** The yellow "go here" marker, like the drilling game's: a tall beam you can see across the location and a pulsing ring on the ground. */
import { Color3, MeshBuilder, Scene, StandardMaterial } from "@babylonjs/core";

export function buildBeacon(scene: Scene) {
  const mat = (name: string, alpha: number) => { const m = new StandardMaterial(name, scene); m.disableLighting = true; m.emissiveColor = Color3.FromHexString("#ffd21a"); m.alpha = alpha; m.backFaceCulling = false; m.disableDepthWrite = true; return m; };
  const beam = MeshBuilder.CreateCylinder("gobeam", { diameter: 1.3, height: 60, tessellation: 16, cap: 0 }, scene);
  beam.material = mat("gobeamm", 0.22);
  const ring = MeshBuilder.CreateTorus("goring", { diameter: 3.2, thickness: 0.28, tessellation: 40 }, scene);
  ring.material = mat("goringm", 0.9);
  const disc = MeshBuilder.CreateDisc("godisc", { radius: 1.45, tessellation: 40 }, scene);
  disc.rotation.x = Math.PI / 2; disc.material = mat("godiscm", 0.28);
  for (const m of [beam, ring, disc]) { m.isPickable = false; m.alwaysSelectAsActiveMesh = true; m.setEnabled(false); }
  return {
    update(x: number, z: number, show: boolean, t: number) {
      for (const m of [beam, ring, disc]) m.setEnabled(show);
      if (!show) return;
      const k = 1 + Math.sin(t * 4) * 0.12;
      beam.position.set(x, 30, z); ring.position.set(x, 0.22, z); ring.scaling.set(k, 1, k); disc.position.set(x, 0.14, z);
    },
  };
}
