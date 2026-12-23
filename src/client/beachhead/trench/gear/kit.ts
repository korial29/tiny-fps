// What the rounds' equipment is made of: a frame to stand a piece in, turned solids, crates, cases, shells, a
// pallet, cables.
import { hash } from '../../../../shared/maths/hash';
import { gearFloor, type Piece } from '../../../../shared/beachhead/gear';
import { TEX } from '../../../../shared/types';
import { cross, sub, unit, type Vec3 } from '../../../mesh';
import { section, skin, tube, type Paint } from '../../../shape/sweep';
import { along } from '../../../shape/vec';
import { flat } from '../../paint';
import { LEVEL } from '../data';
import { bar, plank } from '../kit';
import type { Steps } from '../../../render/detail/steps';
import { CRATE, PAINTS } from './data';

/** A point given right, up and out of a piece's middle on its floor, as it stands in the world. */
export type At = (x: number, y: number, z: number) => Vec3;
/** The piece's own axes along the world's. */
export const stand = (g: Piece): At => {
  const y0 = gearFloor(g);
  return (x, y, z) => [g.at[0] + x, y0 + y, g.at[1] + z];
};
/** The same, moved. */
export const moved =
  (at: At, dx: number, dy: number, dz: number): At =>
  (x, y, z) =>
    at(x + dx, y + dy, z + dz);

/** Up to which share of a turned solid each of its colours goes, the last to its end. */
export type Bands = [to: number, rgb: number[]][];
/** A turned solid's radius `r` at each share `t` of its length. */
type Profile = [t: number, r: number][];
/** `prof` of a solid `l` m long without the points nearer than `off` m to the line through those kept. */
const plainer = (prof: Profile, l: number, off: number): Profile => {
  const last = prof.length - 1;
  const [[t0, r0], [t1, r1]] = [prof[0], prof[last]];
  let [far, at] = [off, 0];
  for (let i = 1; i < last; i++) {
    const [t, r] = prof[i];
    const [du, dv] = [(t1 - t0) * l, r1 - r0];
    const d = Math.abs((r - r0) * du - (t - t0) * l * dv) / (Math.hypot(du, dv) || 1);
    if (d > far) {
      [far, at] = [d, i];
    }
  }
  return at
    ? [...plainer(prof.slice(0, at + 1), l, off), ...plainer(prof.slice(at), l, off).slice(1)]
    : [prof[0], prof[last]];
};
/**
 * A solid turned round the line from `a` to `b`: its radius `r` at each share `t` of the way, closed at both
 * ends, in one colour or in bands, cut sharp where one ends (a vertex's colour runs into the next one's).
 */
const lathed = (o: number[], a: Vec3, b: Vec3, prof: Profile, paint: Paint | Bands, n: number) => {
  const d = sub(b, a);
  const t = unit(d);
  const x = unit(cross(t, Math.abs(t[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0]));
  const y = cross(x, t);
  const at = (k: number) => along(a, d, k);
  const ring = ([k, r]: [number, number]) => section(at(k), x, y, r, r, n);
  const [first, last] = [prof[0][0], prof[prof.length - 1][0]];
  if (typeof paint === 'function') {
    skin(o, [[at(first)], ...prof.map(ring), [at(last)]], paint);
    return;
  }
  const radius = (k: number) => {
    const i = Math.max(
      prof.findIndex(p => p[0] >= k),
      1,
    );
    const [[t0, r0], [t1, r1]] = [prof[i - 1], prof[i]];
    return r0 + ((r1 - r0) * (k - t0)) / (t1 - t0);
  };
  paint.forEach(([to, rgb], i) => {
    const from = i ? paint[i - 1][0] : first;
    const own = prof.filter(([k]) => k > from + 1e-4 && k < to - 1e-4);
    skin(
      o,
      [
        ...(i ? [] : [[at(first)]]),
        ring([from, radius(from)]),
        ...own.map(ring),
        ring([to, radius(to)]),
        ...(i < paint.length - 1 ? [] : [[at(last)]]),
      ],
      flat(rgb),
    );
  });
};
/** The colour of the longest of `bands`. */
const most = (bands: Bands): number[] => {
  const long = bands.map(([to], i) => to - (i ? bands[i - 1][0] : 0));
  return bands[long.indexOf(Math.max(...long))][1];
};
/** lathed() at each step (LEVEL): past the first with fewer sides and none of its small steps, then in one colour. */
export const turned = (p: Steps, a: Vec3, b: Vec3, prof: Profile, paint: Paint | Bands, n = 10) => {
  const { near, far, rough } = p.at((a[0] + b[0]) / 2, (a[2] + b[2]) / 2);
  lathed(near, a, b, prof, paint, n);
  const l = Math.hypot(...sub(b, a));
  const r = Math.max(...prof.map(q => q[1]));
  if (Math.max(l, 2 * r) < LEVEL.long || (2 * r < LEVEL.face && l < LEVEL.rope)) {
    return;
  }
  const sides = r > 0.2 ? 12 : r > 0.06 ? 6 : r > 0.02 ? 4 : 3;
  lathed(far, a, b, plainer(prof, l, LEVEL.bend), paint, Math.min(n, sides));
  if (2 * r > LEVEL.thick) {
    const plain = plainer(prof, l, 0.02);
    lathed(
      rough,
      a,
      b,
      plain,
      typeof paint === 'function' ? paint : flat(most(paint)),
      Math.min(n, r > 0.2 ? 10 : 5),
    );
  }
};
/** A plain round bar. */
export const pole = (o: Steps, a: Vec3, b: Vec3, r: number, rgb: number[], n = 6) =>
  turned(
    o,
    a,
    b,
    [
      [0, r],
      [1, r],
    ],
    flat(rgb),
    n,
  );
/** A cable or a rope through `path`. */
export const cable = (p: Steps, path: Vec3[], r: number, rgb: number[], sides = 5) => {
  const along = (o: number[], pts: Vec3[], n: number) =>
    tube(
      o,
      pts,
      () => [r],
      n,
      () => rgb,
    );
  const mid = path[path.length >> 1];
  const { near, far } = p.at(mid[0], mid[2]);
  along(near, path, sides);
  const l = path.slice(1).reduce((s, q, i) => s + Math.hypot(...sub(q, path[i])), 0);
  if (l > LEVEL.rope) {
    // A coil's ring at every other point.
    const pts = path.length > 10 ? path.filter((_, i) => !(i % 2)) : path;
    along(far, pts, 3);
  }
};
/** A line from `a` to `b` hanging `sag` m, in `n` pieces. */
export const hung = (a: Vec3, b: Vec3, sag: number, n = 6): Vec3[] =>
  Array.from({ length: n + 1 }, (_, k) => {
    const t = k / n;
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t),
      a[2] + (b[2] - a[2]) * t,
    ];
  });

