// The Dictator's model (dictator/, the conquest's final boss; the look by the user, 2026-12-16): a
// wise, serene and benevolent-looking philosopher-tyrant, original, in the spirit of SWTOR's
// Valkorion and Witcher 3's Emhyr. Bald, a trimmed grey pointed beard, pale eyes; dark burnished armour
// trimmed with gold over a long crimson coat split at the legs; a crimson mantle down his back; a
// tall fluted collar behind his head whose rim rises in sun rays; a stole with his sun down his
// chest. The palace's red and gold, dark accents (demo/conquest/map/north.ts), and the pixel sheet
// of scripts/art/conquest/dictator.py for the silhouette. The marine's skin and rig: every gait,
// katana and launcher pose of the marine works on him. Metres in the rest pose, y up, -z ahead,
// +x his right; each piece is made round its joint's rest place (draw.ts).
import { HAIR_ROOT } from '../mesh';
import { COVER } from '../armor/regions/types';
import { TONES } from '../face/features';

/** His palette (linear colours, as skin/head.ts palette()). */
export const COLOR = {
  /** The coat, the mantle and the stole: deep crimson, the palace's red. */
  crimson: [0.34, 0.035, 0.045],
  /** The linings: a darker wine, toward plum. */
  lining: [0.14, 0.025, 0.05],
  /** The trousers under the coat. */
  trousers: [0.075, 0.03, 0.035],
  /** Boots, gloves and belt: near black leather. */
  leather: [0.045, 0.035, 0.035],
  sole: [0.02, 0.018, 0.018],
  /** Gold, on the GILT layer (mesh.ts): the trims, the sun, the throne's frame. */
  gold: [0.6, 0.4, 0.11],
  /** The collar's face: ivory. */
  ivory: [0.78, 0.72, 0.6],
  /**
   * His light armour's plates: burnished near black with an oxblood cast, gold trimmed (the
   * coordinator, 2026-12-19: ivory plates over the red read as a marine's uniform).
   */
  plate: [0.075, 0.03, 0.033],
  /** The beard, the brows and what is left of his hair: grey, near white. */
  grey: [0.5, 0.48, 0.45],
  /** Pale grey-blue eyes. */
  iris: [0.36, 0.42, 0.48],
};

/** His skin: the second lightest of TONES, an old man's who keeps out of the sun. */
export const TONE = TONES[1];

/** The marine's plates he wears (armor/): the chest's and the shoulder pads, no legs (the coat), no helmet. */
export const COVERED = COVER.CHEST | COVER.ARMS;

/** The beard's strands on the hair layer (mesh.ts HAIR_ROOT): root at the jaw, tip at the point. */
export const BEARD_LAYER = [HAIR_ROOT, HAIR_ROOT - 0.04] as const;

/**
 * The collar (on the chest): a fluted shell round the neck from behind, open at the throat. `arc`
 * half its turn from the back (radians); its foot `foot` high at the back and `rise` more at its
 * ends (over the shoulders); its top `top` high at the back, `drop` lower at its ends (wings that
 * sweep down to the shoulders); radii across and back at the foot and the top; `flutes` ridges of
 * depth `flute`; the rim's sun rays `ray` high on each ridge; `thick` its shell, `gilt` the share of
 * its height gilded at the rim.
 */
export const COLLAR = {
  arc: 1.72,
  foot: 1.445,
  rise: 0.045,
  top: 1.84,
  drop: 0.27,
  r0: [0.168, 0.165],
  r1: [0.22, 0.2],
  /** Where the shell's axis is, ahead (-) or behind (+) the chest joint. */
  z: 0.005,
  flutes: 8,
  flute: 0.013,
  ray: 0.035,
  thick: 0.009,
  gilt: 0.07,
};

/**
 * The mantle (on the chest): a cloak down his back from under the collar, `top` to `bottom` high,
 * `w` half wide at the top and `flare` wider at its hem, `z` behind the chest's middle at the top
 * and `out` further at the hem, curved round his back by `wrap`; `folds` waves of depth `fold`.
 */
