// Where a guard is in an attack of his halberd (shared/halberd/), eased between two snapshots: what
// his moves are drawn from (Runner.pole).
import { ATTACK } from '../../shared/halberd';
import { ATTACKS } from '../../shared/halberd/data';
import type { PlayerState } from '../../shared/types';
import { progress } from '../katana/progress';

export interface Attack {
  kind: 'thrust' | 'swing';
  /** How far through it he is, 0 to 1. */
  at: number;
  /** The share of it at which it strikes. */
  strike: number;
}

/** Whether `p` has his halberd in his hands: not down, nor in another's glory kill. */
export const poled = (p: Pick<PlayerState, 'halberd' | 'wield' | 'down'>): boolean =>
  !!p.halberd && !!p.wield && !p.down;

/** The attack of `p`, `dt` seconds after `was`; undefined out of one, as when it is parried. */
export const attackOn = (
  was: Attack | undefined,
  p: PlayerState,
  dt: number,
): Attack | undefined => {
  if (!poled(p) || !p.swing) {
    return undefined;
  }
  const { ticks, strike } = ATTACKS[p.cut ?? 0];
  const kind = p.cut === ATTACK.THRUST ? 'thrust' : 'swing';
  return { kind, at: progress(was?.kind === kind ? was.at : -1, p, dt), strike: strike / ticks };
};
