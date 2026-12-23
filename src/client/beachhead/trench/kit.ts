// What the trenches' pieces are made of: a bevelled bar between two points and the paints of timber.
import { hash } from '../../../shared/maths/hash';
import { TEX } from '../../../shared/types';
import { cross, dot, sub, unit, type Vec3 } from '../../mesh';
import { quad } from '../../shape/emit';
import type { Paint } from '../../shape/sweep';
import { along } from '../../shape/vec';
import { LEVEL } from './data';
import type { Step, Steps } from '../../render/detail/steps';

/** The quad of corners `p` in order round it, facing `n`, painted. */
export const face = (o: number[], p: Vec3[], n: Vec3, paint: Paint) =>
  quad(
    p,
    () => n,
    i => o.push(...p[i], ...n, ...paint(p[i], n)),
  );

/**
 * A straight bar from `a` to `b`, its section `w` m either side along the axis nearest `side` and `h` m the
 * other way, its long edges cut `cut` m (0: a plain box, for what is small or underfoot), each face flat.
 */
const prism = (
  o: number[],
  a: Vec3,
  b: Vec3,
  side: Vec3,
  w: number,
  h: number,
  paint: Paint,
  cut: number,
  seen: Vec3 | undefined,
  capped: boolean,
  /** The faces narrower than this are left out. */
  least = 0,
) => {
  const t = unit(sub(b, a));
  const x = unit(along(side, t, -dot(side, t)));
  const y = cross(t, x);
  const pts: [number, number][] = cut
    ? [
        [w, -(h - cut)],
        [w, h - cut],
        [w - cut, h],
        [-(w - cut), h],
        [-w, h - cut],
        [-w, -(h - cut)],
        [-(w - cut), -h],
        [w - cut, -h],
      ]
    : [
        [w, -h],
        [w, h],
        [-w, h],
        [-w, -h],
      ];
  const put = (c: Vec3, [u, v]: [number, number]) => along(along(c, x, u), y, v);
  const [ra, rb] = [a, b].map(c => pts.map(p => put(c, p)));
  pts.forEach((p, k) => {
    const q = pts[(k + 1) % pts.length];
    const n = unit(along(along([0, 0, 0], x, q[1] - p[1]), y, p[0] - q[0]));
    if ((seen && dot(n, seen) < -0.01) || Math.hypot(q[0] - p[0], q[1] - p[1]) < least) {
      return;
    }
    const j = (k + 1) % pts.length;
    face(o, [ra[k], ra[j], rb[j], rb[k]], n, paint);
  });
  if (2 * Math.min(w, h) < least) {
    return;
  }
  for (const [r, n] of [
    ...(seen ? [] : [[ra, [-t[0], -t[1], -t[2]]]]),
    ...(capped ? [[rb, t]] : []),
  ] as [Vec3[], Vec3][]) {
    for (let k = 1; k < r.length - 2; k += 2) {
      face(o, [r[0], r[k], r[k + 1], r[k + 2]], n, paint);
    }
  }
};

/** `p` without the steps `out`: what goes to those is dropped. */
export const without = (p: Steps, ...out: (keyof Step)[]): Steps => ({
  ...p,
  at: (x, z) => ({ ...p.at(x, z), ...Object.fromEntries(out.map(k => [k, []])) }),
});
/** What `make` pushes, for the tile round `at`, the same at every distance, and casting. */
export const always = (p: Steps, at: Vec3, make: (o: number[]) => void) => {
  const v: number[] = [];
  make(v);
  const { near, far, rough } = p.at(at[0], at[2]);
  for (const o of [near, far, rough]) {
    v.forEach(c => o.push(c));
  }
};

/** prism() at each step (LEVEL): past the first its edges uncut, its slivers left out. */
export const bar = (
  p: Steps,
  a: Vec3,
  b: Vec3,
  side: Vec3,
  w: number,
  h: number,
  paint: Paint,
  cut = 0.012,
  /** Where it is seen from, against a wall: the faces turned away from it are left out, and the ends but `b`'s if `capped`. */
  seen?: Vec3,
  capped = true,
) => {
  const { near, far, rough } = p.at((a[0] + b[0]) / 2, (a[2] + b[2]) / 2);
  prism(near, a, b, side, w, h, paint, cut, seen, capped);
  const wide = 2 * Math.max(w, h);
  if (wide < LEVEL.face || Math.hypot(...sub(b, a)) < LEVEL.long) {
    return;
  }
  prism(far, a, b, side, w, h, paint, 0, seen, capped, LEVEL.face);
  // What is against a wall or underfoot is in the wall's own rough shape.
  if (!seen && wide > LEVEL.thick) {
    prism(rough, a, b, side, w, h, paint, 0, seen, capped, LEVEL.face);
  }
};

/** A Paint of timber of light `light`, the grain along the bar from `a` to `b`, one plank of the texture (its own by `s`) across it. */
export const timber = (a: Vec3, b: Vec3, light: number, s: number): Paint => {
  const t = unit(sub(b, a));
  const side: Vec3 = Math.abs(t[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0];
  const x = unit(along(side, t, -dot(side, t)));
  const y = cross(t, x);
  const m = a.map((v, k) => (v + b[k]) / 2) as Vec3;
  const [row, from] = [Math.floor(8 * hash(s, 1, 301)), 2 * hash(s, 2, 301)];
  return (p, n) => {
    const d = sub(p, m);
    const across = Math.abs(dot(n, x)) > 0.7 ? dot(d, y) : dot(d, x);
    // Half the texture's rings: at its own scale a board was a stripe a centimetre.
    const v = 0.25 * row + 0.14 + Math.max(Math.min(across / 2, 0.1), -0.1);
    return [dot(d, t) * 0.6 + from, v, TEX.WOOD, light];
  };
};

/** A bar of timber from `a` to `b`: bar(), its light wandering `wander` either way by `s`. */
export const plank = (
  o: Steps,
  a: Vec3,
  b: Vec3,
  side: Vec3,
  w: number,
  h: number,
  light: number,
  s: number,
  cut?: number,
  seen?: Vec3,
  capped?: boolean,
) => {
  const paint = timber(a, b, light * (0.8 + 0.4 * hash(s, 3, 301)), s);
  bar(o, a, b, side, w, h, paint, cut, seen, capped);
};

/** `rgb` times `k`, each vertex darker toward the foot at `y` over `h` m by `dark`: where the damp and the mud rise. */
export const muddied =
  (rgb: number[], y: number, h: number, dark = 0.55): Paint =>
  p => {
    const t = Math.min(Math.max((p[1] - y) / h, 0), 1);
    const k = dark + (1 - dark) * t;
    return [rgb[0] * k, rgb[1] * k, -1, rgb[2] * k];
  };

/** A wire `w` m wide from `a` to `b` seen from `n` alone: one flat strip, `side` across it. */
export const wire = (o: number[], a: Vec3, b: Vec3, side: Vec3, w: number, n: Vec3, paint: Paint) =>
  face(o, [along(a, side, -w), along(b, side, -w), along(b, side, w), along(a, side, w)], n, paint);
