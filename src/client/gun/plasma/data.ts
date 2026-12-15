// The plasma pistol's tuned numbers (its hull, grip and strips), read by its builders; the hold stays in constants.ts.
import type { Station } from '../loft';
import type { GripRing } from './grip';
/** The battery's foot seated, forward and up (reload.ts's SEAT), and its way up the grip. */
export const FOOT = [-0.0434, -0.0868];
/** The lip round the mouth of the battery's seat: how far up from the battery's foot, and its radius. */
export const LIP = [
  [0.017, 0.0168],
  [0.0195, 0.0198],
  [0.031, 0.0202],
];

/** Up the grip, forward and up: the battery's way in (reload.ts's UP_GRIP), and across it toward its front. */
export const GRIP_UP = [0.447, 0.894];
export const GRIP_FRONT = [0.894, -0.447];
/**
 * Near: from inside the lower shell, a fillet out of it, the finger grooves on the front (the
 * little, ring and middle fingers; the index on the trigger above them), the palm swell on the
 * back, then the beavertail flaring back and up into the body over the web of the hand. The
 * battery (1.6 cm round, up to 5 mm under the origin) stays inside.
 */
export const GRIP: GripRing[] = [
  [-0.07, 0.023, 0.018, 0.023],
  [-0.06, 0.023, 0.0195, 0.021],
  [-0.051, 0.0195, 0.0185, 0.0188],
  [-0.042, 0.0172, 0.017, 0.018],
  [-0.031, 0.0175, 0.0178, 0.0186],
  [-0.02, 0.0182, 0.017, 0.0195],
  [-0.008, 0.0195, 0.0192, 0.0204],
  [0.004, 0.0193, 0.0175, 0.0207],
  [0.017, 0.0191, 0.019, 0.0202],
  [0.032, 0.0192, 0.0174, 0.0196],
  [0.046, 0.0215, 0.0178, 0.0214],
  [0.058, 0.0265, 0.0192, 0.027],
  [0.072, 0.032, 0.021, 0.033],
  [0.086, 0.032, 0.019, 0.03],
];
/** How far under the grip's first ring its foot closes. */
export const POMMEL = 0.004;
/** Far: the same outline without its grooves. */
export const GRIP_FAR: GripRing[] = [
  [-0.07, 0.023, 0.018, 0.023],
  [-0.051, 0.0225, 0.0195, 0.019],
  [0, 0.0194, 0.0182, 0.0202],
  [0.046, 0.0215, 0.0178, 0.0214],
  [0.064, 0.029, 0.02, 0.03],
  [0.086, 0.032, 0.019, 0.03],
];
/**
 * The grip faceted as the body (the user, 2026-12-15): its rings as octagons of GRIP_SIDES, flat
 * front, back and flanks, put out FACET times so their flats lie about where the round grip was
 * under the hand; its foot chamfered in by POMMEL_CUT.
 */
export const GRIP_SIDES = 8;
export const FACET = 1.03;
export const POMMEL_CUT = 0.25;
/** The inset panel on each flank, near: from and to up the grip, from and to across its flat (back 0, front 1), the cyan line's half width across it. */
export const PANEL_S = [-0.06, 0.046];
export const PANEL_U = [0.18, 0.82];
export const PANEL_LINE = 0.035;
/** The chamfered collar where the grip meets the body: the ring it stands round, how far out, its half height and its chamfer. */
export const COLLAR = {
  at: [0.064, 0.0272, 0.0193, 0.028] as GripRing,
  out: 1.06,
  h: 0.004,
  bevel: 0.0015,
};
/**
 * The trigger: a blade curving down and back from under the body, in front of the grip, where
 * the index lies: forward, up, half width, half thickness, as a tube's stations.
 */
export const TRIGGER: [number, number, number, number][] = [
  [0.0465, 0.066, 0.0045, 0.0037],
  [0.0445, 0.044, 0.0048, 0.0036],
  [0.0415, 0.027, 0.0042, 0.003],
  [0.0375, 0.014, 0.0034, 0.0024],
];

/**
 * The hull's stations, forward, up, half width, half height (loft.ts): round the grip's foot and
 * the battery's mouth as wide as the grip needs; ahead of it a slim blade (the user, 2026-12-06:
 * the crescent under the gun finer and more discreet), half as thick.
 */
export const HULL: Station[] = [
  [-0.05, -0.02, 0, 0],
  [-0.045, -0.025, 0.018, 0.012],
  [-0.025, -0.052, 0.032, 0.018],
  [0.01, -0.066, 0.025, 0.0145],
  [0.06, -0.06, 0.019, 0.012],
  [0.11, -0.04, 0.015, 0.0105],
  [0.16, 0, 0.011, 0.0085],
  [0.2, 0.04, 0.0068, 0.006],
  [0.222, 0.065, 0, 0],
];

/** The hull's facets: how far round from the sides' middles their corners are, in faces (half: flats there). */
export const HULL_FACET = 0.5;
/** The strips' cyan: dimmer than the emitter's, still over 1 so it blooms a little. */
export const STRIP_GLOW = 0.7;

