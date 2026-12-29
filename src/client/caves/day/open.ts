// The canyon he comes out in, under the open sky: rocks over its rim, creepers and roots down its walls and down the
// great shaft's hole, clouds; and past it the gorge (gorge.ts) and the clearing (glade.ts).
import { hash } from '../../../shared/caves/layout';
import { HALLS, HOLES } from '../../../shared/caves/map.data';
import type { Vec3 } from '../../mesh';
import { unit } from '../../mesh';
import { meet } from '../crystals/build';
import type { Tint } from '../data';
import { crag } from '../dress/crag';
import { across, add, times } from '../dress/shapes';
import { offAir } from '../dress/spot';
import type { SpotAt } from '../dress/spot';
import { noise3 } from '../skin';
import { MOUTH, RIM_ROCKS, SKY } from './data';
import { glade } from './glade';
import { gorge } from './gorge';
import { creeper, fern, taproot, tuft } from './plants';

/** Round `mid`, the rock met the way `a` round it. */
const rim = (mid: Vec3, a: number) => meet(mid, add(mid, [Math.cos(a), 0, Math.sin(a)], 10));

/** The dome of the sky: its colours by point, blue over a warm rim, clouds in drifts, the sun's disc and its glare. */
const dome = (out: number[]) => {
  const { at, r, low, rows, cols, rim: edge, mid, top, lit, shade } = SKY;
  const sun = unit(SKY.sun);
  const mix = (a: Vec3, b: Vec3, k: number) => a.map((v, i) => v + (b[i] - v) * k) as Vec3;
  const step = (a: number, b: number, v: number) => {
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const p = (i: number, j: number): number[] => {
    const up = ((low + ((90 - low) * i) / rows) * Math.PI) / 180;
    const a = (6.2832 * (j % cols)) / cols;
    const d: Vec3 = [Math.cos(up) * Math.cos(a), Math.sin(up), Math.cos(up) * Math.sin(a)];
    const base =
      d[1] < 0.6 ? mix(edge, mid, step(0.1, 0.6, d[1])) : mix(mid, top, step(0.6, 1, d[1]));
    // Flat drifts: the noise read on a level sheet far over.
    const [x, z] = [(9 * d[0]) / (d[1] + 0.25), (9 * d[2]) / (d[1] + 0.25)];
    const n = noise3(x, 0, z, 6, 61) + 0.45 * noise3(x, 3, z, 2.6, 62);
    const c = mix(base, mix(shade, lit, step(0.3, 0.8, n)), 0.9 * step(0.14, 0.42, n));
    const s = Math.max(0, d[0] * sun[0] + d[1] * sun[1] + d[2] * sun[2]);
    const glare = 0.5 * s ** 24 + 1.4 * s ** 500;
    const v = c.map((q, k) => q + glare * [1, 0.86, 0.6][k]);
    return [...add(at, d, r), -d[0], -d[1], -d[2], v[0], v[1], -2, v[2]];
  };
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const [a, b, c, d] = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)];
      out.push(...a, ...b, ...c, ...(i < rows - 1 ? [...a, ...c, ...d] : []));
    }
  }
  const [u, v] = across(sun);
  const q = (k: number): Vec3 =>
    add(add(add(at, sun, r - 3), u, 3.6 * Math.cos(k * 0.449)), v, 3.6 * Math.sin(k * 0.449));
  for (let k = 0; k < 14; k++) {
    for (const o of [add(at, sun, r - 3), q(k), q(k + 1)]) {
      out.push(...o, ...times(sun, -1), 1.95, 1.8, -2, 1.45);
    }
  }
};

export function* open(
  spot: SpotAt,
  slot: (t: Tint) => number,
): Generator<undefined, void, undefined> {
  const { canyon } = HALLS;
  const mid: Vec3 = [canyon.at[0], 43.2, canyon.at[1]];
  const rnd = (k: number) => hash(k, 31, 13);
  const far = spot(mid, [0, 1, 0], 1.5, 8000);
  RIM_ROCKS.forEach(({ n, off, up, size, tall }, ring) => {
    for (let i = 0; i < n; i++) {
      const a = (6.28 * (i + 0.6 * rnd(ring * 50 + i))) / n;
      const hit = rim(mid, a);
      if (hit) {
        const r = size[0] + size[1] * rnd(ring * 50 + i + 500) ** 2;
        const d = off + r * 0.75;
        const at: Vec3 = [hit.p[0] + Math.cos(a) * d, up, hit.p[2] + Math.sin(a) * d];
        // None in the clearing, nor over its edge.
        if (offAir(at[0], at[2]) < (ring ? r : 0.3)) {
          continue;
        }
        const h = r * tall * (0.7 + 0.7 * rnd(ring * 50 + i + 900));
        crag(far.big, at, r, h, slot('rock'), 1.5, 0.5 * rnd(ring * 50 + i + 700));
      }
    }
  });
  // Down the canyon's walls, and down the hole over the great shaft, against the sky.
  const hole: Vec3 = [HOLES[1].at[0], 38.5, HOLES[1].at[1]];
  for (let i = 0; i < 64; i++) {
    const [at, n] = i < 40 ? [[mid[0], 42.6, mid[2]] as Vec3, 40] : [hole, 24];
    const hit = rim(at, (6.28 * (i + 0.7 * rnd(i + 200))) / n);
    if (!hit) {
      continue;
    }
    const s = spot(hit.p, unit([hit.n[0], 0, hit.n[2]]), i < 40 ? 1.5 : 1.3, 8100 + i);
    if (i % 5 === 4) {
      taproot(s, 2.5 + 3 * s.r(9));
    } else {
      creeper(s, (i < 40 ? 1.6 : 3) + 4 * s.r(9) ** 2);
    }
    if (i % 3 === 0) {
      fern({ ...s, out: s.big }, 0.5 + 0.4 * s.r(8));
    }
    tuft({ ...s, out: s.big }, 0.4);
  }
  dome(far.big);
  for (const [x, y, z, r] of MOUTH) {
    crag(far.big, [x, y - 0.5 * r, z], r, 1.7 * r, slot('rock'), 1.25, 0.5);
  }
  yield;
  yield* gorge(spot, slot);
  yield* glade(spot, slot);
}
