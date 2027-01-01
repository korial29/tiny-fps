// The Jarl's guards in his cinematic (docs/JARL.md "The start and the end"): each looks about in his own time, at the gate
// red came by and at his chief; at the order their heads go to red, one after another. Their stance is their class's.
import { hash } from '../../shared/maths/hash';
import type { PlayerState } from '../../shared/types';
import { jarlOf, filmOf } from './state';
import type { Vec3 } from '../mesh';

/** His guards stand no further from him than that, metres; red does. */
const NEAR = 9;
/** Seconds the last of them takes to turn his head at the order; how far down the way to red they look. */
const [LATE, FAR] = [0.34, 26];
/** Seconds before the order they all look at him, as he turns to them. */
const CALLED = 1.4;

/** What `p` looks at in it, or nothing of his own. */
export const heeds = (p: PlayerState): Vec3 | undefined => {
  const film = filmOf();
  if (!film || jarlOf(p.id)) {
    return undefined;
  }
  const { at, yaw, sent } = film;
  if (Math.hypot(p.x - at[0], p.z - at[2]) > NEAR) {
    return undefined;
  }
  const own = (k: number) => hash(p.id, k, 23);
  const red: Vec3 = [
    at[0] - FAR * Math.sin(yaw) + 5 * (own(1) - 0.5),
    at[1] + 1.5,
    at[2] - FAR * Math.cos(yaw),
  ];
  const chief: Vec3 = [at[0], at[1] + 2.3, at[2]];
  if (sent > own(2) * LATE) {
    return red;
  }
  return sent > -CALLED + 0.5 * own(3) ? chief : undefined;
};