// The upper body (the user, 2026-12-15: after a reference picture, its shapes in the pistol's own
// colours): a long flat deck over bevelled flanks, a thick rod along its top left edge, a taller
// front block round the emitter with a two-prong sight and glowing fins, the ammo screen in its own
// housing at the back tilted up to the eye, a ribbed wheel on the flank in front of the grip.
// Built in the AXIS frame (body.ts): x right, y up from the line REAR to MUZZLE, z back along it.

/** The body's long axis: through the model point AXIS_AT, falling AXIS_DROP for each metre forward (REAR to MUZZLE). */
export const AXIS_AT: [number, number, number] = [0, 0.0906, 0];
export const AXIS_DROP = 0.02 / 0.27;
/**
 * The receiver's section, right half, from the middle of the deck round to the middle of its foot
 * (across, up): the flat deck, a chamfered step down to a shoulder (the rod's bed on the left), a
 * chamfer to the flank, the flank, its lower face leaning in under it (the button's face,
 * reload.ts BUTTONS[0], under the left thumb), a chamfer and the foot.
 */
export const RECEIVER: [number, number][] = [
  [0, 0.026],
  [0.0205, 0.026],
  [0.0245, 0.0195],
  [0.036, 0.0195],
  [0.042, 0.0135],
  [0.0457, 0.0095],
  [0.0457, 0],
  [0.0317, -0.0245],
  [0.0265, -0.0275],
  [0, -0.0275],
];
/** The receiver's ends, forward: the back (under the screen's housing) and the front (in the front block); the back's chamfer. */
export const RECEIVER_F = [-0.056, 0.14];
export const RECEIVER_BEVEL = 0.002;
/** The front block's section as the receiver's, taller: its flank holds the fins. */
export const BLOCK: [number, number][] = [
  [0, 0.034],
  [0.021, 0.034],
  [0.036, 0.027],
  [0.042, 0.021],
  [0.042, -0.008],
  [0.031, -0.027],
  [0.024, -0.031],
  [0, -0.031],
];
/** The front block, forward: its back, its front face (round the emitter); its edges' chamfers back and front. */
export const BLOCK_F = [0.136, 0.2045];
export const BLOCK_BEVEL = [0.002, 0.004];
/** The rod along the top left edge: across and up its middle, its radius, from and to forward; the bands round it (forward). */
export const ROD = { x: -0.0305, y: 0.0253, r: 0.0058, from: -0.05, to: 0.15 };
export const ROD_BANDS = [-0.01, 0.06, 0.125];
/**
 * The screen's housing at the back: its side view (forward, up), round from the foot of its front
 * over its top and down its screen face to its foot at the back; half its width and its side
 * chamfer. Its face leans some 31 degrees up from straight back, toward the eye.
 */
export const HOUSING: [number, number][] = [
  [-0.012, 0.004],
  [-0.016, 0.026],
  [-0.026, 0.0545],
  [-0.031, 0.0595],
  [-0.0375, 0.0595],
  [-0.0659, 0.0129],
  [-0.0659, 0.006],
  [-0.06, -0.006],
];
export const HOUSING_W = 0.0288;
/**
 * The housing drawn above, scaled about its screen face's foot (the user, 2026-12-15: the screen
 * 20 % smaller), then carried forward and up: the screen a third of the way from the back toward
 * the middle of the deck (the user, 2026-12-15), as low as lets its foot clear the deck's panel by
 * a millimetre; the deck closed and plain behind it, the rod passing beside it.
 */
export const HOUSING_SCALE = 0.8;
export const HOUSING_SHIFT = [0.0338, 0.0107];
export const HOUSING_BEVEL = 0.0024;
/** The screen's half width and half height, on the housing's face. */
export const SCREEN_HALF = [0.024, 0.0172];
/** The deck's panel: from and to forward, its half width, its rim's width and how high the rim stands. */
export const PANEL = { from: 0.0115, to: 0.131, w: 0.0165, rim: 0.0024, lift: 0.0011 };
/** The two-prong front sight: its side view (forward, up), each prong's inner and outer face across. */
export const SIGHT: [number, number][] = [
  [0.17, 0.033],
  [0.194, 0.033],
  [0.19, 0.047],
  [0.184, 0.0505],
  [0.176, 0.0505],
];
export const SIGHT_X = [0.0028, 0.0058];
/** The sight's base on the block: side view, and its half width. */
export const SIGHT_BASE: [number, number][] = [
  [0.162, 0.033],
  [0.198, 0.033],
  [0.196, 0.037],
  [0.166, 0.037],
];
export const SIGHT_BASE_W = 0.0085;
/**
 * The fins on each face of the front block: slats leaning forward (their rear ends higher), the
 * glow between them. Each slat's foot up the flank, its length, its rise along it, how far it stands
 * out; from and to forward.
 */
