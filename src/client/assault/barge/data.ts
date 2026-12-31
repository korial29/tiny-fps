// The landing barge's numbers (docs/ASSAULT.md "The barges", the blockout the user approved on
// 2026-12-19: ~/dev/tiny-fps-blockouts/barge_v1.png). The model's frame: x to starboard (the right of
// the heading), y up with the well deck at 0, -z forward; the origin is the bow, where the shared
// carry (shared/assault bargeSpot()) puts BargeLane's point, so a slot `back` metres behind the bow
// stands at z = back. Metres, radians, seconds.

import { DECK, OFF, RAMP_AT, STERN } from '../../../shared/assault/hull';

/** The hull: an 11.5 by 4 m hard-chine hull with flared sides, its bow open for the ramp. */
export const HULL = {
  /** Where the hull starts behind the bow (the ramp's hinge) and the transom. */
  bow: DECK.bow,
  stern: DECK.stern,
  /** The well's end: the raised stern deck from here aft, `raised` over the well deck. */
  well: DECK.well,
  raised: DECK.raised,
  /** The bevel of the stern deck's front edge, its length along z. */
  step: 0.16,
  /**
   * The outer half-section [x, y], from the gunwale's outer edge down to the keel: the flared side,
   * the hard chine rounded by two points, the vee of the bottom. The deck is y 0.
   */
  side: [
    [2.0, 1.45],
    [1.96, 1.05],
    [1.9, 0.5],
    [1.83, -0.05],
    [1.76, -0.42],
    [1.71, -0.55],
    [1.62, -0.62],
    [1.42, -0.66],
    [0.8, -0.74],
    [0, -0.8],
  ] as [number, number][],
  /** The bulwark's inner face: its half-width at the rail and at the deck, the fillet at the deck. */
  inner: DECK.inner,
  fillet: 0.06,
  /** The sheer: the sides rise this much toward the bow, eased over `sheerLen` m (no flat-topped box). */
  sheer: DECK.sheer,
  sheerLen: DECK.sheerLen,
  /** The forefoot: the bottom rises this much at the bow, eased over `rise` metres. */
  lift: 0.45,
  rise: 2.8,
  /** The stations along z the hull's sections stand at, near LOD; far ones keep every other. */
  stations: [
    0.3, 0.55, 0.9, 1.4, 2.1, 2.9, 3.8, 4.8, 5.8, 6.8, 7.8, 8.47, 8.55, 8.71, 9.4, 10.3, 11.0, 11.5,
  ],
};

/** The rail at the top of each side: half-high, half-wide, x of its middle. */
export const GUNWALE = { up: 0.055, out: 0.1, x: 1.92, y: DECK.rail };
/** The rub strake along each side: its height, half-sizes, how far it stands off the plating. */
export const STRAKE = { y: 0.42, up: 0.07, out: 0.06, off: 0.04 };
/** The vertical stiffeners outside, every `every` m from `from`: half-sizes along the hull and out. */
export const STIFF = { from: 1.0, every: 0.9, wide: 0.045, out: 0.03, low: -0.5 };
/** The frames inside the bulwarks, at the stiffeners' stations: half-sizes along the hull and in. */
export const FRAMES = { wide: 0.04, in: 0.035 };
/** The grab rail along each bulwark's inner face: its height over the deck, radius, standoff. */
export const GRAB = { y: 1.0, r: 0.028, off: 0.09, from: 0.9, to: 8.2 };
/** The tyre fenders on each side: their z, height, ring radius and tube radius. */
export const FENDERS = { z: [1.9, 4.6, 7.3, 10.1], y: 0.66, R: 0.25, r: 0.085 };
/** The hull number plate on each side: its middle along z, height, half-sizes. */
export const PLATE = { z: 3.4, y: 0.95, half: [0.55, 0.19], thick: 0.02 };
/** The hull numbers, a lane's: 7-segment digits `h` high, a stroke `w` wide. */
export const NUMBERS = { first: 41, h: 0.26, w: 0.045 };
/** The ribs across the well deck: every `every` m, half-sizes along z and up (half sunk). */
export const DECK_RIBS = { from: 0.7, to: 8.3, every: 0.42, along: 0.03, up: 0.024 };

/** The bow ramp, in its own frame: x across, y along it from the hinge, -z its outer face. */
export const RAMP = {
  /** The hinge, in the barge's frame. */
  hinge: [0, RAMP_AT.up, RAMP_AT.back] as [number, number, number],
  long: RAMP_AT.long,
  half: RAMP_AT.half,
  thick: 0.09,
  /** Raised, it leans this far forward of upright; lowered, this far under level (the brief: about 25°, here as the beach's slope lets it lie on the sand). */
  lean: 0.05,
  down: -RAMP_AT.down,
  /** The outer face's ribs across it, their heights along y. */
  ribs: [0.22, 0.52, 0.82, 1.12, 1.42],
  /** The inner face's cleats, every `cleat` m: what a runner's boots grip, lowered. */
  cleat: 0.2,
  /** The side flanges on the inner face: how deep at the hinge and at the top. */
  flange: [0.44, 0.3],
  /** The hinge drum's radius; the knuckles' at each end. */
  drum: 0.12,
  knuckle: 0.13,
};

