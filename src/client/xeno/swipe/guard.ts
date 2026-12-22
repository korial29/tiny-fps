// The xeno's guard in its own view (data.ts VIEW_GUARD): both clawed hands up in the view's lower
// corners, breathing, drifting and flexing as a predator ready to strike, the sides out of phase.
// Seeded by the clock only: the same frames replay the same.
import { noise } from '../../../shared/maths/noise';
import { clamp } from '../../../shared/maths/clamp';
import { TAU } from '../../../shared/physics';
import { ease } from '../../shape/ease';
import type { Vec3 } from '../../mesh';
import {
  GUARD_BOB,
  GUARD_BREATH,
  GUARD_BREATH_HZ,
  GUARD_BREATH_LAG,
  GUARD_BREATH_MIX,
  GUARD_BREATH_RATE,
  GUARD_BREATH_WANDER,
  GUARD_COCK,
  GUARD_CURL,
  GUARD_DRIFT,
  GUARD_DRIFT_RATE,
  GUARD_FLEX,
  GUARD_FLEX_COCK,
  GUARD_FLEX_FROM,
  GUARD_FLEX_RATE,
  GUARD_RUN,
  GUARD_SEED,
  GUARD_SKEW,
  GUARD_SWAY,
  GUARD_TWITCH,
  VIEW_GUARD,
} from './data';

/** Noise at `t` under this side's seed and channel `ch`, centred: in (-1, 1). */
const wob = (t: number, side: number, ch: number) => 2 * noise(t, ch * 17.3, GUARD_SEED + side) - 1;

/**
 * Where the guard puts the hand on side `sd` (-1 left, 1 right) at `clock` seconds, as the right
 * one (x out on its side), into `out`: `g` the pace's share (0 still), `k` the stride's cosine.
 */
export const guardAt = (clock: number, sd: number, g: number, k: number, out: Vec3): Vec3 => {
  const side = sd < 0 ? 1 : 0;
  const [a, b] = GUARD_BREATH_HZ;
  const ph = GUARD_BREATH_LAG * side;
  const depth = 1 + GUARD_BREATH_WANDER * wob(clock * GUARD_BREATH_RATE, side, 3);
  const breath =
    depth *
    (Math.sin(TAU * a * clock + ph) + GUARD_BREATH_MIX * Math.sin(TAU * b * clock + 2.1 * ph));
  const t = clock * GUARD_DRIFT_RATE[side];
  for (let i = 0; i < 3; i++) {
    out[i] =
      VIEW_GUARD[i] +
      GUARD_SKEW[i] * side +
      GUARD_BREATH[i] * breath +
      GUARD_DRIFT[i] * wob(t, side, i) +
      GUARD_RUN[i] * g +
      GUARD_BOB[i] * g * k;
  }
  return out;
};

/**
 * The guard's wrist and claws on side `sd` at `clock` into `out`: 0 the wrist's bend (radians,
 * - the claws up), 1 the claws' curl. They flex now and then, in bursts of uneven depth.
 */
export const guardHand = (clock: number, sd: number, out: number[]): number[] => {
  const side = sd < 0 ? 1 : 0;
  const t = clock * GUARD_FLEX_RATE[side];
  const n = noise(t, 5.5, GUARD_SEED + side);
  const flex = ease(clamp((n - GUARD_FLEX_FROM) / (1 - GUARD_FLEX_FROM)));
  out[0] = GUARD_COCK[side] + GUARD_FLEX_COCK * flex + GUARD_SWAY * wob(t * 1.7, side, 9);
  out[1] = GUARD_CURL + GUARD_FLEX * flex + GUARD_TWITCH * wob(t * 2.3, side, 7);
  return out;
};
