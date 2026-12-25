// The Hunter's upper arm: a skin of its own over his muscles, sewn to the marine's rings at both ends.
import { bell } from '../../shape/bell';
import { ease } from '../../shape/ease';
import type { Vec3 } from '../../mesh';
import {
  ARM_BASE,
  ARM_FROM,
  ARM_ROWS,
  ARM_SIDES,
  ARM_TILT,
  ARM_TO,
  LEFT_ARM,
  MUSCLES,
} from '../data/muscle';
import { ARM_RIGHT } from '../data/marine';
import { boneAt, unfitted } from './limb';

const TURN = 2 * Math.PI;
const LOBES = Object.values(MUSCLES);

/** ARM_BASE's column `k` at `t`: a cubic through its heights that never swings past one of them. */
const baseAt = (t: number, k: number) => {
  const rows = ARM_BASE;
  let i = 0;
  while (i < rows.length - 2 && rows[i + 1][0] < t) {
    i++;
  }
  const slope = (n: number) => (rows[n + 1][k] - rows[n][k]) / (rows[n + 1][0] - rows[n][0]);
  const tangent = (n: number) => {
    if (n <= 0 || n >= rows.length - 1) {
      return 0;
    }
    const [a, b] = [slope(n - 1), slope(n)];
    return a * b > 0 ? (2 * a * b) / (a + b) : 0;
  };
  const h = rows[i + 1][0] - rows[i][0];
  const u = (t - rows[i][0]) / h;
  const [u2, u3] = [u * u, u * u * u];
  return (
    rows[i][k] * (2 * u3 - 3 * u2 + 1) +
    tangent(i) * h * (u3 - 2 * u2 + u) +
    rows[i + 1][k] * (3 * u2 - 2 * u3) +
    tangent(i + 1) * h * (u3 - u2)
  );
};

/**
 * How far his skin is from the bone's line `t` along the arm on `side`, `angle` round it (0 outward,
 * a quarter turn ahead), and whether it is on a muscle there (to 1) or in a hollow between them (to -1).
 */
export const armAt = (t: number, angle: number, side: number): [number, number] => {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const w = baseAt(t, cos > 0 ? 1 : 2);
  const d = baseAt(t, sin > 0 ? 3 : 4);
  let r = 1 / Math.hypot(cos / w, sin / d);
  // The muscles fade out before the rings it is sewn to.
  const free = ease((t - 0.08) / 0.12) * ease((1.16 - t) / 0.1);
  const [down, share] = side < 0 ? [LEFT_ARM.down, LEFT_ARM.out] : [0, 1];
  let [hollow, crest] = [0, 0];
  for (const { round, along, out, wide, long, side: only = side } of LOBES) {
    if (only !== side) {
      continue;
    }
    const off = angle - (round * Math.PI) / 180;
    const near = off - TURN * Math.round(off / TURN);
    const here = free * bell(near, (wide * Math.PI) / 180) * bell(t - along - down, long);
    r += share * out * here;
    hollow = Math.max(hollow, out < 0 ? here : 0);
    crest = Math.max(crest, out > 0 ? here : 0);
  }
  return [r * (side > 0 ? ARM_RIGHT : 1), crest * (1 - hollow) - hollow];
};

/** A row of its skin or a ring it is sewn to: the points' places in the mesh and how far round each is. */
interface Ring {
  at: number[];
  round: number[];
}

/** The triangles between the rings `a` and `b`, both round the arm the same way, as `emit` takes them. */
const sew = (a: Ring, b: Ring, emit: (p: number, q: number, r: number) => void) => {
  const [n, m] = [a.at.length, b.at.length];
  const a0 = a.round[0];
  // Start on b's point nearest a's first.
  const off = (x: number) => x - TURN * Math.round(x / TURN);
  let start = 0;
  b.round.forEach((x, k) => {
    if (Math.abs(off(x - a0)) < Math.abs(off(b.round[start] - a0))) {
      start = k;
    }
  });
  const turnA = (i: number) => (i < n ? off0(a.round[i] - a0, i) : TURN);
  const b0 = off(b.round[start] - a0);
  const turnB = (j: number) =>
    j < m ? b0 + off0(b.round[(start + j) % m] - b.round[start], j) : b0 + TURN;
  for (let i = 0, j = 0; i < n || j < m;) {
    const [p, q] = [a.at[i % n], b.at[(start + j) % m]];
    // The next point round is the one whose edge's middle comes first.
    if (j >= m || (i < n && turnA(i) + turnA(i + 1) <= turnB(j) + turnB(j + 1))) {
      emit(p, a.at[(i + 1) % n], q);
      i++;
    } else {
      emit(p, b.at[(start + j + 1) % m], q);
      j++;
    }
  }
};
/** A turn from the ring's first point, from 0 to a whole one. */
const off0 = (x: number, k: number) => (k ? ((x % TURN) + TURN) % TURN : 0);

