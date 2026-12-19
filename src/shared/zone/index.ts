// King of the hill (mode 'zone', the user, 2026-12-18): two teams, as in capture the flag, but no
// flag. One zone stands at the map's middle; a team alone in it holds it and its time runs, the
// first to Rules.scoreLimit seconds held wins, and at Rules.timeLimit the longer holder does. Host
// only: nothing here changes a PlayerState, so the client's prediction is the same in every mode.
import { modeOf } from '../mode';
import type { PlayerState, Rules } from '../types';
import { HOLD, ZONE_BELOW, ZONE_H, ZONE_R } from './data';

export const isZone = (rules: Pick<Rules, 'mode'>): boolean => modeOf(rules.mode) === 'zone';

/** A point of the map: x, y (up), z, in metres. */
export type Vec3 = [number, number, number];

/**
 * Whether a body's feet are inside the zone whose foot is `at`: within ZONE_R sideways, at most
 * ZONE_H over its floor and ZONE_BELOW under it.
 */
export const inZone = (at: Vec3, p: Pick<PlayerState, 'x' | 'y' | 'z'>): boolean =>
  Math.hypot(p.x - at[0], p.z - at[2]) <= ZONE_R &&
  p.y >= at[1] - ZONE_BELOW &&
  p.y <= at[1] + ZONE_H;

/**
 * Who holds the zone at `at` among `players` (the living ones, those the match counts): the one team
 * inside, both (contested) or nobody.
 */
export const holderOf = (
  at: Vec3,
  players: readonly { team: number; state: Pick<PlayerState, 'x' | 'y' | 'z'> }[],
): number => {
  let inside = 0;
  for (const p of players) {
    if (inZone(at, p.state)) {
      inside |= 1 << (p.team & 1);
    }
  }
  return inside === 3 ? HOLD.CONTESTED : inside ? inside - 1 : HOLD.EMPTY;
};
