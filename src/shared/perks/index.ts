// Reading the region bonuses (data.ts) a join sends.
import { PERKS } from './data';
import type { Perk } from './data';

/** The valid bonuses of a join's `perks`, once each and in PERKS order; absent when none. */
export const perksFrom = (v: unknown): Perk[] | undefined => {
  if (!Array.isArray(v)) {
    return undefined;
  }
  const list = PERKS.filter(k => v.includes(k));
  return list.length ? list : undefined;
};

/** Whether `perks` holds the bonus `k`. */
export const hasPerk = (perks: readonly string[] | undefined, k: Perk): boolean =>
  !!perks?.includes(k);