export const MANTLE = {
  top: 1.49,
  bottom: 1.0,
  w: 0.165,
  flare: 0.05,
  z: 0.15,
  out: 0.035,
  wrap: 0.06,
  folds: 3.5,
  fold: 0.012,
  thick: 0.008,
  hem: 0.035,
};

/**
 * The coat's skirt round his hips (on the pelvis), open in front: from `top` to `hem`, over the
 * angles `from` to its mirror (radians from the front, round by his right), its radii across and
 * behind at the top and at the hem.
 */
export const SKIRT = {
  top: 1.1,
  hem: 0.84,
  from: 1.2,
  r0: [0.18, 0.145],
  r1: [0.27, 0.235],
  z: -0.01,
  thick: 0.008,
};

/**
 * The coat's tails, each split in two (the user's brief: a coat split at the legs): the upper on
 * the thigh from `top` to `low`, the lower on the shin from `top` to the hem `low`, round the leg's
 * axis from `from` (outside, near the front) to `to` (behind, to the back's middle), radii across
 * and behind at the top and at the bottom. The right leg's; the left mirrors them.
 */
export const TAIL = {
  from: 1.25,
  to: 3.72,
  upper: { top: 1.05, low: 0.44, r0: [0.135, 0.195], r1: [0.2, 0.225] },
  lower: { top: 0.57, low: 0.3, r0: [0.205, 0.23], r1: [0.22, 0.25] },
  thick: 0.008,
  hem: 0.03,
};

/** The belt (on the pelvis): a band from `low` to `high`, its radii, a gilt rim `rim` wide; the sun buckle's radius and its rays'. */
export const BELT = {
  low: 1.02,
  high: 1.1,
  r: [0.183, 0.142],
  z: -0.012,
  rim: 0.01,
  sun: 0.042,
  rays: 0.064,
  points: 12,
};

/**
 * The stole (on the chest): two bands down his front, `x` from the middle at the top and at the
 * bottom, `w` wide, `off` ahead of the chest's front (its armour under), from `top` to `low`; the
 * front of his chest by height (the rest skin's middle line, measured 2026-12-19).
 */
export const STOLE = {
  x: [0.085, 0.07],
  w: 0.062,
  off: 0.03,
  top: 1.47,
  low: 1.02,
  front: [
    [1.5, -0.105],
    [1.45, -0.132],
    [1.4, -0.145],
    [1.35, -0.152],
    [1.3, -0.145],
    [1.25, -0.137],
    [1.2, -0.13],
    [1.1, -0.125],
    [1.0, -0.126],
  ] as [number, number][],
  /** The sun on his chest: its height, radius, rays' radius and how far ahead of the bands. */
  medal: [1.355, 0.034, 0.052, 0.008],
};

/**
 * The beard (on the head), a pointed loft: per ring its height, half width, front and back (z),
 * from under the lower lip down to the point.
 */
export const BEARD: [y: number, w: number, front: number, back: number][] = [
  [1.612, 0.05, -0.103, -0.06],
  [1.592, 0.061, -0.117, -0.05],
  [1.566, 0.053, -0.122, -0.058],
  [1.54, 0.038, -0.12, -0.074],
  [1.515, 0.022, -0.113, -0.088],
  [1.49, 0, -0.104, -0.104],
];

/**
 * The throne of phase 1 (palace red and gold), round the feet's point: a plinth, a cushion whose
 * top is `seat` high, the back, the armrests, and a sun behind his head on the back's top.
 */
export const THRONE = {
  seat: 0.46,
  /** Half its width, and its front and back (z). */
  w: 0.36,
  front: -0.24,
  back: 0.36,
  /** The back's top and its thickness. */
  top: 1.7,
  deep: 0.08,
  /** The armrests: inner and outer x, their top's height, front (z). */
  arm: [0.3, 0.41, 0.76, -0.2],
  /** The sun: its middle's height, its radius, its rays' radius, how many. */
  sun: [1.78, 0.2, 0.34, 16],
  frame: 0.035,
};

