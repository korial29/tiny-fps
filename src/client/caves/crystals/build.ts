// The great crystals' shapes: a six-sided prism with bevelled edges and a chisel point off its axis, each face and each
// length of it a tone apart, as fractures inside would have it; and a cluster of them out of the rock.
import { spanAt } from '../../../shared/caves/layout';
import type { Vec3 } from '../../mesh';
import { cross, sub, unit } from '../../mesh';
import { HUE } from '../data';
import { across, add, chip, crystal, glowing, lump, rocky, times } from '../dress/shapes';
import type { Spot } from '../dress/spot';
import { walled } from '../dress/spot';
import type { Lamp } from '../light';
import { CUT } from './data';
import type { Cluster } from './data';

/** The rock met from `a` towards `b`, and the way out of it there; undefined with none within twice as far. */
export const meet = (a: Vec3, b: Vec3): { p: Vec3; n: Vec3 } | undefined => {
  const d = sub(b, a);
  const l = Math.hypot(...d);
  for (let t = 0; t < 2 * l; t += 0.1) {
    const p = add(a, d, t / l);
    if (!spanAt(...p)) {
      const n: Vec3 = [0, 0, 0];
      for (let k = 0; k < 125; k++) {
        const o = [(k % 5) - 2, (Math.floor(k / 5) % 5) - 2, Math.floor(k / 25) - 2];
        if (spanAt(p[0] + o[0] * 0.4, p[1] + o[1] * 0.4, p[2] + o[2] * 0.4)) {
          o.forEach((v, i) => (n[i] += v));
        }
      }
      return { p: add(p, d, -0.1 / l), n: unit(n) };
    }
  }
};

/** `k` of the hue, paler the brighter. */
const tone = (hue: Vec3, k: number): Vec3 => {
  const w = CUT.pale * Math.max(0, k - 0.6);
  return hue.map(v => v * k + (0.4 + 0.6 * v) * w) as Vec3;
};

/** A triangle of one light, its face turned away from `from`. */
const face = (out: number[], q: readonly Vec3[], from: Vec3, colors: readonly Vec3[]) => {
  const n = unit(cross(sub(q[1], q[0]), sub(q[2], q[0])));
  const o = sub(q[0], from);
  const s = n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0;
  for (const i of s ? [0, 2, 1] : [0, 1, 2]) {
    const [r, g, b] = colors[i];
    out.push(...q[i], ...(s ? times(n, -1) : n), r, g, -2, b);
  }
};