/** The winch cables: from the ramp's top corners to the winches at the stern deck's front. */
export const WINCH = { x: 1.25, y: 1.1, z: 8.62, r: 0.13, cable: 0.018 };

/** The armoured helm on the stern deck: its foot and roof half-sizes and height, the slits. */
export const HELM = {
  z: STERN[0][1],
  x: STERN[0][0],
  foot: [STERN[0][2], STERN[0][3]],
  roof: [0.6, 0.48],
  /** How far the roof sits aft of the foot's middle: the front slants. */
  aft: 0.16,
  high: STERN[0][4],
  slit: { y: 1.2, half: [0.42, 0.028], side: 0.3 },
};

/** The two laser turrets in their round tubs at the stern's corners. */
export const TURRET = {
  x: STERN[2][0],
  z: STERN[2][1],
  tub: STERN[2][2],
  tall: STERN[2][4],
  dome: 0.32,
  barrel: 0.95,
  /** How far each gun swings, side to side, and how slowly (s a sweep). */
  swing: 0.35,
  sweep: 7,
};

/** The exhaust stack aft of the helm, its radius and top, and the aerial on the helm's roof. */
export const STACK = { x: 0.62, z: 11.05, r: 0.11, top: 2.35 };
export const AERIAL = { x: -0.7, z: 10.25, tall: 2.3, r: 0.022 };
/** The louvres in the transom: slats across, their count and spacing. */
export const LOUVRE = { half: 0.62, from: -0.1, n: 5, gap: 0.11 };

/** The colours: olive steel, the deck's worn grey, below the boot top, the plate, the guns. */
export const PAINT = {
  hull: [0.24, 0.27, 0.2],
  deck: [0.2, 0.2, 0.19],
  bottom: [0.27, 0.12, 0.08],
  boot: [0.05, 0.05, 0.05],
  plate: [0.72, 0.69, 0.58],
  ink: [0.04, 0.04, 0.04],
  tyre: [0.05, 0.05, 0.055],
  rope: [0.42, 0.36, 0.25],
  gun: [0.12, 0.13, 0.13],
  slit: [0.015, 0.015, 0.02],
  glow: [1, 0.25, 0.12],
  cable: [0.1, 0.1, 0.1],
};
/** The boot top: the black band at the waterline, its top and bottom under the well deck. */
export const BOOT = [-0.24, -0.36];

/** Levels of detail: the distances (m) under which the near and the mid kits are drawn. */
export const LOD_NEAR = 40;
export const LOD_MID = 110;

/** The motion. Seconds since the grounding at which the ramp drops, rises again, and the barge backs off. */
export const DROP = [0, 0.9];
export const RAISE = [2.4, 3.2];
/**
 * The way off: keyframes of the barge's turning point (its slots' middle, PIVOT m behind the bow)
 * in the lane's frame, [seconds since grounding, along the lane from its end, across it (to the
 * right), heading from the lane's (to the right), speed along, speed across]. It backs off with
 * its stern swinging left, turns out to sea on the right and runs straight out until it is gone in
 * the haze, some 310 m off (the user, 2026-12-31: a barge comes and goes only when someone
 * respawns; until then it came round to be the next wave but one).
 */
export const PIVOT = 3.3;
export const AWAY: [number, number, number, number, number, number][] = [
  [OFF, -3.3, 0, 0, 0, 0],
  [5.6, -9.5, -3.5, 1.35, 0, 0],
  [7.3, -14, 3, 2.35, -3.2, 3.4],
  [8.3, -19.5, 7.6, Math.PI, -9.5, 1.2],
  [12.55, -86.5, 8.5, Math.PI, -14.5, 0],
  [OFF + 25, -86.5 - 14.5 * (OFF + 25 - 12.55), 8.5, Math.PI, -14.5, 0],
];
/** Seconds before it sets out from which a barge someone waits for is drawn coming in from the sea, at its run's speed. */
export const COMING = 9;

/** The swell: roll and pitch, their periods, and the trim at speed (bow up). */
export const ROLL = 0.031;
export const ROLL_T = 3.1;
export const PITCH = 0.013;
export const PITCH_T = 2.3;
export const TRIM = 0.009;
/** Leaning into a turn: radians per (rad/s of turn × m/s), and the most. */
export const BANK = 0.006;
export const BANK_MOST = 0.1;
/** The grounding's jolt: the bow rides up this much and settles, `settle` s a beat. */
export const JOLT = 0.035;
export const SETTLE = 0.32;
/** The carried feet may stand this far off the drawn deck (the brief: about 5 cm). */
export const DECK_SLACK = 0.05;
