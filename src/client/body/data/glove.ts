// The gloved hand as numbers (glove.ts builds it): metres in the hand's space (x toward the thumb,
// y the back, z toward the fingers) unless said.
import type { Vec3 } from '../../mesh';

/** How many hands built in their own space are kept; past it, the least used lately is forgotten (a grip closing makes a new one a frame). */
export const KEPT = 128;
/** How far from the wrist the xeno's claws grow to their full size (hand()'s `grow`). */
export const GROW_REACH = 0.04;
/** The Hunter's nail: the share of the last phalanx its bed covers, how far it goes on past the fingertip (metres) and how much of that it curves toward the palm. */
export const NAIL = { bed: 0.62, free: 0.02, curve: 0.22, sides: 6 };
/**
 * The Hunter's nail's rings (the user, 2026-11-26: nails, long and pointed, not cones): where along
 * it (0 to 1 over its bed, 1 to 2 past the tip), its width and its thickness against the finger's.
 * The first under the skin: no open rim behind the nail to see into.
 */
export const NAIL_RINGS = [
  [0, 0.3, 0.1],
  [0.12, 0.52, 0.3],
  [0.5, 0.58, 0.34],
  [1, 0.52, 0.3],
  [1.3, 0.42, 0.24],
  [1.6, 0.27, 0.16],
  [1.85, 0.12, 0.08],
  [2, 0, 0],
];
/** How much narrower toward its tip the nail's bed is, against the finger's half thickness from its middle. */
export const NAIL_TAPER = 0.1;
/**
 * A claw for the nail: the Hunter's short ones' length (the xeno's: CLAW_L), how far along the
 * last phalanx it leaves the finger, how high on it (the Hunter's, the xeno's), how far it
 * hooks down, how much it straightens with a harder hook, and how much its direction turns down.
 */
export const SHORT_CLAW = 0.022;
export const CLAW_FROM = 0.68;
// The xeno's nail from halfway down its last phalanx and up on its back, as a nail (the user,
// 2026-12-09: short sharp nails; CLAW_FROM and a CLAW_UP of 0.04 before, a long claw out of the
// finger's axis, a horn on a short one).
export const CLAW_FROM_X = 0.5;
export const CLAW_UP_SHORT = 0.38;
export const CLAW_UP = 0.3;
export const CLAW_DROP = 0.45;
export const CLAW_STRAIGHT = 0.25;
export const CLAW_TURN = 0.9;
/**
 * A zombie's talons (the user, 2026-12-12): long curved talons of dark keratin grown out of a man's
 * fingertips, the nail split by them, one a finger: their length, metres (the thumb's THUMB_CLAW
 * share of it), how far along the last phalanx and how high on its back they leave it (the nail's
 * place), how much of CLAW_DROP they hook down (a slight hook), and their root's and point's colour.
 */
export const TALON = { length: 0.07, from: 0.55, up: 0.42, hook: 0.9 };
/**
 * A zombie's fingers' curl at most, half open and clawing, and at the height of a strike, spread
 * wide open (soldier/hands.ts).
 */
export const [TALON_CURL, TALON_STRIKE] = [0.45, 0.1];
/** The zombie Hunter's hands, baked in his model (hunter/marine.ts): opener, the talons down his thighs and not into his belt's strips. */
export const HUNTER_TALON_CURL = 0.2;
/** A rising zombie's talons not grown yet (survival/rise/): their size then, a nail's, of their own. */
export const TALON_STUB = 0.2;
export const [TALON_ROOT, TALON_TIP] = [
  [0.42, 0.37, 0.28],
  [0.06, 0.05, 0.045],
];
/**
 * The claw's rings: where along it and their width against the finger's. Flush on the finger at its
 * root, then swelling clear of the fingertip inside it; the first inside the finger.
 */
export const CLAW_RINGS = [
  [0, 0.35],
  [0.04, 0.66],
  [0.16, 0.74],
  [0.4, 0.56],
  [0.7, 0.3],
  [1, 0],
];
/**
 * The nail on a bare fingertip: an oval this far along the last phalanx, this high on its back
 * against the finger's half thickness and a hair out of it (metres), its half width against the
 * finger's and its half length (metres), in this many sides.
 */
