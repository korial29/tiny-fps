// Seraphfall's limbs, red's (docs/SERAPH.md): the arm and the spar that hold the wing's feathers, each
// one smooth bone over the boxes a runner walks along (shared/seraph/limb.ts): flat on top, round
// under, swelling at its joints and closing past its ends.
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { swell } from '../../shared/seraph/limb';
import { soften } from './mesh';
import { lerp } from '../shape/vec';
import { grid } from '../shape/grid';
import { TAU } from '../../shared/physics';
import { old } from './rib';
import { LIMB_CAP as CAP, LIMB_HALF as HALF } from './data';

const RING = [
  ...HALF,
  ...HALF.slice(1, -1)
    .reverse()
    .map(([x, y]) => [-x, y]),
];

/** A limb along `path` (its top's middle), a ring every `step` metres or so; `joint` is how much it swells at a point of the path. */
export const limb = (o: number[], path: Vec3[], step: number, joint: number) => {
  const pts: { p: Vec3; d: Vec3; k: number; s: number }[] = [];
  const dirs = path.slice(1).map((b, i) => unit([b[0] - path[i][0], 0, b[2] - path[i][2]] as Vec3));
  const last = dirs.length - 1;
  path.slice(1).forEach((b, i) => {
    const a = path[i];
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const n = Math.ceil(len / step);
    for (let k = i ? 1 : 0; k <= n; k++) {
      // Closer together toward the joints, where it bends and swells.
      const t = k / n - (0.75 * Math.sin((TAU * k) / n)) / TAU;
      // Across a joint the section turns with the bisector.
      const far = Math.min(t, 1 - t) * len;
      const near = dirs[t < 0.5 ? Math.max(i - 1, 0) : Math.min(i + 1, last)];
      const w = 0.5 * Math.max(0, 1 - far / 3);
      const d = unit(dirs[i].map((v, c) => lerp(v, near[c], w)) as Vec3);
      const end = (t < 0.5 && i == 0) || (t >= 0.5 && i == last);
      pts.push({
        p: [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)],
        d,
        k: swell(joint, far, end),
        s: 1,
      });
    }
  });
  const cap = (e: (typeof pts)[0], way: number) =>
    CAP.map(([out, s]) => ({
      ...e,
      s,
      p: [e.p[0] + e.d[0] * out * way, e.p[1], e.p[2] + e.d[2] * out * way] as Vec3,
    }));
  const all = [...cap(pts[0], -1).reverse(), ...pts, ...cap(pts.at(-1)!, 1)];
  const from = o.length;
  grid(o, all.length - 1, RING.length, (i, j) => {
    const { p, d, k, s } = all[i];
    const [x, under] = RING[j % RING.length];
    // It swells out and down, never up: the top stays what is walked on.
    const off = x * s * (Math.abs(x) > 1 ? k : 1);
    const y = p[1] - 0.95 + (0.95 - under) * s * (under > 0.95 ? k : 1);
    const q: Vec3 = [p[0] + d[2] * off, y, p[2] - d[0] * off];
    const m = unit([d[2] * x, 0.95 - under, -d[0] * x]);
    return [q, m, old(q, 1.02)];
  });
  soften(o, from, 0.3);
};