/** A great crystal from `at` along `d`, `len` long and `r` wide; `snapped`, cut across where it broke. */
export const prism = (
  out: number[],
  at: Vec3,
  d: Vec3,
  len: number,
  r: number,
  hue: Vec3,
  rnd: (k: number) => number,
  snapped = false,
) => {
  const [a, b] = across(d);
  const turn = 6.28 * rnd(1);
  // Two wide faces and four narrow ones, as quartz grows; each corner twice, a bevel between.
  const flat = 0.72 + 0.28 * rnd(2);
  const corner = (k: number): Vec3 => {
    const e = turn + ((k + 0.5) * Math.PI) / 3;
    return add(times(a, Math.cos(e)), b, flat * Math.sin(e));
  };
  const side: Vec3[] = [];
  for (let k = 0; k < 6; k++) {
    const [p, c, q] = [corner(k + 5), corner(k), corner(k + 1)];
    side.push(add(c, sub(p, c), CUT.bevel), add(c, sub(q, c), CUT.bevel));
  }
  const n = CUT.rings.length;
  const lean = add(times(a, rnd(3) - 0.5), b, rnd(4) - 0.5);
  const ring = CUT.rings.map((t, i) => {
    const wide = r * (0.86 + 0.14 * Math.sin(2.6 * (t + 0.2))) * (1 + 0.05 * (rnd(20 + i) - 0.5));
    return side.map(o => {
      // The last ring slants: the point's faces are of unlike lengths, a break's too.
      const slant = i === n - 1 ? (o[0] * lean[0] + o[1] * lean[1] + o[2] * lean[2]) * r * 0.9 : 0;
      return add(add(at, d, t * len + slant), o, wide);
    });
  });
  const lit = (i: number, k: number) => {
    // The even strips are the bevels.
    const [lo, hi] = CUT.face;
    const m = k % 2 ? lo + (hi - lo) * rnd(40 + (k >> 1)) : CUT.edge;
    return CUT.bright[i] * m * (0.8 + 0.4 * rnd(60 + i * 12 + k));
  };
  for (let i = 0; i + 1 < n; i++) {
    const axis = add(at, d, ((CUT.rings[i] + CUT.rings[i + 1]) / 2) * len);
    for (let k = 0; k < 12; k++) {
      const [p, q] = [ring[i], ring[i + 1]];
      const [c0, c1] = [tone(hue, lit(i, k)), tone(hue, lit(i + 1, k))];
      const j = (k + 1) % 12;
      face(out, [p[k], p[j], q[j]], axis, [c0, c0, c1]);
      face(out, [p[k], q[j], q[k]], axis, [c0, c1, c1]);
    }
  }
  const top = ring[n - 1];
  const inside = add(at, d, 0.5 * len);
  const apex = snapped
    ? add(add(at, d, CUT.rings[n - 1] * len), lean, 0.3 * r)
    : add(add(at, d, len), lean, 0.7 * r);
  for (let k = 0; k < 12; k++) {
    // Snapped: rough inside, pale and brightest in its middle.
    const c = snapped
      ? tone(hue, 0.7 + 0.5 * rnd(140 + k))
      : tone(hue, lit(n - 1, k) * (k % 2 ? 1 : 0.9));
    const tip = tone(
      hue,
      snapped ? 1.05 : CUT.bright[5] * (k % 2 ? 0.7 + 0.5 * rnd(160 + k) : 1.4),
    );
    face(out, [top[k], top[(k + 1) % 12], apex], inside, [c, c, tip]);
  }
};

/** What a group of prisms is made of: its own numbers (`r`), its two hues, how many are snapped. */
interface Group {
  out: number[];
  r: (k: number) => number;
  hue: Vec3;
  mix: Vec3;
  broken: number;
}

/** `n` prisms out of `foot` the way `up`, the tallest `h`: tall ones in the middle, shorter and laid further out as they go. */
const group = ({ out, r, hue, mix, broken }: Group, foot: Vec3, up: Vec3, h: number, n: number) => {
  const [a, b] = across(up);
  const root = add(foot, up, -0.07 * h);
  // Longer one way than the other, so that it is no flower.
  const [long, slim] = [6.28 * r(3), 0.55 + 0.3 * r(4)];
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1);
    const e = i * 2.4 + 6.28 * r(2);
    const [x, y] = [Math.cos(e), Math.sin(e) * slim];
    const [cs, sn] = [Math.cos(long), Math.sin(long)];
    const side = add(times(a, x * cs - y * sn), b, x * sn + y * cs);
    const spread = i ? 0.1 + 0.8 * t + 0.16 * (r(10 + i) - 0.5) : 0.03;
    const len = h * (i ? (0.88 - 0.64 * t) * (0.75 + 0.45 * r(30 + i)) : 1);
    const wide = h * (0.07 + 0.045 * r(50 + i)) * (0.62 + 0.38 * (len / h));
    const snapped = i > 0 && i <= broken;
    prism(
      out,
      add(root, side, h * (i ? 0.05 + 0.13 * t : 0)),
      unit(add(up, side, spread)),
      len * (snapped ? 0.66 : 1),
      wide * (snapped ? 1.25 : 1),
      i % 4 === 3 ? mix : hue,
      k => r(100 + i * 211 + k),
      snapped,
    );
  }
};

