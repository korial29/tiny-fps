// The animals' meshes: tubes of rings given in two poses at once (a gull in flight and standing), which the
// vertex shader (glsl.ts) goes between; every other move is a joint's, told by the vertex's part and share.
import type { Vec3 } from '../../mesh';

/** Floats a vertex: place and part, normal and share, the second pose's place and normal, colour. */
export const FLOATS = 17;

/** What moves a vertex (glsl.ts). */
export const PART = {
  /** The gull's trunk; its share turns with the head. */
  TRUNK: 0,
  /** Its wing: the share is how far from the shoulder, metres. */
  WING: 1,
  /** Its leg, in the second pose as the legs are down. */
  LEG: 2,
  /** The crab's shell, still. */
  SHELL: 3,
  /** Its claws: the share goes up with the claw. */
  CLAW: 4,
  /** Its legs, one part each from here, eight: the share is 0 at the hip, 1 at the foot. */
  STEP: 5,
  /** The butterfly's body, and its wings: the share is 1 on a fore wing, and its colour the copy's unless black. */
  BUG: 13,
  SAIL: 14,
} as const;

/** A point of a ring: its place in the first pose, in the second (the same when absent), its share and its colour. */
export interface Pt {
  a: Vec3;
  b?: Vec3;
  u?: number;
  c: Vec3;
}

const off = (p: Vec3, q: Vec3): Vec3 => [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
const crossed = (p: Vec3, q: Vec3): Vec3 => [
  p[1] * q[2] - p[2] * q[1],
  p[2] * q[0] - p[0] * q[2],
  p[0] * q[1] - p[1] * q[0],
];

/** Each point's normal: across its neighbours along and round, turned out of its ring. */
const normals = (rings: Vec3[][]): Vec3[][] =>
  rings.map((ring, i) => {
    const mid = ring.reduce<Vec3>(
      (m, p) => [m[0] + p[0] / ring.length, m[1] + p[1] / ring.length, m[2] + p[2] / ring.length],
      [0, 0, 0],
    );
    const [before, after] = [rings[Math.max(i - 1, 0)], rings[Math.min(i + 1, rings.length - 1)]];
    return ring.map((p, j) => {
      const n = crossed(
        off(before[j], after[j]),
        off(ring[(j + ring.length - 1) % ring.length], ring[(j + 1) % ring.length]),
      );
      const l = Math.hypot(...n);
      const out = off(mid, p);
      // Where the tube folds flat on itself: straight out of its ring, or up from its very middle.
      if (l < 1e-9) {
        const r = Math.hypot(...out);
        return r ? [out[0] / r, out[1] / r, out[2] / r] : [0, 1, 0];
      }
      const s = (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 : 1) / l;
      return [n[0] * s, n[1] * s, n[2] * s];
    });
  });

export const put = (o: number[], p: Pt, part: number, n: Vec3, m: Vec3) =>
  o.push(...p.a, part, ...n, p.u ?? 0, ...(p.b ?? p.a), ...m, ...p.c);

/** The tube through `rings`, each of as many points; its ends are left open: draw them in to a point. */
export const tube = (o: number[], part: number, rings: Pt[][]) => {
  const n = normals(rings.map(r => r.map(p => p.a)));
  const m = normals(rings.map(r => r.map(p => p.b ?? p.a)));
  for (let i = 0; i + 1 < rings.length; i++) {
    const k = rings[i].length;
    for (let j = 0; j < k; j++) {
      const h = (j + 1) % k;
      for (const [r, c] of [
        [i, j],
        [i + 1, j],
        [i + 1, h],
        [i, j],
        [i + 1, h],
        [i, h],
      ]) {
        put(o, rings[r][c], part, n[r][c], m[r][c]);
      }
    }
  }
};

/** A flat face through `ps` round its first point, lit on the side it is seen from. */
export const fan = (o: number[], part: number, ps: Pt[]) => {
  const flat = (f: (p: Pt) => Vec3): Vec3 => {
    // Of its first real triangle: two of its points may be one, where an edge starts from nothing.
    for (let i = 1; i + 1 < ps.length; i++) {
      const n = crossed(off(f(ps[0]), f(ps[i])), off(f(ps[0]), f(ps[i + 1])));
      const l = Math.hypot(...n);
      if (l > 1e-9) {
        return [n[0] / l, n[1] / l, n[2] / l];
      }
    }
    return [0, 1, 0];
  };
  const [n, m] = [flat(p => p.a), flat(p => p.b ?? p.a)];
  for (let i = 1; i + 1 < ps.length; i++) {
    // No area, where an edge starts from nothing: not drawn.
    if (Math.hypot(...crossed(off(ps[0].a, ps[i].a), off(ps[0].a, ps[i + 1].a))) < 1e-9) {
      continue;
    }
    for (const p of [ps[0], ps[i], ps[i + 1]]) {
      put(o, p, part, n, m);
    }
  }
};

/** A limb from one point to the next, each with its half thickness, a share and a colour: `k` sides, its last end drawn to a point. */
export const limb = (
  o: number[],
  part: number,
  pts: { a: Vec3; b?: Vec3; r: number; u?: number; c: Vec3 }[],
  k = 3,
) => {
  const ring = (f: (p: (typeof pts)[number]) => Vec3, i: number, j: number): Vec3 => {
    const d = off(f(pts[Math.max(i - 1, 0)]), f(pts[Math.min(i + 1, pts.length - 1)]));
    // Two ways across it: one level, one over it.
    const side =
      Math.abs(d[1]) > 0.95 * Math.hypot(...d) ? ([1, 0, 0] as Vec3) : crossed(d, [0, 1, 0]);
    const over = crossed(side, d);
    const [ls, lo] = [Math.hypot(...side) || 1, Math.hypot(...over) || 1];
    const t = (2 * Math.PI * (j + 0.25)) / k;
    const [x, y] = [(Math.cos(t) * pts[i].r) / ls, (Math.sin(t) * pts[i].r) / lo];
    const p = f(pts[i]);
    return [
      p[0] + side[0] * x + over[0] * y,
      p[1] + side[1] * x + over[1] * y,
      p[2] + side[2] * x + over[2] * y,
    ];
  };
  tube(
    o,
    part,
    pts.map((p, i) =>
      Array.from({ length: k }, (_, j) => ({
        a: ring(q => q.a, i, j),
        ...(p.b && { b: ring(q => q.b ?? q.a, i, j) }),
        u: p.u,
        c: p.c,
      })),
    ),
  );
};
