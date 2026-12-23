// The shrine a camp's statue stands on (data.ts SHRINE): a fragment of the Gothic sanctuary hung
// from Heaven behind the arch in the camp's back wall, as the lanes hang: a block of ashlar with
// blind lancets, pinnacles at its corners (the front two broken off), corbels stepping in under it
// to torn stones, and an iron band the chains hold. Red's frame; crest.ts mirrors blue's.
import { cross, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { GATE } from '../../../shared/seraph/route';
import { along, blend } from '../../shape/vec';
import { chain } from '../chain';
import { IRON, RUST } from '../constants';
import { cast, IRONY, STONY } from '../matter';
import { ball, noise, put, tone } from '../mesh';
import { block, turned } from '../ruins/block';
import { stone } from '../ruins/frame';
import { BAND, CUT, HANG, LANCETS, PANEL, PINNACLES, SHADOW, SHELL, SHRINE, TORN } from './data';

type Paint = (p: Vec3, n: Vec3) => number[];
const { x: X, z: Z, top: TOP } = SHRINE;
const iron = (q: Vec3, k = 1) => tone(blend(IRON, RUST, 0.5 * noise(q, 0.7) ** 2), k);

/** A flat convex face through `q`, facing away from `from`. */
const face = (o: number[], q: Vec3[], from: Vec3, paint: Paint, layer: number) => {
  const c = cross(along(q[1], q[0], -1), along(q[2], q[0], -1));
  if (Math.hypot(...c) < 1e-9) {
    return;
  }
  const u = unit(c);
  const n = (
    u[0] * (q[0][0] - from[0]) + u[1] * (q[0][1] - from[1]) + u[2] * (q[0][2] - from[2]) < 0
      ? u.map(v => -v)
      : u
  ) as Vec3;
  for (let k = 1; k < q.length - 1; k++) {
    for (const p of [q[0], q[k], q[k + 1]]) {
      put(o, [p, n, paint(p, n)], layer);
    }
  }
};

/** The eight corners of a rectangle of half sizes (hx, hz) round (x, z) at `y`, its corners cut by `cut`. */
const ring = (x: number, z: number, hx: number, hz: number, cut: number, y: number): Vec3[] => {
  const c = Math.min(cut, hx * 0.6, hz * 0.6);
  return [
    [-hx + c, -hz],
    [hx - c, -hz],
    [hx, -hz + c],
    [hx, hz - c],
    [hx - c, hz],
    [-hx + c, hz],
    [-hx, hz - c],
    [-hx, -hz + c],
  ].map(([a, b]): Vec3 => [x + a, y, z + b]);
};

/** The faces between rings from the top down, but those `skip` leaves out. */
const shell = (
  o: number[],
  rings: Vec3[][],
  paint: Paint,
  layer: number,
  skip: (i: number, j: number) => boolean = () => false,
) => {
  for (let i = 0; i < rings.length - 1; i++) {
    const [a, b] = [rings[i], rings[i + 1]];
    // Facing out of the axis, up or down where the ring steps.
    const wide = Math.abs(a[1][0]) - Math.abs(b[1][0]);
    const mid = a.concat(b).reduce((m, p) => along(m, p, 1 / 16), [0, 0, 0] as Vec3);
    const from: Vec3 = [mid[0], mid[1] + (wide > 0 ? 0.01 : -0.01), mid[2]];
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8;
      if (!skip(i, j)) {
        face(o, [a[j], a[k], b[k], b[j]], from, paint, layer);
      }
    }
  }
};

/** The front's panel, toward the camp (nobody sees the back, which is plain), from `y1` down to `y0`, pierced by blind pointed lancets. */
const lancets = (o: number[], y0: number, y1: number, half: number, paint: Paint) => {
  const { at, w, sill, spring, deep, steps } = LANCETS;
  const z = Z - SHELL[PANEL][1];
  const P = (s: number, y: number, d = 0): Vec3 => [X + s, y, z + d];
  const inside: Vec3 = [X, (y0 + y1) / 2, Z];
  const flat = (q: Vec3[]) => face(o, q, inside, paint, STONY);
  const [ys, yp] = [TOP - sill, TOP - spring];
  const edges = [-half, ...at.flatMap(c => [c - w, c + w]), half];
  for (let i = 0; i < edges.length; i += 2) {
    flat([P(edges[i], y0), P(edges[i + 1], y0), P(edges[i + 1], y1), P(edges[i], y1)]);
  }
  for (const c of at) {
    // An equilateral arch: each haunch turned round the other springing.
    const r = 2 * w;
    const arc = Array.from({ length: steps + 1 }, (_, i) => {
      const a = ((Math.PI / 3) * i) / steps;
      return [r * Math.cos(a) - w, yp + r * Math.sin(a)];
    });
    const line = [
      [w, ys],
      ...arc,
      ...arc
        .slice(0, -1)
        .reverse()
        .map(([s, y]) => [-s, y]),
      [-w, ys],
    ];
    flat([P(c - w, y0), P(c + w, y0), P(c + w, ys), P(c - w, ys)]);
    const back = (p: Vec3, n: Vec3) => tone(paint(p, n), SHADOW);
    const eye: Vec3 = P(c, yp, deep / 2);
    line.forEach(([s, y], i) => {
      const [t, v] = line[(i + 1) % line.length];
      // The reveal, seen from inside the opening, and the wall over the haunch.
      const m: Vec3 = P(c + (s + t) / 2, (y + v) / 2, deep / 2);
      const past = along(m, along(m, eye, -1));
      face(o, [P(c + s, y), P(c + t, v), P(c + t, v, deep), P(c + s, y, deep)], past, paint, STONY);
      if (y >= yp && v >= yp) {
        flat([P(c + s, y), P(c + t, v), P(c + t, y1), P(c + s, y1)]);
      }
      face(o, [P(c, ys, deep), P(c + s, y, deep), P(c + t, v, deep)], inside, back, STONY);
    });
  }
};

