// The katana's held guard, its block, its parry and the attacker thrown open, as numbers (the user,
// 2026-12-26: realistic kenjutsu). Holds are [grip x, y, z, blade x, y, z] from the eye (right, up,
// forward), as GUARD's (katana/poses.ts); trunks are [twist left, bend forward, lean left], radians.

/** One view's holds: the guard, how far a blocked cut drives it in, and where a parry sweeps it. */
export interface Holds {
  guard: readonly number[];
  block: readonly number[];
  parry: readonly number[];
}
/**
 * The guard in his own eyes: the hands low on the left, the blade rising across to the right edge
 * of the view, under the crosshair all along. Blocked, it is driven down and in; the parry beats
 * across, the tip over to the left.
 */
export const OWN: Holds = {
  guard: [0.04, -0.27, 0.46, 0.77, 0.3, 0.56],
  block: [-0.05, -0.075, -0.13, -0.14, 0.2, -0.34],
  parry: [-0.02, -0.25, 0.48, -0.62, 0.7, 0.35],
};
/**
 * As others see him: his left shoulder ahead, the hands before the left of the chest, the blade
 * rising across his throat to the right (the wrists in range there alone; the other way round the
 * right one is wrung). The parry whips the tip over to his left, a cut's way out of his line.
 */
export const SEEN: Holds = {
  guard: [-0.04, -0.57, 0.63, 0.63, 0.75, 0.2],
  block: [0.03, -0.05, -0.09, -0.06, -0.14, -0.2],
  parry: [-0.28, -0.42, 0.53, -0.76, 0.63, 0.15],
};
/**
 * His own fists between the ready hold and the guard: with straight wrists (clasp()) they would fly
 * up before his eyes as the blade passes AT across, so they are asked for lower and to the right
 * there (metres), over WIDTH of it.
 */
export const PASS = { by: [0.12, -0.13, 0], at: 0.39, width: 0.28 } as const;
/** The hands' unrest (metres), the blade's, and its pace, hertz. */
export const ALIVE = [0.013, 0.05, 1.27] as const;

/**
 * How fast the guard comes up, radians a second of its springs, and how much each passes its mark
 * (its damping): the hips, the trunk, the hands and the head, one after the other. The blade is
 * across in 0.1 s and still by 0.16.
 */
export const RISE = [
  [40, 0.8],
  [30, 0.75],
  [36, 0.8],
  [21, 0.7],
] as const;
/** And how fast it is let go. */
export const FALL = [
  [11, 0.85],
  [14, 0.85],
  [16, 0.9],
  [10, 0.8],
] as const;
/** The guard's trunk, its hips (ahead, down, to the right, metres), and how much of its twist the neck and the head take back. */
export const TRUNK = [0.33, 0.07, -0.05] as const;
/** How much of that twist goes as he steps sideways: his gait turns him already. */
export const SQUARED = 0.75;
/** And how far off his chest he then holds his fists, metres (right, up, ahead). */
export const CLEAR: readonly number[] = [0.05, -0.04, 0.18];
export const HIPS = [0.012, 0.075, 0.014] as const;
export const HEADED = [0.45, 0.4] as const;
/** The weight's shifts: across (metres), how long on a leg and how long to change (s); the hips' sink; the breath's bend, its hertz; the trunk's drift. */
export const SHIFT = { x: 0.022, every: 1.7, go: 0.55, sink: 0.014 } as const;
/** How much less his hips sink on the move, at WALKED m/s and over: the ankles could not follow. */
export const [WALK_SINK, WALKED] = [0.6, 1.5];
export const BREATH = { bend: 0.022, hz: 0.47 } as const;
export const DRIFT = [0.05, 1.13] as const;

/**
 * The same in his own eyes, slower and wider (the user, 2026-12-26: "in first person the movements
 * are too fast and short"): across in 0.1 s all the same, as the parry's window asks, still by 0.2.
 */
