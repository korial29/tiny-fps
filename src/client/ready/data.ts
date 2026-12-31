// The classes' combat-ready idles as numbers (the user, 2026-12-21: the idles in the third person
// and in the preview read as mannequins, "something more warlike"): metres, radians and seconds.
// stance.ts picks a class's row, gait/ lays its legs and trunk, arms.ts and coil.ts the rest.

/** How one of a class stands ready. Pairs are the left's then the right's. */
export interface Stance {
  /** How far each foot stands out to its side of the hips' middle, and ahead of it (negative behind). */
  wide: readonly [number, number];
  fore: readonly [number, number];
  /** How far each foot turns out to its side. */
  toe: readonly [number, number];
  /** How far each heel is off the floor, as the foot's pitch; it lives a little (LIVE.heel). */
  heel: readonly [number, number];
  /** How far the legs give: the share of their length the hips sink by. */
  give: number;
  /** The trunk's lean forward, and how far the hips go back under it (metres). */
  lean: number;
  sit: number;
  /** The pelvis's turn (positive to his left), and what of it the spine and the chest take back. */
  turn: number;
  back: number;
  /** The weight moved from leg to leg, out to the side and ahead; how long he stays on one, and how long he takes to go. */
  sway: readonly [number, number];
  dwell: number;
  go: number;
  /** The head's search from side to side, the share of it the chest follows with, and how long each look lasts. */
  scan: number;
  follow: number;
  look: number;
  /** The head's tilt to a side, over each look. */
  tilt: number;
  /** The breath's depth (against BREATH's) and its breaths a second. */
  breath: number;
  hz: number;
  /** His unrest: how much of LIVE's small quick movement goes through him, against the marine's. */
  nerve: number;
  /** How deep his sudden settles into his legs go. */
  settle: number;
  /** Whether a reload keeps its own trunk, over the same feet: it was tuned on the plain guard's. */
  yields?: boolean;
  /** The shoulders' roll (SHRUG), against FIDGETS'. */
  shrug: number;
  /**
   * The arms with nothing in his hands, or a pistol: the left's then the right's, as FISTS (the
   * upper arm's lift, out to the side and its turn inward, the elbow's bend).
   */
  arms: readonly [readonly number[], readonly number[]];
  /** How far his shoulders are back, and hang down (radians). */
  blades?: readonly [number, number];
  /** Whether his guns ride on him, both his hands free of them (the Hunter's). */
  free?: boolean;
  /** How much lower he crouches behind a bunker's gun and further back from it (gait/gun.ts), metres. */
  gun?: readonly [number, number];
  /** His own clock over the idles' common one (PACE): 1 if none. */
  pace?: number;
}

/** Braced behind his long gun: the left foot ahead, as his left hand on it, the trunk into it. */
export const MARINE: Stance = {
  wide: [0.2, 0.23],
  fore: [0.3, -0.3],
  toe: [0.08, 0.6],
  heel: [0.035, 0.12],
  give: 0.075,
  lean: 0.38,
  sit: 0.03,
  turn: -0.4,
  back: 0.4,
  sway: [0.045, 0.035],
  dwell: 2.9,
  go: 0.9,
  scan: 0.42,
  follow: 0.3,
  look: 2.1,
  tilt: 0.05,
  breath: 0.9,
  hz: 0.29,
  nerve: 1,
  settle: 0.045,
  yields: true,
  shrug: 0.7,
  arms: [
    [0.85, 0.12, 0.45, 1.5],
    [0.45, 0.16, 0.5, 1.75],
  ],
  // A little slower than PACE alone (the user, 2026-12-22).
  pace: 0.75,
};