export const NAIL_AT = 0.6;
export const NAIL_RISE = 0.79;
export const NAIL_HAIR = 0.0003;
export const NAIL_WIDE = 0.42;
export const NAIL_LONG = 0.005;
export const NAIL_SIDES = 8;
/** The nails' colour, mixed this far into the bare skin's. */
export const NAIL_PINK: Vec3 = [0.98, 0.74, 0.7];
export const NAIL_MIX = 0.4;
/** Where the four fingers leave the palm, index to little: across the hand, and how far along it, metres. */
export const ROOT_X = [0, 1, 2, 3].map(i => 0.034 - 0.0225 * i);
export const KNUCKLES = 0.092;
/** How far under the palm's axis the fingers' roots are. */
export const ROOT_Y = -0.004;
/** A tendon on the back of a bare hand: how far it stands out at the knuckles and its half width, metres. */
export const TENDON = [0.002, 0.0048];
/** How much of its height a tendon keeps at the wrist, and how close to the middle there it starts, of its knuckle's place. */
export const TENDON_WRIST = 0.2;
export const TENDON_IN = 0.3;
/** How much of a tendon's height the back of the hand stands under (none shows between them). */
export const TENDON_SUNK = 0.35;
/** How far a spread of 1 to 5 (fully spread) swings the fingers' roots along the palm. */
export const WIDE_SPREAD = 4;
export const ROOT_TILT = 3;
/**
 * The palm's rings past the cuff: [along, height, half width, half depth]. The heel of the hand
 * narrower than the knuckles and thick, the palm thinner toward the fingers (the user, 2026-11-17:
 * it was a mitt, as wide at the wrist as at the knuckles). The back of the hand runs down to the
 * level of the fingers' backs at the knuckles (the user, 2026-11-26): a fist's back, knuckle and
 * first phalanx make a square corner, with no step down from the hand to the finger. The palm's
 * side is where it was. Then the knuckles' ring and the end.
 */
export const PALM_RINGS = [
  [0.025, -0.00225, 0.038, 0.02125],
  [0.06, -0.0049, 0.045, 0.0144],
  [0.092, -0.00485, 0.046, 0.01165],
];
/** The xeno's, a lean hand. */
export const PALM_RINGS_X = [
  [0.025, 0, 0.043, 0.024],
  [0.06, -0.002, 0.046, 0.019],
  [0.092, -0.004, 0.046, 0.0125],
];
export const PALM_TIP = [0.104, -0.004, 0, 0];
/** How far the palm's first ring's normals lean toward the fingers. */
export const PALM_LEAN = 0.75;
/** The man's, on his flattened wrist (2026-12-30): what the sleeve's last ring leans, its lid deep in the palm (WRIST_END). */
export const PALM_LEAN_MAN = 0.28;
/** How much of a man's flesh the xeno's palm keeps (palmSkin()): a lean hand. */
export const FLESH_X = 0.5;
/** The thumb's root on the palm. */
export const THUMB_ROOT: Vec3 = [0.032, -0.01, 0.025];
/**
 * The thumb's thickness, the spread of its foot on the palm and its mound's height: the man's, and
 * the xeno's as they were.
 */
export const THUMB_MAN = [0.0116, 2, 0.0065];
export const THUMB_X = [0.0124, 1.7, 0.003];
/**
 * The thumb's length; a spread hand's thumb (the Hunter's on his disc, the user 2026-11-23) is this
 * much shorter, thicker at its foot and on a fuller mound.
 */
export const THUMB_L = 0.037;
export const WIDE_SHORT = 0.12;
export const WIDE_THICK = 0.1;
export const WIDE_MOUND = 0.5;
/** The thumb's claw: short, curled, fine (digit()'s reach, hook and root width). */
export const THUMB_CLAW = [0.6, 2.2, 0.7];
/** The xeno's tendons over the back of its hand, lighter than its skin by this. */
// 1 on 2026-12-09 (the user: normal hands; 1.5 before, pale rods across the back of the hand):
// relief only.
// 1.5 again on 2026-12-30 (the user: its arms' render better in its own eyes): thicker, wet and on a
// dark back (BACK_TONE), raised tendons.
export const SINEW_LIGHT = 1.5;
/** The tone of its hand's back under them, against its skin's: a dark hollow between two tendons. */
export const BACK_TONE = 0.5;
/** Over how far from the cuff, and from this far out to the side, that tone comes in, metres. */
export const TONE_IN = 0.02;
export const TONE_SIDE = 0.04;
/**
 * The tone of its fingers' rings (finger()'s), root to tip: dark in each joint's hollow, light on the
 * knuckles' heads, so the segments read apart.
 */
export const FINGER_TONE = [
  1, 1, 1.4, 1.3, 0.6, 0.8, 1.7, 1.7, 0.9, 0.5, 0.6, 0.8, 1.7, 1.6, 0.8, 0.5, 0.5, 0.5,
];
/**
 * Its claws' colour in the hand, root to point: a pale polished horn out of the black fingers (2026-12-30:
 * they had its skin's tone, CLAW and CLAW_TIP, its toes' still).
 */
export const HORN = [
  [0.3, 0.3, 0.3],
  [0.62, 0.62, 0.6],
];
