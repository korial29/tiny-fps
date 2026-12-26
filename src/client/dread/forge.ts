// The forge of the Dreadnought's parts: lofts with hard edges kept hard, bevelled plates that follow a
// curved body, decals laid on them. Every solid here is a loft, wound outward by its own volume.
import { STRIDE, add, cross, dot, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { TAU } from '../../shared/physics';
import { clamp } from '../../shared/maths/clamp';
import { offset } from '../emblem/outline';
import { vertex } from '../shape/emit';
import { along } from '../shape/vec';

/** A corner's colour from its place and its band of the loft (between the rings `band` and `band` + 1). */
export type Tint = (p: Vec3, band: number) => number[];
/** What a surface is made of: its colour and its layer (mesh.ts). */
export interface Ink {
  tint: Tint;
  layer: number;
  /** How fine what is made of it is built: 0 far, 1 near, 2 close. */
  q: number;
}
/** A place from two metres across a surface and one off it. */
export type Lay = (u: number, v: number, h: number) => Vec3;

/** Edges sharper than this (its cosine) stay hard. */
const CREASE = 0.82;

/**
 * The solid through `rings` (as many points each), closed at its ends by a fan when `caps` has a 1.
 * Its faces look away from its middle; its normals are shared but across a hard edge.
 */
export const loft = (
  out: number[],
  rings: Vec3[][],
  ink: Ink,
  caps: readonly number[] = [1, 1],
) => {
  const n = rings[0].length;
  const at: Vec3[] = rings.flat();
  // Points of a ring closed on itself (a plate's middle line) are one, so that its light runs across.
  const last = (rings.length - 1) * n;
  const own = at.map((p, i) => {
    if (i >= last) {
      for (let j = last; j < i; j++) {
        if (
          Math.abs(at[j][0] - p[0]) + Math.abs(at[j][1] - p[1]) + Math.abs(at[j][2] - p[2]) <
          1e-6
        ) {
          return j;
        }
      }
    }
    return i;
  });
  const mid = (r: Vec3[]): Vec3 => [0, 1, 2].map(c => r.reduce((s, p) => s + p[c], 0) / n) as Vec3;
  const tris: number[] = [];
  const bands: number[] = [];
  const face = (a: number, b: number, c: number, band: number) => {
    tris.push(own[a] ?? a, own[b] ?? b, own[c] ?? c);
    bands.push(band);
  };
  for (let i = 1; i < rings.length; i++) {
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n;
      const [a, b, c, d] = [(i - 1) * n + k, (i - 1) * n + m, i * n + m, i * n + k];
      face(a, b, c, i - 1);
      face(a, c, d, i - 1);
    }
  }
  caps.forEach((on, end) => {
    if (on) {
      const r = end ? rings.length - 1 : 0;
      at.push(mid(rings[r]));
      for (let k = 0; k < n; k++) {
        const [a, b] = [r * n + k, r * n + ((k + 1) % n)];
        face(end ? a : b, end ? b : a, at.length - 1, end ? r : 0);
      }
    }
  });
  const c = [0, 1, 2].map(k => at.reduce((s, p) => s + p[k], 0) / at.length) as Vec3;
  let volume = 0;
  const N: Vec3[] = [];
  for (let t = 0; t < tris.length; t += 3) {
    const [p, q, r] = [at[tris[t]], at[tris[t + 1]], at[tris[t + 2]]];
    const f = cross(sub(q, p), sub(r, p));
    volume += dot(f, sub(p, c));
    N.push(f);
  }
  const way = volume < 0 ? -1 : 1;
  const U = N.map(unit);
  const by: number[][] = at.map(() => []);
  tris.forEach((v, i) => by[v].push(Math.floor(i / 3)));
  for (let t = 0; t < N.length; t++) {
    if (dot(N[t], N[t]) < 1e-16) {
      continue;
    }
    for (const k of way < 0 ? [0, 2, 1] : [0, 1, 2]) {
      const v = tris[t * 3 + k];
      const s: Vec3 = [0, 0, 0];
      for (const f of by[v]) {
        if (dot(U[f], U[t]) > CREASE) {
          s[0] += N[f][0];
          s[1] += N[f][1];
          s[2] += N[f][2];
        }
      }
      const u = unit(s);
      vertex(
        out,
        at[v],
        [u[0] * way, u[1] * way, u[2] * way],
        ink.tint(at[v], bands[t]),
        ink.layer,
      );
    }
  }
};

/** A flat frame at `p` whose surface looks along `n`, `up` up it: u goes to the right of who faces it. */
export const flat = (p: Vec3, n: Vec3, up: Vec3): Lay => {
  const h = unit(n);
  const r = unit(cross(up, h));
  const v = cross(h, r);
  return (a, b, c) => along(along(along(p, r, a), v, b), h, c);
};

