// Where the bare-headed Hunter of the conquest's picture looks, and his blinks (data/hair.ts): from
// the clock and the player's seed alone.
import { drift } from '../ready/life';
import { ease } from '../shape/ease';
import { sinHash } from '../shape/sinhash';
import { BLINK, REGARD } from './data/hair';

/** Where the look `i` goes: at the viewer every other time, else aside and up or down, no two alike. */
const lookOf = (i: number, seed: number): [number, number] => {
  if (i & 1) {
    return [0, 0];
  }
  const h = (k: number) => sinHash(i * 7.9 + seed * 1.3 + k);
  return [(h(1) < 0.5 ? -1 : 1) * REGARD.aside * (0.5 + 0.5 * h(2)), REGARD.up * (2 * h(3) - 1)];
};

/** How far from the viewer he looks at `t`, to his right and up. */
export const regard = (t: number, seed: number): [number, number] => {
  const i = Math.floor(t / REGARD.every);
  const [from, to] = [lookOf(i - 1, seed), lookOf(i, seed)];
  const go = REGARD.go * (0.8 + 0.4 * sinHash(i * 3.1 + seed));
  const at = t - (i + sinHash(i * 5.7 + seed) * (1 - 1.25 * (go / REGARD.every))) * REGARD.every;
  // The chin comes a moment after the turn; the head is never quite still on what it looks at.
  const [turned, raised] = [ease(at / go), ease((at - 0.2 * go) / go)];
  return [
    from[0] + (to[0] - from[0]) * turned + 0.04 * drift(t, seed + 82, 0.23),
    from[1] + (to[1] - from[1]) * raised + 0.025 * drift(t, seed + 84, 0.19),
  ];
};

/** How far his lids are down at `t`, 0 to 1. */
export const lids = (t: number, seed: number): number => {
  const i = Math.floor(t / BLINK.every);
  const long = BLINK.down + BLINK.shut + BLINK.up;
  const at = t - (i + sinHash(i * 12.9 + seed * 3.7) * (1 - long / BLINK.every)) * BLINK.every;
  return ease(at / BLINK.down) * (1 - ease((at - BLINK.down - BLINK.shut) / BLINK.up));
};