export const FINS = {
  ups: [-0.006, 0.0, 0.006, 0.012],
  h: 0.0034,
  rise: 0.005,
  out: 0.0022,
  from: 0.148,
  to: 0.19,
};
/** The ribbed wheel on each lower face in front of the grip: forward, up its middle; radius, thickness, ribs far and near (far a plain disc of twice as many sides). */
export const WHEEL = { f: 0.084, y: -0.0125, r: 0.0125, t: 0.0045, ribs: [5, 16], rib: 0.0011 };
/** The small lights along each lower face, near its foot: forward, how many, their spacing, length and height, up. */
export const LIGHTS = { f: 0.105, n: 5, step: 0.0072, l: 0.0042, h: 0.0016, y: -0.0205 };
/** The cyan line along each flank: up it, its half height, from and to forward. */
export const FLANK_LINE = { y: 0.0047, h: 0.0007, from: -0.055, to: 0.134 };

// The small details near (the user, 2026-12-15: little glowing buttons and the like), plasma/greebles.ts.
/** The lit pills on the closed deck behind the screen: forward, across each, half length and half width, how high. */
export const PILLS = { f: -0.044, xs: [-0.011, 0, 0.011], l: 0.0034, w: 0.0013, h: 0.0009 };
/** The status lights on the screen's face under it: across each, their radius, how far under the screen's foot. */
export const LEDS = { xs: [0.0155, 0.0195], r: 0.0008, under: 0.0024 };
/** The vent slots on each side of the screen's housing: forward each, up from and to, half width. */
export const VENTS = { fs: [-0.015, -0.0105, -0.006, -0.0015], y: [0.0295, 0.0385], w: 0.0008 };
/** The screws at the deck panel's corners: their radius and height. */
export const SCREW = { r: 0.00085, h: 0.0004 };
/** The seams round the front block: forward each, half width. */
export const SEAMS = { fs: [0.1425, 0.1995], w: 0.00035 };

/**
 * The chrome (the user, 2026-12-15: a scratched chrome grey instead of the violet): its grey facing
 * down, on its sides (warmer: see paint.ts) and facing up, polished; and the grip's darker gunmetal, so the hand's hold reads apart.
 */
export const CHROME = [
  [0.15, 0.147, 0.14],
  [0.44, 0.41, 0.37],
  [0.52, 0.525, 0.53],
];
export const GUNMETAL = [
  [0.06, 0.06, 0.058],
  [0.22, 0.2, 0.18],
  [0.3, 0.305, 0.31],
];
/**
 * Its scratches (scratches.ts), near: how many, their lengths and widths (metres, at least a
 * pixel's width in the own view, so they hold still), how far over the face, the share pale, their
 * pale and dark greys, the least triangle they go on (m²), the most its normal may point down
 * (the faces under the gun go bare), and the seed.
 */
export const SCRATCH = {
  n: 200,
  l: [0.004, 0.012],
  w: [0.00045, 0.0007],
  lift: 0.00012,
  pale: 0.8,
  light: [0.95, 0.96, 1],
  dark: [0.36, 0.365, 0.38],
  least: 4e-6,
  down: -0.25,
  seed: 51,
};

/**
 * The back of the body (the user, 2026-12-15: details on the back), near; AXIS frame. Its end cap
 * on the receiver's rear face: a frame standing `out` behind the face between the rings `frame`
 * in from its edge (outer foot, outer top, inner top, inner foot), round a dark plate sunk back
 * to `sunk` behind the face.
 */
export const END_CAP = { frame: [0.0034, 0.0046, 0.0086, 0.0096], out: 0.0012, sunk: 0.0003 };
/** The lit status strip across the plate: its bars' count, width, height, gap and height up the plate. */
export const END_STRIP = { n: 3, w: 0.0062, h: 0.0016, gap: 0.0018, y: 0.0095 };
/** The port under it: up the plate, its glow's radius, its chrome ring's outer radius and how far it stands out. */
export const END_PORT = { y: -0.007, r: 0.0026, ring: 0.0042, out: 0.0008 };
/** The screws in the frame's top corners, across and up. */
export const END_SCREWS: [number, number][] = [
  [0.0335, 0.0112],
  [-0.0335, 0.0112],
];
/**
 * The heat-sink fins on the lower bevel of each flank, behind the hand: where along, from and to
 * across the bevel (0 its top, 1 its foot), how far out, their thickness and their chamfer.
 */
export const HEAT_FINS = {
  fs: [-0.0505, -0.0465, -0.0425],
  u: [0.12, 0.62],
  h: 0.0018,
  t: 0.0011,
  bevel: 0.0005,
};
/** The rear sight on the deck's back edge: its two ears' side view (forward, up) and their inner and outer x. */
export const NOTCH: [number, number][] = [
  [-0.0535, 0.0258],
  [-0.0535, 0.0282],
  [-0.0525, 0.0292],
  [-0.0495, 0.0292],
  [-0.0482, 0.0258],
];
export const NOTCH_X = [0.0024, 0.0072];
