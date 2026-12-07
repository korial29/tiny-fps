// The kusarigama as numbers (model.ts builds its sickle and weight, draw.ts, chain.ts and the arms
// hold it): metres, in model space as place() takes it (x right, y up, -z forward), the grip at the
// origin. Sizes from a Blender blockout.
import type { Vec3 } from '../../mesh';
import { REAP } from '../../../shared/ninja/constants';
import type { Wrist } from './wrist';

/** Metres: the shaft forward of the grip and behind it, and how far the ring hangs behind that. */
export const SHAFT = { top: 0.28, butt: 0.17, ring: 0.02 };

/** The blade: how far it comes out, its width at the shaft, its thickness, how far under the shaft's top it sits, and how it rises then falls toward the hand. */
export const BLADE = {
  long: 0.25,
  wide: 0.05,
  thick: 0.005,
  under: 0.03,
  rise: 0.022,
  fall: 0.115,
};

/** How much the normals of the blade's sides turn over it. */
export const HOLLOW = 0.9;

export const WOOD = [0.16, 0.085, 0.045];
export const BAND = [0.46, 0.48, 0.52];
export const BODY = [0.15, 0.15, 0.165];
export const EDGE = [0.66, 0.68, 0.72];
/** The wrap: a dark indigo cord, off the wood's brown. */
export const WRAP = [0.07, 0.075, 0.12];

/** The weight's half length and width (m). */
export const WEIGHT = [0.036, 0.021];
/** Where the weight's chain is tied, behind its head in flight. */
export const TIED = WEIGHT[0] * 2;

/** How far the weight hangs from the fist, his own view's and the others' (m). */
export const HANG = { own: 0.07, seen: 0.28 };
/** How much longer the chain is let out as it whirls (m). */
export const LET = { own: 0.07, seen: 0.2 };

/** How thin the blade grows to its tip (of its thickness), and where its bevel starts (of its width). */
export const [THIN, BEVEL] = [0.8, 0.55];
/** The blade's width's power along it: it narrows fast at the tip. */
export const NARROW = 0.75;
/** Steps along the blade, by level of detail. */
export const BLADE_STEPS = [4, 7, 14];
/** The shaft's radius and its oval (across, up, along). */
export const SHAFT_R = 0.0125;
export const OVAL: Vec3 = [1.12, 0.92, 1];
/**
 * The shaft's profile: [radius (of SHAFT_R), from its butt (m; negative: from its top)], a little
 * thicker at both ends; `near` the stations added near and close.
 */
export const WOOD_PROFILE = {
  butt: [
    [0.85, 0],
    [1.12, 0.006],
  ],
  near: [
    [1, 0.07],
    [0.95, 0.3],
  ],
  top: [
    [1.02, -0.006],
    [0.8, 0],
  ],
};
/** The cord over the grip: its turns by level (one every two centimetres in hand), where it starts and its length; its radii (of SHAFT_R) under and over. */
export const CORD_WRAP = { turns: [1, 4, 7], from: 0.095, long: 0.17, r: [1.02, 1.22, 1.1] };
/**
 * The collar that holds the blade's tang (radii of SHAFT_R; lengths m), its edges chamfered by half
 * a millimetre, or plain from afar; where it starts under the shaft's top.
 */
export const COLLAR_R = [1.38, 1.44];
export const COLLAR_NEAR = [
  [0, 0],
  [1, 0.0005],
  [1, 0.001],
  [2, 0.004],
  [2, 0.0045],
  [2, 0.0535],
  [2, 0.054],
  [1, 0.057],
  [0, 0.058],
];
export const COLLAR_FAR = [
  [0, 0],
  [2, 0.003],
  [2, 0.055],
  [0, 0.058],
];
export const COLLAR_AT = 0.074;
/** The ring at the butt, which the chain is tied to: its radius, its thickness, how far in it sits. */
export const BUTT_RING = [0.015, 0.0035, 0.004];
/** The weight: its sides (close and near, far) and its rings ([radius of its width, length of its half length]). */
export const WEIGHT_SIDES = [6, 4];
export const WEIGHT_RINGS = [
  [0.35, 0],
  [1, 0.55],
  [1, 1.25],
  [0.3, 2],
];
/** How far past the butt's ring the chain starts; its last link into the weight. */
export const [RING_PAST, INTO] = [0.006, 0.006];
/** The chain's belly between the fists: the least, and how it falls as they part ([at none, per metre]). */
export const BELLY = [0.02, 0.16, 0.25];
/** How much of its hang the weight has at the bottom of a beat (`down` 0). */
export const HUNG = 0.25;

