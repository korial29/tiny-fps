// The Dictator's guards (guards/; the user, 2026-12-29, after the two on the ramp of the exile's picture and
// a blockout he approved the same day): a whole suit of black steel edged in gold, a closed knight's
// helmet, a purple tabard and cape; and their chief, the same suit made richer. Worn over the marine's own body, in place of
// his plates. Metres in the rest pose, y up, -z ahead, +x his right; the right side's pieces, the left's mirror them.
// Each is made round its joint's rest place (draw.ts). Turns are degrees from the front, + to his right.
import { COLOR as HIS } from '../../dictator/data';

/** His master's gold (dictator/data.ts), his own black and purple (linear colours). */
export const COLOR = {
  gold: HIS.gold,
  sole: HIS.sole,
  /** The belt's leather, the halberd's shaft. */
  leather: [0.13, 0.045, 0.025],
  wood: [0.075, 0.032, 0.022],
  /**
   * The plates: blackened steel, a little blue, "almost black" (the user, 2026-12-30). It was [0.175, 0.181, 0.207],
   * as light as the picture's once drawn; [0.095, 0.098, 0.115] is the step between. Twice `under` at least, or the
   * plates sink into the suit.
   */
  plate: [0.056, 0.059, 0.072],
  /** The suit under them, and his gloves. */
  under: [0.026, 0.026, 0.031],
  /** The slit, the breaths, the inside of a plate, the seams of a sabaton. */
  dark: [0.004, 0.004, 0.005],
  /** The ground edge of the halberd's blade. */
  edge: [0.95, 0.72, 0.3],
  /** The cloth and its lining: the picture's violet once drawn, not this value: the light and the palette take it down (2026-12-29). */
  purple: [0.48, 0.19, 0.62],
  lining: [0.175, 0.068, 0.225],
};

/**
 * How worn his plates are (the user, 2026-12-30: "scratches or something, to be more realistic"), in two strengths
 * to choose from: `scars`, how pale the scratches; `pale`, the light a scratch adds to the steel (linear); `many`,
 * the share of cells (SCARS) that hold one; `wide`, how wide they are to SCARS; `brush` and `cloud`, how far the
 * brushing and the slow stain move the tone; `grime`, how dark the dirt along a trim;
 * `rub`, how pale the patches rubbed beside it; `gilt`, the share of all this the gold takes. `pale` and `rub`
 * were set again for the blackened steel (2026-12-30), for scratches as plain as on the lighter one.
 */
export const WEARS = {
  discreet: {
    ...{ scars: 0.75, pale: 0.05, many: [0.8, 0.5, 0.3], wide: 1, brush: 0.2, cloud: 0.26 },
    ...{ grime: 0.6, rub: 0.4, gilt: 0.45 },
  },
  marked: {
    ...{ scars: 1, pale: 0.05, many: [1, 0.85, 0.5], wide: 1.45, brush: 0.32, cloud: 0.46 },
    ...{ grime: 0.9, rub: 1.3, gilt: 0.5 },
  },
};
/** The one he wears: the marked one (the user, 2026-12-30). */
export const WEAR = WEARS.marked;
/**
 * The scratches by size, one at most in each cube of a grid: the grid's cells a metre, half the scratch's length
 * in cells, its half-width (m), its strength.
 */
export const SCARS = [
  { cells: 8, half: 0.47, wide: 0.0018, k: 1 },
  { cells: 13, half: 0.44, wide: 0.0012, k: 0.8 },
  { cells: 31, half: 0.42, wide: 0.0006, k: 0.6 },
];
/** They fade out over these sizes of a pixel (m), before they are specks: about 6 to 14 m off. */
export const SCAR_FADE = [0.006, 0.013];

/**
 * The wool of his cape, tabard and scarf (the user, 2026-12-30: "a fabric texture on the textile parts"): `threads` a
 * metre; how far the weave, one thread beside the next, the slubs along the threads and the slow clouds move the tone;
 * `dust`, how much of it at the foot and how high it goes (m); `worn`, how pale the rubbed border;
 * `seam`, the stitched line: how far in from the border, a stitch's half-width and its length with its gap (m),
 * how pale. In past the chief's gold hem (cape 18 mm).
 */
export const WOVEN = {
  ...{ threads: 180, weave: 0.6, thread: 0.3, slub: 0.3, cloud: 0.6 },
  ...{ dust: 0.45, high: 0.3, worn: 0.35 },
  seam: { at: 0.027, half: 0.0016, long: 0.016, k: 0.6 },
};

/** The marine's plates under his own: none, his suit is whole (they were hidden, and near half of what he drew); no combat helmet. */
export const RANKED = { cover: 0, helmet: false };

/** How deep a plate's border goes in. Its gold edge is flush: 4 mm proud of it cost a quarter more vertices for a pixel or two. */
export const EDGE = 0.012;

/** What tells the chief from his men: the same builders make both. */
export interface Look {
  key: 'guard' | 'chief';
  /** How wide his gold edges are, to the guard's; how big the emblem on his breast is. */
  rim: number;
  emblem: number;
  /** The crest: how high, half how wide, and whether it swells from the brow to the nape as a plume does. */
  crest: { high: number; w: number; swell: boolean };
  /** The gold ridges down his plates, the bands on his shoulders, the gold pivots of his visor. */
  rich: boolean;
  /** The cape's length, how much wider its foot is each side, how far behind him it hangs from, and the width of its gold hem and the tabard's. */
  cape: { long: number; flare: number; z: number };
  hem: number;
}
export const LOOKS = {
  guard: {
    key: 'guard',
    rim: 1,
    emblem: 1,
    crest: { high: 0.026, w: 0.012, swell: false },
    rich: false,
    cape: { long: 1.2, flare: 0.22, z: 0.17 },
    hem: 0,
  },
  chief: {
    key: 'chief',
    rim: 1.35,
    emblem: 1.18,
    crest: { high: 0.075, w: 0.014, swell: true },
    rich: true,
    cape: { long: 1.4, flare: 0.26, z: 0.182 },
    hem: 0.018,
  },
} satisfies Record<string, Look> as Record<Look['key'], Look>;
