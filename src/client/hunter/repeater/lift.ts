// When the Hunter's right arm stretches out with the wrist laser: to fire it, and only then (the user,
// 2026-12-30: "le poing tendu uniquement quand il tire"); else it is folded, the laser in view.
// Seeded by the count of his shots.
import type { Vec3 } from '../../mesh';
import { back, ease } from '../../shape/ease';
import { clamp } from '../../../shared/maths/clamp';
import { hash } from '../../../shared/maths/hash';
import { FOLDS, FRESH, LINGER, LOWER, LOWER_LATE, OVER, RISE, WANDER } from './data';

/** How far the arm is stretched out (0 to 1, `w`): the shoulder's, the elbow's and the wrist's share; whether a shot of this laser raised it; how far it is folded under that, `ready`, 0 to 1. */
export interface Lift {
  w: Vec3;
  fired: boolean;
  ready: number;
}

export const createLift = (): Lift => ({ w: [0, 0, 0], fired: false, ready: 0 });

/** Each joint's share of the fold: the shoulder first, the elbow and the wrist after it, a little past it and back. */
export const foldOf = ({ ready }: Lift): Vec3 =>
  FOLDS.late.map(late => back((ready - late) / (1 - FOLDS.late[2]), FOLDS.over)) as Vec3;

/** What is left of the arm's rise `u` (0 to 1) of the way down: 1 to 0, eased, past it by OVER, then back to it. */
const falling = (u: number): number => {
  if (u <= 0) {
    return 1;
  }
  if (u >= 1) {
    return 0;
  }
  const past = u > OVER.from ? Math.sin((Math.PI * (u - OVER.from)) / (1 - OVER.from)) ** 2 : 0;
  return 1 - ease(u / OVER.at) - OVER.by * past;
};

/**
 * Moves `l` on by `dt` seconds, `since` seconds after the last shot (0 on its frame), the `shots`th:
 * up within a few frames of a shot, held through the salvo and LINGER after it, then back to the fold, the
 * shoulder first, the elbow and the wrist after it; no two bursts linger or lower alike. Not `armed`,
 * it goes down at once.
 */
export const lift = (l: Lift, armed: boolean, since: number, shots: number, dt: number): Lift => {
  l.ready = clamp(l.ready + (armed ? dt / FOLDS.in : -dt / FOLDS.out));
  l.fired = armed && (l.fired || since < FRESH);
  const [stay, pace] = [1, 2].map(ch => 1 + WANDER * (2 * hash(shots, ch, 5) - 1));
  for (let j = 0; j < 3; j++) {
    if (!l.fired) {
      l.w[j] *= Math.exp(-dt / RISE.away);
      l.w[j] = Math.abs(l.w[j]) < 0.002 ? 0 : l.w[j];
    } else if (since < LINGER * stay) {
      l.w[j] = l.w[j] > 0.995 ? 1 : l.w[j] + (1 - l.w[j]) * (1 - Math.exp(-dt / RISE.up));
    } else {
      l.w[j] = falling((since - LINGER * stay - LOWER_LATE[j]) / (LOWER[j] * pace));
    }
  }
  return l;
};
