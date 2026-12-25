// The Jarl's skeleton (jarl/, the boss of the Krigare capital, docs/JARL.md): a man's rig (rig.ts)
// with bones of his own, 2.6 m tall. Metres, y up, -z ahead, +x his right. Not a man scaled up: legs
// 1.36 times a man's, the trunk and the arms longer still, the shoulders twice as wide, a head an
// eighth of his height carried forward on a short neck.
import type { Vec3 } from '../../mesh';

/** His legs against a man's: the pelvis moves with the runner's by it, so his feet stay on the floor. */
export const LEG = 1.36;
/** How far apart his hips are, half of it. */
export const HIP = 0.165;
/** The trunk's joints at rest: pelvis, spine, chest, neck, head. */
export const TRUNK: Vec3[] = [
  [0, 0.98 * LEG, 0.02],
  [0, 1.5, 0.025],
  [0, 1.77, 0.03],
  [0, 2.12, 0.0],
  [0, 2.27, -0.09],
];
/** His right collarbone and shoulder. */
export const CLAVICLE: Vec3 = [0.06, 2.08, 0.01];
export const SHOULDER: Vec3 = [0.41, 2.06, 0.03];
/** His right upper arm's and forearm's bones, the arm hanging (rig.ts REST's way). */
export const UPPER: Vec3 = [0.046, -0.45, 0];
export const FORE: Vec3 = [0, -0.43, 0];
/** How far out his arms are as he is sculpted (radians): the skin of the armpit and the shoulder stretches half as much either way. */
export const OUT = 0.62;
/** His hands' size against a man's (body/hands.ts). */
export const HAND = 1.52;
