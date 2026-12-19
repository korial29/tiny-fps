// The combat helmet's lower pieces (the user's redesign, 2026-12-19, and his second look the same
// day): one rounded ear guard from the nape round to just in front of each ear, its top a step
// proud of the band's foot, curling in toward the jaw and up toward the nape; a raised ear cup
// with a dark grille on each side; and the cheek frame, a flat strap from under each guard's front
// edge down beside the jaw onto the chin, cupped under it. The face stays open between them.
import { aim, cross, dot, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { loft, sheet } from '../../helmet/maths';
import type { Spot } from '../../helmet/maths';
import { lathe } from '../../shape/lathe';
import type { Lod } from '../../shape/cache';
import { ease, span } from '../../shape/ease';
import { CHEEK, CUP, GRILLE, GUARD, GUARD_COLOR, HELMET_DETAIL } from './data';
import { along, fold, frame, off, shellAt } from './shell';

type Detail = (typeof HELMET_DETAIL)[number];

const steps = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);

/** The guard's turn at s (0 to 1): from the right front edge round the back to the left one. */
const guardTurn = (s: number) => GUARD.front + s * (2 * Math.PI - 2 * GUARD.front);

/** How far behind the ears the turn `a` is: 0 round them, 1 at the nape. */
const behind = (a: number) => ease(span(fold(a), GUARD.rise, Math.PI));

/** The guard's foot at the turn `a`: on the jaw's line round the ears, curving up to the nape. */
export const footAt = (a: number) => GUARD.foot + (GUARD.nape - GUARD.foot) * behind(a);

/** How far out of the dome's surface the guard's outer face is at the turn `a` and height y. */
const outAt = (a: number, y: number) => {
  const foot = footAt(a);
  const h = span(GUARD.top - y, 0, GUARD.top - foot);
  const [x, , z] = shellAt(a, foot);
  const hug = GUARD.hug[0] + (GUARD.hug[1] - GUARD.hug[0]) * behind(a);
  const down = hug + GUARD.gap + GUARD.thick - Math.hypot(x, z);
  return GUARD.out + (down - GUARD.out) * h ** GUARD.curl + GUARD.bulge * Math.sin(Math.PI * h);
};

/**
 * The guard's section at the turn `a`, a closed loop of [out of the dome, height]: down its outer
 * face, round its foot, up its inner face (the thickness taken square to the face) and over its
 * rounded top.
 */
const section = (a: number, rows: number): [number, number][] => {
  const foot = footAt(a);
  const face = Array.from({ length: rows + 1 }, (_, k) => {
    // Rows closer toward the foot, where the face curls.
    const y = GUARD.top + (foot - GUARD.top) * Math.sin(((k / rows) * Math.PI) / 2);
    const h = 1e-4;
    const slope = (outAt(a, y + h) - outAt(a, y - h)) / (2 * h);
    const l = Math.hypot(1, slope);
    return { d: outAt(a, y), y, n: [1 / l, -slope / l] };
  });
  const t = GUARD.thick;
  const last = face[rows];
  // The tangent down the face at the foot: on round it, half the thickness past the last row.
  const down = [-last.n[1], last.n[0]].map(v => -v);
  return [
    ...face.map(({ d, y }): [number, number] => [d, y]),
    [
      last.d - (t / 2) * last.n[0] + (t / 2) * down[0],
      last.y - (t / 2) * last.n[1] + (t / 2) * down[1],
    ],
    ...face
      .slice()
      .reverse()
      .map(({ d, y, n }): [number, number] => [d - t * n[0], y - t * n[1]]),
    [face[0].d - t / 2, face[0].y + t / 2],
  ];
};

/** The guard as rings along it from the right front edge, closed at both ends, normals out. */
const guardRings = (rows: number, n: number): Spot[][] => {
  const at = (s: number) => {
    const a = guardTurn(s);
    return section(a, rows).map(([d, y]) => off(a, y, d));
  };
  const h = 1e-4;
  const rings = steps(n).map(s => {
    const [p, ahead, back] = [at(s), at(Math.min(s + h, 1)), at(Math.max(s - h, 0))];
    // The outer face's first point faces out of the dome: that fixes the turn of every normal.
    const ns = p.map((_, i) => {
      const dt = sub(p[(i + 1) % p.length], p[(i + p.length - 1) % p.length]);
      return unit(cross(dt, sub(ahead[i], back[i])));
    });
    const out = dot(ns[1], frame(guardTurn(s), GUARD.top)[0]) > 0 ? 1 : -1;
    return p.map((q, i): Spot => [q, ns[i].map(v => v * out) as Vec3]);
  });
  const cap = (k: number, s: number): Spot => {
    const ps = rings[k].map(([q]) => q);
    const c = ps.reduce((m, q) => along(m, q, 1 / ps.length), [0, 0, 0] as Vec3);
    const a = guardTurn(s);
    return [
      c,
      unit(sub(off(a, c[1], 0), off(a + (s ? 1 : -1) * 0.01, c[1], 0))).map(v => -v) as Vec3,
    ];
  };
  return [[cap(0, 0)], ...rings, [cap(n, 1)]];
};