export const RISE_OWN = [
  [30, 0.8],
  [22, 0.75],
  [25, 0.82],
  [17, 0.7],
] as const;
export const FALL_OWN = [
  [9, 0.85],
  [10, 0.85],
  [12, 0.92],
  [8, 0.8],
] as const;
/** Seconds the guard stays up after a hit, the button let go or not. */
export const KEPT = 0.26;
export const KEPT_OWN = 0.36;
/** The shock of a blocked cut: [seconds, how far driven in]: at once, then eased back past the guard. */
export const SHOCK = [
  [0, 0],
  [0.04, 1],
  [0.09, 0.78],
  [0.17, 0.24],
  [0.27, -0.13],
  [0.4, 0.04],
  [0.52, 0],
];
/**
 * His own hold through a hit, on one curve with no corner in its speed (own/spline.ts): [seconds, grip
 * x, y, z, blade x, y, z] off the guard. A blocked cut drives the hands down and back to him, the
 * blade after them, and he pushes it back out past the guard. The parry beats across over the
 * top, across the middle by 0.1 s, runs on low there, and comes round to the guard.
 */
export const HIT_OWN = {
  block: [
    [0, 0, 0, 0, 0, 0, 0],
    [0.11, -0.09, -0.07, -0.22, -0.5, 0.3, -0.4],
    [0.32, 0.01, 0.02, 0.03, 0.06, -0.04, 0.06],
    [0.52, 0, 0, 0, 0, 0, 0],
  ],
  parry: [
    [0, 0, 0, 0, 0, 0, 0],
    [0.1, -0.12, 0.03, 0.02, -1.15, 0.5, 0.15],
    [0.21, -0.3, -0.06, -0.05, -1.72, -0.15, -0.25],
    [0.38, -0.14, 0.02, -0.02, -0.75, 0.5, -0.05],
    [0.58, 0, 0, 0, 0, 0, 0],
  ],
};
/** And how far his trunk goes with it, as SHOCK and SWEEP, and the view rolls with a whole one, radians to the left. */
export const SHOCK_OWN = [
  [0, 0],
  [0.08, 1],
  [0.28, -0.12],
  [0.46, 0],
];
export const SWEEP_OWN = [
  [0, 0],
  [0.17, 1],
  [0.38, 0.42],
  [0.58, 0],
];
export const ROLL_OWN = [-0.034, 0.05] as const;
/** What it does to the trunk and to the hips (as TRUNK, HIPS), and the blade's shudder: how far, radians a second, how fast it dies. */
export const SHOCK_TRUNK = [0.12, -0.24, 0.06] as const;
export const SHOCK_HIPS = [-0.05, 0.045, 0.01] as const;
export const SHUDDER = [0.05, 88, 13] as const;
/** The parry's sweep: [seconds, how far through], snapped out, held a moment, back to the guard. */
export const SWEEP = [
  [0, 0],
  [0.055, 0.96],
  [0.1, 1.08],
  [0.17, 0.98],
  [0.3, 0.42],
  [0.42, 0.06],
  [0.52, 0],
];
export const SWEEP_TRUNK = [-0.6, 0.05, 0.08] as const;
export const SWEEP_HIPS = [0.05, 0.015, -0.035] as const;
/** How late the hips, the waist, the chest, the neck and the head take a hit, seconds. */
export const LATE = [0.018, 0.01, 0.028, 0.05, 0.07] as const;

/** The attacker parried: seconds his cut takes to go out of him as his blade is thrown aside. */
export const SPENT = 0.13;
/** How far his arms are thrown open: [seconds, share], the right one's, the blade's; the left lets go LET late. He is back by the stumble's end (OPEN_TICKS, 0.6 s). */
export const FLUNG = [
  [0, 0],
  [0.05, 0.6],
  [0.1, 1],
  [0.16, 1.05],
  [0.33, 0.9],
  [0.47, 0.42],
  [0.6, 0],
];
export const LET = 0.035;
/** Each arm thrown open, left then right: out to its side, forward, the elbow's bend, the wrist's, the arm's turn about itself (which takes the point of the blade back over his shoulder). */
export const WIDE = [
  [0.95, 0.35, 0.75, 0.1, 0],
  [1.75, 0.25, 0.45, -0.5, -1.45],
] as const;
/** The trunk's as he is thrown open: twisted to his right after his blade, arched back. */
export const FLUNG_TRUNK = [-0.38, -0.16, -0.12] as const;
/** His own eyes': the hands and the blade thrown up to the right. */
export const FLUNG_OWN = [0.4, -0.12, 0.36, 0.6, 0.78, -0.05] as const;
