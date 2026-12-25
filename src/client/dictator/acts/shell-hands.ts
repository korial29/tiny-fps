// The Dictator's hands and face in his shell of stones, by the same clocks as his body (shell.ts,
// throws.ts, raise.ts): how closed each hand is (left, right), how much it hurts and how much he shouts.
import { GATHER_WARN } from '../../../shared/boss/acts';
import { BURST } from '../../../shared/boss/orbs';
import { TICK_HZ } from '../../../shared/constants/core';
import type { Deed } from './deed';
import { bump, drift, eased } from './life';
import { GATHERS, GESTURES, RAISES } from './timings';

const kept = (v: number) => Math.max(0.06, Math.min(1, v));

/** Shut as he draws a throw in, thrown open as it leaves; round a ball he cannot hold as he stirs. */
const over = (d: Deed, base: number, late: number): number => {
  let v = base;
  for (const { at, kind } of d.throws) {
    const G = GESTURES[kind];
    const u = d.t - late - at;
    if (!G || u <= 0 || u >= G.over) {
      continue;
    }
    const [shut, open] = kind === BURST.SPIRAL ? [0.5, 0.28] : [0.72, 0.08];
    const out = eased(u, [G.out[0] + 0.05, G.out[1] - 0.04]);
    const to = shut + (open - shut) * out;
    v += (to - v) * eased(u, [0.02, G.wind]) * (1 - eased(u, [G.hold, G.over]));
  }
  return kept(v);
};

export const gripping = (d: Deed): [number, number] => [
  over(d, 0.24 + 0.12 * drift(d.t, 290, 0.9), 0.04),
  over(d, 0.28 + 0.12 * drift(d.t, 291, 0.8), 0),
];

/** Open to the light, the fingers curling as it fills them; shut on it at the warning. */
export const receiving = (d: Deed): [number, number] => {
  const w = GATHER_WARN / TICK_HZ - d.left;
  const one = (k: number, late: number) => {
    const open = 0.12 + 0.05 * drift(d.t, k, 0.7) + 0.12 * eased(d.t, GATHERS.brim, late);
    const fist = eased(w, [0, 0.14], late) * (1 - eased(w, GATHERS.ready, late));
    return over(d, open + (0.95 - open) * fist + 0.12 * eased(w, GATHERS.ready, late), late);
  };
  return [one(292, 0.045), one(293, 0)];
};

/** RISE at `u` seconds: hooked under the stones, open under them, shut as they do. */
export const lifting = (u: number): [number, number] => {
  const K = RAISES.keys;
  const one = (late: number) => {
    const v = u - late;
    const hook = 0.62 * bump(v, 0, K.hauled + 0.25);
    const shut =
      0.9 * eased(v, [K.lifted + 0.08, K.shut]) * (1 - eased(v, [K.shut + 0.04, K.open]));
    return kept(0.2 + hook + shut);
  };
  return [one(0.05), one(0)];
};

/** How much he shouts at his throws. */
export const cried = (d: Deed): number =>
  Math.max(
    0,
    ...d.throws.map(({ at, kind, n }) => {
      const [a, b] = GESTURES[kind]?.out ?? [0, 0];
      return b ? (0.75 + 0.3 * drift(n * 1.3, 252)) * bump(d.t - at, a, b + 0.4) : 0;
    }),
  );

/** His face in RISE at `u` seconds: strained by each heave, a shout as the stones lock. */
export const hauling = (d: Deed, u: number): [pain: number, shout: number] => {
  const K = RAISES.keys;
  return [
    Math.max(d.felled ? 1 - eased(d.t, [0.6, 1]) : 0, 0.7 * bump(u, 0, K.lifted)),
    Math.max(0.55 * bump(u, 0.25, K.lifted), bump(u, K.shut - 0.05, K.poised)),
  ];
};
