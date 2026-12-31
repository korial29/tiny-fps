// The man's cuts as numbers (shells.ts, locks.ts): metres on his head at rest, angles in radians
// round it from the front (+ toward his right). The user, 2026-12-31: the four cuts told apart at a
// glance on the character screen, a soldier's natural hair; then no cap with a rim, no gloss.

/** How light his hair is, to match the scalp painted round it, and how dark what shows between the locks. */
export const LIGHT = 1.25;
export const UNDER = 0.78;
/** How far under his crown the first row lies; how deep the shell's locks are, over the woman's. */
export const CROWN = 0.004;
export const RELIEF = 0.6;
/** How far down the hair's band: whole in it, where the shader leaves out the hard shine it keeps at the roots. */
export const MATTE = 0.35;

/** The lower edges, where nothing is left over the painted scalp. */
export const SHORT_HEM = [
  [0, 1.768],
  [0.5, 1.763],
  [0.85, 1.748],
  [1.2, 1.722],
  [1.8, 1.718],
  [2.5, 1.695],
  [Math.PI, 1.682],
];
export const FULL_HEM = [
  [0, 1.768],
  [0.5, 1.763],
  [0.8, 1.748],
  [1.05, 1.728],
  [1.25, 1.712],
  [1.75, 1.708],
  [2.1, 1.685],
  [2.6, 1.658],
  [Math.PI, 1.65],
];
/**
 * How far off the skull it stands: this at its edge (inside the painted scalp), growing to `top`
 * between the heights `from` and `to` ([ahead and at the sides, behind]); `ahead` more over the
 * forehead; within `rise` of the edge it comes up from the skin.
 */
export const SHORT = {
  ...{ edge: 0.001, top: 0.0125, ahead: 0.005, rise: 0.012 },
  ...{ from: [1.712, 1.7], to: [1.8, 1.803] },
};
export const FULL = {
  ...{ edge: 0.002, top: 0.019, ahead: 0.007, rise: 0.02 },
  ...{ from: [1.7, 1.655], to: [1.79, 1.8] },
};
/** How much deeper the thin edge lies at the nape, under the painted hair. */
export const NAPE_IN = 0.009;
/** The full cut's parting on his right, the side the character screen shows: how far across, how wide, how deep, how far back it runs, how much flatter the hair beyond it. */
export const PART = { x: 0.036, wide: 0.007, deep: 0.009, back: [0.01, 0.045], flat: 0.35 };

/** The locks: how many are tried round the head, how long, wide and high, their steps along, how far they turn off their way (radians), how far their tips lift, how uneven they are in height. */
export const LOCKS = {
  SHORT: {
    ...{ tries: 620, long: 0.027, wide: 0.0075, high: 0.0042 },
    ...{ steps: 4, stray: 0.42, lift: 0.0035, uneven: 0.0022 },
  },
  FULL: {
    ...{ tries: 520, long: 0.058, wide: 0.0095, high: 0.0048 },
    ...{ steps: 7, stray: 0.16, lift: 0.0015, uneven: 0.003 },
  },
};
/** How light a lock is: its sides, its crest, how much lighter to its tip, how much one differs from the next. */
export const SHADE = { side: 0.7, crest: 1, tip: 0.1, vary: 0.2 };
