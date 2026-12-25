// The Jarl's trophies: the skulls of what he killed (skull.ts) on his left shoulder, at the crossing
// of the harness and at his belt; tusks round the big one.
import { add, mix } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import { tube } from '../shape/sweep';
import { BONE, BONE_DARK, STRAP } from './data/paint';
import { SHOULDER_SKULL, SKULLS, TUSKS } from './data/trophies';
import { skullAt } from './skull';
import type { Tailor } from './skin';

/** A tusk or a horn along `path`, `r` thick at its root, to a point, ringed with grooves. */
export const horn = (
  o: number[],
  path: Vec3[],
  r: number,
  lod: number,
  tip = 0.0006,
  rgb = BONE,
) => {
  const n = path.length - 1;
  tube(
    o,
    path,
    i => {
      const t = i / n;
      return [(tip + (r - tip) * (1 - t) ** 0.75) * (1 + 0.07 * (i % 2) * (1 - t))];
    },
    lod > 2 ? 10 : lod ? 7 : 5,
    (_, i) => mix(BONE_DARK, rgb, Math.min(1, 0.15 + (1.1 * i) / n - 0.12 * (i % 2))),
    [0, 0, 1],
  );
};
/** `n` + 1 points of the curve through three knots' pull (a quadratic Bezier). */
export const curve = ([a, b, c]: Vec3[], n: number): Vec3[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [0, 1, 2].map(k => (1 - t) ** 2 * a[k] + 2 * (1 - t) * t * b[k] + t * t * c[k]) as Vec3;
  });

export const trophies = (t: Tailor, lod: number) => {
  for (const [at, k, turns, j] of SKULLS) {
    const o = skullAt(at, k, turns, lod);
    if (lod) {
      const top = add(at, [0, 0.075 * k, 0.02]);
      tube(
        o,
        [top, add(top, [0, 0.06, 0.012])],
        () => [0.006],
        5,
        () => STRAP,
        [1, 0, 0],
      );
    }
    t.solid(o, j);
  }
  const { at, k, turns } = SHOULDER_SKULL;
  const o = skullAt(at, k, turns, lod);
  for (const knots of TUSKS) {
    horn(
      o,
      curve(
        knots.map(p => add(at, p)),
        lod > 2 ? 10 : lod ? 7 : 4,
      ),
      0.032,
      lod,
    );
  }
  t.hang(o, [J.CHEST, J.ARM_L, 0.35]);
};