/** The ear cup on the guard's side `side` (1 right, -1 left): a raised ring round a dark grille. */
const cup = (out: number[], side: number, lod: Lod) => {
  const a = side * CUP.turn;
  const h = 1e-4;
  const p = (aa: number, y: number) => off(aa, y, outAt(aa, y));
  const at = p(a, CUP.y);
  const n = unit(
    cross(sub(p(a, CUP.y + h), p(a, CUP.y - h)), sub(p(a + h, CUP.y), p(a - h, CUP.y))),
  );
  const axes = aim(side * n[0] > 0 ? n : [-n[0], -n[1], -n[2]], [0, 1, 0]);
  const { r, out: o, grille } = CUP;
  const body: [number, number][] = [
    [r, -0.003],
    [r, o * 0.6],
    [r - 0.003, o],
    [grille + 0.003, o],
    [grille, o - 0.0015],
  ];
  lathe(out, body, lod, at, GUARD_COLOR, -1, axes, 1, 2 * lod);
  lathe(
    out,
    [
      [grille, o - 0.0015],
      [0, o - 0.0015],
    ],
    lod,
    at,
    GRILLE,
    -1,
    axes,
    1,
    2 * lod,
  );
};

/** A Catmull-Rom point through `p` at u (0 to the number of points less one). */
const spline = (p: Vec3[], u: number): Vec3 => {
  const i = Math.min(Math.floor(u), p.length - 2);
  const t = u - i;
  const [a, b, c, d] = [p[Math.max(i - 1, 0)], p[i], p[i + 1], p[Math.min(i + 2, p.length - 1)]];
  return [0, 1, 2].map(
    k =>
      0.5 *
      (2 * b[k] +
        (c[k] - a[k]) * t +
        (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
        (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t),
  ) as Vec3;
};

/** The cheek frame's middle line for the build `build`: right upright, chin, left upright. */
const strapLine = (build: number): Vec3[] => {
  const right = CHEEK.path[build ? 1 : 0].map(([deg, y, r]): Vec3 => {
    const a = (deg * Math.PI) / 180;
    return [r * Math.sin(a), y, -r * Math.cos(a)];
  });
  const left = right
    .slice(0, -1)
    .reverse()
    .map(([x, y, z]): Vec3 => [-x, y, z]);
  return [...right, ...left];
};

/** The cheek frame's middle line for `build` at s, 0 under the right guard, 1/2 the chin, 1 under the left. */
export const strapPath = (build: number) => {
  const line = strapLine(build);
  return (s: number) => spline(line, s * (line.length - 1));
};

/** The cheek frame for the build `build`: a flat strap, cupped under the chin. */
export const strap = (out: number[], D: Detail, build: number) => {
  const path = strapPath(build);
  const at = (t: number, s: number): Vec3 => {
    const h = 1e-3;
    const p = path(s);
    const T = unit(sub(path(Math.min(s + h, 1)), path(Math.max(s - h, 0))));
    const R = unit([p[0], 0, p[2]]);
    const B = unit(cross(T, R));
    // At the chin the strap's lower edge tilts in under it; up the uprights it stands flat.
    const cupped = 1 - ease(span(Math.abs(2 * s - 1), 0.25, 0.6));
    const tilt = CHEEK.tilt * cupped;
    const down: Vec3 = B[1] < 0 ? B : [-B[0], -B[1], -B[2]];
    const W = unit(along(down, R, -Math.tan(tilt)));
    const th = 2 * Math.PI * t;
    const [c, v] = [Math.cos(th), Math.sin(th)];
    const across = Math.sign(v) * Math.abs(v) ** 0.4;
    const thick = CHEEK.thick * Math.sign(c) * Math.abs(c) ** 0.4;
    return along(
      along(p, R, thick - CHEEK.bend * cupped * across * across),
      W,
      CHEEK.half * across,
    );
  };
  return loft(at, path, D.strapSection, steps(2 * D.strap), [path(0), path(1)], GUARD_COLOR, out);
};

/** The ear guards alone at the detail `D`. */
export const earGuards = (out: number[], D: Detail) =>
  sheet(guardRings(Math.max(2, D.section >> 1), D.along), GUARD_COLOR, -1, out);

/** Appends the ear guards, their cups (not far off) and the cheek frame for `build` at the detail `D`. */
export const guards = (out: number[], D: Detail, build: number) => {
  earGuards(out, D);
  if (D.fine) {
    const lod = HELMET_DETAIL.indexOf(D) as Lod;
    cup(out, 1, lod);
    cup(out, -1, lod);
  }
  strap(out, D, build);
};