/** Low and bladed over a long stance, the right foot ahead as in kendo, stalking from leg to leg behind his sword. */
export const NINJA: Stance = {
  wide: [0.17, 0.15],
  fore: [-0.38, 0.34],
  toe: [0.8, 0.02],
  heel: [0.2, 0.035],
  give: 0.15,
  lean: 0.34,
  sit: 0.04,
  turn: 0.45,
  back: -0.35,
  sway: [0.035, 0.075],
  dwell: 3.7,
  go: 1.5,
  scan: 0.16,
  follow: 0.5,
  look: 2.7,
  tilt: 0.09,
  breath: 0.6,
  // A breath in about 11 s at his pace.
  hz: 0.5,
  nerve: 1,
  settle: 0.055,
  shrug: 0.3,
  arms: [
    [0.5, 0.2, 0.5, 1.7],
    [0.85, 0.12, 0.4, 1.45],
  ],
  // As slow as the Hunter's (the user, 2026-12-22).
  pace: 0.4,
};

/**
 * Tall and massive, sizing up his prey: on nearly straight legs, the weight on one, the chest open
 * over them and heaving, the head tilting; his arms hang heavy, the right claw drawn back by the
 * thigh, the left longer and looser (the user, 2026-12-22: astride bent knees, leaning over two
 * level fists, he looked to be riding a motorbike). The upper arms half as far out to the sides (the
 * user, 2026-12-25: too far from the trunk, the armpits too wide; 0.34 and 0.36 before).
 */
export const HUNTER: Stance = {
  wide: [0.19, 0.21],
  fore: [0.12, -0.14],
  toe: [0.15, 0.55],
  heel: [0.02, 0.15],
  give: 0,
  lean: 0.07,
  sit: 0.005,
  turn: -0.14,
  back: 0.1,
  sway: [0.06, 0.035],
  dwell: 4.1,
  go: 1.2,
  scan: 0.3,
  follow: 0.4,
  look: 3.1,
  tilt: 0.2,
  breath: 1.1,
  // A breath in about 9 s at his pace.
  hz: 0.6,
  nerve: 1.6,
  settle: 0.022,
  shrug: 1.2,
  arms: [
    [0, 0.14, 0.3, 0.38],
    [-0.5, 0.17, -0.1, 0.85],
  ],
  blades: [0.14, 0.1],
  free: true,
  // A fifth taller than the others, behind the same gun.
  gun: [0.06, 0],
  // Much slower (the user, 2026-12-22): a heavy body that takes its time.
  pace: 0.4,
};

/** Coiled to spring: low on its animal's legs (prowl()), the back hunched, the head searching (coil.ts). */
export const XENO: Stance = {
  wide: [0.19, 0.21],
  fore: [0.23, -0.21],
  toe: [0.15, 0.4],
  heel: [0, 0],
  give: 0.12,
  lean: 0.4,
  sit: 0.08,
  turn: -0.18,
  back: 0.12,
  sway: [0.06, 0.05],
  dwell: 2.3,
  go: 0.55,
  scan: 0.34,
  follow: 0.45,
  look: 1.7,
  tilt: 0.2,
  breath: 1,
  hz: 0.55,
  nerve: 1.9,
  settle: 0.06,
  shrug: 0.5,
  arms: [
    [1.5, 0.1, -0.5, 1.2],
    [1.25, 0.15, -0.5, 1.4],
  ],
  // As slow as the Hunter's (the user, 2026-12-22).
  pace: 0.4,
};

/** How quickly the stance comes in once he stands, and goes, as a spring's rate per second. */
export const EASE = [7, 10];
/** The same for his hands, which leave the stance to aim, fire or reload. */
export const HANDS = [4, 14];
/** Off the level (radians) from where a long gun starts to follow the look, and where it lies on it. */
export const LOOK = [0.15, 0.4];
/** The trunk straightens as he looks far up or down: from which look, over how much, and the share of the lean. */
export const UPRIGHT = [0.2, 0.5, 0.85];
/** How much a bump's stagger takes off the depth of the stance and the hips' turn, for the legs' reach. */
export const STAGGERED = 0.8;
/** Seconds after a lock (a kill, a meal, a saber lock) before he stands ready again: its follow-through is its own. */
export const AFTER_LOCK = 3.8;

