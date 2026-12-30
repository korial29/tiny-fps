// What the special attacks of the guards' chief make of his halberd's blades (guards/laser/): they charge through a warning, let go at the
// blow, and flicker, nearly out, while he is out of breath after his whirl: the opening. By the attack's ticks alone.
import { CRESCENT, SLAM, SPECIAL, WHIRL } from '../../../shared/caves/chief/data';
import { hash } from '../../../shared/maths/hash';
import { SPECIALS } from './data';

const C = SPECIALS.charge;
const ease = (x: number): number => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};
const OVER = WHIRL.warn + WHIRL.ticks;

/** How charged the blades are at the tick `t` of the special `act`, 0 to 1. */
export const chargeAt = (act: number, t: number, low: boolean): number => {
  if (act === SPECIAL.WHIRL) {
    return C.whirl * ease(t / WHIRL.warn) * (1 - ease((t - OVER) / C.gone));
  }
  if (act !== SPECIAL.SLAM && act !== SPECIAL.CRESCENT) {
    return 0;
  }
  const slam = act === SPECIAL.SLAM;
  const [first, gap] = slam ? [SLAM.strike, SLAM.gap] : [CRESCENT.warn, CRESCENT.gap];
  if (t < first) {
    return ease(t / (0.8 * (slam ? SLAM.warn : CRESCENT.warn)));
  }
  const left = (at: number) => 1 - ease((t - at) / C.gone);
  if (!low) {
    return left(first);
  }
  const again = first + gap;
  return t < again
    ? Math.max(left(first), ease((t - first - C.gone) / (0.8 * (gap - C.gone))))
    : left(again);
};

/** How much of their light they have, 0 to 1. */
export const lightAt = (act: number, t: number): number => {
  if (act !== SPECIAL.WHIRL || t < OVER) {
    return 1;
  }
  const [least, most] = C.dim;
  const dim = least + (most - least) * hash(Math.floor(t / 4), 3, 41) ** 2;
  const back = ease((t - (OVER + WHIRL.after - C.back)) / C.back);
  const out = ease((t - OVER) / SPECIALS.whirl.gone);
  return 1 + (dim - 1) * out * (1 - back);
};
