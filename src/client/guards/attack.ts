// Where a guard is in an attack of his halberd (shared/halberd/), eased between two snapshots: what
// his moves are drawn from (Runner.pole). The special attacks of their chief go by their own clock (specials/clock.ts).
import { SPECIAL } from '../../shared/caves/chief/data';
import { lengthOf, opensAt } from '../../shared/caves/chief/state';
import { TICK_HZ } from '../../shared/constants/core';
import { ATTACK } from '../../shared/halberd';
import { ATTACKS } from '../../shared/halberd/data';
import type { PlayerState } from '../../shared/types';
import { progress } from '../katana/progress';
import { special } from './specials/clock';
import { isChief } from './state';

export interface Attack {
  kind: 'thrust' | 'swing' | 'slam' | 'crescent' | 'whirl';
  /** How far through it he is, 0 to 1. */
  at: number;
  /** The share of it at which it strikes. */
  strike: number;
  /** A special's: seconds since it started, and whether it has its second blow. */
  t?: number;
  low?: boolean;
}

/** Whether `p` has his halberd in his hands: not down, nor in another's glory kill. */
export const poled = (p: Pick<PlayerState, 'halberd' | 'wield' | 'down'>): boolean =>
  !!p.halberd && !!p.wield && !p.down;

const KINDS = {
  [SPECIAL.SLAM]: 'slam',
  [SPECIAL.CRESCENT]: 'crescent',
  [SPECIAL.WHIRL]: 'whirl',
} as const;

/** The chief's special at the tick `t`: he is open, and nothing of it is left to break off, from its last blow on. */
export const specialOn = (act: number, t: number, low: boolean): Attack | undefined => {
  const kind = KINDS[act as keyof typeof KINDS];
  if (!kind) {
    return undefined;
  }
  const end = lengthOf(act, low);
  return { kind, at: Math.min(1, t / end), strike: opensAt(act, low) / end, t: t / TICK_HZ, low };
};

/** The attack of `p`, `dt` seconds after `was`; undefined out of one, as when it is parried. */
export const attackOn = (
  was: Attack | undefined,
  p: PlayerState,
  dt: number,
): Attack | undefined => {
  if (!poled(p)) {
    return undefined;
  }
  const { act, t, low } = special();
  if (act && isChief(p.id)) {
    return specialOn(act, t, low);
  }
  if (!p.swing) {
    return undefined;
  }
  const { ticks, strike } = ATTACKS[p.cut ?? 0];
  const kind = p.cut === ATTACK.THRUST ? 'thrust' : 'swing';
  return { kind, at: progress(was?.kind === kind ? was.at : -1, p, dt), strike: strike / ticks };
};
