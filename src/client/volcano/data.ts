// Landfall's volcano in numbers (docs/BEACH.md): where its crater stands, its rings, its breach,
// the older cone on its flank and how near the sea its foot comes. Metres unless said.
import { ZED } from '../../shared/beach';

// --- index.ts ---

/** Its crater's axis (x, z), its rim's mean height and radius, metres. */
export const VOLCANO = { x: 700, z: ZED / 2, top: 400, rim: 75 };
/**
 * The rings' radii: the crater's floor and wall, then the flanks, closer near the rim where the
 * slope turns. Past the rim they are stretched round the cone so that the last one is its foot
 * (footOf()), wherever that is.
 */
export const RADII = [
  0, 20, 38, 52, 62, 70, 75, 81, 90, 102, 117, 134, 154, 176, 200, 226, 255, 286, 320, 356, 394,
  434, 476, 520, 566, 614, 664, 716, 770,
];
/** Points round each ring. */
export const AROUND = 96;
/** The breach's direction: toward the beach and +z, so it is seen from it. */
export const BREACH = 2.25;
/** An older cone on the flank toward -z, worn lower: its foot's centre (x, z), its height and radius. */
export const SHOULDER = { x: VOLCANO.x - 170, z: VOLCANO.z - 300, top: 220, foot: 300 };
/**
 * The foot comes no nearer the sea than this x, metres: under the canopy's hills (jungle/canopy.ts),
 * and past the bunker's rooms under the forest's glade (shared/beach/bunker.ts, x to 164), whose
 * ceiling it would cut.
 */
export const SHORE = 192;
