// The Details option (the user, 2026-12-28: more detail in the picture, and a level of it to pick in
// the menu for the GPU's sake): what each level draws, one row a level. A new level is a row here and
// its name in DETAILS; a new effect a column. Ultra is a choice by hand: Auto never picks it (auto/types.ts).

export const DETAILS = ['low', 'medium', 'high', 'ultra'] as const;
export type Detail = (typeof DETAILS)[number];
/** The names the Options tab gives them. */
export const DETAIL_NAMES: Record<Detail, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  ultra: 'Ultra',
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

/** Every mark High and Ultra keep. */
const MOST: MarkBudget = { shots: 320, booms: 32, shotLife: 45, boomLife: 75 };

/**
 * What each level draws: `marks`, those of shots; `shafts`, the sun's light seen in the air (shafts/).
 * Low is the picture from before the option: no mark at all.
 */
export const DETAIL_OF: Record<Detail, { marks: MarkBudget | undefined; shafts: boolean }> = {
  low: { marks: undefined, shafts: false },
  medium: { marks: { shots: 96, booms: 10, shotLife: 15, boomLife: 20 }, shafts: false },
  high: { marks: MOST, shafts: false },
  ultra: { marks: MOST, shafts: true },
};
