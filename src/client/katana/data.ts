// The electric katana's numbers (blade.ts builds it from them): its blade, its glowing edge, its
// collar, guard, wrapped grip and pommel, and their colours. Places are metres forward of the right
// hand's grip; a ring is [forward, half width, half height].
import { TALL } from './constants';

/** [share of the blade, half height, half thickness] from the root: it tapers to a point, the thickness too. */
export const STATIONS = [
  [0, TALL, 0.0041],
  [0.07, TALL, 0.0041],
  [0.17, 0.0188, 0.0041],
  [0.31, 0.0183, 0.004],
  [0.44, 0.0178, 0.0039],
  [0.58, 0.0172, 0.0036],
  [0.71, 0.0166, 0.0034],
  [0.82, 0.016, 0.0031],
  [0.9, 0.015, 0.0026],
  [0.96, 0.0122, 0.0019],
  [0.984, 0.0074, 0.001],
  [1, 0, 0],
];
/** The blade's section, edge, ridge, spine: the ridge's height and the spine's width, in the half height and thickness. */
export const RIDGE = 0.15;
export const SPINE = 0.6;

/** Steel: the bevelled edge, the flats, the spine. */
export const STEEL = [
  [0.7, 0.78, 0.9],
  [0.16, 0.2, 0.3],
  [0.07, 0.09, 0.14],
];
/** The cyan glow of the edge and of the pommel's bead. */
export const GLOW = [0.5, 1.9, 2.3];
/** The grip's violet check, its two colours. */
export const WRAP = [
  [0.26, 0.09, 0.5],
  [0.06, 0.04, 0.12],
];
export const IRON = [0.1, 0.09, 0.14];
export const BRASS = [0.5, 0.4, 0.16];

/** The edge's strip of light, just under it: how far under, its radius, and its sides round far and near. */
export const EDGE_DROP = 0.0012;
export const EDGE_R = 0.0026;
export const EDGE_FAR = 3;
export const EDGE_NEAR = 5;
/** Sides round the grip and the pommel, far and near. */
export const ROUND_FAR = 5;
export const ROUND_NEAR = 8;
/** The rounded-square guard: its radius, its sides round far and near, and its squareness. */
export const GUARD_R = 0.038;
export const GUARD_FAR = 8;
export const GUARD_NEAR = 16;
export const GUARD_SQUARE = 0.6;
/** The wrapped grip: its rings far and near, where it starts, how long it is, its half width and height, how much fuller in the middle. */
export const GRIP_FAR = 9;
export const GRIP_NEAR = 20;
export const GRIP_FROM = 0.052;
export const GRIP_LONG = 0.262;
export const GRIP_A = 0.0114;
export const GRIP_B = 0.0136;
export const GRIP_FULL = 0.1;

// The wrist blades and their housing (wrist.ts).
/** Pale blue steel (the user's model, 2026-11-24), and the edges'. */
export const WRIST_STEEL = [0.5, 0.62, 0.8];
export const WRIST_EDGE = [0.82, 0.89, 1];
/** How far the blades and their housing stand over the back of the hand. */
export const DORSAL_LIFT = 0.026;
/** How far each blade stands off the hand's middle, across it. */
export const WRIST_GAP = 0.024;
/** How much farther apart their points are, each side. */
export const WRIST_SPLAY = 0.012;
/**
 * Metres the wrist blades sit lower than the outline: their heels inside the lowered housing, under
 * its crown (the user, 2026-11-23: the blade always in its box).
 */
export const WRIST_SINK = 0.024;
/** How far the blades sit down into their housing, below where they were drawn first. */
export const BLADE_DROP = 0.028;
/** The blades' length to their first design's: short enough to fold back into their housing. */
export const BLADE_LENGTH = 0.8;
/** The housing's brushed silver, the bracer's (silver in hunter.ts). */
export const HOUSING = [0.57, 0.66, 0.66];
/** Its rails, a little paler, and what is cut in it. */
export const RAIL = [0.66, 0.74, 0.74];
export const SLOT = [0.07, 0.08, 0.09];
/** The exponent of its section's superellipse: the lower, the squarer. */
export const BOXY = 0.22;
/**
 * The housing's height (the user, 2026-11-23 and 11-24: a lower block, its crown 4 mm over the
 * blades' spines): its bed on the bracer, its crown, and its end over the forearm; where it starts
 * to fall to its end and how far along it does; its half width there and how much narrower at the end.
 */
export const HOUSING_BED = 0.03;
export const HOUSING_CROWN = 0.06;
export const HOUSING_END = 0.036;
export const HOUSING_FALL = 0.05;
export const HOUSING_RUN = 0.125;
export const HOUSING_HALF = 0.031;
export const HOUSING_NARROW = 0.006;
/** The housing's sections' steps round, far and near, and where they are along the hand. */
export const HOUSING_FAR = 8;
export const HOUSING_NEAR = 14;
export const HOUSING_YS = [
  -0.026, -0.0255, -0.024, -0.018, -0.012, 0, 0.025, 0.05, 0.075, 0.1, 0.125, 0.15, 0.175,
];
/** The ribbed rails along its shoulders: ridges near, the crest's and the trough's radius, the plain rail's far. */
export const RAIL_RIDGES = 20;
export const RAIL_CREST = 0.0058;
export const RAIL_TROUGH = 0.0036;
export const RAIL_PLAIN = 0.0047;
/**
 * The blades (the user's model, 2026-11-24), seen edge-on to the wrist: a long straight shank,
 * a flare, a round notch cut in behind it, two barbs swept back, each cut in under the next, and
 * a long point. Each station is the distance along the hand and the depth from spine to edge.
 */
export const WRIST_PROFILE = [
  [-0.012, 0.012],
  [0.166, 0.012],
  [0.178, 0.0225],
  [0.181, 0.014],
  [0.185, 0.0095],
  [0.19, 0.0075],
  [0.195, 0.0095],
  [0.199, 0.014],
  [0.202, 0.025],
  [0.216, 0.0165],
  [0.227, 0.0125],
  [0.231, 0.026],
  [0.27, 0.018],
  [0.312, 0.0095],
  [0.343, 0],
];

// The lightning crackling along the charged blade (sword.ts arcs()).
/** New arcs a second; how many may show, far and near; the share of them that skip a turn. */
export const ARC_RATE = 14;
export const ARCS_FAR = 2;
export const ARCS_NEAR = 4;
export const ARC_SKIP = 0.3;
/** An arc's length, at least ARC_SHORT and up to ARC_MORE longer; where along the blade it may start, and how far short of the tip it ends. */
export const ARC_SHORT = 0.12;
export const ARC_MORE = 0.2;
export const ARC_FROM = 0.12;
export const ARC_CLEAR = 0.17;
/** How far its zigzag strays, how far over the blade's middle line it runs, a ribbon's half width. */
export const ARC_JITTER = 0.04;
export const ARC_LIFT = 0.004;
export const ARC_HALF = 0.0035;
/** Its blue-white glow, which blooms. */
export const ARC_GLOW = [0.7, 1.9, 2.4];
/** Points along the line that casts the blade's shadow where it lies edge-on to the sun: the bend is 3 cm over a metre. It starts POMMEL behind the right hand. */
export const LINE_POINTS = 14;
export const POMMEL = 0.17;
