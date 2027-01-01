// What a boss follows of the fight his guards have for him (ACT.WATCH, shared/boss/wave.ts): one of the fighters, then
// another, each for a while that is never the same, his head first, his neck after it, his trunk last. Nobody to follow:
// he looks about. From his own clock and the players drawn, so that the same inputs give the same looks.
import { hash } from '../../shared/maths/hash';
import type { PlayerState } from '../../shared/types';
import { drift } from '../dictator/acts/life';

/** Seconds he stays on one, at least and at most more; how far he turns to them, to a side and up or down (radians). */
const STAYS = [1.5, 3.4];
const MOST = [1.35, 0.4];
/** How soon his head, his neck and his trunk are there, a second. */
const RATES = [5.2, 3.1, 1.25] as const;
/** How high over his feet he sees from, and a fighter's chest over his own. */
const [EYES, CHEST] = [2.3, 1.2];

export interface Gaze {
  /** Whom he follows, and till when on his clock; how many before. */
  who?: number;
  till: number;
  n: number;
  /** His head's, his neck's and his trunk's turn to it: to his left and up, radians. */
  at: [left: number, up: number][];
}
export const gaze = (): Gaze => ({
  till: 0,
  n: 0,
  at: RATES.map(() => [0, 0]),
});

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const bound = (v: number, most: number): number => Math.max(-most, Math.min(most, v));

/** `g` `dt` seconds on at `T` of his clock, him at `p`, facing its yaw; `crowd`: everyone drawn. */
export const gazeOn = (
  g: Gaze,
  T: number,
  p: PlayerState,
  dt: number,
  crowd: readonly PlayerState[] = [],
): void => {
  const up = (q: PlayerState) => q.id !== p.id && !q.down;
  let on = crowd.find(q => q.id === g.who && up(q));
  if (!on || T >= g.till) {
    const fit = crowd.filter(up);
    on = fit[Math.floor(hash(g.n, 3, 91) * fit.length)];
    g.who = on?.id;
    g.till = T + STAYS[0] + STAYS[1] * hash(g.n, 11, 91);
    g.n++;
  }
  let to = [0.75 * drift(T, 501, 0.31), 0.12 * drift(T, 502, 0.27)];
  if (on) {
    const [dx, dz] = [on.x - p.x, on.z - p.z];
    const far = Math.hypot(dx, dz);
    to = [
      wrap(Math.atan2(-dx, -dz) - p.yaw),
      Math.atan2(on.y + CHEST - p.y - EYES, Math.max(far, 1.5)),
    ];
  }
  to = to.map((v, i) => bound(v, MOST[i]));
  g.at.forEach((at, i) => {
    const k = 1 - Math.exp(-dt * RATES[i]);
    at[0] += (to[0] - at[0]) * k;
    at[1] += (to[1] - at[1]) * k;
  });
};
