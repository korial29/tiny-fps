// A hollow bronze broken in two: its triangles parted along a torn line, the metal's thickness drawn round each
// break and the dark inside it, so that no side is ever seen through.
import { STRIDE, cross, dot, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { mottle } from '../kit';
import { KNIT, TEAR } from './data';
import type { Break } from './data';

/** What a broken piece is made of, one mesh each. */
export interface Part {
  /** The bronze's face: the model's own points. */
  skin: number[];
  /** The metal's thickness, raw, and the dark inside: points and normals alone, six floats each. */
  rim: number[];
  dark: number[];
  /** The middle of each break. */
  hearts: Vec3[];
}
export const partOf = (skin: number[]): Part => ({ skin, rim: [], dark: [], hearts: [] });

const at = (v: number[], o: number): Vec3 => [v[o], v[o + 1], v[o + 2]];
const along = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** How far a place is past the torn line, or nothing out of the break's reach. */
const past = ({ at: c, n, within }: Break) => {
  const u = unit(n);
  return (p: Vec3): number => {
    const d = sub(p, c);
    if (within && Math.hypot(...sub(p, within[0])) > within[1]) {
      return -1;
    }
    const h = dot(d, u);
    if (Math.abs(h) > TEAR.run * 2) {
      return h;
    }
    const jag = mottle(p, TEAR.lump, 61) - 0.5 + 0.35 * (mottle(p, TEAR.lump / 3, 67) - 0.5);
    return h + jag * 2 * TEAR.run;
  };
};

const mixed = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);

/** Parts `v` along `b`: what stays, and what comes off. */
export const broken = (v: number[], b: Break): [Part, Part] => {
  const f = past(b);
  const u = unit(b.n);
  const [stay, off] = [partOf([]), partOf([])];
  /** The torn line, in pieces. */
  const line: [Vec3, Vec3][] = [];
  const part = (t: number[][], deep: number) => {
    const h = t.map(p => dot(sub(p as Vec3, b.at), u));
    const near =
      h.some(x => Math.abs(x) < TEAR.run * 1.6) || (Math.min(...h) < 0 && Math.max(...h) > 0);
    const l = [0, 1, 2].map(i => Math.hypot(...sub(at(t[i], 0), at(t[(i + 1) % 3], 0))));
    const long = Math.max(...l);
    if (near && long > TEAR.fine && deep < 9) {
      // Halved on its longest side, so that the tear has places to run through.
      const i = l.indexOf(long);
      const [p, q, r] = [t[i], t[(i + 1) % 3], t[(i + 2) % 3]];
      const m = mixed(p, q, 0.5);
      part([p, m, r], deep + 1);
      part([m, q, r], deep + 1);
      return;
    }
    const d = t.map(p => f(at(p, 0)));
    const sides: [number[][], number[][]] = [[], []];
    const ends: Vec3[] = [];
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      sides[+(d[i] > 0)].push(t[i]);
      if (d[i] > 0 !== d[j] > 0) {
        const m = mixed(t[i], t[j], d[i] / (d[i] - d[j]));
        sides[0].push(m);
        sides[1].push(m);
        ends.push(at(m, 0));
      }
    }
    if (ends.length === 2) {
      line.push([ends[0], ends[1]]);
    }
    sides.forEach((poly, k) => {
      const out = (k ? off : stay).skin;
      for (let i = 2; i < poly.length; i++) {
        for (const p of [poly[0], poly[i - 1], poly[i]]) {
          for (const c of p) {
            out.push(c);
          }
        }
      }
    });
  };
  for (let o = 0; o < v.length; o += STRIDE * 3) {
    const tri = [0, 1, 2].map(i => v.slice(o + i * STRIDE, o + (i + 1) * STRIDE));
    // Most of him is far from the break, whole on one side of it.
    const d = tri.map(p => dot(sub(p as Vec3, b.at), u));
    const out =
      b.within && tri.every(p => Math.hypot(...sub(p as Vec3, b.within![0])) > b.within![1]);
    if (out || Math.max(...d) < -0.2 || (Math.min(...d) > 0.2 && !b.within)) {
      const to = (out || d[0] < 0 ? stay : off).skin;
      for (const p of tri) {
        for (const c of p) {
          to.push(c);
        }
      }
      continue;
    }
    part(tri, 0);
  }
  close(line, u, stay, off);
  return [stay, off];
};

