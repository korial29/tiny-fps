// The repeating crossbow's numbers (the user, 2026-12-31, after a reference video of a compound crossbow),
// in the crossbow's own space, metres: x right, y up, f AHEAD of the grip (the model's -z). Its grip stands
// where the laser rifle's does (gun/rifle.ts), so the same right hand closes on it.

import type { Vec3 } from '../../mesh';

/** A box's two corners and its edges' bevel: [x, y, f] low, [x, y, f] high, bevel. */
export type Slab = readonly [readonly number[], readonly number[], number];

// The marks other folders read.
/** The bolt's axis: its height, its tail against the lock and the riser's front, ahead of the grip. */
export const BOLT_Y = 0.074;
export const NOCK_F = 0.152;
export const MUZZLE_F = 0.478;

// Colours: [r, g, b].
/** Blackened steel (the receiver), worn steel (its clamps), bright steel (the stock's tubes, its butt). */
export const BLACKED = [0.17, 0.18, 0.2];
export const WORN = [0.34, 0.34, 0.33];
export const BRIGHT = [0.52, 0.54, 0.57];
/** The limbs, the riser, the scope's black, the grip's polymer, the string. */
export const LIMB = 0.2;
export const RISER_INK = [0.1, 0.105, 0.115];
export const SCOPE_INK = [0.055, 0.058, 0.064];
export const POLYMER = [0.075, 0.075, 0.08];
export const STRING = [0.045, 0.045, 0.05];
export const LEATHER = [0.23, 0.115, 0.06];
/** The magazine: its yellow box, its blue bands, its dark floor. */
export const YELLOW = [0.86, 0.72, 0.16];
export const BLUE = [0.05, 0.27, 0.95];
/** The cooling fins. */
export const FIN_INK = [0.36, 0.36, 0.37];
export const DARK = [0.05, 0.052, 0.058];
export const RED = [0.55, 0.05, 0.03];
export const LED = [0.2, 1.5, 0.35];
/** The scope's coated glass: teal, darker at its rim. */
export const GLASS = [0.07, 0.34, 0.36];
export const GLASS_RIM = [0.01, 0.07, 0.085];
/** How much lighter a face that looks up is than one that looks down (paints of kit.ts). */
export const LIFT = 0.55;

// The body.
/** The wooden fore stock, from inside the receiver to inside the riser. */
export const FORE: Slab = [[-0.018, 0.029, -0.012], [0.018, 0.062, 0.45], 0.004];
/** Its worn brown wood, and its grain: heights up its flanks and how light the wood is there. */
export const WOOD_INK = [0.215, 0.135, 0.078];
export const GRAIN = [
  [0.029, 0.7],
  [0.033, 0.95],
  [0.039, 1.2],
  [0.0435, 0.72],
  [0.0495, 1.15],
  [0.0545, 0.8],
  [0.058, 1.1],
  [0.062, 1.25],
];
/** The dark rail along its top, under the bolt. */
export const RAIL: Slab = [[-0.007, 0.06, 0.14], [0.007, 0.0645, 0.452], 0];
export const RECEIVER: Slab = [[-0.021, 0.052, -0.014], [0.021, 0.099, 0.148], 0.005];
/** The two clamps that hold the stock's tubes, over and under the cooling fins. */
export const CLAMPS: Slab[] = [
  [[-0.0225, 0.077, -0.062], [0.0225, 0.0965, 0.006], 0.003],
  [[-0.0215, 0.0265, -0.062], [0.0215, 0.0445, 0.02], 0.003],
];
/** The fins between them: the drum's middle, its foot and its top, its ribs' outer and inner radius. */
export const FINS = { f: -0.039, y: [0.043, 0.079], r: [0.0205, 0.0165], ribs: [0, 6, 6] };
/** The domed cap on the upper clamp: ahead, height, radius, rise. */
export const DOME = [-0.045, 0.096, 0.0145, 0.007];
/** The sight rail on the receiver, and its teeth: the first's place, their spacing, how many. */
export const SIGHT_RAIL: Slab = [[-0.008, 0.098, -0.014], [0.008, 0.1015, 0.128], 0];
/** Bands bent over the receiver under each mount, half as long as they stand apart. */
export const BANDS = [
  [0.012, 0.026],
  [0.09, 0.104],
];
export const BAND = { x: 0.0222, y: [0.083, 0.1003] };
/** The spring leaf that holds the bolt down, off the receiver's front: [height, ahead], half its width and thickness. */
export const LEAF = [
  [0.096, 0.142],
  [0.0925, 0.172],
  [0.0862, 0.2],
  [0.0878, 0.209],
];
export const LEAF_AT = [0.0045, 0.001];

