// When the Dictator does what in the acts of stances.ts, seconds from each act's start unless said.

/** Beaten in the air: he folds over [from, to]; on the floor his fall to the knee is that far gone, and over by `done`. */
export const DROP = { fold: [0, 0.34], lands: 0.12, done: 1.2, meets: [-0.04, 0.12] };

/** ACT.HOVER: he presses himself up off the floor, then hangs. */
export const HOVERS = { lift: [0, 1.25], loosen: [0.5, 1.7], bob: 0.075 };

/** ACT.CAST: the arms go up, and when a volley told draws him in, to be thrown open as it falls (WARN, 1.1 s
 * on: between two volleys, not over the last one's jerk), and for how long. */
export const CASTS = { up: [0, 0.42], gather: [0.58, 1.08], jerk: 0.62 };

/** ACT.SINK: his strength goes, the head first, the arms last; `up` before its end he draws himself up again. */
export const SINKS = { drop: [0.02, 0.6], up: 0.5, breath: [0.72, 0.075] };

/** ACT.WINDUP, 0.7 s: drawn back within `draw` (read in 0.2 s), then pulled further and held, trembling. */
export const WINDS = { draw: [0, 0.2], more: [0.2, 0.7] };

/** ACT.HEAVY: the blade over him, on his mark (HEAVY_AT, 6 ticks), past, down, and gone by behind him. */
export const FALLS = [0, 0.05, 0.1, 0.19, 0.31];

/** ACT.REST: after the heavy blow each foot steps back under him in turn, the trunk nearly goes over (`tip`). */
export const RESTS_AT = {
  steps: [
    [0.42, 0.74],
    [0.1, 0.42],
  ],
  tip: [0.02, 0.6],
  settle: [0.12, 0.7],
  up: 0.4,
  breath: [1.05, 0.06],
};

/** ACT.AIM, 0.8 s: down and drawn back within `draw`, then sinking a little until the run. */
export const AIMS = { draw: [0, 0.22], more: [0.24, 0.8] };

/** ACT.CHARGE: the blade thrust out; he comes up out of his crouch (`low`, metres) over `rise`. */
export const CHARGES = { out: [0, 0.2], low: 0.13, rise: [0.05, 0.5] };

/**
 * RISE into his shell, seconds in, on the drawn stones (boss/shell/data.ts RAISE: torn out in three
 * beats from 0.07 to 0.7, closing from 0.72 on, the last locked at 1.5): his stances one after
 * another; the three heaves he tears them out with; the knees off the floor; the stones drawn shut.
 */
export const RAISES = {
  keys: { delved: 0.2, hauled: 0.66, lifted: 1.06, shut: 1.45, open: 1.62, poised: 2 },
  heaves: [0.12, 0.3, 0.47],
  /** He gets up as he is lifted off (GLIDE, at 0.6). */
  knees: [0.38, 0.52],
  free: [0.5, 0.95],
  hangs: [0.6, 1.4],
  /** Out of an execution he lies first, then is lifted off all the quicker: [his clock, this one]. */
  warp: [
    [0, 0],
    [0.66, 0.16],
    [1.36, 1.3],
    [1.5, 1.5],
    [2, 2],
  ],
  /** The stones' lock shakes him. */
  lock: 1.5,
};

/**
 * His gesture for each kind of burst (BURST), seconds from when it is told: drawn in by `wind`, thrown over
 * `out` (the balls leave at 0.5, the shove comes at 0.6), held until `hold`, let go by `over`.
 */
export const GESTURES = [
  { wind: 0.4, out: [0.36, 0.62], hold: 3.62, over: 4.35 },
  { wind: 0.34, out: [0.38, 0.6], hold: 0.68, over: 1.3 },
  { wind: 0.34, out: [0.35, 0.58], hold: 0.62, over: 1.15 },
  { wind: 0.38, out: [0.37, 0.59], hold: 0.72, over: 1.42 },
  { wind: 0.42, out: [0.5, 0.67], hold: 0.74, over: 1.3 },
];

/** The spiral's stirring: turns a second, the circle of the high and of the low hand (metres), the hips' and the chest's turning after it. */
export const STIRS = { rate: 0.58, high: 0.23, low: 0.2, twist: 0.3 };

/** GATHER: what he held let go, then the arms drawn in; its breaths a second, their swell; `snap`: over the start of its last 0.8 s he shuts on the light. */
export const GATHERS = {
  empty: [0, 0.5],
  bask: [0.42, 1.5],
  brim: [1.1, 4.1],
  breath: [0.46, 0.105],
  /** The hands going out to the light and drawing it in, about so many times a second, metres. */
  draws: [0.31, 0.075],
  snap: [0, 0.24],
  ready: [0.36, 0.8],
};

/** The shell burst: thrown open over `open`. */
export const BURSTS = { open: [0, 0.16] };
