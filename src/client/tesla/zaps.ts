// The Tesla bolts the tracer holds for a frame: how long each has been out, and the lights they cast.
import { LIGHT } from '../render/lights';
import type { Light } from '../render/lights';
import type { Vec3 } from '../mesh';
import { END_LIGHT, END_RANGE, FIRST, MUZZLE_LIGHT, MUZZLE_RANGE, MUZZLE_RGB } from './constants';
import type { Zap } from './types';

/** Sets each bolt's `age`: the seconds its shooter (`id`) has fired it without a break, `dt` a frame. */
export const createAges = () => {
  let was = new Map<number, number>();
  let now = new Map<number, number>();
  return (list: Zap[], dt: number) => {
    [was, now] = [now, was];
    now.clear();
    for (const z of list) {
      const before = z.id === undefined ? undefined : was.get(z.id);
      z.age = before === undefined ? 0 : before + dt;
      if (z.id !== undefined) {
        now.set(z.id, z.age);
      }
    }
  };
};

/** A flicker in [0.55, 1] at the time `t`, its own for `seed`: never twice the same. */
export const flicker = (t: number, seed: number) =>
  0.775 + 0.225 * Math.sin(t * 67 + seed) * Math.sin(t * 41 + 2.3 * seed);

const point = (p: Vec3, range: number, rgb: readonly number[], k: number): Light => ({
  kind: LIGHT.POINT,
  p,
  d: [0, -1, 0],
  cone: 0,
  range,
  color: rgb.map(c => c * k) as Vec3,
  shadow: false,
});

/**
 * The lights of the bolts `zaps` at the time `clock`: a flickering violet one at each of the first
 * two muzzles, brighter in its first frames, and one where a bolt that holds no one strikes the
 * wall (one that holds a body lights it as a victim, victims.ts).
 */
export const zapLights = (zaps: Zap[], clock: number): Light[] => {
  const out: Light[] = [];
  for (let i = 0; i < zaps.length && i < 2; i++) {
    const { a, b, k = 0, id = i, age = 1, on } = zaps[i];
    const f = flicker(clock, id) * (1 + 0.5 * k) * (age < FIRST ? 1.8 : 1);
    out.push(point(a, MUZZLE_RANGE, MUZZLE_RGB, MUZZLE_LIGHT * f));
    if (on === undefined) {
      out.push(point(b, END_RANGE, MUZZLE_RGB, END_LIGHT * flicker(clock, id + 5)));
    }
  }
  return out;
};