/** The pistol grip: [height, ahead, half width, half length], top to bottom, leaning back a little. */
export const GRIP = [
  [0.036, 0.004, 0.0125, 0.0185],
  [0.022, 0.003, 0.013, 0.0205],
  [-0.045, -0.006, 0.0135, 0.021],
  [-0.063, -0.009, 0.0145, 0.0235],
];
export const GUARD = [
  [0.031, 0.077],
  [0.009, 0.075],
  [-0.001, 0.064],
  [-0.003, 0.043],
  [0.001, 0.018],
];
export const GUARD_AT = [0.0045, 0.0014];
export const TRIGGER = [
  [0.031, 0.038],
  [0.015, 0.041],
  [0.004, 0.049],
];
export const TRIGGER_AT = [0.003, 0.002];

/** The skeleton stock: the tubes' heights, where each steps [ahead, radius], and its rungs. */
export const TUBES = [0.0868, 0.0355];
export const TUBE_STEPS = [
  [-0.06, 0.0085],
  [-0.068, 0.0085],
  [-0.0682, 0.0046],
  [-0.135, 0.0046],
  [-0.1352, 0.0058],
  [-0.24, 0.0058],
];
export const RUNGS = [-0.158, -0.202];
export const RUNG_R = 0.0036;
/** The butt plate: [height, ahead, half width, half depth], and the leather behind it. */
export const BUTT = [
  [-0.047, -0.258, 0.013, 0.012],
  [-0.043, -0.256, 0.018, 0.0175],
  [0.1, -0.252, 0.0185, 0.0165],
  [0.114, -0.261, 0.0135, 0.0125],
];
export const PAD = [
  [-0.044, -0.274, 0.0135, 0.0135],
  [-0.034, -0.277, 0.0165, 0.017],
  [0.03, -0.268, 0.0175, 0.017],
  [0.104, -0.276, 0.0145, 0.014],
];
export const BOSS: Slab = [[-0.0095, 0.004, -0.24], [0.0095, 0.094, -0.2275], 0.004];

// The scope: low over the receiver, so that the crosshair stays clear of it.
export const SCOPE_Y = 0.1245;
/** Its turned body, from the eyepiece ahead: [radius, ahead]; its lenses lie inside the two rims. */
export const SCOPE = [
  [0.0125, -0.0905],
  [0.0135, -0.094],
  [0.0165, -0.0925],
  [0.0168, -0.044],
  [0.0092, -0.022],
  [0.0088, 0.088],
  [0.0165, 0.128],
  [0.0168, 0.156],
  [0.0135, 0.157],
  [0.0125, 0.153],
];
export const LENSES = [-0.0905, 0.153];
export const LENS_R = 0.0128;
/** The mounts: ahead (low, high), half width and heights. */
export const MOUNTS = [
  [0.013, 0.025],
  [0.091, 0.103],
];
/** The mounts' feet, then the jaws round the tube: half width, heights. */
export const MOUNT = [
  [0.0055, 0.1, 0.117],
  [0.0115, 0.1135, 0.1355],
];
/** The turrets: on top and on the right, [radius, out of the scope's axis]; where. */
export const TURRET = [
  [0.0085, 0.005],
  [0.0085, 0.0115],
  [0.0065, 0.0125],
  [0.0065, 0.0165],
];
export const TURRET_F = 0.058;

// The bow: a riser at the nose, two leaves swept back on each side, a cam between their tips.
export const RISER: Slab = [[-0.056, 0.018, 0.44], [0.056, 0.0625, 0.474], 0.006];
/** The two prongs either side of the bolt, and the silver heads over the limbs' roots: across, ahead, [radius, height]. */
export const PRONG: Slab = [[0.0115, 0.06, 0.452], [0.0225, 0.079, 0.478], 0.003];
export const HEAD_AT = [0.0445, 0.457];
export const HEAD = [
  [0.0085, 0.0615],
  [0.008, 0.066],
];
/** A leaf's curve from the riser to its tip, a cubic Bezier in plan: [across, ahead]. */
export const SWEEP = [
  [0.05, 0.456],
  [0.15, 0.466],
  [0.238, 0.412],
  [0.288, 0.3],
];
/** The leaves' middles, upper then lower, at the root and at the tip; half height and half thickness, root and tip. */
export const LEAVES = [
  [0.0505, 0.056],
  [0.0305, 0.006],
];
export const LEAF_HIGH = [0.0102, 0.0082];
export const LEAF_THICK = [0.0042, 0.0032];
/** The cams: their middle (across, ahead), the axle's ends, the wheels [foot, top, radius]: the big one, the string's. */
export const CAM_AT = [0.284, 0.307];
export const AXLE = [-0.005, 0.0665];
export const AXLE_R = 0.0032;
export const WHEELS = [
  [0.022, 0.0305, 0.0225],
  [0.0335, 0.041, 0.0145],
];
/** The string: its radius, its height on the cams, how far round them it leaves (ahead), and where it lies at rest. */
export const STRING_R = 0.0017;
export const STRING_Y = 0.037;
export const REST_F = 0.322;
/** The cables from cam to cam, through the fore stock: their height, their two places ahead, their radius. */
export const CABLE_Y = 0.046;
export const CABLES = [0.293, 0.303];
export const CABLE_R = 0.0013;

