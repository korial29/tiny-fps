// Where the flak shotgun's parts are, in the gun's space (x right, y up, forward -z; its origin the right hand's grip).
// The blockout's numbers (Blender metres) are as the builders use them; the anchors exported in the
// gun's space are where the drawn gun has them, FLAK_SCALE bigger (grown()).
import type { Vec3 } from '../../mesh';
import { B, grown } from './shape';

/** The barrels' axes: Blender x ±0.0196, z 0.066, radius 0.0185, from the breech face (Blender y 0) to y 0.403 with the muzzle ring. */
export const [BARREL_X, BARREL_Z, BARREL_R, BARREL_END] = [0.0196, 0.066, 0.0185, 0.403];
/** The top rib between the barrels (Blender): from, to, half width, foot, top, and the top of its teeth. */
export const [RIB_Y0, RIB_Y1, RIB_W, RIB_FOOT, RIB_TOP, TOOTH_TOP] = [
  0.012, 0.372, 0.00575, 0.072, 0.088, 0.0905,
];
/** The action, the receiver over the triggers (Blender): its middle's y and z, half its length, width and height, and the radius its ends are rounded to. */
export const ACTION = { y: -0.036, z: 0.04, l: 0.039, a: 0.035, b: 0.023, r: 0.015, e: 0.6 };
/**
 * The pin the barrels tip about to reload, across the gun (along x). flakBarrels() is built about
 * it: the caller turns it about +x by -angle (right-handed) and adds FLAK_HINGE, so that a positive
 * opening angle drops the muzzles and lifts the breech out of the action. hinged() does just that.
 */
export const FLAK_HINGE: Vec3 = grown(B(0, 0.004, 0.036));
/** The two bores' ends, left then right, with the barrels closed. */
export const FLAK_MUZZLES: [Vec3, Vec3] = [
  grown(B(-BARREL_X, BARREL_END, BARREL_Z)),
  grown(B(BARREL_X, BARREL_END, BARREL_Z)),
];
/** The middle of the fore-end under the barrels, where the left hand holds them (closed). */
export const FLAK_GRIP: Vec3 = grown(B(0, 0.101, 0.03765));
/** The two chambers at the barrels' breech face, left then right, where the shells go in (closed; they tip with the barrels). */
export const FLAK_BREECH: [Vec3, Vec3] = [
  grown(B(-BARREL_X, 0, BARREL_Z)),
  grown(B(BARREL_X, 0, BARREL_Z)),
];
/**
 * The right hand's grip as [sin, cos] like LONG_TILT (kinds.ts): how far the fingers point under the
 * barrel. The stock's wrist has no pistol grip; it drops back from the action at 40 degrees (its
 * top and bottom lines both slope 38 to 40 degrees), and the hand closes round it, so the fingers
 * point square to it: 50 degrees under the barrel.
 */
export const FLAK_RAKE = (50 * Math.PI) / 180;
export const FLAK_TILT = [Math.sin(FLAK_RAKE), Math.cos(FLAK_RAKE)];

/** A point `p` of flakBarrels() (about the hinge) in the gun's space, the barrels opened by `angle` radians (muzzles down). */
export const hinged = (p: Vec3, angle: number): Vec3 => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return [
    p[0] + FLAK_HINGE[0],
    p[1] * c + p[2] * s + FLAK_HINGE[1],
    -p[1] * s + p[2] * c + FLAK_HINGE[2],
  ];
};