/** `lay` bent round an axis along its v, `R` metres under it: its sides fall back. */
export const bowed =
  (lay: Lay, R: number, S = Infinity): Lay =>
  (u, v, h) => {
    const a = u / R;
    const drop = S === Infinity ? 0 : v * v * (0.5 / S);
    return lay((R + h) * Math.sin(a), v, (R + h) * Math.cos(a) - R - drop);
  };

export type Outline = readonly (readonly [number, number])[];
/** A rectangle `w` by `h` round the middle, its corners cut by `c`. */
export const oblong = (w: number, h: number, c: number): Outline => {
  const [x, y] = [w / 2, h / 2];
  return [
    ...([
      [x - c, -y],
      [x, c - y],
      [x, y - c],
      [x - c, y],
    ] as const),
    ...([
      [c - x, y],
      [-x, y - c],
      [-x, c - y],
      [c - x, -y],
    ] as const),
  ];
};

/** The section of a bar, half `w` by half `h`: its corners cut by `c`, but far off. */
export const block = (w: number, h: number, c: number, q: number): Outline =>
  q
    ? oblong(w * 2, h * 2, c)
    : [
        [w, -h],
        [w, h],
        [-w, h],
        [-w, -h],
      ];

export interface PlateSize {
  thick: number;
  bevel: number;
  /** Longest step along an edge, for a surface that bends. */
  step: number;
  /** Rings from the edge to the middle of the face. */
  rings?: number;
  /** Closed behind too: a plate that comes off. */
  back?: boolean;
  /** Metres off the surface its underside is. */
  lift?: number;
}
/** The band of a plate's bevel, which wears first. */
export const BEVEL = 1;

/** A bevelled plate of the outline `q` (counterclockwise, its middle in sight of every edge) on `lay`. */
export const plate = (out: number[], lay: Lay, q: Outline, s: PlateSize, ink: Ink) => {
  const { thick, bevel, step, rings = 2, back, lift = 0 } = s;
  const inner = offset(q, -bevel);
  const cuts = q.map((a, i) => {
    const b = q[(i + 1) % q.length];
    return Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
  });
  const fine = (o: Outline) =>
    o.flatMap((a, i) => {
      const b = o[(i + 1) % o.length];
      return Array.from({ length: cuts[i] }, (_, k) => {
        const t = k / cuts[i];
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as const;
      });
    });
  const [rim, face] = [fine(q), fine(inner)];
  // The face closes on its middle line, not on a point: a long plate keeps the curve it follows.
  const [lo, hi] = [Math.min, Math.max].map(f => [0, 1].map(k => f(...face.map(p => p[k]))));
  const c = [0, 1].map(k => face.reduce((x, p) => x + p[k], 0) / face.length);
  const [w, t] = [hi[0] - lo[0], hi[1] - lo[1]];
  const run = [Math.max(0, w - t) * 0.42, Math.max(0, t - w) * 0.42];
  const ringAt = (o: Outline, h: number, k = 1) =>
    o.map(([x, y]) => {
      const [mx, my] = [x, y].map((v, i) => clamp(v, c[i] - run[i], c[i] + run[i]));
      return lay(mx + (x - mx) * k, my + (y - my) * k, lift + h);
    });
  loft(
    out,
    [
      ringAt(rim, 0),
      ...(ink.q ? [ringAt(rim, thick - bevel)] : []),
      ringAt(face, thick),
      ...Array.from({ length: rings }, (_, i) => ringAt(face, thick, 1 - (i + 1) / rings)),
    ],
    ink,
    [back ? 1 : 0, 0],
  );
};

/** `rows` less those that hardly change the shape, the fewer the coarser. */
const thinned = <T extends readonly number[]>(rows: readonly T[], q: number): readonly T[] => {
  const size = Math.max(...rows.map(r => Math.abs(r[0])));
  const kept = [rows[0]];
  for (let i = 1; i < rows.length - 1; i++) {
    const far = Math.hypot(...rows[i].map((v, k) => v - kept[kept.length - 1][k]));
    if (far > size * [0.7, 0.36, 0.14][q]) {
      kept.push(rows[i]);
    }
  }
  return [...kept, rows[rows.length - 1]];
};

/** Turned about the axis `d` from `at`: `profile` of [radius, length], `sides` round. */
export const drum = (
  out: number[],
  at: Vec3,
  d: Vec3,
  profile: readonly (readonly [number, number])[],
  sides: number,
  ink: Ink,
  caps: readonly number[] = [1, 1],
) => {
  const w = unit(d);
  const u = unit(cross(Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], w));
  const v = cross(w, u);
  loft(
    out,
    thinned(profile, ink.q).map(([r, l]) =>
      Array.from({ length: sides }, (_, k) => {
        const a = ((k + 0.5) * TAU) / sides;
        return along(along(along(at, w, l), u, r * Math.cos(a)), v, r * Math.sin(a));
      }),
    ),
    ink,
    caps,
  );
};

