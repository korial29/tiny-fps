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
  /** The plates: dark steel, a little blue; as light as the picture's once drawn (sampled, 2026-12-29). */
  plate: [0.175, 0.181, 0.207],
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