/** A pinnacle on the top: a square shaft, its cap, and its spire or where it broke off. */
const pinnacle = (o: number[], [dx, dz, h, tall, spire]: number[], red: boolean, id: number) => {
  const [x, z] = [X + dx, Z + dz];
  const y = TOP + tall;
  const at = (k: number, up: number) => ring(x, z, k, k, 0.08, up);
  const paint: Paint = (p, n) => stone(p, n, red, spire ? 0.2 : 0.75);
  const rows = [at(h * 0.86, y), at(h * 0.86, TOP + 0.24), at(h, TOP + 0.14), at(h, TOP - 0.1)];
  if (spire) {
    const tip = y + 0.3 + spire;
    rows.unshift(
      at(0.02, tip),
      at(h * 0.8, y + 0.3),
      at(h * 1.12, y + 0.24),
      at(h * 1.12, y + 0.1),
    );
    shell(o, rows, paint, STONY);
    ball(
      o,
      [x, tip - 0.08, z],
      [0.13, 0.17, 0.13],
      3,
      p => stone(p, [0, 1, 0], red, 0.4),
      undefined,
      STONY,
    );
    return;
  }
  shell(o, rows, paint, STONY);
  // Broken off: two stones left askew on it.
  [0, 1].forEach(i =>
    block(
      o,
      {
        c: [x + (i ? 0.07 : -0.03), y + 0.12 + 0.3 * i, z + (i ? 0.05 : 0)],
        ...turned(
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, -1],
          (i ? 0.5 : 0.12) * (id % 2 ? 1 : -1),
          i ? 0.2 : 0.03,
        ),
        half: [h * (i ? 0.55 : 0.8), i ? 0.15 : 0.19, h * (i ? 0.5 : 0.78)],
        bevel: 0.05,
        flanks: true,
        back: true,
      },
      (p, n) => stone(p, n, red, 0.7),
    ),
  );
};

/** The shrine's stone into `o`. */
export const masonry = (o: number[], red: boolean) => {
  const rings = SHELL.map(([hx, hz, under]) => ring(X, Z, hx, hz, CUT, TOP - under));
  /** Scorched or rimed toward its top; soot under its foot. */
  const paint: Paint = (p, n) => stone(p, n, red, 0.55 * Math.max(0, 1 - (TOP - p[1]) / 1.2));
  face(o, rings[0], [X, TOP - 1, Z], paint, STONY);
  const [, , at] = SHELL[PANEL];
  shell(o, rings, paint, STONY, (i, j) => i == PANEL && j == 0);
  lancets(o, TOP - SHELL[PANEL + 1][2], TOP - at, SHELL[PANEL][0] - CUT, paint);
  PINNACLES.forEach((p, i) => pinnacle(o, p, red, i));
  for (const [dx, under, dz, u, v, d, turn] of TORN) {
    block(
      o,
      {
        c: [X + dx, TOP - under, Z + dz],
        ...turned([1, 0, 0], [0, 1, 0], [0, 0, -1], turn, turn * 0.5, turn * 0.3),
        half: [u, v, d],
        bevel: 0.06,
        flanks: true,
        back: true,
      },
      (p, n) => stone(p, n, red, 0.3),
    );
  }
};

/** Where the chains meet over the statue. */
export const KNOT: Vec3 = [X, TOP + HANG.up, Z + HANG.back];
/** The band's eyes, where the chains hold it. */
export const EYES = [-1, 1].map((s): Vec3 => [
  X + s * (SHELL[PANEL][0] + BAND.eye),
  TOP - BAND.under,
  Z + BAND.back,
]);

/** The iron band round the shrine and the chains it hangs by. */
export const chains = (o: number[]) => {
  const from = o.length;
  const { under, high, proud } = BAND;
  const [hx, hz] = SHELL[PANEL];
  const row = (k: number, y: number) => ring(X, Z, hx + k, hz + k, CUT, TOP - y);
  const [a, b] = [under - high / 2, under + high / 2];
  shell(o, [row(-0.05, a), row(proud, a), row(proud, b), row(-0.05, b)], p => iron(p, 1.2), -1);
  for (const e of EYES) {
    ball(o, e, [0.5, 0.42, 0.42], 4, q => iron(q, 1.25));
    chain(o, e, KNOT, HANG.size, undefined, 1.4, 0, [5, 4]);
  }
  ball(o, KNOT, [1, 0.8, 0.8], 3, q => iron(q, 1.2));
  const d = unit(along(GATE, KNOT, -1));
  const end = along(KNOT, d, (HANG.rise - KNOT[1]) / d[1]);
  chain(o, KNOT, end, HANG.great, (i, n) => Math.min(1, (n - i) / HANG.thin), 1.5, 0, [4, 4]);
  cast(o, from, IRONY);
};