/** Metres a link takes along the chain, its own length, its width and its wire's radius. */
export const LINK = { pitch: 0.027, long: 0.037, wide: 0.0215, wire: 0.0034 };
/** Within these metres of the eye a link is whole, then a flat bar, then the line takes over. */
export const [RINGS, BARS] = [0.95, 3.6];
/** The whole links and the bars a chain in flight has at most: past them the cheaper kind takes over. */
export const MOST = [9, 24];
/** The same for one that goes past the eye: the whole ones where it does. */
export const PAST = [18, 0];
/** The whole links of a chain in hand at most. */
export const HAND = 20;
/**
 * In flight the links are larger the further they are from the eye, from `from` metres on, `per` a
 * metre, up to `most` times: at their true size the own chain, nearly end on, was lost against the roof.
 */
export const GROW = { from: 0.6, per: 0.9, most: 2.6 };
/** Another's chain, seen from the side, grows no more than this: as wide as the line it runs into. */
export const ASIDE = 1.3;
/** The line: a segment's length (m), and its radius: this much a metre of distance, never under the wire. */
export const LINE = { long: 0.6, per: 0.0028, least: 0.0055 };
/** A link's steel, and the line's: darker, as the light between the links is lost in it. */
export const STEEL = [0.5, 0.52, 0.56];
export const DULL = [0.32, 0.33, 0.36];
/** The pieces the chain's curve is measured in. */
export const PIECES = 12;
/** A whole link's sides round its loop and round its wire. */
export const LINK_SIDES = [6, 3];
/** A bar's half width and half thickness (of the link's width and wire). */
export const BAR = [0.38, 1.5];
/** Under this length (m) no chain is drawn. */
export const SHORTEST = 0.01;
/** Past this share of its way up, a chain hangs: its frame is taken across x. */
export const HANGS = 0.95;
/** The line's radius in hand (of its least). */
export const HELD_LINE = 1.6;

/** A hold in the eye's space (right, up, forward, m): where the fist closes, where the elbow goes, and the wrist's turns, radians. */
export interface Hold {
  at: Vec3;
  pole: Vec3;
  wrist: Wrist;
}

export interface Hands {
  rest: Hold;
  whirl: Hold;
  cast: Hold;
  haul: Hold;
}

/** The sickle's cut: raised, through the foe, swept out. */
export type Cut = [Hold, Hold, Hold];

/** Both arms of a view, [left, right], the right one's cut, and the right one swinging the sickle on its chain. */
export type Holds = [Hands, Hands, Cut, Hold];

/** His own view: low in the two corners, the blade across the lower right. */
export const OWN_HOLDS: Holds = [
  {
    rest: { at: [-0.2, -0.168, 0.43], pole: [-0.45, -0.88, -0.2], wrist: [1.1, -0.25, -0.25] },
    whirl: { at: [-0.16, -0.195, 0.43], pole: [-0.35, -0.88, -0.1], wrist: [1.05, -0.25, -0.25] },
    cast: { at: [-0.14, -0.195, 0.44], pole: [-0.2, -0.88, -0.1], wrist: [0.8, -0.2, -0.3] },
    haul: { at: [-0.11, -0.195, 0.42], pole: [0, -0.88, -0.2], wrist: [0.6, -0.15, -0.35] },
  },
  {
    rest: { at: [0.23, -0.28, 0.42], pole: [0.45, -0.88, -0.17], wrist: [-0.7, 0.07, -0.35] },
    whirl: { at: [0.24, -0.29, 0.4], pole: [0.4, -0.88, -0.18], wrist: [-0.7, 0.05, -0.35] },
    cast: { at: [0.25, -0.3, 0.38], pole: [0.35, -0.88, -0.2], wrist: [-0.7, 0.04, -0.35] },
    haul: { at: [0.08, -0.22, 0.41], pole: [0, -0.88, -0.4], wrist: [-0.54, 0.4, -0.35] },
  },
  [
    { at: [0.3, 0.02, 0.4], pole: [0.48, -0.88, -0.22], wrist: [-0.9, 0.15, -0.35] },
    { at: [0.1, -0.13, 0.48], pole: [0.6, -0.88, -0.3], wrist: [-0.5, 0, -0.35] },
    { at: [-0.02, -0.27, 0.43], pole: [0.1, -0.88, -0.4], wrist: [0.6, -0.5, -0.35] },
  ],
  { at: [0.24, -0.215, 0.42], pole: [0.44, -0.88, -0.32], wrist: [-0.62, 0.1, -0.35] },
];

