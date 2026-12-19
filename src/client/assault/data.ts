// The bunkers' laser machine guns as drawn (gunpost.ts, issue #961): a placeholder until the model of
// #963, a few bevelled pieces turned on the lathe. Metres in the gun's frame: the pivot
// (BunkerDef.gun) at the origin, x to its right, y up, the barrels along -z.
import type { Vec3 } from '../mesh';

/** Colours: the gun's steel, its darker fittings, and the emitters at the muzzles (they glow with the heat). */
export const STEEL = [0.24, 0.25, 0.27];
export const DARK = [0.11, 0.11, 0.12];
export const EMITTER = [1, 0.32, 0.16];

/** How bright the emitters glow cold, and how much more at full heat (GunHeat.heat / GUN_HEAT). */
export const GLOW_COLD = 0.6;
export const GLOW_HOT = 2.4;

/** The pitch an unmanned gun droops to, radians. */
export const DROOP = -0.12;

/** Beyond this from the eye a gun is not drawn, metres. */
export const FAR = 140;

/** Profiles for lathe(): [radius, length] back to front along -z, each end bevelled. */
export const RECEIVER: [number, number][] = [
  [0, 0],
  [0.085, 0],
  [0.11, 0.03],
  [0.11, 0.52],
  [0.085, 0.56],
  [0, 0.56],
];
/** Where the receiver starts, behind the pivot. */
export const RECEIVER_AT: Vec3 = [0, 0.01, 0.26];

export const BARREL: [number, number][] = [
  [0, 0],
  [0.028, 0],
  [0.028, 0.68],
  [0.04, 0.7],
  [0.04, 0.8],
  [0.032, 0.83],
  [0, 0.83],
];
/** The barrels' breeches, left and right; the muzzles are a BARREL's length ahead (GUN_MUZZLE). */
export const BARRELS: Vec3[] = [
  [-0.055, 0.035, -0.27],
  [0.055, 0.035, -0.27],
];
/** The emitter's ring at each muzzle: a disc's radius and how far ahead of the breech. */
export const EMITTER_R = 0.022;
export const EMITTER_AHEAD = 0.832;

/** The trunnion the gun tilts on, across x, and the yoke's two cheeks under it. */
export const TRUNNION: [number, number][] = [
  [0, 0],
  [0.06, 0],
  [0.08, 0.02],
  [0.08, 0.28],
  [0.06, 0.3],
  [0, 0.3],
];
export const TRUNNION_W = 0.15;
export const YOKE: [a: Vec3, b: Vec3][] = [
  [
    [-0.15, -0.16, 0],
    [-0.15, 0, 0],
  ],
  [
    [0.15, -0.16, 0],
    [0.15, 0, 0],
  ],
  [
    [-0.15, -0.16, 0],
    [0.15, -0.16, 0],
  ],
];
export const YOKE_W = 0.03;

/** The spade grips at the back, left and right: from the receiver down and back. */
export const GRIPS: [a: Vec3, b: Vec3][] = [
  [
    [-0.1, -0.02, 0.26],
    [-0.11, -0.15, 0.34],
  ],
  [
    [0.1, -0.02, 0.26],
    [0.11, -0.15, 0.34],
  ],
];
export const GRIP_W = 0.022;

/** The post from the floor (GUN_UP under the pivot) to the yoke, and its foot's flange. */
export const POST_W = 0.055;
export const FOOT: [number, number][] = [
  [0, 0],
  [0.2, 0],
  [0.23, 0.02],
  [0.23, 0.05],
  [0.19, 0.075],
  [0, 0.075],
];