// The magazine (the user, 2026-12-31: far bigger, like an AK-47's): thirty bolts in a curved box, in a well
// ahead of the trigger guard, in the reference's battery's colours.
/** Its middle line, an arc that sweeps ahead as it goes down: where its top is (ahead, up), the arc's radius. */
export const MAG = [0.119, 0.034, 0.28];
/** One flank, from the back edge to the front: [out of the middle, ahead of the line], two flutes for the palm. */
export const FLANK = [
  [0.01, -0.036],
  [0.015, -0.031],
  [0.0126, -0.02],
  [0.015, -0.009],
  [0.0126, 0.002],
  [0.015, 0.031],
  [0.01, 0.036],
];
/** Its bands down the arc: [from, to, pieces far, near and in hand, ink: 0 dark, 1 blue, 2 yellow]. */
export const BANDS_DOWN = [
  [0, 0.046, 1, 1, 1, 1],
  [0.046, 0.208, 2, 3, 4, 2],
  [0.208, 0.226, 1, 1, 1, 1],
];
/** The floor plate: from, to, and how proud of the box it stands. */
export const FLOOR = [0.226, 0.234, 0.0022];
/** The slit that shows the bolts, five bars on a dark bed: the first's place down the arc, their step, height, how many; ahead from, to; their amber. */
export const SLIT = [0.06, 0.0155, 0.0088, 5, 0.01, 0.024];
export const AMBER = [1.25, 0.36, 0.02];
/**
 * Where the left hand takes it to reload, in the crossbow's space: the point of its left flank the palm
 * closes on; the way out of that flank (the palm faces it), the way the fingers run, round the front
 * edge, and the way up the box, along which the thumb lies on the near side.
 */
export const MAG_HOLD: Record<'at' | 'out' | 'fingers' | 'up', Vec3> = {
  at: [-0.015, -0.1002, -0.1533],
  out: [-1, 0, 0],
  fingers: [0, 0.4794, -0.8776],
  up: [0, 0.8776, 0.4794],
};
/**
 * How it goes in, its front edge first, as an AK's: hooked at `hinge` (the top of its front edge), its
 * foot swung ahead by `open` radians about `axis` (right-handed), then rocked back to 0.
 */
export const MAG_ROCK = { hinge: [0, 0.034, -0.155] as Vec3, axis: [1, 0, 0] as Vec3, open: 0.4 };
/** The well's four walls: behind it, ahead, and its two sides. */
export const EARS: Slab[] = [
  [[-0.0205, 0.012, 0.0785], [0.0205, 0.05, 0.0825], 0],
  [[-0.0205, 0.012, 0.156], [0.0205, 0.05, 0.1605], 0],
  [[-0.0205, 0.012, 0.0825], [-0.0162, 0.05, 0.156], 0],
  [[0.0162, 0.012, 0.0825], [0.0205, 0.05, 0.156], 0],
];
/** The battery this magazine took the place of: hold.ts still has the hand under it, until the reload takes MAG_HOLD. */
export const CASE = [0.0215, -0.021];
export const CELLS = [[0.087, 0.209]];

/** The wires on the stock's flanks: [height, ahead] on the left (blue, from the well) and on the right (red). */
export const BLUE_WIRE = [
  [0.022, 0.0785],
  [0.042, 0.07],
  [0.049, 0.036],
  [0.046, 0.016],
  [0.038, 0.004],
];
export const RED_WIRE = [
  [0.046, 0.034],
  [0.051, 0.075],
  [0.045, 0.1],
  [0.048, 0.15],
  [0.039, 0.2],
  [0.045, 0.24],
  [0.036, 0.4],
];
export const WIRE_R = 0.0013;
export const WIRE_X = 0.0187;
/** The two green lights on the right: ahead, height, radius. */
export const LEDS = [
  [0.031, 0.039],
  [0.045, 0.039],
];
export const LED_R = 0.0034;
export const LED_X = 0.0186;

// The bolt.
export const BOLT_R = 0.0085;
export const BOLT_LONG = 0.4;
/** Its light from tail to tip: [share along it, r, g, b], unlit and blooming. */
export const BOLT_HUE = [
  [0, 1.05, 0.2, 0.02],
  [0.35, 1.2, 0.36, 0.03],
  [0.7, 1.35, 0.8, 0.05],
  [1, 1.45, 1.15, 0.12],
];
/** The strokes wound round it: turns over its length, how much darker they are. */
export const WOUND = [2, 0.4];

/** Sides and pieces at each level of detail: far, near, in hand. */
export const FINE = {
  scope: [4, 8, 11],
  limb: [3, 5, 6],
  wheel: [4, 6, 8],
  small: [4, 5, 5],
  round: [4, 6, 8],
  bolt: [4, 6, 8],
  boltRows: [1, 3, 5],
} as const;
