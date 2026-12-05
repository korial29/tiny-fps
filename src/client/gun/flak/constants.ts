// Where the flak shotgun's parts are, in the gun's space (x right, y up, forward -z; its origin the right hand's grip).
// The blockout's numbers (Blender metres) are as the builders use them; the anchors exported in the
// gun's space are where the drawn gun has them, FLAK_SCALE bigger (grown()).
import type { Vec3 } from '../../mesh';
import { B, grown } from './shape';

/** The barrels' axes: Blender x ±0.0218, z 0.0685, radius 0.0212, from the breech face (Blender y 0) to y 0.403 with the muzzle ring. */
export const [BARREL_X, BARREL_Z, BARREL_R, BARREL_END] = [0.0218, 0.0685, 0.0212, 0.403];
/** The chambers' radius, a shell's. */
export const CHAMBER_R = 0.016;
/** Where the top rib's sides go down to, between the barrels. */
export const RIB_FOOT = 0.076;
/** The stepped top rib's plates, rows of [y, half width, top] from back to front (plate()): the rib itself. */
export const RIB = [
  [0.006, 0.0152, 0.0945],
  [0.398, 0.0142, 0.0945],
];
/** The wider plate on its rear half, its outline notched. */
export const DECK = [
  [0.016, 0.0195, 0.0975],
  [0.044, 0.0195, 0.0975],
  [0.052, 0.0155, 0.0975],
  [0.092, 0.0155, 0.0975],
  [0.1, 0.0195, 0.0975],
  [0.158, 0.0185, 0.0972],
  [0.178, 0.0125, 0.0968],
];
/** The ridge on that plate, rising toward the eye, and the block sight at its end. */
export const RIDGE = [
  [0.048, 0.0068, 0.1018],
  [0.15, 0.0055, 0.0988],
  [0.215, 0.004, 0.0958],
];
export const SIGHT = [
  [0.043, 0.0072, 0.107],
  [0.061, 0.007, 0.1068],
];
/** The action, the receiver over the triggers (Blender): its middle's y and z, half its length, width and height, and the radius its ends are rounded to. */
export const ACTION = { y: -0.036, z: 0.04, l: 0.039, a: 0.035, b: 0.023, r: 0.015, e: 0.6 };
/** The round bosses behind the barrels (Blender): their radius, how far back their drum goes, and how long the dome on it is. */
export const BOSS = { r: 0.0258, y: 0.012, l: 0.029 };
/** The latch across the receiver's crown, over the rib's end: rows of [y, half width, top], as the rib's plates. */
export const LATCH = [
  [-0.014, 0.0145, 0.0955],
  [-0.0045, 0.0195, 0.0965],
  [0.003, 0.0195, 0.0975],
];
/**
 * The pin the barrels tip about to reload, across the gun (along x). flakBarrels() is built about
 * it: the caller turns it about +x by -angle (right-handed) and adds FLAK_HINGE, so that a positive
 * opening angle drops the muzzles and lifts the breech out of the action. hinged() does just that.
 * It is 6 cm ahead of the breech face, so that the chambers come up over the bosses, in sight.
 */
export const FLAK_HINGE: Vec3 = grown(B(0, 0.045, 0.0335));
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
/** The bottom of the stock's butt, the part of the gun nearest the chest. */
export const FLAK_STOCK: Vec3 = grown(B(0, -0.19, -0.035));
/**
 * The right hand's grip as [sin, cos] like LONG_TILT (kinds.ts): how far the fingers point under the
 * barrel. The stock's wrist has no pistol grip; it drops back from the action at 40 degrees (its
 * top and bottom lines both slope 38 to 40 degrees), and the hand closes round it, so the fingers
 * point square to it: 50 degrees under the barrel.
 */
export const FLAK_RAKE = (50 * Math.PI) / 180;
export const FLAK_TILT = [Math.sin(FLAK_RAKE), Math.cos(FLAK_RAKE)];
/**
 * Where the right hand holds the stock's wrist, as LONG_HOLD (kinds.ts), and how closed it is: 5 by
 * 6.5 cm of wood, twice as thick as a grip. The palm lies on its right side and the fingers go round
 * under it in an open hand, their tips on its left; the index (`point`) opens further, where the
 * stock widens toward the action.
 */
export const FLAK_FIST = { at: [0.07, 0.04], curl: 0.56, point: 0.2 };

/** A point `p` of flakBarrels() (about the hinge) in the gun's space, the barrels opened by `angle` radians (muzzles down). */
export const hinged = (p: Vec3, angle: number): Vec3 => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return [
    p[0] + FLAK_HINGE[0],
    p[1] * c + p[2] * s + FLAK_HINGE[1],
    -p[1] * s + p[2] * c + FLAK_HINGE[2],
  ];
};