/**
 * The seated laugh (phase 1, laugh.ts): the pelvis down and back onto the cushion, reclined; the
 * trunk, neck and head back; the thighs on the seat, the feet forward and flat; the right hand on
 * its armrest, the left on his thigh. Radians, metres in his frame.
 */
export const LAUGH = {
  hips: [0, -0.375, 0.05],
  recline: 0.1,
  spine: 0.03,
  chest: 0.02,
  neck: 0.0,
  head: 0.04,
  /** The thighs' flexion from the pelvis and their spread. */
  hip: 1.25,
  spread: 0.12,
  /** Where the ankles go, and where the knees point (pole). */
  feet: [0.16, 0.075, -0.47],
  /** The right wrist on the armrest, the left on the thigh, and where each elbow points. */
  right: [0.355, 0.79, -0.15],
  rightPole: [0.3, -0.6, 0.8],
  left: [-0.17, 0.645, -0.22],
  leftPole: [-0.8, -0.2, 0.5],
  /** How closed his hands are, resting (0 open, 1 a fist: soldier/animate.ts's curls). */
  curl: 0.22,
  /** The forearms' turn, palm down (radians about the bone). */
  pronate: 1.2,
  /** The left hand's turn on his thigh, fingers in: the forearm's twist stays in range as it drifts. */
  splay: 0.15,
  // Irregular since the user's word of 2026-12-19 ("too stiff, not human enough: always add
  // imperfections to the movement"): a phrase of unequal bursts, uneven slaps, a pause with a
  // breath in, layered shakes and smooth noise on every joint. Everything loops on the phrase.
  /** The phrase's seconds: the loop. */
  phrase: 9.2,
  /** Its bursts: start (s), strength, length (s). A big one, two smaller, a pause, a last chuckle. */
  bursts: [
    [0, 1, 2.4],
    [2.75, 0.62, 1.35],
    [4.35, 0.4, 1.05],
    [8.05, 0.3, 0.75],
  ],
  /** The breath in of the pause (start, end s) and how far it lifts the chest (radians). */
  inhale: [6.6, 7.7, 0.05],
  /** His left hand rubbing his thigh in the pause: start, end (s), its strokes, its reach (m). */
  rub: [5.7, 7.4, 2, 0.035],
  /** The right foot shifting on the floor: start, end (s), how far forward and out (m). */
  shift: [5.2, 5.9, 0.05, 0.02],
  /** The shake's layers, in cycles a phrase (whole: it loops) and weight, its phase wander (rad). */
  shakes: [
    [40, 0.6],
    [62, 0.3],
    [27, 0.25],
  ],
  wander: 0.9,
  /** At a burst's full strength: the head back, the chest's shake, the shoulders' lift (right, left), the arch. */
  throw: 0.62,
  shake: 0.085,
  lift: [0.15, 0.1],
  arch: [0.1, 0.09],
  /** Seconds each joint follows the chest: pelvis, spine, chest, right shoulder, left shoulder, neck, head. */
  lag: [0.04, 0.02, 0, 0.07, 0.11, 0.12, 0.17],
  /** The head's tilt to his left, and its turn (radians). */
  tilt: 0.06,
  /** The right hand's slaps on the armrest: time (s), height (m); 1.27 and 1.42 a double tap. */
  slaps: [
    [0.3, 0.13],
    [0.78, 0.1],
    [1.27, 0.08],
    [1.42, 0.06],
    [2.05, 0.11],
    [3.0, 0.09],
    [3.62, 0.07],
    [4.7, 0.05],
  ],
  /** A slap's seconds, the share of it rising. */
  slap: [0.34, 0.62],
  /** The noise's lattice cells a phrase (whole: it loops). */
  cells: 11,
  /** The smooth drift's reach: pelvis (rad, rock, roll, turn), hips (m), spine, neck, head, limbs. */
  drift: {
    pelvis: [0.025, 0.035, 0.03],
    hips: [0.012, 0.006, 0.01],
    spine: 0.02,
    neck: 0.04,
    head: 0.05,
    knee: 0.06,
    foot: 0.05,
    hand: 0.02,
    wrist: 0.12,
    fingers: 0.1,
    breath: 0.012,
  },
};
