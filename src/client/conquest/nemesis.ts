// The nemesis (the user's delegation, 2026-12-18): the foe that downed the player most in a lost
// match comes back, one rank higher, in the next match whose bots can include his class. Killing
// him clears the grudge; losing to him again makes him climb. Pure: no DOM.
import { RANK_MAX } from '../../shared/rank/data';
import type { Rules } from '../../shared/types';
import type { Conquest, Nemesis } from './types';

/** What a match saw of the grudge: the foe that downed the player most, and whether he put the nemesis down. */
export interface NemesisReport {
  /** The foe that downed the player most this match, as the roster shows him. */
  foe?: Nemesis;
  /** The player put the match's nemesis down. */
  slain: boolean;
}

/**
 * The id that downed the player most: `killers` lists the downer of each of his deaths, in order;
 * a tie goes to the last of them to down him. Undefined when he was never downed.
 */
export const pickNemesis = (killers: readonly number[]): number | undefined => {
  const times = new Map<number, number>();
  let best: number | undefined;
  for (const id of killers) {
    const n = (times.get(id) ?? 0) + 1;
    times.set(id, n);
    if (best === undefined || n >= times.get(best)!) {
      best = id;
    }
  }
  return best;
};

/** The nemesis that comes back one rank higher, clamped to the ladder. */
export const climbed = (foe: Nemesis): Nemesis => ({
  name: foe.name,
  role: foe.role,
  rank: Math.min(RANK_MAX, foe.rank + 1),
});

/** The conquest after a match that `report` tells: slain clears him; a defeat names (or promotes) the foe that downed the player most. */
export const settleNemesis = (c0: Conquest, win: boolean, report: NemesisReport): Conquest => {
  const c = structuredClone(c0);
  if (report.slain) {
    delete c.nemesis;
  } else if (!win && report.foe) {
    c.nemesis = climbed(report.foe);
  }
  return c;
};

/** Rules.nemesis for a match whose foes' classes are `foes`: only when his class can be among them. */
export const nemesisRules = (c: Conquest, foes?: readonly number[]): Pick<Rules, 'nemesis'> =>
  c.nemesis && foes?.includes(c.nemesis.role) ? { nemesis: { ...c.nemesis } } : {};
