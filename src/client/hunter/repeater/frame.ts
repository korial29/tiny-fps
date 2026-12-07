// Where the Hunter's wrist laser lies on his right forearm, and its barrels' turn. No DOM.
import type { Vec3 } from '../../mesh';
import { blend } from '../../shape/vec';
import { REPEATER_COOL, REPEATER_REST } from '../../../shared/repeater/constants';
import { BORE, BODY, BEAT, COAST } from './data';
export { BORE, BREECH, TIP, MUZZLE, BODY, SLIDE } from './data';

/** A point `t` metres ahead of the hand's joint along the forearm, `side` toward the back of the hand and `rise` off the arm, from the bore's axis. */
export const at = (t: number, side: number, rise: number): Vec3 => [
  BORE[0] + side,
  -t,
  BORE[2] - rise,
];
/** The body's section (BODY, between its stations) at `y` up from the wrist. */
export const section = (y: number): number[] => {
  const i = Math.max(
    1,
    Math.min(
      BODY.length - 1,
      BODY.findIndex(s => s[0] >= -y),
    ),
  );
  const [a, b] = [BODY[i - 1], BODY[i]];
  const k = Math.min(1, Math.max(0, (-y - a[0]) / (b[0] - a[0])));
  return blend(a, b, k);
};

/** Beats they take to stop: one more barrel has gone by when the next salvo starts, so they do not jump. */
const STOP = (REPEATER_REST / REPEATER_COOL - 1) / (1 - Math.sqrt(1 - 1 / (COAST - 1)));
/** The barrels' turn (radians) `since` seconds after a shot: steady while firing, then run down to a stop. */
export const spin = (since: number): number => {
  const x = since / BEAT;
  const left = Math.max(0, 1 - (x - 1) / STOP);
  return ((2 * Math.PI) / 3) * (x < 1 ? x : 1 + (COAST - 1) * (1 - left * left));
};

/** How hot the barrels glow then: 2 firing, 1 just after, 0 cold. */
export const heat = (since: number): 0 | 1 | 2 => (since < 0.12 ? 2 : since < 0.4 ? 1 : 0);
