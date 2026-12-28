// The caves' brood under a ceiling as numbers (hang.ts plays them; docs/CAVES.md "Walls and ceiling"): a heavy,
// supple beast that hangs by its claws (2026-12-28). Metres, seconds and radians unless said. "Ahead" is along its
// body toward its head, "down" out of the rock.

/**
 * The four limbs, hind left and right then fore left and right: where in the stride each lets go of the rock.
 * Never two at even beats: a big cat's walk, each hind paw a little before the fore one of its side.
 */
export const AT = [0.06, 0.52, 0.31, 0.8];
/**
 * Where each pair grips on the move, ahead of the middle of the body and out to its side; how much farther behind the
 * hind one waits, still, and how much farther ahead the fore one. A mark past the arm's reach (0.47 ahead) drags the hand.
 */
export const HOME = { hind: [-0.93, 0.32], fore: [0.18, 0.3], waits: 0.05, ahead: 0.18 };
/** How long a stance carries the body, at rest and at speed, and the speed it is at its longest at. */
export const STANCE = { shortest: 0.4, long: 0.57, at: 4 };
/** The share of the stride a paw holds, at a creep and at a run (m/s): a run is nearly all reach. */
export const DUTY = { slow: 0.74, fast: 0.4, at: 5 };
/** The fewest strides a second on the move, and the speed it counts as moving from. */
export const RATE = { least: 0.95, from: 0.3 };
/** How far off its beat a paw wanders (cycles), how far off its mark it lands, and how much shorter a reach may fall. */
export const RAGGED = { beat: 0.09, ahead: 0.08, side: 0.06, short: 0.35 };
/** How far a reaching paw hangs off the rock, how unequal two reaches are, and how far out it goes round. */
export const LIFT = { most: 0.22, uneven: 0.5, round: [0.06, 0.07] };
/**
 * The room a limb has beside the body: the least and the most ahead of its middle, then out to its side; how far past it
 * one is let hang, and how far above and under the body's own plane one goes.
 */
export const ROOM = {
  hind: [-1.2, -0.7, 0.16, 0.48],
  fore: [-0.16, 0.44, 0.08, 0.5],
  over: 0.04,
  up: 0.5,
  down: 0.24,
};
/** How far past its stance a paw is dragged before it must let go. */
export const STRAY = 0.2;
/** Still: a paw this far from its mark steps back to it, in so long. */
export const SHUFFLE = { off: 0.17, takes: 0.42 };
/** Still: a claw feels for a better hold, once in so many seconds (least, more), so long, so far off. */
export const REGRIP = { every: [0.9, 1.9], takes: 0.62, off: 0.09, lift: 0.075 };

/**
 * Where its weight goes, metres: off the paw that lets go, and here and there on its own as it hangs still. And how
 * uneven its pace is, as a share of it.
 */
export const WEIGHT = { off: 0.055, side: 0.065, ahead: 0.06, pace: 0.45 };
/** How far under the rock the pelvis hangs, still; how much lower the belly sags as a paw lets go. */
export const DEPTH = 0.475;
export const SAG = 0.09;
/** The pelvis's place behind the middle of the body. */
export const HALF = 0.26;
/**
 * The trunk is slung like a hammock: the pelvis's lean and the chest's, from the rock's
 * plane: its hips the lowest, so that its knees have room under the rock. The body its hits meet is flat (shared
 * CEILING): no joint goes 0.6 m under the rock.
 */
export const ARCHED = { pelvis: -0.18, chest: 0.12 };
/** How the trunk goes with the paws: the hips and the shoulders turn to the paw that reaches, and drop on its side; its back bows as its hind paws come under it. */
export const SWING = { hips: 0.2, chest: 0.34, drop: 0.2, surge: 0.03, bow: 0.36 };
/** How fast each part follows (1/s), the hips the slowest: they lag behind the turn, the head leads it. */
export const FOLLOW = {
  heading: 6.5,
  hips: 11,
  chest: 15,
  neck: 7,
  head: 19,
  plane: 7,
  tail: 4.5,
};
/** The most it bends to a turn, and how much of the turn still to go it bends by. */
export const LEAD = { most: 0.6, share: 0.55, bank: 0.3 };
/** Its breath: how often, how far the chest swells and the body rises on it. */
export const BREATH = { hz: 0.27, chest: 0.075, rise: 0.02 };

