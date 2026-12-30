// The chief's white hair (data/chief.ts HAIR), a shell of locks on the head: each runs from the hairline back over the
// skull to its end behind. It lies on his neck as its skin does, the two joints under each point carrying it: a rigid piece
// went through the scarf and the pauldrons as he turned or bowed his head.
import { clamp } from '../../../shared/maths/clamp';
import { REST_AT } from '../../dictator/wear';
import { HAIR_ROOT, HAIR_SPAN, STRIDE, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, turn } from '../../rig';
import type { Quat } from '../../rig';
import { skin } from '../../shape/sweep';
import { blend, lerp } from '../../shape/vec';
import { hairline, nape, section } from '../../skin/head';
import { CH } from '../../face/features';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { HAIR, HEAD, TRAIT } from '../data/chief';

interface Pose {
  pos: Vec3[];
  rot: Quat[];
}
/** A turn's matrix, by columns. */
const matrix = (q: Quat): number[] =>
  (
    [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ] as Vec3[]
  ).flatMap(a => turn(q, a));

/** Where the skull is seen from: every point of the hair is a way out from it. */
const HUB: Vec3 = [0, 1.695, 0.008];
const WIDE = 1 + 0.045 * TRAIT.find(([ch]) => ch === CH.WIDTH)![1];

/** How far the skull goes from HUB the way `d`, found by halving. */
const reach = (d: Vec3): number => {
  let [lo, hi] = [0, 0.2];
  for (let i = 0; i < 22; i++) {
    const r = (lo + hi) / 2;
    const [x, y, z] = HUB.map((c, k) => c + r * d[k]);
    const [rx, zf, zb, cz] = section(Math.min(y, 1.8029));
    const cs = -(z - cz) / Math.hypot(x, z - cz || 1e-9);
    const over =
      y > 1.8028 ||
      (Math.abs(x) / (rx * nape(y, cs))) ** 2.2 + (Math.abs(z - cz) / (cs > 0 ? zf : zb)) ** 2.2 >
        1;
    [lo, hi] = over ? [lo, r] : [r, hi];
  }
  return lo;
};
/** The way out from HUB to the skull `a` round from the front at height `y`. */
const toward = (a: number, y: number): Vec3 => {
  const [rx, zf, zb, cz] = section(y);
  const c = Math.cos(a);
  return unit([rx * Math.sin(a), y - HUB[1], cz - (c > 0 ? zf : zb) * c - HUB[2]]);
};

/** The hairline is no ruled line: a point ahead, the temples gone up a little, each lock from its own height. */
const ragged = (s: number) =>
  -0.005 * Math.exp(-((s / 0.12) ** 2)) +
  0.004 * Math.exp(-(((Math.abs(s) - 0.36) / 0.13) ** 2)) +
  0.0022 * Math.sin(s * 27 + 0.8);

/** A lock's line at `s` (-1 to 1, the ears): the ways out at its root, over the crown and at its end. */
const lineAt = (s: number): Vec3[] => {
  const { hem, ear } = HAIR;
  const [k, sd] = [Math.min(Math.abs(s), 1), s < 0 ? -1 : 1];
  const a = 1.4 * k ** 0.9;
  const root = toward(sd * a, Math.max(hairline(a), 1.7) - 0.002 + ragged(s));
  const t = 1.5 * k;
  const over = unit([sd * Math.sin(t), Math.cos(t) + ear * k, lerp(0.1, 0.25, k)]);
  const end = toward(sd * (Math.PI - hem.round * k), lerp(hem.mid, hem.side, k ** 1.5));
  return [root, over, end];
};
/** The way out from HUB `v` along the line at `s`, by the turn made: its rows are as far apart all the way. */
const wayAt = (s: number, v: number): Vec3 => {
  const [a, b, c] = lineAt(s);
  const at = (t: number) => {
    // Through the crown's way half along.
    const w = [(1 - t) * (1 - 2 * t), 4 * t * (1 - t), t * (2 * t - 1)];
    return unit([0, 1, 2].map(k => a[k] * w[0] + b[k] * w[1] + c[k] * w[2]) as Vec3);
  };
  const n = 32;
  const ways = Array.from({ length: n + 1 }, (_, i) => at(i / n));
  const run = [0];
  for (let i = 1; i <= n; i++) {
    run.push(run[i - 1] + Math.hypot(...sub(ways[i], ways[i - 1])));
  }
  const to = v * run[n];
  const i = Math.max(
    1,
    run.findIndex(r => r >= to - 1e-9),
  );
  return at((i - 1 + (to - run[i - 1]) / (run[i] - run[i - 1])) / n);
};
/** How far off the skull it stands `v` along the lock, `k` of the way to the ear. */
const offAt = (k: number, v: number): number => {
  const { off } = HAIR;
  const u = clamp(v) * (off.length - 1);
  const i = Math.min(Math.floor(u), off.length - 2);
  const at = (j: number) => lerp(off[j][0], off[j][1], k ** 1.6);
  const e = u - i;
  return lerp(at(i), at(i + 1), e * e * (3 - 2 * e));
};