/** The edges on one side alone of `faces`, as closed runs of points, each the way its faces go. */
const rims = (faces: number[][]): number[][] => {
  const next = new Map<number, number>();
  const edges = new Set(faces.flatMap(f => f.map((a, k) => `${a} ${f[(k + 1) % 3]}`)));
  for (const f of faces) {
    f.forEach((a, k) => {
      const b = f[(k + 1) % 3];
      if (!edges.has(`${b} ${a}`)) {
        next.set(a, b);
      }
    });
  }
  const out: number[][] = [];
  while (next.size) {
    const [first] = next.keys();
    const run: number[] = [];
    for (let p = first; next.has(p);) {
      run.push(p);
      const q = next.get(p)!;
      next.delete(p);
      p = q;
    }
    out.push(run);
  }
  return out;
};

/**
 * His upper arms at `lod` in place of the faces `gone` of the marine's, whose points are at
 * `vertices` (runner's metres): `add` takes each new point, its side, how far along it is and its relief
 * (armAt()), and
 * gives its place in the mesh; `emit` each new triangle.
 */
export const muscledArms = (
  lod: 1 | 2,
  gone: number[][],
  vertices: Vec3[],
  add: (p: Vec3, side: number, t: number, relief: number) => number,
  emit: (a: number, b: number, c: number) => void,
) => {
  const [sides, rows] = [ARM_SIDES[lod], ARM_ROWS[lod]];
  const runs = rims(gone);
  for (const side of [-1, 1]) {
    // Which way round the marine's faces go on this side, seen from outside.
    const rings = runs
      .filter(run => side * vertices[run[0]][0] > 0)
      .map((run): Ring & { y: number } => ({
        at: run,
        round: run.map(k => boneAt(vertices[k]).angle),
        y: run.reduce((sum, k) => sum + vertices[k][1], 0) / run.length,
      }))
      .sort((a, b) => b.y - a.y);
    const [top, end] = rings;
    // The two rims go round opposite ways; the skin goes the top one's.
    const way = Math.sign(
      top.round.reduce((sum, x, k) => {
        const d = top.round[(k + 1) % top.round.length] - x;
        return sum + d - TURN * Math.round(d / TURN);
      }, 0),
    );
    const clockwise = (ring: Ring): Ring => ({
      at: ring.at,
      round: ring.round.map(x => x * way),
    });
    const skin = Array.from({ length: rows }, (_, i): Ring => {
      const s = i / (rows - 1);
      const row: Ring = { at: [], round: [] };
      for (let k = 0; k < sides; k++) {
        // Every other row half a side round, so no edge runs down the whole arm.
        const turned = (TURN * (k + (i % 2) / 2)) / sides;
        const angle = way * turned;
        const inside = ease((0.3 - Math.cos(angle)) / 1.2);
        const t = ARM_FROM + (ARM_TO - ARM_FROM) * s - ARM_TILT * inside * (1 - ease(2.5 * s));
        const [r, relief] = armAt(t, angle, side);
        row.at.push(add(unfitted(side, t, angle, r), side, t, relief));
        row.round.push(turned);
      }
      return row;
    });
    const last = clockwise({ at: [...end.at].reverse(), round: [...end.round].reverse() });
    const all = [clockwise(top), ...skin, last];
    for (let i = 1; i < all.length; i++) {
      sew(all[i - 1], all[i], emit);
    }
  }
};
