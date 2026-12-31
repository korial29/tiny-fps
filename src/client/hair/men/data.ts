// The man's cuts as numbers (shells.ts): metres on his head at rest, angles in radians round it from
// the front (+ toward his right). The user, 2026-12-31: the four cuts told apart at a glance on the
// character screen, a soldier's natural hair.

/** How much lighter than the woman's his hair is, to match the scalp painted round it. */
export const LIGHT = 1.35;
/** How far under his crown the first row lies. */
export const CROWN = 0.004;
/** How deep his locks are cut, over the woman's. */
export const RELIEF = 0.4;
/** How dark the underlayer of his close hair is. */
export const UNDER = 0.8;
/** The short crop's lower edge: the brow's line, then down behind the temples, sinking into the painted fade. */
export const SHORT_HEM = [
  [0, 1.768],
  [0.5, 1.763],
  [0.85, 1.748],
  [1.2, 1.732],
  [1.8, 1.73],
  [2.5, 1.715],
  [Math.PI, 1.7],
];
/** Its thickness at the sides' edge (inside the painted scalp), on top, and at its front edge; how sharply it thins down the sides and at the front; the front edge's width. */
export const SHORT = { edge: -0.003, top: 0.019, front: 0.007, sharp: [1.25, 4], wide: 0.7 };
/** The full cut's lower edge: the forehead, the ears' tops, the nape. */
export const FULL_HEM = [
  [0, 1.768],
  [0.45, 1.764],
  [0.8, 1.746],
  [1.05, 1.718],
  [1.25, 1.694],
  [1.75, 1.69],
  [2.1, 1.662],
  [2.6, 1.636],
  [Math.PI, 1.624],
];
/** Its thickness at the edge, how much less at the nape's (under the painted scalp), on top, at the back and where it rises off the forehead; how sharply it thins down to its edge at the sides and at the front. */
export const FULL = {
  ...{ edge: 0.003, nape: 0.006, top: 0.027, back: 0.003 },
  ...{ front: 0.008, wide: 0.75, sharp: [0.85, 4.5] },
};
/** Its parting on his right, the side the character screen shows: how far off the middle (a share of the way to the edge), how wide, how deep, how far back it runs (cosine from the front), and how much flatter the hair lies beyond it. */
export const PART = { at: -0.55, wide: 0.1, deep: 0.014, back: [-0.35, 0.05], flat: 0.62 };
/** Its lock falling over his left temple: where, how wide, how far down the forehead. */
export const FRINGE = { at: 0.62, wide: 0.24, low: 0.012 };
/** How far round the head the full cut's locks are combed from their root to their tip, away from the parting, radians. */
export const COMBED = 1.1;
