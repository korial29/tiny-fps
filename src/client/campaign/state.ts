// A campaign's progress and its moves after each match. Pure: the page saves it (store.ts).
import type { Rules } from '../../shared/types';
import { CLASSES, LIVES, SKILLS, STAGES, SURVIVE_WAVES } from './data';
import type { Stage } from './data';

/** One match played: the stage's index and whether it was won. */
export interface Result {
  stage: number;
  won: boolean;
}

export interface Campaign {
  /** The class, one of CLASSES, for the whole campaign. */
  role: number;
  /** The bots' level, Rules.botSkill, for the whole campaign. */
  skill: number;
  /** The index in STAGES of the next match; STAGES.length once every stage is won. */
  stage: number;
  lives: number;
  /** Every match played, in order. */
  results: Result[];
}

/** A new campaign: the first stage, every life. */
export const begin = (role: number, skill: number): Campaign => {
  if (!CLASSES.includes(role)) {
    throw new Error(`no campaign class ${role}`);
  }
  if (!Number.isInteger(skill) || skill < 0 || skill >= SKILLS) {
    throw new Error(`no bot level ${skill}`);
  }
  return { role, skill, stage: 0, lives: LIVES, results: [] };
};

/** No life left: the campaign is lost and starts again from the first map. */
export const over = (c: Campaign): boolean => c.lives <= 0;

/** Every stage won. */
export const done = (c: Campaign): boolean => c.stage >= STAGES.length;

/** The stage to play next, none when the campaign is over or done. */
export const stageOf = (c: Campaign): Stage | undefined =>
  over(c) || done(c) ? undefined : STAGES[c.stage];

/** After a match of the current stage: a win goes on to the next one, a defeat costs a life. */
export const record = (c: Campaign, won: boolean): Campaign => {
  if (!stageOf(c)) {
    return c;
  }
  const results = [...c.results, { stage: c.stage, won }];
  return won ? { ...c, stage: c.stage + 1, results } : { ...c, lives: c.lives - 1, results };
};

/** Wins and matches played at a stage, for the progress screen. */
export const tally = (c: Campaign, stage: number): { won: number; played: number } => {
  const at = c.results.filter(r => r.stage == stage);
  return { won: at.filter(r => r.won).length, played: at.length };
};

/**
 * The room's rules for the current stage: its map held for the match, its mode and bots, the
 * campaign's level, and in survival the waves that win it.
 */
export const rulesOf = (c: Campaign): Partial<Rules> | undefined => {
  const s = stageOf(c);
  return (
    s && {
      map: s.map,
      lockMap: true,
      mode: s.mode,
      bots: s.bots,
      botSkill: c.skill,
      ...(s.mode == 'survival' ? { waves: SURVIVE_WAVES } : {}),
    }
  );
};