/** A small cluster out of a niche or from a wall's foot, its tallest `h`, with points a hand high round it. */
export const burst = (s: Spot, h: number, hue: Vec3, mix: Vec3) => {
  group({ out: s.big, r: s.r, hue, mix, broken: 0 }, s.p, s.n, h, 6 + Math.floor(s.r(1) * 4));
  const [a, b] = across(s.n);
  for (let i = 0; i < 9; i++) {
    const side = add(times(a, Math.cos(i * 2.4)), b, Math.sin(i * 2.4));
    const len = h * (0.16 + 0.2 * s.r(300 + i));
    const at = add(add(s.p, side, h * (0.22 + 0.3 * s.r(320 + i))), s.n, -0.04);
    crystal(s.big, at, unit(add(s.n, side, 0.7)), len, len * 0.17, i % 3 ? hue : mix, s.r(340 + i));
  }
};

/** A cluster out of the rock at its lamp's foot, `s.n` the way it grows. */
export const cluster = (s: Spot, c: Cluster, { foot }: Lamp) => {
  const [a, b] = across(s.n);
  const [hue, mix] = [HUE[c.hue] as Vec3, HUE[c.mix] as Vec3];
  const g: Group = { out: s.big, r: s.r, hue, mix, broken: c.broken ?? 0 };
  group(g, foot, s.n, c.h, 10 + Math.floor(s.r(1) * 5));
  /** The rock beside its foot, `d` away the way `e`; no floor but a wall's foot, nobody walks through one. */
  const beside = (e: number, d: number) => {
    const at = add(add(foot, a, Math.cos(e) * d), b, Math.sin(e) * d);
    const hit = meet(add(at, s.n, 1.1), add(at, s.n, 0.1));
    return hit && (hit.n[1] < 0.5 || walled(hit.p, 0.7)) ? hit : undefined;
  };
  // The vein goes on along the rock: smaller groups, each side of it.
  const vein =
    c.on === 'foot'
      ? Math.atan2(s.n[2] * b[0] - s.n[0] * b[2], s.n[2] * a[0] - s.n[0] * a[2])
      : 6.28 * s.r(5);
  [0.42, -0.5, 0.78, -0.95].forEach((d, i) => {
    const hit = beside(vein + 0.5 * (s.r(6 + i) - 0.5) + (d < 0 ? Math.PI : 0), Math.abs(d) * c.h);
    if (hit) {
      const r = (k: number) => s.r(4000 + 900 * i + k);
      const up = unit(add(add(hit.n, s.n, 0.6), [r(7) - 0.5, r(8) - 0.5, r(9) - 0.5], 0.7));
      group({ ...g, r, hue: i % 2 ? mix : hue, broken: 0 }, hit.p, up, c.h * (0.46 - 0.09 * i), 5);
    }
  });
  // The stone it broke out of, and points a hand high between.
  for (let i = 0; i < 26; i++) {
    const hit = beside(i * 2.4, c.h * (0.08 + 0.26 * Math.sqrt(i / 26)));
    if (!hit) {
      continue;
    }
    if (i % 3 === 0) {
      const coat = rocky(s.slot('rock'), 1.1);
      lump(s.big, hit.p, hit.n, c.h * (0.05 + 0.05 * s.r(3300 + i)), coat, s.r(3320 + i));
      continue;
    }
    const len = 0.12 + 0.09 * c.h * (1.4 - i / 26) * (0.5 + s.r(3000 + i));
    const way = unit(
      add(hit.n, [s.r(3400 + i) - 0.5, s.r(3430 + i) - 0.5, s.r(3460 + i) - 0.5], 1),
    );
    crystal(s.big, hit.p, way, len, len * 0.17, i % 5 ? hue : mix, s.r(3100 + i));
  }
  // What fell of the snapped ones, by the wall's foot.
  if (c.on === 'foot') {
    for (let i = 0; i < 5 * (c.broken ?? 0); i++) {
      const at = add(foot, [s.r(3200 + i) - 0.5, 0.35, s.r(3220 + i) - 0.5], 1.6);
      const hit = meet(at, add(at, [0, -1, 0]));
      if (hit) {
        const coat = glowing(times(hue, 0.35), times(hue, 0.8));
        chip(s.out, hit.p, [0, 1, 0], 0.05 + 0.08 * s.r(3240 + i), coat, s.r(3260 + i));
      }
    }
  }
};