/** The torn line's pieces by break (a leg each, an arm and the gun in its hand): a shell inside another is of its break. */
const breaks = (line: [Vec3, Vec3][]): { heart: Vec3; of: number[] }[] => {
  const up = line.map((_, i) => i);
  const root = (i: number): number => (up[i] === i ? i : (up[i] = root(up[i])));
  const ends = new Map<string, number>();
  line.forEach((l, i) => {
    for (const p of l) {
      const key = p.map(c => Math.round(c / KNIT.near)).join(' ');
      const by = ends.get(key);
      if (by === undefined) {
        ends.set(key, i);
      } else {
        up[root(i)] = root(by);
      }
    }
  });
  const sets = new Map<number, number[]>();
  const mids = line.map(([p, q]) => along(p, q, 0.5));
  mids.forEach((_, i) => {
    const set = sets.get(root(i));
    if (set) {
      set.push(i);
    } else {
      sets.set(root(i), [i]);
    }
  });
  const all = [...sets.values()].map(of => {
    const lo = [0, 1, 2].map(c => Math.min(...of.map(i => mids[i][c])));
    const hi = [0, 1, 2].map(c => Math.max(...of.map(i => mids[i][c])));
    const heart = lo.map((v, c) => (v + hi[c]) / 2) as Vec3;
    return { heart, of, r: Math.max(...of.map(i => Math.hypot(...sub(mids[i], heart)))) };
  });
  all.sort((a, b) => b.r - a.r);
  const kept: typeof all = [];
  for (const s of all) {
    const over = kept.find(o => Math.hypot(...sub(o.heart, s.heart)) + s.r * 0.8 < o.r);
    if (over) {
      over.of.push(...s.of);
    } else if (s.of.length >= KNIT.few) {
      kept.push(s);
    }
  }
  return kept;
};

/** The thickness and the hollow, each side of the torn line. */
const close = (line: [Vec3, Vec3][], u: Vec3, stay: Part, off: Part) => {
  for (const { heart: h, of } of breaks(line)) {
    const mine = of.map(i => line[i]);
    const size = Math.max(0.01, ...mine.map(([p]) => Math.hypot(...sub(p, h))));
    for (const [part, way] of [
      [stay, -1],
      [off, 1],
    ] as const) {
      // Into the piece: against the break for what stays, along it for what came off.
      const deep = Math.min(TEAR.deep, size * 1.1) * way;
      const end: Vec3 = [h[0] + u[0] * deep, h[1] + u[1] * deep, h[2] + u[2] * deep];
      part.hearts.push(h);
      for (const [p, q] of mine) {
        const inner = (c: Vec3): Vec3 => {
          const d = sub(h, c);
          const l = Math.hypot(...d) || 1;
          const w = Math.min(TEAR.thick, l * 0.35);
          return [
            c[0] + (d[0] / l) * w + u[0] * way * 0.004,
            c[1] + (d[1] / l) * w + u[1] * way * 0.004,
            c[2] + (d[2] / l) * w + u[2] * way * 0.004,
          ];
        };
        const [i, j] = [inner(p), inner(q)];
        const out: Vec3 = [-u[0] * way, -u[1] * way, -u[2] * way];
        face(part.rim, p, q, j, out);
        face(part.rim, p, j, i, out);
        face(part.dark, i, j, end, out);
      }
    }
  }
};

/** A triangle lit as a face turned to `out`. */
const face = (to: number[], a: Vec3, b: Vec3, c: Vec3, out: Vec3) => {
  const n = cross(sub(b, a), sub(c, a));
  const l = Math.hypot(...n);
  if (l < 1e-12) {
    return;
  }
  const s = (dot(n, out) < 0 ? -1 : 1) / l;
  for (const p of s < 0 ? [a, c, b] : [a, b, c]) {
    to.push(...p, n[0] * s, n[1] * s, n[2] * s);
  }
};