/** As the others see him: wider, from his eye along his look. */
export const SEEN_HOLDS: Holds = [
  {
    rest: { at: [-0.24, -0.4, 0.28], pole: [-0.2, -0.88, -0.27], wrist: [0.73, -0.3, -0.35] },
    whirl: { at: [-0.34, 0.06, 0.22], pole: [-0.6, -0.6, 0.1], wrist: [0.9, -0.3, -0.2] },
    cast: { at: [-0.1, -0.16, 0.5], pole: [-0.47, -0.88, 0.1], wrist: [0.3, -0.4, -0.35] },
    haul: { at: [-0.08, -0.3, 0.42], pole: [-0.6, -0.88, 0.1], wrist: [0, -0.2, -0.35] },
  },
  {
    rest: { at: [0.27, -0.4, 0.26], pole: [0.1, -0.88, -0.08], wrist: [-0.24, -0.1, -0.25] },
    whirl: { at: [0.28, -0.42, 0.2], pole: [0.1, -0.88, -0.08], wrist: [-0.24, -0.1, -0.25] },
    cast: { at: [0.3, -0.42, 0.1], pole: [0.1, -0.88, -0.2], wrist: [-0.24, -0.1, -0.25] },
    haul: { at: [0.12, -0.36, 0.28], pole: [0, -0.88, -0.2], wrist: [-0.08, 0.1, -0.25] },
  },
  [
    { at: [0.42, 0.18, 0.1], pole: [0.9, -0.4, 0], wrist: [-0.8, 0.2, -0.35] },
    { at: [0.14, -0.12, 0.48], pole: [1, -0.88, -0.5], wrist: [-0.6, 0, -0.35] },
    { at: [-0.16, -0.4, 0.36], pole: [0.65, -0.88, 0], wrist: [0, 0.1, -0.35] },
  ],
  { at: [0.26, 0.2, 0.2], pole: [1, -0.5, -0.2], wrist: [-0.8, 0.4, -0.3] },
];

/** The pull, hand over hand: pulls a second and how far each fist goes along the chain (m). */
export const TUG = { rate: 3.2, by: 0.07 };
/** Hanging against a wall: both fists (left, right) up (m) and nearer to him by this share, the sickle's less: at his eye it would fill the view. */
export const WALL_UP = [0.12, 0.04];
export const WALL_NEAR = [0.45, 0.15];
/** The left fist's own small circle as it whirls the weight (m). */
export const STIR = 0.025;
/** How far ahead of its shoulder his own left fist is at most (m), not throwing: crouched, the straight arm filled the view. */
export const REACH = 0.54;
/** The right fist's as it swings the sickle. */
export const SWING = 0.045;

/**
 * How far the blade is turned in the fist from the knuckles toward the palm, radians: the wrist
 * straight, it lies across the view.
 */
export const TOE = 0.6;
/** Under this share taken, the arms are not posed; under this weight, a hold is not blended in. */
export const [UNTAKEN, UNBLENDED] = [0.002, 0.001];
/** The weight's way round the left fist: the circle tipped out (back, forward) so that he sees it. */
export const TIPPED = [-0.45, -0.89];
/** How far the fist's small circle goes across, of its size. */
export const ACROSS = 0.5;

/** Metres of chain left as the sickle goes up, its foe drawn late behind it. */
export const RAISE = 5.5;

/** Metres of chain left as his fists draw in for the wall. */
export const NEAR = 2.6;

/** The sickle's strike, seconds from the blow: raised by `up` if it was not, swept out by `end`, back by `rest`. */
export const CUT = { up: 0.03, end: 0.14, hold: 0.22, rest: 0.5 };

/** Seconds the left arm takes to come up for the whirl. */
export const RISE = 0.14;
/** Seconds a whirl dropped before its release takes to die away. */
export const DROP = 0.2;
/** Seconds from the release to the arm out ahead. */
export const WHIP = 0.05;
/** How long the arm stays out after the release while the chain is not seen yet (s). */
export const WAIT = 0.2;

/** How far under its hold it goes to be put away (m): tall, it stood in front of the katana drawn. */
export const LOW = 0.9;

