// The ninja's bow and its arrow as numbers (bow.ts builds them): sizes in metres in the bow's own
// frame (x right, y up, -z forward), its grip at the origin.
import type { Vec3 } from '../../mesh';

/**
 * The bow (the user, 2026-12-02: a modern take-down recurve, not a yumi; the name stays): a riser
 * `riser` tall each way from the grip's middle, limbs `limb` long along their curve, how high the
 * nock sits on the string above the grip's middle: the arrow rests on the top of the bow hand's
 * fist, clear of the fingers round the grip, and `side` right of the bow's middle there: through
 * the riser's window, not through it (the user, 2026-12-02). The string sits `bend` + BRACE behind
 * the grip at rest (its brace) and comes `pull` further back drawn (view.ts, pose.ts).
 */
export const YUMI = { riser: 0.3, limb: 0.5, bend: 0.13, pull: 0.56, nock: 0.065, side: 0.02 };
/** How much further back than `bend` the string sits at rest: its brace. */
export const BRACE = 0.01;

/**
 * The colours (the user, 2026-12-06, after The Finals' recurve, its decals left out; in steel and
 * titanium, to stand out against the black gloves): satin light grey limbs, matte enough not to
 * glint like chrome, bolted to a walnut riser whose wood is the grip too, a red band round the
 * upper limb, a thin dark string and its black serving, the brass nocking point, a carbon shaft.
 */
export const LIMB_STEEL = [0.9, 0.91, 0.93];
export const LIMB_RED = [0.55, 0.06, 0.06];
export const LIMB_TIP = [0.3, 0.31, 0.33];
/** How much lighter the bare metal of worn edges is. */
export const WORN = 0.1;
/** Where a limb's edge starts to wear (|normal across|), and over how much it is worn through. */
export const EDGE = [0.35, 0.5];
/** The riser's wood: its tone as the vertex carries it (the shader's colour is its own, WOOD_GLSL). */
export const WOOD_TONE = 0.4;
export const STRING = [0.16, 0.16, 0.17];
export const SERVING = [0.05, 0.05, 0.055];
export const BRASS = [0.78, 0.6, 0.25];
export const NOCK = [0.85, 0.2, 0.08];
export const CARBON = [0.09, 0.09, 0.1];
/** Where the red band runs along the upper limb (0 at the riser, 1 at the tip). */
export const BAND = [0.18, 0.3];

/** Where along a limb (0 at the riser, 1 at the tip) it stops bending back and starts its recurve, and where the recurve ends in the straight tip. */
export const [WORK, CURL] = [0.76, 0.92];
/** The limb's angle back from straight up as it leaves the riser, and its tip's lean forward at rest (rad). */
export const [LEAVE, LEAN] = [0.24, -0.14];
/** How far forward of the grip the riser's ends hold the limbs. */
export const POCKET = -0.024;
/** Steps a limb's centre line is traced in, over its whole length. */
export const TRACE_STEPS = 64;
/** Drawn, how much further a limb bends back and how much its recurve opens, at full draw. */
export const [DRAW_BEND, DRAW_OPEN] = [1.1, 0.4];

/** A limb's half width (across, x) and thickness at `u` along it: wide and flat, narrowing to the tip. */
export const limbWidth = (u: number) => 0.036 - 0.021 * u ** 1.2;
export const limbThick = (u: number) => 0.0085 - 0.0035 * u;
/** The string's half thickness. */
export const STRING_R = 0.0016;

/**
 * The riser up from the lower pocket to the upper: [y, x, z, half width, half depth], smoothly
 * interpolated between (smooth()): wide and thin at the pockets as the limbs it holds, slim at
 * the grip, a fist's hold seen in the own view enlarged (the user, 2026-12-06: the grip was too thick), narrower still, and off to the left, at the window over it.
 */
