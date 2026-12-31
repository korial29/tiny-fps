// The crossbow's string and bolt, and its kick, at a moment of a shot or of a reload (data.ts). No DOM.
import { CROSSBOW_COOL, CROSSBOW_MAG } from '../../../../shared/crossbow/constants';
import type { PlayerState } from '../../../../shared/types';
import { keyed } from '../../../body/keyed';
import { rnd } from '../../../gait/maths';
import { ease, span } from '../../../shape/ease';
import { DOWN, HAUL, KICK, KICK_KEYS, LIT, OUT, RELIT, STRING_KEYS } from './data';

/** What a shot or a reload shows of: `rockets` is the magazine (shared/crossbow/constants.ts). */
type Shot = Pick<PlayerState, 'rockets' | 'cool' | 'reload'>;

/** Ticks since its last bolt left; Infinity when that is past, or it has loosed none of this magazine. */
const sinceOf = (p: Shot): number =>
  p.cool && (p.rockets ?? 0) < CROSSBOW_MAG && p.cool <= CROSSBOW_COOL
    ? CROSSBOW_COOL - p.cool
    : Infinity;

/** How far back the string of `p` is (0 at rest, 1 at the lock), and how much of the bolt is lit on the rail, at `swap` of a reload (-1 none). */
export const strungOf = (p: Shot, swap = -1): [string: number, bolt: number] => {
  const t = sinceOf(p);
  /** Just loosed, the string snaps whether another bolt follows or not. */
  const loosed = t < 4 ? keyed(STRING_KEYS, t)[0] : 0;
  if (swap >= 0) {
    const [haul, lit] = [ease(span(swap, HAUL[0], HAUL[1])), ease(span(swap, RELIT[0], RELIT[1]))];
    return p.rockets
      ? [
          Math.max(haul, 1 - ease(span(swap, DOWN[0], DOWN[1]))),
          Math.max(lit, 1 - ease(span(swap, OUT[0], OUT[1]))),
        ]
      : [haul || loosed, lit];
  }
  if (!p.rockets) {
    return [loosed, 0];
  }
  return t < STRING_KEYS.at(-1)![0]
    ? [keyed(STRING_KEYS, t)[0], ease(span(t, LIT[0], LIT[1]))]
    : [1, ease(span(t, LIT[0], LIT[1]))];
};

/** The kick of the last bolt at `t` ticks since it: its height now, its nose's way to the side and its roll (-1 to 1), each bolt `n` its own. */
export const kickAt = (t: number, n: number): [number, number, number] => {
  if (!(t < CROSSBOW_COOL)) {
    return [0, 0, 0];
  }
  const k = keyed(KICK_KEYS, t)[0] * (KICK.least + (1 - KICK.least) * rnd(n, 1));
  return [k, k * (2 * rnd(n, 2) - 1), k * (n % 2 ? 1 : -1) * (0.45 + 0.55 * rnd(n, 3))];
};

/** kickAt() for the crossbow in the hands of `p`. */
export const kickOf = (p: Shot & Pick<PlayerState, 'shots'>): [number, number, number] =>
  kickAt(sinceOf(p), p.shots);