/** The small life of the joints: each its amplitude and its pace (changes of mind a second). */
export const LIVE = {
  pelvis: [0.045, 1.9],
  spine: [0.045, 2.1],
  chest: [0.055, 2.3],
  neck: [0.075, 2.3],
  shoulder: [0.065, 3.1],
  heel: [0.5, 2.2],
  arm: [0.06, 1.43],
  elbow: [0.1, 1.83],
  wrist: [0.12, 2.17],
} as const;

/** The sudden settles: one in each span of so many seconds, how fast it dies away and how fast it rocks. */
export const SETTLES = { every: 2.7, decay: 3.1, rate: 9.5 };
/** Seconds the chest, then the shoulders, come after the hips in a settle and after the head in a look. */
export const LAG = { chest: 0.11, arms: 0.2, follow: 0.28 };
/** Seconds a turn of the head to its next look takes: quick, as an eye's. */
export const GLANCE = 0.42;

/**
 * The long gun at a tight ready (carried()): how far its muzzle is under the look and to
 * its left (radians), wandering with the look (to the side and up), and the jolt of a settle or a new grip; `pole`: where
 * the left elbow goes, to the left, down and back: in under the gun.
 */
export const GUN_READY = {
  low: [0.42, 0.15],
  wander: [0.08, 0.06],
  pace: 1.31,
  jolt: 0.9,
  pole: [-0.2, 1, 0.8],
  /** Where the rifle's and the rail gun's right elbow goes, as RIFLE_ELBOW: closer in, the forearm still clear of the stock. */
  elbow: [1.2, -1, 0] as [number, number, number],
  /** How the left hand lies across the rail gun's front grip, as FORE_TILT. */
  square: 0.02,
};

/** A blade's guard at the ready from the eye (soldier/brandish.ts brandish()): the hands' place, the way of the blade, as CARRY. */
export interface Guard {
  hold: readonly number[];
  /** How far the whole goes between its two holds (dwell()), how long it stays in one and takes to go. */
  turn: readonly number[];
  every: number;
  go: number;
  /** The unrest of the hands (metres) and of the blade, and its pace. */
  live: readonly [number, number, number];
  /** How far a settle drops the hands, and tips the blade. */
  drop: readonly [number, number];
}

/** The katana by the right hip, its blade rising across him to the foe; turned over now and then. */
export const KATANA_READY: Guard = {
  hold: [0.01, -0.5, 0.28, -0.12, 0.47, 0.87],
  turn: [0.03, 0.03, -0.015, 0.09, 0.08, -0.05],
  every: 3.9,
  go: 1.1,
  live: [0.014, 0.07, 2.2],
  drop: [0.03, 0.12],
};
/**
 * The Hunter's wrist blades hang with his arms (HUNTER.arms), flexed now and then: how far the
 * wrists cock back, how long each is held (the right's so much longer) and how long it takes.
 */
export const CLAWS_FLEX = { cock: 0.2, every: [2.9, 3.7], go: 0.35, live: 1.4 };

/** The xeno's coil over its prowl (coil.ts): the bends of the spine, the chest, the neck and the head, the wrists', and the
 * heels' unrest over the balls of its feet: how far, its pace, and how far a settle drops them; the turn of a foot a bump throws it over. */
export const COIL = {
  bends: [-0.2, -0.26, 0.2, 0.06],
  wrist: -0.35,
  heel: [0.09, 2.5, 0.05],
  edge: 0.18,
};
/** How closed claws are at rest, how far they work, their pace, and the flex that shuts them now and then. */
export const CLAWS = { open: 0.16, work: 0.16, pace: 1.6, flex: 0.35 };
/**
 * The tail's unrest (coil.ts restless()), as Lash: its turn from side to side and how long each
 * lasts, how fast it whips over; its small twitches; how far it is up over the back; its lean, its rise.
 */
export const TAIL_READY = {
  side: 0.75,
  every: 1.9,
  go: 0.38,
  twitch: 0.16,
  arch: 0.22,
  lean: 0.25,
  rise: 0.25,
};

/**
 * The pace of every ready idle's clock against the match's (the user, 2026-12-21: at 1, then 0.6, they read as
 * over-excited, "surexcités"): its looks, sways, breaths, settles and small life all go this much slower.
 */
export const PACE = 0.45;