/** The turns' radius (m to the blade), and as shares of the ninja's height: theirs, and how far they tilt up one side and down the other. */
export const [RADIUS, HIGH, TILT] = [REAP.reach, 0.68, 0.58];
/** The sickle's size in flight, as the other blades thrown: it reads from afar. */
export const SIZE = 1.9;
/** Under this many metres from the hand it is its true size, then larger with the distance. */
export const CLOSE = 0.6;
/** The arc it leaves: turns long, its pieces, its height (m), and the light of its two strips: bright against a dark wall, dark against a pale roof. */
export const ARC = { long: 0.36, parts: 14, wide: 0.11 };
export const STRIPS = [
  [0.72, 0.77, 0.84],
  [0.16, 0.18, 0.22],
];
/** How far the blade's flat is tipped up, so that it is seen from his eye and not edge on. */
export const TIP = 0.9;
/** Under this much of the way out it is in the hand (draw.ts). */
export const THROWN_OUT = 0.06;
/** Past these metres from the eye the plain sickle. */
export const PLAIN = 14;

/** How rounded the turns' corner behind his back is. */
export const ROUND = 0.35;
/** Metres the sickle keeps from a wall, the ticks looked at ahead of it, and how much of the way out it goes or comes in a tick. */
export const [OFF, AHEAD, STEP] = [0.45, 5, 0.16];

/**
 * The hollow of a fist closed `curl` (hands()) on the sickle's shaft, measured on the fingers: how
 * far it is from the wrist along them and toward the palm (m), and how far it leans from the thumb
 * toward the fingertips, radians. Closed further, or held as the kunai (grip.ts), the shaft ran
 * beside the fingers and through them.
 */
export const HOLD = { reach: 0.066, palm: 0.0265, lean: 0.14, curl: 0.69 };

/** How closed the left fist is on the chain, thinner. */
export const CHAIN_CURL = 0.88;

/** As far as each goes either way. */
export const LIMIT: Wrist = [1.4, 1.2, 0.5];

/** The hand's place and the elbow's settle in this many rounds, each moving the other by a third as much. */
export const ROUNDS = 4;

/** From the middle of a fist to where what it holds comes out of it, on either side (m). */
export const HALF = 0.03;

/** How fast each of the reel's shares follows its state (1/s): the raise, the reap (in, out), the take, the hang, the chain out (out, in), the pull. */
export const FOLLOW_RAISE = 22;
export const FOLLOW_REAP = [30, 14];
export const FOLLOW_TAKE = 12;
export const FOLLOW_HANG = 16;
export const FOLLOW_OUT = [30, 9];
export const FOLLOW_PULL = 16;
/**
 * The whirl's beats (s): the arm comes up for the throw `lead` before its release; it stays out
 * until `WAIT` after it, then comes back from `late[0]` past that over `late[1]`; the weight's turns
 * (one and a half, faster and faster: its power), and how long it takes to be let down.
 */
export const LEAD = 0.04;
export const LATE = [-0.05, 0.15];
export const [TURNS, TURN_POWER, LET_DOWN] = [1.5, 1.5, 0.3];
/**
 * How the weight swings in hand: its own slow circle ([size, rate (rad/s), phase] each way) and the
 * stride's (size each way).
 */
export const SWINGS_X = [0.09, 2.3];
export const SWINGS_Z = [0.07, 1.7, 1];
export const SWINGS_STRIDE = [0.4, 0.3];
/** The left fist's sway: the right one's at its own pace and start (guard.ts): they never move as one. */
export const APART = { pace: 0.83, start: 11.3 };
/** The own fists' sway with the stride and the strain (swayOf()'s effort). */
export const OWN_SWAY = 0.3;
/** How fast standing still takes over from the stride (still = 1 - its amplitude times this). */
export const WALK_STILL = 4;
/** As the others see him: his eye ahead of his head (m), the speed of a full stride (m/s), the step's sway and the breath's ([m, rad/s]). */
export const SEEN_EYE = 0.08;
export const FULL_STRIDE = 9;
export const STEP_SWAY = 0.05;
export const BREATH = [0.006, 1.6];
/** The room round a whirl: the least share of the way out it keeps. */
export const LEAST_ROOM = 0.1;
/** The chain of the whirled sickle: its sag (m); ahead of him past this (cos), and the links another's chain has at most. */
export const [WHIRL_SAG, BEHIND] = [0.03, 0.85];
export const SEEN_LINKS = [0, 25];
/** The arc: fully out past this share of the reap; its ends taper over a third; a wall dims it past 90 % of the room. */
export const [OUT_FULL, TAPER] = [0.99, 3];
export const WALLED = [10, 9];
