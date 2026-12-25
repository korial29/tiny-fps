// When the Dictator does what in the acts of stances.ts, seconds from each act's start unless said.

/** Beaten in the air: he folds over [from, to]; on the floor his fall to the knee is that far gone, and over by `done`. */
export const DROP = { fold: [0, 0.34], lands: 0.12, done: 1.2 };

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