/** The columns across the head at `lod`, ear to ear, the locks' ridges and gaps on them, no lock as wide or as deep as the next: `s`, how full, how much shorter. */
const columns = (lod: number): [s: number, full: number, cut: number][] => {
  const wide = Array.from({ length: HAIR.locks }, (_, l) => 1 + 0.32 * Math.sin(l * 2.6 + 1));
  const all = wide.reduce((a, b) => a + b, 0);
  const cols: [number, number, number][] = [[-1, 0.6, 0]];
  let from = 0;
  wide.forEach((w, l) => {
    const deep = 0.42 + 0.3 * Math.sin(l * 4.1 + 0.6);
    const short = HAIR.ends * (0.5 + 0.5 * Math.sin(l * 4.7 + 1.3));
    for (const [at, full] of HAIR.across[lod]) {
      if (l || at) {
        const s = (2 * (from + at * w)) / all - 1;
        cols.push([s, 1 - deep * (1 - full), short + (lod ? HAIR.notch * (1 - full) : 0)]);
      }
    }
    from += w;
  });
  return [...cols, [1, 0.6, 0]];
};

/** His hair at level `lod`, in the rest pose. */
const make = (lod: number): number[] => {
  const o: number[] = [];
  const tone = new Map<string, number[]>();
  const cols = columns(lod);
  const m = HAIR.rows[lod];
  const rings = Array.from({ length: m + 2 }, (_, j) => {
    // The last row tucks its end in: it has a thickness.
    const tuck = j > m;
    // Closer together at the root, where it rises off the brow.
    const v = Math.min(j / m, 1) ** 1.12;
    return cols.map(([s0, full, cut]): Vec3 => {
      // The locks wander as they go back, together.
      const s = s0 + 0.05 * (1 - s0 * s0) * (Math.sin(v * 3 + s0 * 5) - Math.sin(s0 * 5));
      const d = wayAt(s, v * (1 - cut));
      const k = Math.abs(s);
      const rise = clamp(v / 0.07) ** 0.6 * clamp((1 - k) / 0.05 + 0.25);
      // The deepest gap still clears the scalp, which is bare skin under it.
      const high = Math.max(offAt(k, v) + HAIR.deep * (full - 0.62), HAIR.least);
      const off = tuck ? -0.001 : 0.0012 + high * rise;
      const l = reach(d) + off;
      const p = HUB.map((h, q) => (h + l * d[q]) * (q ? 1 : WIDE)) as Vec3;
      const lit = tuck ? 0 : clamp(1.6 * full - 0.5 - (v > 0.9 ? 0.2 : 0));
      const rgb = blend(HEAD.groove, HEAD.hair, lit);
      tone.set(p.join(), [rgb[0], rgb[1], HAIR_ROOT - HAIR_SPAN * (0.12 + 0.8 * v), rgb[2]]);
      return p;
    });
  });
  skin(o, rings, p => tone.get(p.join())!, false);
  return o;
};

const made = new Map<number, number[]>();
/** His hair at level `lod` in the rest pose, made the first time. */
export const hairOf = (lod: number): number[] => {
  let v = made.get(lod);
  if (!v) {
    made.set(lod, (v = make(lod)));
  }
  return v;
};

/** How far down the neck a point at the height `y` hangs from its skin's joints: 0 the head's alone, 1 the neck's (skin/shape/head.ts). */
const lowAt = (y: number): number =>
  1 - clamp(y < 1.6 ? (y - 1.575) / 0.05 : 0.5 + (y - 1.6) / 0.14);

/** His hair into `out` at level `lod` on the pose `pos` and `rot`; on the head alone, `off`, once a cut took it. */
export const hair = (out: Out, lod: number, { pos, rot }: Pose, off = false): void => {
  const v = hairOf(lod);
  const dst = room(out, v.length);
  const [H, N] = [J.HEAD, J.NECK].map(j => ({ o: REST_AT[j], m: matrix(rot[j]), at: pos[j] }));
  let w = out.length;
  for (let i = 0; i < v.length; i += STRIDE, w += STRIDE) {
    const k = off ? 0 : lowAt(v[i + 1]);
    for (let r = 0; r < 3; r++) {
      let [p, n] = [0, 0];
      for (const [f, B] of [
        [1 - k, H],
        [k, N],
      ] as const) {
        const { o, m, at } = B;
        p +=
          f *
          (at[r] +
            m[r] * (v[i] - o[0]) +
            m[r + 3] * (v[i + 1] - o[1]) +
            m[r + 6] * (v[i + 2] - o[2]));
        n += f * (m[r] * v[i + 3] + m[r + 3] * v[i + 4] + m[r + 6] * v[i + 5]);
      }
      dst[w + r] = p;
      dst[w + 3 + r] = n;
    }
    for (let r = 6; r < STRIDE; r++) {
      dst[w + r] = v[i + r];
    }
  }
  out.length = w;
};
