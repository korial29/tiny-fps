// The bar of an uprising's leader at the top of the screen (hud/boss/): the champions' gold, from the moment his
// gate is open, and not before (the user, 2027-01-01).
import type { Snapshot } from '../../shared/types';
import { leaderOut } from '../../shared/uprising';
import { GOLD } from '../hud/boss/data';

export const LEADER_BAR = { name: 'Rebel leader', color: GOLD } as const;

/** What the bar says of the leader `id`, his health at most in `bars`; undefined in the other modes and while he waits. */
export const leaderBar = (
  { revolt, players }: Pick<Snapshot, 'revolt' | 'players'>,
  id: number | undefined,
  bars: ReadonlyMap<number, number>,
): { name: string; color: string; hp: number; of: number } | undefined => {
  const of = revolt && leaderOut(revolt) && id !== undefined ? bars.get(id) : undefined;
  const p = of ? players.find(q => q.id === id) : undefined;
  return of && p ? { ...LEADER_BAR, hp: p.down ? 0 : p.hp, of } : undefined;
};