/** The furthest its head looks off its chest's front: its dome's rear meets its back past it. And the rest of the dome's room off its back (xeno/nape.ts), told as its share. */
export const GAZE = { most: 1.75, nape: -1.05 };
/** How much its head wanders as it watches him, and tilts; how far it cocks it all at once now and then, still. */
export const WATCH = { yaw: 0.13, pitch: 0.08, tilt: 0.16, glance: 0.11 };
/** How much its spine and its shoulders work on their own, and how much more as it hangs still (radians, a share). */
export const LOOSE = { most: 0.05, still: 0.6 };

/** How fast it goes over from the wall to the rock over it and back (1/s): a roll of about half a second. */
export const OVER = 7.5;

/**
 * The warning (ALOFT.WARN, 30 ticks), seconds from its start: it draws itself up against the rock (`gather`, by so
 * much), its head snaps to him (`lock`), then a hind leg lets go, and the other: they swing down under it as its hips
 * roll and sag (`sags`), the chest after them.
 */
export const WARN = {
  gather: [0, 0.12],
  pull: 0.17,
  lock: 0.12,
  legs: [0.11, 0.2],
  drops: 0.2,
  roll: [0.16, 0.45],
  hips: 0.6,
  chest: 0.2,
  sags: 0.68,
  sink: 0.12,
  /** And it quivers all through it: how far (radians), how fast. */
  shiver: 0.07,
  hz: 8.3,
};
/** The hind legs let go: where the feet hang then and where they reach to land, off the hips in their own frame (out, up the spine, off the back); how fast they swing (1/s) and how little that dies. */
export const DANGLE = {
  at: [0.17, -0.66, 0.24],
  lands: [0.17, -0.5, -0.34],
  rate: 11,
  damping: 0.4,
};

/**
 * The drop: how fast the chest and the hips go round (1/s), how high the hips are over its feet as it lands, how fast the
 * body takes to the fall, how long the arms stay cocked, and where the claws go then, off the shoulders in the chest's own frame (as DANGLE).
 */
export const DROP = {
  chest: 17,
  hips: 10.5,
  high: 0.78,
  catch: 13,
  /** How long after the left hand the right one lets go. */
  last: 0.17,
  cock: 0.07,
  throws: 0.13,
  cocked: [0.3, 0.2, -0.26],
  claws: [0.12, 0.46, -0.2],
  /** How the hips are turned to the chest as it lands: its hind legs under it. */
  under: 0.45,
  arch: 0.5,
};

/** How long what is left of the last pose takes to go as one way of moving gives way to the next. */
export const SEAM = 0.3;
/** And of a limb's: it is on its own way sooner. */
export const LIMBS = 0.17;

/** Its tail: how far it hangs from the level it has on a wall, how far a turn throws it, how much it stirs, and how it stiffens as it gathers. */
export const TAIL = { hang: 0.5, thrown: 0.24, most: 0.9, stir: 0.3, coil: 0.35, warned: 0.55 };

/** Which way the elbows and the knees bend: out, down off the rock and ahead; how much farther out a knee swings as its paw reaches, the left's and the right's. */
export const POLE = { arm: [0.85, 0.5, -0.45], leg: [0.4, -0.2, 0.3], swings: [0.3, 0.55] };
/** How the claws hold: how far the fingers and the foot's sole are tipped into the rock, how far a wrist (and to its `side`, as a sine) and an ankle go off the bone over them (radians), how much the hand rolls with its forearm. */
export const GRIP = {
  claws: 0.3,
  heel: 1.2,
  peel: -0.3,
  wrist: 1.0,
  side: 0.22,
  ankle: 1.5,
  roll: 0.5,
};