export const RISER: number[][] = [
  [-YUMI.riser, 0, POCKET, 0.036, 0.0095],
  [-0.24, 0, -0.019, 0.03, 0.014],
  [-0.17, 0, -0.012, 0.02, 0.016],
  [-0.11, 0, -0.006, 0.011, 0.0135],
  [-0.06, 0, -0.003, 0.0095, 0.0125],
  [0, 0, -0.002, 0.009, 0.012],
  [0.035, 0.001, -0.003, 0.0095, 0.0125],
  [0.085, -0.006, -0.009, 0.012, 0.018],
  [0.16, -0.006, -0.012, 0.012, 0.019],
  [0.22, 0, -0.016, 0.022, 0.015],
  [YUMI.riser, 0, POCKET, 0.036, 0.0095],
];
/** Each level's sides round the riser and limbs, rings up the riser, and rings along a limb. */
export const LOFT = [
  [6, 8, 5],
  [10, 14, 9],
  [18, 30, 20],
];
/** How far past each tip the limb's loft closes. */
export const TIP_CLOSE = 0.004;

/** The arrow rest: a short round peg off the window's wall, under the arrow: from, to, radius. */
export const PEG: [Vec3, Vec3, number] = [[0.004, 0.054, -0.004], [0.024, 0.054, -0.004], 0.0028];
/**
 * The cap past each tip: how far it sits back along the limb, its size across (of the tip's
 * width), through (of the string's offset) and along.
 */
export const CAP = [-0.006, 0.52, 1.1, 0.012];
/** How far in from each tip the string's loop holds it. */
export const LOOP = -0.01;
/** How much the brace grows drawn, of `bend` (the limbs come back with the string). */
export const NOCK_BEND = 0.45;
/** The serving at the nock: up the string, down it, its thickness. */
export const SERVE = [0.08, 0.05, 0.0024];
/** The serving at each loop: from and to before the tip, its thickness. */
export const LOOP_SERVE = [0.05, 0.004, 0.0022];
/** The brass nocking point: from and to over the nock, its radius. */
export const NOCKING = [0.009, 0.015, 0.0034];
/** Draws the bow is built at, a step each: drawing it moves the limbs in steps too small to see. */
export const DRAW_STEPS = 12;

/** The sight's bead: a bright pin, seen against sky and wall alike. */
export const BEAD = [1, 0.78, 0.12];
/** The sight's ring round the bead: radius and thickness. */
export const SIGHT_RING = [0.014, 0.0016];
/** How far inside the riser's left side the sight's bar starts (of its half width), and the bar's radius. */
export const SIGHT_BAR = [0.7, 0.004];
/** The bead's lathed profile ([radius, length]) and how far behind the ring it sits. */
export const BEAD_PROFILE: [number, number][] = [
  [0, 0],
  [0.005, 0.0025],
  [0.005, 0.0075],
  [0, 0.01],
];
export const BEAD_BACK = 0.005;
/** Sides round the bead, past its level's. */
export const BEAD_MORE = 4;

/** An arrow's length (m): its nock at the origin, its head forward. */
export const ARROW_LONG = 0.85;
/** The shaft: where it starts behind the nock's end, how far short of the tip the head takes over, its radius. */
export const SHAFT_FROM = -0.012;
export const HEAD_LONG = 0.04;
export const SHAFT_R = 0.007;
/** The leaf head's profile ([radius, length]) and how flat it is. */
export const HEAD: [number, number][] = [
  [0, 0],
  [0.0075, 0.004],
  [0.0165, 0.022],
  [0, 0.055],
];
export const HEAD_FLAT = 0.35;
/** The nock: a bright plastic bulb over the shaft's end, round its back: its profile, how far back, sides round past its level's (close, else). */
export const NOCK_PROFILE: [number, number][] = [
  [0, 0],
  [0.0065, 0.003],
  [0.0082, 0.01],
  [0.0074, 0.016],
];
export const NOCK_BACK = 0.004;
export const NOCK_MORE = [0, -2];
/** Each feather a long flat half-leaf off the shaft: its length, its solid()'s radii, how far out and back it sits, how thin. */
export const FEATHER_LONG = 0.12;
export const FEATHER_RADII = [0, 0.022, 0.017, 0];
export const [FEATHER_OUT, FEATHER_BACK, FEATHER_THIN] = [0.009, -0.03, 0.1];
