// The Details option (the user, 2026-12-28: more detail in the picture, and a level of it to pick in
// the menu for the GPU's sake): what each level draws, one row a level. A new level is a row here and
// its name in DETAILS; a new effect a column.

import type { FaunaBudget } from '../fauna/types';
import type { RainBudget } from '../weather/types';

export const DETAILS = ['low', 'medium', 'high'] as const;
export type Detail = (typeof DETAILS)[number];
/** The names the Options tab gives them. */
export const DETAIL_NAMES: Record<Detail, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};
/** The level a new player gets. */
export const DETAIL_DEFAULT: Detail = 'high';

/** The marks shots leave on the world (marks/): how many of each are kept, and for how long. */
export interface MarkBudget {
  /** The most small marks (scorches, chips, cracks), and the most soot patches of explosions. */
  shots: number;
  booms: number;
  /** Seconds each stays, its fade included. */
  shotLife: number;
  boomLife: number;
}

/**
 * What each level draws: `marks`, those of shots; `shafts`, the sun's light seen in the air (shafts/),
 * High's since it holds 60 fps on the M2 (the user, 2026-12-30);
 * `fauna`, the animals in the scenery (fauna/), fewer in Medium.
 * `rain`, the landing's (weather/, the user, 2026-12-31), lighter in Medium: its sky, its sea and its lightning are drawn at Low too.
 * Low is the picture from before the option: no mark at all.
 */
export const DETAIL_OF: Record<
  Detail,
  {
    marks: MarkBudget | undefined;
    shafts: boolean;
    fauna: FaunaBudget | undefined;
    rain: RainBudget | undefined;
  }
> = {
  low: { marks: undefined, shafts: false, fauna: undefined, rain: undefined },
  medium: {
    marks: { shots: 96, booms: 10, shotLife: 15, boomLife: 20 },
    shafts: false,
    fauna: { flying: 7, standing: 4, crabs: 9, butterflies: 8 },
    rain: { drops: 0.5, splashes: 0.45 },
  },
  high: {
    marks: { shots: 320, booms: 32, shotLife: 45, boomLife: 75 },
    shafts: true,
    fauna: { flying: 14, standing: 8, crabs: 18, butterflies: 18 },
    rain: { drops: 1, splashes: 1 },
  },
};
