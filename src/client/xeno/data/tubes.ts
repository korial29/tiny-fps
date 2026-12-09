// The xenomorph's dorsal tubes as numbers (tubes.ts builds them).
import type { Vec3 } from '../../mesh';

/**
 * Its dorsal tubes (the user, 2026-12-08, after a reference sculpt: four long tubes curving up and
 * back from the shoulder blades, no horns out to the side; pairs of curved horns out to the side
 * before; pass 18, the coordinator: four big, thick, smooth tubes, two pairs, the upper one
 * longer, sweeping back and up in a gentle curve to a blunt point, splayed wide, where 22 mm thin
 * ribbed rods went down and then up; pass 18b, the user: sweeping back about 30 degrees over the
 * level in side view, splayed out, only their tips showing past the shoulders from the front, round
 * with a few ridges, where they rose steeply as flat blades): the right one of each pair on the
 * chest joint (y up, z back; the chest leans about 35 degrees forward standing, so its back runs
 * up), its middle line from its root sunk in the back to its tip, and its radius at the root;
 * the left one mirrors it. Swept in a Blender blockout against the reference's side view.
 */
// Pass 18c (the coordinator: from the front they stuck out sideways like wings): their splay
// out 30% less than the blockout's (tips 0.39 m out before), their tips curving up a little more.
export const TUBES: [pts: Vec3[], r: number][] = [
  [
    [
      [0.06, 0.14, 0.06],
      [0.116, 0.107, 0.159],
      [0.179, 0.08, 0.25],
      [0.242, 0.079, 0.348],
      [0.291, 0.115, 0.445],
    ],
    0.05,
  ],
  [
    [
      [0.08, 0.05, 0.06],
      [0.136, -0.007, 0.142],
      [0.199, -0.037, 0.219],
      [0.255, -0.04, 0.302],
      [0.297, -0.007, 0.386],
    ],
    0.045,
  ],
];
/** Their depth against their width: nearly round. */
export const TUBE_FLAT = 0.9;
/** Their radius along them against the root's, as a power of what is left to the tip: a blunt point. */
export const TUBE_TAPER = 0.55;
/** The radius at the tip against the root's, before it closes in a point. */
export const TUBE_TIP = 0.2;
/** Rings along a tube and sides round it at each level of detail (far, near, own body, close): faceted. */
export const TUBE_ROWS = [3, 8, 8, 12];
export const TUBE_SIDES = [4, 8, 8, 10];
/**
 * The ridges round them near (the reference's rings, closer to the root): where along them (0 to
 * 1), how much thicker, and how far on each side the swell starts.
 */
export const TUBE_RIDGES = [0.14, 0.26, 0.38, 0.5];
export const TUBE_RIDGE = 1.12;
export const TUBE_RIDGE_W = 0.025;
