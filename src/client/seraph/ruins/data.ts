// Seraphfall's ruins in numbers (docs/SERAPH.md, the user, 2026-12-15): the sanctuary's wall
// sections round each camp, heavy blocky masonry, scorched or rimed, crumbling. Where its sections
// and boxes stand is shared/seraph/ruins.ts'; here, how they are drawn. Red's; blue's is its mirror.
// Metres unless said.
import { COURSE, FOOT } from '../../../shared/seraph/ruins';

/** Pale weathered limestone, its dark (rain streaks, the soiled foot). */
export const LIME = [0.78, 0.74, 0.66];
export const LIME_DARK = [0.5, 0.45, 0.39];

/**
 * A block of the courses: its length along the wall at least and at most, the gap of its joints
 * (half of it each side), its bevel, and how deep it goes into the wall behind its face.
 */
export const BLOCK = { min: 0.65, max: 1.35, joint: 0.012, bevel: 0.06, depth: 0.4 };
/**
 * The wall's core behind the blocks, how deep from the face: within SKIN where a runner touches
 * (the joints show it), deeper over that, where missing blocks leave holes.
 */
export const CORE = [0.12, 0.55];

/**
 * How the blocks lie where a runner touches the face: pushed out or in at most (within SKIN with
 * their bevel), turned at most (radians), and how many are gone, their holes showing the core.
 */
export const TIGHT = { out: 0.09, in: 0.08, turn: 0.05, gone: 0.04 };
/**
 * Out of reach (over a sill, up a pier): the box's face is the relief's outer extent, the blocks
 * pushed out a little past it and in deep, turned about the upright and the wall's line at most;
 * how many are loose and how many gone, more near the broken top (`top`, the added share within a
 * metre and a half of it).
 */
export const LOOSE = {
  out: 0.1,
  in: 0.32,
  yaw: 0.12,
  roll: 0.09,
  share: 0.45,
  gone: 0.1,
  top: 0.3,
};

/** The broken top over a windowed section: how far it jags up and down, and the metres between its teeth. */
export const JAG = [1.1, 0.9];
/** How many voussoirs still stand on a lancet's haunches, its higher one and its lower: the crown's are gone. */
export const CROWN = [3, 2];

/** A pointed arch's radius as a share of its span, a lancet's and the sanctuary's arch's; its voussoirs' depth across the ring and the arc each spans. */
export const POINT = [0.8, 0.62];
export const VOUSSOIR = { ring: 0.5, arc: 0.55 };
/** How many voussoirs still stand on each haunch of the sanctuary's arch, from its left pier and its right. */
export const HAUNCH = [6, 3];
/** The mullion's stub in a lancet: its width, its depth and how many drums of it still stand. */
export const MULLION = { w: 0.34, d: 0.5, drums: [2, 1, 3] };

/** The faint glow along a broken top's edge: its height and its strength. */
export const EDGE_GLOW = [0.04, 0.35];

/** The ashlar the map's shader draws on the core's flat faces (glsl.ts STONY): its courses from the foot up and its blocks' length. */
export const ASHLAR = { y: FOOT + COURSE[0], h: COURSE[1], block: 1.1 };

/**
 * The rubble, drawn only. Heaps in the gaps between sections, on the rim behind the perch: [wall, from, to along it, how many stones], 0.5 m clear of the ends a runner touches.
 * Their stones' size at least and at most, and how far down they sink at most (a share of their height).
 */
export const HEAPS: [string, number, number, number][] = [
  ['back', 46.6, 49.2, 9],
  ['back', 56.8, 57.9, 5],
  ['west', 185.1, 185.9, 4],
];
export const STONES = { min: 0.22, max: 0.62, sink: 0.45 };
/** Stones lying on the perch at the walls' feet, low enough to step over: [wall, along, size]. */
export const FEET: [string, number, number][] = [
  ['back', 20.6, 0.3],
  ['back', 24.8, 0.26],
  ['back', 31.4, 0.32],
  ['back', 33.2, 0.22],
  ['back', 38.2, 0.3],
  ['back', 45.4, 0.26],
  ['back', 51.2, 0.32],
  ['back', 55.6, 0.24],
  ['back', 59.4, 0.3],
  ['back', 62.6, 0.28],
  ['west', 180.6, 0.28],
  ['west', 183.2, 0.32],
  ['west', 187.2, 0.26],
  ['east', 186.4, 0.3],
];

/**
 * A generated map's terrace (pier.ts; gen/seraph/terraces.ts, the user, 2026-12-18): a balcony
 * or a buttress pier of the sanctuary's masonry beside a lane's stone. Its courses' heights, from
 * the top down (the last one takes what is left, `least` at least, else the one over it does);
 * the paving's slabs, their length either way and thickness; under it the corbels, each course
 * stepping in `step` and `high` tall, and the core behind the joints, `core` deep.
 */
export const PIER = {
  course: [0.7, 1],
  /** Its blocks' lengths: longer than a wall's, a pier's ashlar. */
  block: [1.1, 2],
  /** The vertical corners' chamfer between the cap's course and the plinth's (the fit test samples 0.4 in from an edge), and each block's tone, either way. */
  chamfer: 0.3,
  tone: 0.12,
  least: 0.3,
  slab: [0.9, 1.6],
  slabThick: 0.3,
  corbels: 2,
  step: 0.4,
  high: 0.45,
  core: 0.12,
  /** The masonry torn off under the soffit: how many stones hang there, their size and tilt (radians) at most. */
  torn: [2, 4],
  tornSize: [0.45, 0.85],
  tornTilt: 0.35,
};
