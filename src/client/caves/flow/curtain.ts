// Curtains of stone down the caves' walls, hung all along his way.
import { NICHES } from '../../../shared/caves/flow.data';
import { hash, spanAt } from '../../../shared/caves/layout';
import { CAVES_PLACES } from '../../../shared/caves/places';
import type { Vec3 } from '../../mesh';
import { unit } from '../../mesh';
import { outdoors } from '../day/data';
import { add } from '../dress/shapes';
import type { Spot } from '../dress/spot';
import { CURTAIN } from './data';
import { pleat, sheet } from './melt';

const far = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** The brood's holes and lairs, which no curtain hides. */
const LAIRS = CAVES_PLACES.ambushes.flatMap(a => a.lairs.map(l => l.at));

/** The rock's points by the metre, to find the wall as it is drawn: it leaves the brushes by a hand and more. */
const skin = (at: Float32Array, n: Float32Array) => {
  const cells = new Map<number, number[]>();
  const key = (x: number, y: number, z: number) =>
    (Math.floor(x) + 100) * 1e6 + (Math.floor(y) + 100) * 1e3 + Math.floor(z) + 100;
  for (let i = 0; i < at.length / 3; i++) {
    const k = key(at[i * 3], at[i * 3 + 1], at[i * 3 + 2]);
    const c = cells.get(k);
    if (c) {
      c.push(i);
    } else {
      cells.set(k, [i]);
    }
  }
  /** How far out along `o` the wall is by `p`; undefined with none there that faces that way. */
  return (p: Vec3, o: Vec3): number | undefined => {
    let [sum, all] = [0, 0];
    for (let c = 0; c < 27; c++) {
      const near = [(c % 3) - 1, (Math.floor(c / 3) % 3) - 1, Math.floor(c / 9) - 1];
      for (const i of cells.get(key(p[0] + near[0], p[1] + near[1], p[2] + near[2])) ?? []) {
        const d = [0, 1, 2].map(k => at[i * 3 + k] - p[k]);
        const out = d[0] * o[0] + d[2] * o[2];
        const by = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - out ** 2;
        if (by < 0.6 && n[i * 3] * o[0] + n[i * 3 + 2] * o[2] > 0.35) {
          const w = (1 - by / 0.6) ** 2;
          sum += w * out;
          all += w;
        }
      }
    }
    return all > 0.3 ? sum / all : undefined;
  };
};

/** A curtain from `s`, `w` wide and `h` long at most, each fold ending where it stopped; false with no even wall there. */
const curtain = (s: Spot, w: number, h: number, back: ReturnType<typeof skin>): boolean => {
  const o = unit([s.n[0], 0, s.n[2]]);
  const t: Vec3 = [-o[2], 0, o[0]];
  const ph = s.r(1) * 6.28;
  const wall: number[][] = [];
  for (let i = 0; i <= 6; i++) {
    wall.push([]);
    for (let j = 0; j <= 4; j++) {
      const d = back(add(add(s.p, t, (i / 6 - 0.5) * w), [0, (-j / 4) * h, 0]), o);
      if (d === undefined) {
        return false;
      }
      wall[i].push(d);
    }
  }
  const mix = (a: number, b: number, k: number) => a + (b - a) * k;
  const depth = (u: number, v: number) => {
    const [i, j] = [Math.min(5, Math.floor(u * 6)), Math.min(3, Math.floor(v * 4))];
    const k = v * 4 - j;
    const [a, b] = [wall[i], wall[i + 1]];
    return mix(mix(a[j], a[j + 1], k), mix(b[j], b[j + 1], k), u * 6 - i);
  };
  sheet(
    s,
    (u, v) => {
      const x = (u - 0.5) * w;
      const m = pleat(x * CURTAIN.pleats * 1.57 + ph + 0.25 * Math.sin(5 * v + ph));
      const side = Math.min(1, 5 * Math.min(u, 1 - u));
      const fold = (0.4 + 0.32 * m) * (1 + 0.5 * Math.sin(2.1 * x + ph)) + 0.1;
      const y = v * Math.sqrt(side) * Math.min(1, fold);
      // Out of the wall from its head, fullest half way, round at its foot.
      const full = Math.sin(Math.PI * (0.1 + 0.9 * v) ** 1.5) ** 0.7 || 0;
      const d = depth(u, y) - 0.2 + side * full * (0.24 + CURTAIN.out * (0.35 + 0.65 * m));
      return [
        add(add(add(s.p, t, x), [0, -y * h, 0]), o, d),
        v > 0.95 ? add(o, [0, -1, 0]) : o,
        0.5 + 0.6 * m,
      ];
    },
    Math.round(w * 9),
    7,
    'rock',
  );
  return true;
};

/** Hangs them on the rock's own points, taken in a shuffled order, each as far from the others as CURTAIN says. */
export function* curtains(
  spot: (p: Vec3, up: Vec3, l: number, seed: number) => Spot,
  { at, n, light }: { at: Float32Array; n: Float32Array; light: Float32Array },
): Generator<undefined, void, undefined> {
  const hung: Vec3[] = [];
  const back = skin(at, n);
  yield;
  for (let j = 0; j < light.length; j++) {
    const i = (j * 7919) % light.length;
    if (j % 20000 === 19999) {
      yield;
    }
    const p: Vec3 = [at[i * 3], at[i * 3 + 1], at[i * 3 + 2]];
    if (
      Math.abs(n[i * 3 + 1]) > 0.3 ||
      hash(i, 5, 71) > 0.12 ||
      p[1] > 40 ||
      outdoors(p) ||
      hung.some(h => far(h, p) < CURTAIN.apart)
    ) {
      continue;
    }
    const o: Vec3 = [n[i * 3], 0, n[i * 3 + 2]];
    const span = spanAt(p[0] + o[0] * 0.6, p[1], p[2] + o[2] * 0.6);
    const s = spot(p, o, light[i], 22000 + i);
    const w = CURTAIN.wide[0] + CURTAIN.wide[1] * s.r(2);
    const h = CURTAIN.long[0] + CURTAIN.long[1] * s.r(3) ** 1.5;
    const niche = NICHES.some(
      q => Math.hypot(q[0] - p[0], q[1] - p[2]) < q[4] + w / 2 && Math.abs(q[3] - p[1]) < h + 2,
    );
    if (!span || p[1] - span[0] < 1.7 || niche || LAIRS.some(l => far(l, p) < 2 + w / 2)) {
      continue;
    }
    if (curtain(s, w, Math.min(h, p[1] - span[0] + 0.2), back)) {
      hung.push(p);
    }
  }
}