/** A block between two corners given in `at`'s axes, its long edges (along x, or z when `deep`) cut `cut` m. */
export const block = (
  o: Steps,
  at: At,
  [x0, y0, z0]: Vec3,
  [x1, y1, z1]: Vec3,
  paint: Paint,
  cut = 0.02,
  deep = false,
) => {
  const [mx, my, mz] = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
  const h = (y1 - y0) / 2;
  if (deep) {
    bar(o, at(mx, my, z0), at(mx, my, z1), [1, 0, 0], (x1 - x0) / 2, h, paint, cut);
  } else {
    bar(o, at(x0, my, mz), at(x1, my, mz), [0, 0, 1], (z1 - z0) / 2, h, paint, cut);
  }
};

/** Boards side by side, the grain along x, or z when `deep`, seeded by `s`: a crate's faces. */
const boarded =
  (light: number, s: number, deep: boolean): Paint =>
  (p, n) => {
    const [u, w] = deep ? [p[2], p[0]] : [p[0], p[2]];
    const v = Math.abs(n[1]) > 0.7 ? w : p[1];
    return [u + 3 * hash(s, 1, 431), v + hash(s, 2, 431), TEX.WOOD, light];
  };

/** A wooden crate over [x0, z0, x1, z1] from `y` up `h` m: boarded, battens round it, rope handles at its ends. */
export const crate = (
  o: Steps,
  at: At,
  [x0, z0, x1, z1]: number[],
  y: number,
  h: number,
  s: number,
) => {
  const deep = z1 - z0 > x1 - x0;
  const e = CRATE.thick;
  const light = CRATE.light * (0.8 + 0.4 * hash(s, 0, 431));
  const lo: Vec3 = [x0 + e, y + 0.03, z0 + e];
  const hi: Vec3 = [x1 - e, y + h - 0.01, z1 - e];
  block(o, at, lo, hi, boarded(light, s, deep), 0.01, deep);
  const l = deep ? z1 - z0 : x1 - x0;
  // Two battens round it, over the top and down both sides, and one under each.
  for (const k of [0.16, 0.84]) {
    const m = (deep ? z0 : x0) + l * k;
    const put = (a: number, yy: number): Vec3 => (deep ? at(a, yy, m) : at(m, yy, a));
    const [c0, c1] = deep ? [x0, x1] : [z0, z1];
    const side: Vec3 = deep ? [0, 0, 1] : [1, 0, 0];
    for (const c of [c0 + e / 2, c1 - e / 2]) {
      plank(o, put(c, y), put(c, y + h), side, 0.04, e / 2, CRATE.batten, s + k * 10, 0.004);
    }
    plank(o, put(c0, y + h), put(c1, y + h), side, 0.04, e / 2, CRATE.batten, s + 3, 0.004);
  }
  // The handles.
  for (const [c, out] of [
    [deep ? z0 : x0, -1],
    [deep ? z1 : x1, 1],
  ]) {
    const mid = deep ? (x0 + x1) / 2 : (z0 + z1) / 2;
    const put = (w: number, yy: number, q: number): Vec3 =>
      deep ? at(mid + w, yy, c - out * e + out * q) : at(c - out * e + out * q, yy, mid + w);
    const yy = y + 0.66 * h;
    cable(
      o,
      [put(-0.1, yy, 0), put(-0.07, yy - 0.05, 0.03), put(0.07, yy - 0.05, 0.03), put(0.1, yy, 0)],
      0.011,
      PAINTS.rope,
      4,
    );
  }
};

