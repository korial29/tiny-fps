// Where a guard is in an attack of his halberd (shared/halberd/), eased between two snapshots: what
// his moves are drawn from (Runner.pole). The special attacks of their chief (specials/clock.ts) play the same two for now.
import { CRESCENT, SLAM, SPECIAL, WHIRL } from '../../shared/caves/chief/data';
import { blowsOf, lengthOf } from '../../shared/caves/chief/state';
import { ATTACK } from '../../shared/halberd';
import { ATTACKS } from '../../shared/halberd/data';
import type { PlayerState } from '../../shared/types';
import { progress } from '../katana/progress';
import { special } from './specials/clock';
import { isChief } from './state';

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

/** How far his blow is loaded, a share of its warning, while he holds it; and between a first blow and a second. */
const [HELD, AGAIN] = [0.72, 0.45];
const mix = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, Math.max(0, k));

/**
 * The chief's special at the tick `t` as one of the two blows, until each has moves of its own: the slam a thrust, loaded as he
 * crouches and leaps; the crescent a swing long held back; the whirl a swing held at its strike while he turns.
 */
export const specialOn = (act: number, t: number, low: boolean): Attack | undefined => {
  if (!act) {
    return undefined;
  }
  const kind = act === SPECIAL.SLAM ? 'thrust' : 'swing';
  const { ticks, strike } = ATTACKS[kind === 'thrust' ? ATTACK.THRUST : ATTACK.SWING];
  const s = strike / ticks;
  const end = lengthOf(act, low);
  if (act === SPECIAL.WHIRL) {
    const over = WHIRL.warn + WHIRL.ticks;
    const at = t < over ? mix(0, s, t / WHIRL.warn) : mix(s, 1, (t - over) / (end - over));
    return { kind, at, strike: s };
  }
  const quick = 8;
  let from = 0;
  const warn = act === SPECIAL.SLAM ? SLAM.warn : CRESCENT.warn;
  for (const [n, blow] of blowsOf(act, low).entries()) {
    // Loaded, held, then let go in its last moment.
    if (t < blow) {
      const held = mix(n ? s : 0, HELD * s, (t - from) / (n ? AGAIN * (blow - from) : 0.6 * warn));
      const at = t < blow - quick ? held : mix(HELD * s, s, (t - blow + quick) / quick);
      return { kind, at, strike: s };
    }
    from = blow;
  }
  return { kind, at: mix(s, 1, (t - from) / (end - from)), strike: s };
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