/** A box with cut corners and bevelled ends along the way `d` from `at`: `profile` of [half width, half height, length], `up` its height's way. */
export const bar = (
  out: number[],
  at: Vec3,
  d: Vec3,
  up: Vec3,
  profile: readonly (readonly [number, number, number])[],
  cut: number,
  ink: Ink,
  caps: readonly number[] = [1, 1],
) => {
  const lay = flat(at, d, up);
  loft(
    out,
    thinned(profile, ink.q).map(([w, h, l]) =>
      block(w, h, Math.min(cut, w * 0.6, h * 0.6), ink.q).map(([x, y]) => lay(x, y, l)),
    ),
    ink,
    caps,
  );
};

/** A hose through `pts`, `r` thick, its bends rounded; ribbed when `ribs` counts them. */
export const hose = (
  out: number[],
  pts: readonly Vec3[],
  r: number,
  sides: number,
  steps: number,
  ink: Ink,
  ribs = 0,
) => {
  const path = Array.from({ length: steps + 1 }, (_, i) =>
    curve(pts, (i / steps) * (pts.length - 1)),
  );
  let side: Vec3 = [0.31, 0.17, 0.93];
  loft(
    out,
    path.map((p, i) => {
      const t = unit(sub(path[Math.min(i + 1, steps)], path[Math.max(i - 1, 0)]));
      side = unit(sub(side, along([0, 0, 0], t, dot(side, t))));
      const up = cross(t, side);
      const k = ribs && i % 2 ? r * 0.8 : r;
      return Array.from({ length: sides }, (_, j) => {
        const a = (j * TAU) / sides;
        return along(along(p, side, k * Math.cos(a)), up, k * Math.sin(a));
      });
    }),
    ink,
    [0, 0],
  );
};

/** The numbers of the rows `k` at `x` (a place between them), on a smooth curve through each. */
export const curve = <T extends readonly number[]>(k: readonly T[], x: number): T => {
  const i = clamp(Math.floor(x), 0, k.length - 2);
  const t = x - i;
  const [a, b, c, d] = [k[Math.max(i - 1, 0)], k[i], k[i + 1], k[Math.min(i + 2, k.length - 1)]];
  return b.map(
    (v, j) =>
      v +
      0.5 *
        t *
        (c[j] -
          a[j] +
          t * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + t * (3 * (v - c[j]) + d[j] - a[j]))),
  ) as unknown as T;
};

/** A flat piece laid on a surface, seen from outside alone: each of `polys` convex, `h` off it. */
export const decal = (out: number[], lay: Lay, polys: readonly Outline[], h: number, ink: Ink) => {
  for (const q of polys) {
    const at = q.map(([u, v]) => lay(u, v, h));
    const c = q.reduce(([a, b], [x, y]) => [a + x / q.length, b + y / q.length], [0, 0]);
    const n = unit(sub(lay(c[0], c[1], h + 0.05), lay(c[0], c[1], h)));
    const turned = dot(cross(sub(at[1], at[0]), sub(at[2], at[0])), n) < 0;
    for (let k = 1; k < q.length - 1; k++) {
      for (const p of turned ? [at[0], at[k + 1], at[k]] : [at[0], at[k], at[k + 1]]) {
        vertex(out, p, n, ink.tint(p, 0), ink.layer);
      }
    }
  }
};

/** Bolts: hexagons `r` wide standing `r` / 2 off the surface at each [u, v]. */
export const bolts = (out: number[], lay: Lay, at: Outline, r: number, h: number, ink: Ink) => {
  for (const [u, v] of at) {
    const hex = (k: number, up: number) =>
      Array.from({ length: 6 }, (_, i) =>
        lay(u + r * k * Math.cos((i * TAU) / 6), v + r * k * Math.sin((i * TAU) / 6), h + up),
      );
    loft(out, [hex(1, 0), hex(0.85, r * 0.55)], ink, [0, 1]);
  }
};

/** `v` seen in a mirror across x = 0. */
export const mirrored = (v: readonly number[]): number[] => {
  const o: number[] = [];
  for (let t = 0; t < v.length; t += 3 * STRIDE) {
    for (const k of [0, 2, 1]) {
      const i = t + k * STRIDE;
      o.push(-v[i], v[i + 1], v[i + 2], -v[i + 3]);
      for (let c = 4; c < STRIDE; c++) {
        o.push(v[i + c]);
      }
    }
  }
  return o;
};

/** `v` moved by `d`. */
export const shifted = (v: number[], d: Vec3): number[] => {
  for (let i = 0; i < v.length; i += STRIDE) {
    [v[i], v[i + 1], v[i + 2]] = add([v[i], v[i + 1], v[i + 2]], d);
  }
  return v;
};
