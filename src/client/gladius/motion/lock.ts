// The marine's arms in a saber lock (data/lock.ts), pushed and shaken by the struggle's own springs (duel/clinch.ts). Pure.
import { smooth } from '../../duel/clinch';
import type { Clinch } from '../../duel/clinch';
import type { Vec3 } from '../../mesh';
import { drift } from '../../ready/life';
import { LOCKED, LOCKED_OWN, PUSHES } from './data/lock';
import type { Bout } from './state';

/** What of his row the lock has, and by how much. */
export interface Braced {
  w: number;
  parts: Record<keyof typeof LOCKED, Vec3>;
}

/** The arms of `b` in the lock `c`: in his own eyes or as the others see him. */
export const braced = (c: Clinch, b: Bout): Braced => {
  const at = b.own ? LOCKED_OWN : LOCKED;
  const [by, hz] = PUSHES.strain;
  const [shook, fast] = PUSHES.shake;
  const wrist = at.wrist.map(
    (x, i) =>
      x +
      by * drift(c.t, b.seed + 120 + i, hz * (1 + 0.27 * i)) +
      shook * drift(c.t, b.seed + 125 + i, fast + 1.7 * i),
  ) as Vec3;
  wrist[2] += PUSHES.drive * c.hips[0] + PUSHES.heave * c.cross[0];
  wrist[1] += PUSHES.up * Math.max(c.chest[0], 0);
  const faces = at.faces.map(
    (x, i) => x + 0.09 * drift(c.t, b.seed + 130 + i, 0.8 + 0.3 * i),
  ) as Vec3;
  return { w: smooth(c.w), parts: { ...at, wrist, faces } as Braced['parts'] };
};