/** A moulded case in `rgb`: a lid proud of its body, ribs, latches toward `front` (1 or -1 along z, or x when deep). */
export const casing = (
  o: Steps,
  at: At,
  [x0, z0, x1, z1]: number[],
  y: number,
  h: number,
  rgb: number[],
  front = 1,
) => {
  const deep = z1 - z0 > x1 - x0;
  const e = 0.01;
  const lid = y + h * 0.68;
  const dim = rgb.map(v => v * 0.8);
  block(o, at, [x0 + e, y, z0 + e], [x1 - e, lid, z1 - e], flat(rgb), 0.015, deep);
  block(o, at, [x0, lid + 0.008, z0], [x1, y + h, z1], flat(rgb.map(v => v * 1.12)), 0.022, deep);
  const [a, b] = deep ? [z0, z1] : [x0, x1];
  const c = (deep ? (front > 0 ? x1 : x0) : front > 0 ? z1 : z0) + front * 0.004;
  const put = (u: number, yy: number, q = 0): Vec3 => (deep ? at(c + q, yy, u) : at(u, yy, c + q));
  const side: Vec3 = deep ? [0, 0, 1] : [1, 0, 0];
  for (const k of [0.1, 0.9]) {
    bar(
      o,
      put(a + (b - a) * k, y + 0.03, -front * 0.012),
      put(a + (b - a) * k, lid, -front * 0.012),
      side,
      0.025,
      0.012,
      flat(dim),
      0,
    );
  }
  for (const k of [0.3, 0.7]) {
    const u = a + (b - a) * k;
    bar(o, put(u, lid - 0.06), put(u, lid + 0.06), side, 0.022, 0.012, flat(PAINTS.steel), 0);
  }
  const m = (a + b) / 2;
  bar(
    o,
    put(m - 0.09, lid - 0.09, front * 0.012),
    put(m + 0.09, lid - 0.09, front * 0.012),
    [0, 1, 0],
    0.014,
    0.01,
    flat(PAINTS.dark),
    0,
  );
};

/** A shell on its base at (x, z), `h` m tall and `r` round: its copper band, its yellow one, a lifting plug. */
export const shell = (
  o: Steps,
  at: At,
  [x, y, z]: Vec3,
  r: number,
  h: number,
  rgb = PAINTS.olive,
) => {
  turned(
    o,
    at(x, y, z),
    at(x, y + h, z),
    [
      [0, 0.86 * r],
      [0.13, 0.94 * r],
      [0.14, 1.02 * r],
      [0.19, 1.02 * r],
      [0.2, r],
      [0.6, r],
      [0.61, r],
      [0.66, 0.97 * r],
      [0.68, 0.95 * r],
      [0.82, 0.66 * r],
      [0.9, 0.38 * r],
      [0.91, 0.42 * r],
      [1, 0.3 * r],
    ],
    [
      [0.14, rgb],
      [0.19, PAINTS.brass],
      [0.61, rgb],
      [0.66, PAINTS.band],
      [0.9, rgb],
      [1, PAINTS.steel],
    ],
    9,
  );
};

/** A pallet over [x0, z0, x1, z1] on the floor, 0.13 m high: bearers along x, boards across. */
export const pallet = (o: Steps, at: At, [x0, z0, x1, z1]: number[], s: number) => {
  for (const k of [0.06, 0.5, 0.94]) {
    const z = z0 + (z1 - z0) * k;
    plank(o, at(x0, 0.045, z), at(x1, 0.045, z), [0, 0, 1], 0.045, 0.055, CRATE.batten, s, 0.006);
  }
  const n = Math.round((x1 - x0) / 0.15);
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
    plank(
      o,
      at(x, 0.115, z0),
      at(x, 0.115, z1),
      [1, 0, 0],
      0.056,
      0.013,
      CRATE.light,
      s + i + 1,
      0,
    );
  }
};
