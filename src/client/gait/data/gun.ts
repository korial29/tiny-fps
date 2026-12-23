// A gunner at a bunker's laser gun (assault/gun/rider.ts, issue #963): his pose over the gait's,
// in the gait's builders (build.ts, reach.ts). Radians and metres.

/** How fast the pose goes onto the gun and off it, per second. */
export const MOUNT_RATE = 9;
/**
 * Leaned in over the grips: the forward bend of the spine and the chest, more
 * as the barrels go down (`down` a radian of pitch); `spine` is the spine's share, the rest the chest's.
 */
export const GUN_LEAN = { bend: 0.26, down: 0.3, spine: 0.4 };
/** A braced stance behind the gun: the pelvis tipped forward by GUN_KNEE × 0.3 radians, the hips GUN_DROP metres down (the knees bend to it). */
export const GUN_KNEE = 0.16;
export const GUN_DROP = 0.06;
/** The elbows' way, in the gun's frame (right, up, back): out and down, bent. */
export const GUN_ELBOW: [number, number, number] = [0.75, -1, 0.25];
/** The fist's knuckles' line round a handle, in the gun's frame: ahead and a little down (unit). */
export const GUN_KNUCKLES: [number, number, number] = [0, -0.243, -0.97];
/** The wrist this far back along that line from the handle's middle: the palm round the handle. */
export const GUN_PALM = 0.075;
/** The breath and the tremor of a held aim: the chest's sway, radians, and its rate, Hz. */
export const GUN_ALIVE = { sway: 0.012, hz: 0.31 };

// As others see him (gait/gun.ts; the user, 2026-12-23): the numbers above are left to the eye's own body.

/**
 * The brace behind the gun. The feet (the left's, then the right's): out to the side, ahead of the
 * place he is drawn at, turned out, the heel's rise (radians), and a step's `lift` of a walk's; the hips back and down, metres, and what a radian of the
 * barrels' down adds to and takes off that, to a most down (he crouches to aim up, stands over it to aim down); the pelvis's
 * tip and its turn over the back foot; the trunk's lean and what a radian down adds, `share` of it
 * the spine's; the shoulders forward (left, right) and down; the neck out and the chin up as much,
 * the head tilted. `carry`: metres the hips trail a radian of the turn's lag, `trail` that lag's rate, `lag` what
 * the chest comes after the spine by (radians for a radian a second of it), and
 * `follow` the hips' and the spine's, then the chest's after the pitch, per second.
 */
export const BRACE = {
  wide: [0.19, 0.21],
  fore: [0.16, -0.4],
  toe: [0.06, 0.55],
  heel: [0.04, 0.13],
  lift: 1.1,
  back: [0.1, 0],
  drop: [0.03, 0.28, 0.13],
  hips: 0.1,
  turn: 0.15,
  lean: [0.33, -0.36],
  share: 0.45,
  reach: [0.2, 0.14],
  sink: [0.1, 0.35],
  crane: 0.12,
  tilt: 0.05,
  carry: 0.25,
  trail: 6.5,
  lag: 0.05,
  follow: [14, 7],
};
/**
 * The fists turned in round their handles as the elbows come out (radians: level, and a radian of the
 * barrels' down more), and tipped up on them by the second pair: with the barrels far down the handles
 * lie forward, and forearms from straight behind broke the wrists (108 degrees).
 */
export const GUN_FIST = { turn: 0.38, tip: [0.4, 1.05] };
/** A foot this far off its place (metres, a quarter of its turn in radians with it) steps there: as he turns, then once he is still. */
export const GUN_STEP = [0.17, 0.07];
/** The elbows' way, the left's then the right's: this far out for one down, whatever the gun's pitch, hung under the hands. */
export const GUN_HANG = [1.38, 1.45];
/** The left hand comes onto its grip after the right, and off it first: its share of the way, to this power. */
export const GUN_AFTER = 2.2;

/**
 * The burst. `hold`: seconds a rise of the heat has him firing (the snapshots' gap and more); `uneven`
 * the share the bolts' pace drifts by; `late` and `force`: each bolt's own delay (at most, of the time
 * between two) and its force; `rise`: the share of that time a kick takes to come in; the shove's
 * spring (rate, damping: it passes its mark and settles as he lets go) and its wander (share, Hz).
 */
export const FIRING = {
  hold: 0.15,
  uneven: 0.12,
  late: 0.22,
  force: [0.45, 1.15],
  rise: 0.2,
  spring: [10, 0.42],
  wander: [0.45, 1.7],
};
/** What the burst holds him back by while it lasts: the hips back and down (metres), then radians. */
export const SHOVE = {
  hips: 0.03,
  sink: 0.015,
  pelvis: 0.03,
  spine: 0.035,
  chest: 0.045,
  shoulder: 0.09,
};
/** Each bolt's kick [how much, seconds after the hands']: metres for the hands, the hips and the knees, radians else. */
export const KICK = {
  hand: [0.006, 0],
  elbow: [0.17, 0.012],
  shoulder: [0.085, 0.024],
  shrug: 0.05,
  chest: [0.02, 0.036],
  spine: [0.013, 0.048],
  hips: [0.007, 0.055],
  knees: [0.006, 0.065],
  /** The heels' lift, by the shove. */
  heel: -0.4,
  neck: [0.022, 0.05],
  head: [0.03, 0.066],
} as const;
/** The life of the held brace, each [how much, changes of mind a second; the elbows', the left's then the right's]: metres for the hips, radians else. */
export const GUN_LIFE = {
  side: [0.022, 0.37],
  fore: [0.014, 0.53],
  sink: [0.012, 0.61],
  pelvis: [0.025, 0.47],
  twist: [0.03, 0.71],
  roll: [0.025, 0.59],
  bend: [0.022, 0.83],
  shoulder: [0.04, 0.97],
  neck: [0.035, 1.03],
  head: [0.04, 0.89],
  elbow: [0.28, 0.67, 0.89],
  heel: [0.6, 0.77],
  breath: 0.014,
} as const;
