// The Jarl's fur: tufts, each a pointed leaf with a ridge that bends down, laid like tiles.
import { add, cross, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import { body, holdOf } from './body';
import { FUR, FUR_TIP } from './data/paint';
import { CUFF, PELT } from './data/wear';
import { meet, wayOut } from './field';
import type { Tailor } from './skin';
import { dice } from './wrap';

/** A tuft rooted at `p`, out along `n`, going along `d`, `long` and `wide`; `k` how light its tip is. */
export const tuft = (
  o: number[],
  p: Vec3,
  n: Vec3,
  d: Vec3,
  long: number,
  wide: number,
  k: number,
) => {
  const side = unit(cross(d, n));
  const up = unit(cross(side, d));
  const at = (t: number, s: number, h: number): Vec3 =>
    [0, 1, 2].map(
      c =>
        p[c] +
        d[c] * long * t +
        side[c] * wide * s +
        up[c] * h * wide -
        (c === 1 ? 0.3 * long * t * t : 0),
    ) as Vec3;
  const rows = [
    [at(0, -0.8, 0), at(0, 0, 0.5), at(0, 0.8, 0)],
    [at(0.5, -1, 0), at(0.5, 0, 0.7), at(0.5, 1, 0)],
  ];
  const tip = at(1, 0, 0.1);
  const tint = (t: number) => mix(FUR, FUR_TIP, t * k);
  const tri = (...q: [Vec3, number][]) => {
    const [a, b, c] = q.map(v => v[0]);
    const g = cross(sub(b, a), sub(c, a));
    const back = g[0] * up[0] + g[1] * up[1] + g[2] * up[2] < 0;
    const m = unit(add(unit(g).map(v => (back ? -v : v)) as Vec3, n));
    for (const [v, t] of back ? [q[0], q[2], q[1]] : q) {
      const c1 = tint(t);
      o.push(...v, ...m, c1[0], c1[1], -1, c1[2]);
    }
  };
  for (const s of [0, 1]) {
    tri([rows[0][s], 0], [rows[0][s + 1], 0.1], [rows[1][s + 1], 0.6]);
    tri([rows[0][s], 0], [rows[1][s + 1], 0.6], [rows[1][s], 0.35]);
    tri([rows[1][s], 0.35], [rows[1][s + 1], 0.6], [tip, 1]);
  }
};

/** The way down the skin whose way out is `n`. */
const fall = (n: Vec3): Vec3 => unit([n[0] * n[1], n[1] * n[1] - 1, n[2] * n[1]]);

/** Whether the pelt covers him at `p`: his skin is dark under it. */
export const furred = ([x, y, z]: Vec3): boolean => {
  const ax = Math.abs(x);
  const { back, top } = PELT;
  if (y > 2.02 && z > top.z[0] + 0.03 && ax < top.x - 0.02) {
    return true;
  }
  const t = (y - back.y[0]) / (back.y[1] - back.y[0]);
  return z > 0.06 && t < 0.97 && ax < back.x[0] + (back.x[1] - back.x[0]) * t - 0.02;
};

/** The pelt. */
export const pelt = (t: Tailor, lod: number) => {
  const coarse = lod > 2 ? 1 : lod ? 1.3 : 2;
  let i = 0;
  const lay = (p: Vec3) => {
    const n = wayOut(body, p);
    const jig = (k: number) => (dice(i, k) - 0.5) * 2 * PELT.jitter;
    const down = fall(n);
    const side = cross(n, down);
    const d = unit(
      [0, 1, 2].map(
        c => down[c] + n[c] * PELT.lift * (1 + jig(1)) + side[c] * jig(2) * 0.7,
      ) as Vec3,
    );
    const o: number[] = [];
    const k = Math.sqrt(coarse);
    tuft(
      o,
      add(p, n.map(v => v * 0.004) as Vec3),
      n,
      d,
      PELT.long * (1 + 0.5 * jig(3)) * k,
      PELT.wide * (1 + 0.4 * jig(4)) * coarse,
      0.55 + 0.45 * dice(i, 5),
    );
    t.solid(o, holdOf(p));
    i++;
  };
  const { back, top } = PELT;
  // From the hem up, each row over the one under it.
  const rows = Math.round((back.y[0] - back.y[1]) / back.step[1] / coarse);
  for (let r = 0; r <= rows; r++) {
    const y = back.y[1] + ((back.y[0] - back.y[1]) * r) / rows;
    const w = back.x[1] + ((back.x[0] - back.x[1]) * r) / rows;
    const m = Math.max(1, Math.round((2 * w) / back.step[0] / coarse));
    for (let c = 0; c <= m; c++) {
      const x = -w + (2 * w * (c + (r % 2 ? 0.25 : -0.25))) / m;
      lay(meet(body, [x + 0.012 * (dice(i, 6) - 0.5), y, 0.9], [0, 0, -1], 0, 1));
    }
  }
  const nx = Math.round((2 * top.x) / top.step[0] / coarse);
  const nz = Math.round((top.z[1] - top.z[0]) / top.step[1] / coarse);
  for (let a = 0; a <= nx; a++) {
    for (let b = 0; b <= nz; b++) {
      const x = -top.x + (2 * top.x * (a + (b % 2 ? 0.25 : -0.25))) / nx;
      const z = top.z[0] + ((top.z[1] - top.z[0]) * b) / nz;
      if (Math.hypot(x, z - 0.02) > top.neck) {
        const p = meet(body, [x, 2.75, z], [0, -1, 0], 0, 1);
        if (p[1] > 1.95) {
          lay(p);
        }
      }
    }
  }
};

/** The cuffs of fur under his knees. */
export const cuffs = (t: Tailor, lod: number) => {
  const n = Math.round(CUFF.tufts / (lod > 2 ? 1 : lod ? 1.4 : 2.4));
  for (const s of [1, -1]) {
    const o: number[] = [];
    for (let i = 0; i < n * 2; i++) {
      const a = ((i % n) / n + (i < n ? 0 : 0.5 / n)) * Math.PI * 2;
      const d: Vec3 = [Math.sin(a), 0, -Math.cos(a)];
      const y = CUFF.y - (i < n ? 0.045 : 0);
      const p = meet(
        body,
        [s * 0.166 + d[0] * 0.155, y, d[2] * 0.155],
        d.map(v => -v) as Vec3,
        0.022,
        0.155,
      );
      const way = unit([d[0] * 0.4, -1, d[2] * 0.4]);
      tuft(
        o,
        p,
        d,
        way,
        CUFF.long * (0.8 + 0.4 * dice(i, 1)),
        CUFF.wide * (CUFF.tufts / n) ** 0.8,
        0.5 + 0.4 * dice(i, 2),
      );
    }
    t.solid(o, s > 0 ? J.SHIN_R : J.SHIN_L);
  }
};
