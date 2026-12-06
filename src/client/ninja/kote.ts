// The ninja's forearm guards (the user, 2026-12-06: more detail, in the spirit of Japanese kote,
// one set with his shoulder pads). In place of the bracer armor() cut out of his forearm's skin
// before, and of its size and taper (bracer()): three long lames of forged steel round the forearm,
// each lapping over the one toward the wrist with a rolled, lighter lower edge as the pads' lames
// (pads.ts), a raised rolled rim at the wrist and at the elbow end; the pads' braided cords in the
// team's colour bind each lame to the next on the back of the forearm (lacing.ts); two thin
// leather straps round it, each closed by a small steel buckle toward the thumb, its end tucked
// past it.
//
// Built once a level of detail and build, in the right forearm's frame at rest: the wrist joint at
// the origin, y up the forearm, +x out of its back, -z toward the thumb (the arm hanging); the left
// one mirrored. Rigid on the forearm: the sleeve under it moves under it by under 4 mm at its elbow
// end in a full bend, and the guard stands 5 mm or more off it.
import { TAU } from '../../shared/physics';
import { FORGED, STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { HOLE, LACE_DARK, LACE_SHADE, PUNCHED, lacing } from './lacing';
import { RIM } from './pads';
import { once, rod } from './parts';
import type { Lod } from './parts';

/**
 * The guard, metres. The old bracer's outer face round the forearm, measured on the man's: `r0` at
 * `at` up from the wrist, growing `grow` a metre up the forearm, its inner side (toward the body)
 * `inner` flatter, a little oval. Then where the lowest lame's face lies against it (`clear`: the
 * three lames' faces straddle it, so the guard keeps its size and taper; the user, 2026-12-06),
 * how far each lame's face swells in its middle (`swell`), each lame's span up the forearm (each
 * laps over the one under it), how far a lame stands over the one under it (`step`), a lame's
 * rolled lower edge's width and height (`roll`), the wrist's and the elbow's rims' (`wrist`,
 * `elbow`), how deep their inner walls go under the guard's face, wrist and elbow (`sink`), and how
 * far a dark lining runs on from each inside, to close the view into the gap over the sleeve
 * (`lining`); the straps' heights, their
 * width and thickness, the buckles' angle round from the back toward the thumb; the cords' angles
 * across the back (as arcs at `R`); and her guard's size round the arm against his (`fem`: her
 * bracer is that much slimmer, as long).
 */
export const KOTE = {
  r0: 0.0415,
  at: 0.07,
  grow: 0.093,
  inner: 0.004,
  clear: -0.0013,
  swell: 0.0006,
  lames: [
    [0.066, 0.124],
    [0.114, 0.172],
    [0.162, 0.224],
  ],
  step: 0.0013,
  roll: [0.0045, 0.0009],
  wrist: [0.006, 0.0022],
  elbow: [0.007, 0.0028],
  sink: [0.0035, 0.0075],
  lining: [0.016, 0.022],
  straps: [0.093, 0.194],
  strap: [0.008, 0.0011],
  buckle: -0.85,
  cords: [-0.004, 0.004],
  R: 0.05,
  fem: 0.87,
};

/** Its steel: the pads' near black (PAD), so the armour reads as one set. */
const STEEL = [0.14, 0.14, 0.15];
/** The straps' leather: dark brown, matte. */
export const LEATHER = [0.09, 0.058, 0.036];
/** The linings' shade of the steel: dark, matte. */
const LINED = 0.45;
/** Sides round the forearm, far to close. */
const SIDES = [8, 16, 28];

/** The bracer's outer face's radius `y` up the forearm, `a` round it from its back. */
export const bracer = (y: number, a: number) =>
  KOTE.r0 + KOTE.grow * (y - KOTE.at) - KOTE.inner * ((1 - Math.cos(a)) / 2) ** 2;

/** A point of a profile: up the forearm, out over the bracer's face, its shade (from 1 up: steel, lighter toward RIM). */
type P = [y: number, dr: number, shade: number];

/** Lame `i`'s profile up the forearm, from the foot of its lower edge's wall to its top: coarser by `lod`. */
export const lame = (i: number, lod: Lod): P[] => {
  const [b, t] = KOTE.lames[i];
  const face = KOTE.clear + i * KOTE.step;
  // Its lower edge's wall goes in under the lame it laps, or the wrist's under the bracer's edge.
  const foot = i ? face - KOTE.step - 0.0003 : KOTE.clear - KOTE.sink[0];
  const [w, h] = i ? KOTE.roll : KOTE.wrist;
  const lit = RIM;
  const low: P[] =
    lod == 2
      ? [
          [b, foot, lit * 0.8],
          [b, face + 0.45 * h, lit],
          [b + 0.12 * w, face + 0.9 * h, lit],
          [b + 0.35 * w, face + h, 1.6],
          [b + 0.65 * w, face + 0.7 * h, 1.25],
          [b + w, face, 1],
        ]
      : lod
        ? [
            [b, foot, lit * 0.8],
            [b, face + 0.6 * h, lit],
            [b + 0.35 * w, face + h, 1.5],
            [b + w, face, 1],
          ]
        : [
            [b, foot, lit * 0.8],
            [b, face + h, lit],
            [b + w, face, 1],
          ];
  // The wrist's rim lined inside, from up the forearm down to its wall.
  if (!i && lod) {
    low.unshift([b + KOTE.lining[0], foot, LINED]);
  }
  if (i < KOTE.lames.length - 1) {
    // Its top under the next lame: no edge shows.
    return [...low, [(b + w + t) / 2, face + KOTE.swell, 1], [t, face, 1]];
  }
  const [we, he] = KOTE.elbow;
  const top: P[] =
    lod == 2
      ? [
          [t - we, face, 1],
          [t - 0.65 * we, face + 0.7 * he, 1.25],
          [t - 0.35 * we, face + he, 1.6],
          [t - 0.12 * we, face + 0.9 * he, lit],
          [t, face + 0.45 * he, lit],
          [t, KOTE.clear - KOTE.sink[1], lit * 0.8],
        ]
      : lod
        ? [
            [t - we, face, 1],
            [t - 0.35 * we, face + he, 1.5],
            [t, face + 0.6 * he, lit],
            [t, KOTE.clear - KOTE.sink[1], lit * 0.8],
          ]
        : [
            [t - we, face, 1],
            [t, face + he, lit],
            [t, KOTE.clear - KOTE.sink[1], lit * 0.8],
          ];
  // The elbow's rim lined inside, from its wall on down the forearm.
  return [
    ...low,
    [(b + w + t - we) / 2, face + KOTE.swell, 1],
    ...top,
    ...(lod ? [[t - KOTE.lining[1], KOTE.clear - KOTE.sink[1], LINED] as P] : []),
  ];
};

/** The far guard's profile: the wrist's rim, each lame's step up, the elbow's rim. */
const far = (): P[] => {
  const { lames, clear, step, sink, wrist, elbow, roll } = KOTE;
  const [[y0], [b1], [b2, t]] = lames;
  return [
    [y0, clear - sink[0], RIM * 0.8],
    [y0, clear + wrist[1], RIM],
    [b1, clear, 1],
    [b1, clear + step + roll[1], RIM],
    [b2, clear + step, 1],
    [b2, clear + 2 * step + roll[1], RIM],
    [t, clear + 2 * step + elbow[1], RIM],
    [t, clear - sink[1], RIM * 0.8],
  ];
};

/** How far the guard's outermost face stands over the bracer `y` up the forearm (lame()'s, close). */
export const faceAt = (y: number) => {
  let best = -1;
  KOTE.lames.forEach(([b, t], i) => {
    if (y < b || y > t) {
      return;
    }
    // Its outer face, foot left out: up the forearm, the higher of two points at one height.
    const ps = lame(i, 2).slice(1);
    for (let k = 0; k + 1 < ps.length; k++) {
      const [p, q] = [ps[k], ps[k + 1]];
      if (y >= p[0] && y <= q[0]) {
        const f = q[0] > p[0] ? (y - p[0]) / (q[0] - p[0]) : 1;
        best = Math.max(best, p[1] + (q[1] - p[1]) * f);
      }
    }
  });
  return best;
};

/** A vertex into `out`: position, normal, `rgb` and its layer. */
const vertex = (out: number[], p: Vec3, n: Vec3, rgb: number[], layer: number) =>
  out.push(p[0], p[1], p[2], n[0], n[1], n[2], rgb[0], rgb[1], layer, rgb[2]);

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (v: Vec3): Vec3 => {
  const k = Math.hypot(...v) || 1;
  return [v[0] / k, v[1] / k, v[2] / k];
};
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** A point `y` up the forearm, `r` from its axis, `a` round from its back. */
const at = (y: number, r: number, a: number): Vec3 => [r * Math.cos(a), y, r * Math.sin(a)];

/**
 * A sweep round the forearm through the angles `as` (closed round when they go all the way): at
 * each, the profile `prof(a, j)` over the bracer's face; smooth normals along and round it, out of
 * the guard. Each point's tone from its shade by `tone`.
 */
const sweep = (
  out: number[],
  as: number[],
  prof: (a: number, j: number) => P[],
  tone: (shade: number) => [number[], number],
  closed = false,
) => {
  const g = as.map((a, j) => prof(a, j).map(([y, dr]) => at(y, bracer(y, a) + dr, a)));
  const shades = as.map((a, j) => prof(a, j).map(p => p[2]));
  const [J, K] = [as.length, g[0].length];
  const pick = (j: number, k: number) =>
    g[closed ? (j + J) % J : Math.min(Math.max(j, 0), J - 1)][Math.min(Math.max(k, 0), K - 1)];
  const normal = (j: number, k: number) =>
    unit(cross(sub(pick(j, k + 1), pick(j, k - 1)), sub(pick(j + 1, k), pick(j - 1, k))));
  const n = g.map((row, j) => row.map((_, k) => normal(j, k)));
  const corner = (j: number, k: number) => {
    const jj = closed ? j % J : j;
    const [rgb, l] = tone(shades[jj][k]);
    return { p: g[jj][k], n: n[jj][k], rgb, l };
  };
  for (let j = 0; j < (closed ? J : J - 1); j++) {
    for (let k = 0; k + 1 < K; k++) {
      const [a, b, c, d] = [corner(j, k), corner(j, k + 1), corner(j + 1, k + 1), corner(j + 1, k)];
      for (const [u, v, w] of [
        [a, b, c],
        [a, c, d],
      ]) {
        // Wound to face its normals' way.
        const f = cross(sub(v.p, u.p), sub(w.p, u.p));
        const s = add3(u.n, v.n, w.n);
        for (const q of dot(f, s) < 0 ? [u, w, v] : [u, v, w]) {
          vertex(out, q.p, q.n, q.rgb, q.l);
        }
      }
    }
  }
};
const add3 = (a: Vec3, b: Vec3, c: Vec3): Vec3 => [
  a[0] + b[0] + c[0],
  a[1] + b[1] + c[1],
  a[2] + b[2] + c[2],
];

/** Steel by its shade: under 1 matte (its hidden walls), from 1 up forged and lighter. */
const steel = (shade: number): [number[], number] => [
  STEEL.map(c => c * shade),
  shade >= 1 ? FORGED : -1,
];

/** The right forearm's guard at rest, `band` the cords' colour (the team's). */
const make = (lod: Lod, band: number[]) => {
  const out: number[] = [];
  const n = SIDES[lod];
  const round = Array.from({ length: n }, (_, j) => (j * TAU) / n);
  if (!lod) {
    // Far, one band (a far runner's every vertex counts, soldier.kit.test.ts): its rims and the
    // lames' steps, no rolled edges.
    sweep(out, round, far, steel, true);
    return out;
  }
  KOTE.lames.forEach((_, i) => sweep(out, round, () => lame(i, lod), steel, true));
  // The straps: thin leather bands round it, their edges rounded.
  const [sw, st] = KOTE.strap;
  const leather = (shade: number): [number[], number] => [LEATHER.map(c => c * shade), -1];
  const strap = (ys: number, f: number, w: number, t: number): P[] =>
    lod == 2
      ? [
          [ys - w / 2, f - 0.0003, 0.7],
          [ys - w / 2, f + t * 0.6, 0.85],
          [ys - w / 2 + 0.0008, f + t, 1],
          [ys + w / 2 - 0.0008, f + t, 1],
          [ys + w / 2, f + t * 0.6, 0.85],
          [ys + w / 2, f - 0.0003, 0.7],
        ]
      : [
          [ys - w / 2, f - 0.0003, 0.8],
          [ys - w / 2, f + t, 1],
          [ys + w / 2, f + t, 1],
          [ys + w / 2, f - 0.0003, 0.8],
        ];
  for (const ys of KOTE.straps) {
    sweep(out, round, () => strap(ys, faceAt(ys), sw, st), leather, true);
  }
  if (lod < 2) {
    return out;
  }
  // Each strap's end, out of its buckle and on over the strap toward the back, to a rounded point.
  const B = KOTE.buckle;
  for (const ys of KOTE.straps) {
    const f = faceAt(ys) + st;
    const r = bracer(ys, B) + f;
    const len = 0.016;
    const as = Array.from({ length: 9 }, (_, j) => B + 0.004 / r + ((j / 8) * len) / r);
    sweep(
      out,
      as,
      (_, j) => {
        const k = j / 8;
        const hw = sw * 0.36 * Math.sqrt(Math.max(1 - Math.max(k - 0.75, 0) / 0.25, 0)) || 1e-5;
        return strap(ys, f, 2 * hw, st * 0.9);
      },
      leather,
    );
    // The buckle: a small frame of steel rods round the strap, its prong across it to the hole.
    const o: Vec3 = [Math.cos(B), 0, Math.sin(B)];
    const along: Vec3 = [-Math.sin(B), 0, Math.cos(B)];
    const c = at(ys, r + 0.0009, B);
    const [hx, hy, wd] = [0.0042, sw / 2 + 0.0014, 0.0012];
    const corner = (u: number, v: number): Vec3 => [
      c[0] + along[0] * u * hx,
      c[1] + v * hy,
      c[2] + along[2] * u * hx,
    ];
    const ring: Vec3[] = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    const bright = STEEL.map(v => v * 1.7);
    ring.forEach((p, k) => rod(out, 1, p, ring[(k + 1) % 4], o, wd, bright, FORGED));
    rod(out, 1, corner(-1, 0), corner(1.15, 0), o, wd * 0.7, bright, FORGED);
  }
  // The cords binding each lame to the next across the back, as the pads' (lacing()): in the
  // pads' frame x runs down the forearm, y out of it and z across, an arc at KOTE.R.
  const quad = (p: Vec3[], shade: number) => {
    const q = p.map(([x, h, z]) => at(-x, h, z / KOTE.R));
    const nn = unit(cross(sub(q[2], q[0]), sub(q[1], q[3])));
    const rgb = shade == HOLE ? PUNCHED : band.map(v => v * LACE_SHADE[+(shade == LACE_DARK)]);
    for (const k of [0, 2, 1, 0, 3, 2]) {
      vertex(out, q[k], nn, rgb, -1);
    }
  };
  lacing(
    (x, z) => bracer(-x, z / KOTE.R) + faceAt(-x),
    i => (i < KOTE.lames.length ? -KOTE.lames[i][0] : undefined),
    quad,
    KOTE.cords,
  );
  return out;
};

/**
 * The guards on the forearms, right then left, at rest in each forearm's frame (the wrist joint at
 * the origin): `lod` 0 far, 1 near, 2 close (and the own view), her slimmer (`build`), the cords in
 * `band`. Made once each.
 */
export const kote = (lod: Lod, build: number, band: number[]): [number[], number[]] =>
  [1, -1].map(side =>
    once(`kote ${lod} ${build} ${band} ${side}`, () => {
      const v = make(lod, band);
      const k = build ? KOTE.fem : 1;
      for (let i = 0; i < v.length; i += STRIDE) {
        // Her slimmer round the arm; the left mirrored.
        v[i] *= k * side;
        v[i + 2] *= k;
        const nn = unit([(v[i + 3] / k) * side, v[i + 4], v[i + 5] / k]);
        [v[i + 3], v[i + 4], v[i + 5]] = nn;
      }
      if (side < 0) {
        // Mirrored: each triangle wound the other way.
        for (let i = 0; i < v.length; i += 3 * STRIDE) {
          for (let e = 0; e < STRIDE; e++) {
            const t = v[i + STRIDE + e];
            v[i + STRIDE + e] = v[i + 2 * STRIDE + e];
            v[i + 2 * STRIDE + e] = t;
          }
        }
      }
      return v;
    }),
  ) as [number[], number[]];
