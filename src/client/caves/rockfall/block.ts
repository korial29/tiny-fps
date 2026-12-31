// A broken stone: a block hewn by planes, its edges worn round.
import { cross, dot, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { add } from '../dress/shapes';

/** What is on the near side of the plane `n`, `d` from the middle. */
interface Plane {
  n: Vec3;
  d: number;
}
/** A flat side: how it faces, and its corners in turn round it. */
export interface Side {
  n: Vec3;
  p: Vec3[];
}

const cut = (sides: Side[], { n, d }: Plane): Side[] => {
  const rim: Vec3[] = [];
  const out: Side[] = [];
  for (const s of sides) {
    const kept: Vec3[] = [];
    s.p.forEach((a, i) => {
      const b = s.p[(i + 1) % s.p.length];
      const [u, v] = [dot(a, n) - d, dot(b, n) - d];
      if (u <= 0) {
        kept.push(a);
      }
      if (u < 0 !== v < 0 && u !== v) {
        const m = add(a, sub(b, a), u / (u - v));
        kept.push(m);
        rim.push(m);
      }
    });
    if (kept.length > 2) {
      out.push({ n: s.n, p: kept });
    }
  }
  if (rim.length < 3) {
    return out;
  }
  // The new side's corners, each met twice, in turn round it.
  const mid = rim.reduce((s, c) => add(s, c, 1 / rim.length), [0, 0, 0] as Vec3);
  const u = unit(sub(rim[0], mid));
  const w = cross(n, u);
  const p = rim
    .map((c): [number, Vec3] => [Math.atan2(dot(sub(c, mid), w), dot(sub(c, mid), u)), c])
    .sort((a, b) => a[0] - b[0])
    .map(([, c]) => c)
    .filter((c, i, all) => Math.hypot(...sub(c, all[(i + 1) % all.length])) > 1e-4);
  return p.length > 2 ? [...out, { n, p }] : out;
};

const cube = (r: number): Side[] =>
  [0, 1, 2].flatMap(k =>
    [-1, 1].map((s): Side => {
      const at = (a: number, b: number): Vec3 => {
        const p: Vec3 = [0, 0, 0];
        [p[k], p[(k + 1) % 3], p[(k + 2) % 3]] = [s * r, a * r, s * b * r];
        return p;
      };
      const n: Vec3 = [0, 0, 0];
      n[k] = s;
      return { n, p: [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)] };
    }),
  );

/** The sides of a stone of the half lengths `half`, `cuts` more hewn off it; `rnd` its own numbers. */
export const hewn = (half: Vec3, cuts: number, rnd: () => number): Side[] => {
  const any = () => 2 * rnd() - 1;
  const planes: Plane[] = cube(1).map(({ n }) => ({
    n: unit(n.map(c => c + 0.22 * any()) as Vec3),
    d: Math.abs(dot(n, half)) * (0.9 + 0.2 * rnd()),
  }));
  for (let k = 0; k < cuts; k++) {
    const n = unit([any(), any(), any() + 1e-3]);
    const far = n.reduce((s, c, i) => s + Math.abs(c) * half[i], 0);
    planes.push({ n, d: far * (0.6 + 0.24 * rnd()) });
  }
  return planes.reduce(cut, cube(2 * Math.max(...half)));
};

export type Put = (p: Vec3, n: Vec3) => void;
/** A triangle turned the way its corners face. */
const face = (put: Put, p: Vec3[], n: Vec3[]): void => {
  const f = cross(sub(p[1], p[0]), sub(p[2], p[0]));
  if (Math.hypot(...f) < 1e-9) {
    return;
  }
  const out = add(add(n[0], n[1]), n[2]);
  for (const i of dot(f, out) < 0 ? [0, 2, 1] : [0, 1, 2]) {
    put(p[i], n[i]);
  }
};

/** `sides` in triangles; from one to the next, over an edge worn `worn` m wide, the light turns: no hard edge. None at 0. */
export const laid = (put: Put, sides: Side[], worn: number): void => {
  const key = (p: Vec3) => p.map(c => Math.round(c * 2000)).join();
  /** By corner: the sides round it, each with its own end of the worn edge. */
  const corners = new Map<string, Vec3[][]>();
  const edges = new Map<string, { n: Vec3; a: Vec3; b: Vec3 }>();
  for (const { n, p } of sides) {
    const c = p.length;
    const inner = p.map((v, i) => {
      const [a, b] = [sub(p[(i + c - 1) % c], v), sub(p[(i + 1) % c], v)];
      const [la, lb] = [Math.hypot(...a), Math.hypot(...b)];
      const [ua, ub] = [unit(a), unit(b)];
      const sin = Math.max(0.35, Math.hypot(...cross(ua, ub)));
      const w = worn && Math.min(worn / sin, 0.35 * la, 0.35 * lb);
      return add(add(v, ua, w), ub, w);
    });
    for (let i = 1; i + 1 < c; i++) {
      face(put, [inner[0], inner[i], inner[i + 1]], [n, n, n]);
    }
    if (!worn) {
      continue;
    }
    p.forEach((v, i) => {
      const [j, k] = [(i + 1) % c, key(v)];
      corners.set(k, [...(corners.get(k) ?? []), [inner[i], n]]);
      const to = key(p[j]);
      const [a, b] = k < to ? [inner[i], inner[j]] : [inner[j], inner[i]];
      const e = k < to ? `${k}/${to}` : `${to}/${k}`;
      const o = edges.get(e);
      if (o) {
        face(put, [o.a, o.b, b], [o.n, o.n, n]);
        face(put, [o.a, b, a], [o.n, n, n]);
      } else {
        edges.set(e, { n, a, b });
      }
    });
  }
  for (const all of corners.values()) {
    const n = unit(all.reduce((s, [, m]) => add(s, m), [0, 0, 0] as Vec3));
    const mid = all.reduce((s, [p]) => add(s, p, 1 / all.length), [0, 0, 0] as Vec3);
    const u = unit(cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const w = cross(n, u);
    const round = ([p]: Vec3[]) => Math.atan2(dot(sub(p, mid), w), dot(sub(p, mid), u));
    const ring = all.sort((a, b) => round(a) - round(b));
    for (let i = 1; i + 1 < ring.length; i++) {
      const t = [ring[0], ring[i], ring[i + 1]];
      face(
        put,
        t.map(c => c[0]),
        t.map(c => c[1]),
      );
    }
  }
};
