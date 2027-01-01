// The Hunter's bare head in the body's hide (the user, 2026-12-23; its shape after his face on the HUD): one sculpted
// skin from under the jaw to the crown, its sockets, nose, cheeks and open mouth pushed into it, the
// brow's and the cheeks' stripes laid on it.
import { mix, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { bell } from '../../shape/bell';
import { ease, span } from '../../shape/ease';
import { grid } from '../../shape/grid';
import { gridNormals } from '../../shape/normal';
import { neg, pow } from '../../shape/vec';
import { HIDE_LIGHT, HIDE_SPOT } from '../constants';
import {
  BLOTCH,
  BUMPS,
  COLUMNS,
  EYE,
  FURROWS,
  GUM,
  HOLLOW,
  MOUTH,
  NOSE,
  RINGS,
  ROUND,
  SCALP,
  SEAT,
  SHADE,
  SOCKET,
  STRIPES,
  THROAT,
} from '../data/face';
import { headHide } from './hide';

/** The ring of the skull between RINGS' `k` and the next, `t` of the way: height, half width, ahead, behind. */
const ringAt = (k: number, t: number) => {
  const at = (i: number) => RINGS[Math.min(Math.max(i, 0), RINGS.length - 1)];
  const [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
  return [0, 1, 2, 3].map(
    i =>
      b[i] +
      0.5 *
        t *
        (c[i] -
          a[i] +
          t * (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i] + t * (3 * (b[i] - c[i]) + d[i] - a[i]))),
  );
};
/** A point of the sculpture where it sits on the neck, in the build space (SEAT). */
export const seated = ([x, y, z]: Vec3): Vec3 => [
  x * SEAT.size[0],
  SEAT.at + SEAT.lift + (y - SEAT.chin) * SEAT.size[1],
  SEAT.back + z * SEAT.size[2],
];
/** The first ring of the face proper, over the jaw's underside: heights rise from there. */
const CHIN = 2;
/** The ring at the height `y`, on the face. */
const ringOf = (y: number) => {
  let k = CHIN;
  while (k < RINGS.length - 2 && RINGS[k + 1][0] < y) {
    k++;
  }
  let [lo, hi] = [0, 1];
  for (let n = 0; n < 12; n++) {
    const mid = (lo + hi) / 2;
    if (ringAt(k, mid)[0] < y) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return ringAt(k, lo);
};
/** The plain skull's point on a ring, `a` radians from the front towards his right. */
const round = ([y, w, front, back]: number[], a: number): Vec3 => [
  Math.max(w, 0) * pow(Math.sin(a), 2 / ROUND),
  y,
  -Math.max(Math.cos(a) > 0 ? front : back, 0) * pow(Math.cos(a), 2 / ROUND),
];
/** The skull's point at the height `y`, `a` radians from the front. */
export const skullAt = (y: number, a: number) => round(ringOf(y), a);

/** The scalp's height over (x, z), in the sculpture, down to its widest ring. */
export const topAt = (x: number, z: number) => {
  let [lo, hi] = [1.85, RINGS[RINGS.length - 1][0]];
  for (let n = 0; n < 14; n++) {
    const y = (lo + hi) / 2;
    const [, w, front, back] = ringOf(y);
    const d = z < 0 ? front : back;
    if ((Math.abs(x) / w) ** ROUND + (Math.abs(z) / d) ** ROUND < 1) {
      lo = y;
    } else {
      hi = y;
    }
  }
  return lo;
};

/** Where (x, y) lies on the eye's slant: along it (-1 inner corner, 1 outer) and across, in its half sizes. */
export const eyeAt = (x: number, y: number) => {
  const [[ax, ay], [bx, by]] = [EYE.inner, EYE.outer];
  const long = Math.hypot(bx - ax, by - ay) / 2;
  const [ux, uy] = [(bx - ax) / 2 / long, (by - ay) / 2 / long];
  const [dx, dy] = [x - (ax + bx) / 2, y - (ay + by) / 2];
  return [(dx * ux + dy * uy) / long, (dy * ux - dx * uy) / EYE.open];
};
/** How far in the socket (x, y) is: 1 in its middle, 0 out of it. */
const hollow = (x: number, y: number) => {
  const [u, v] = eyeAt(x, y);
  return ease((1.25 - Math.hypot(u / HOLLOW.long, v / HOLLOW.high)) / 0.5);
};
/** (x, y) from the mouth's middle, in its half sizes: under 1 inside. */
export const lips = (x: number, y: number) => {
  const u = Math.abs(x) / MOUTH.wide;
  return Math.hypot(u, (y - MOUTH.y + MOUTH.droop * u * u) / MOUTH.high);
};

/** How deep (x, y) lies in the FURROWS, metres: fading out at their ends. */
const furrow = (x: number, y: number) =>
  FURROWS.reduce((most, [ax, ay, bx, by, w, deep]) => {
    const [dx, dy] = [bx - ax, by - ay];
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    const off = Math.hypot(x - ax - t * dx, y - ay - t * dy);
    return Math.max(most, deep * bell(off, w) * (0.35 + 0.65 * Math.sin(Math.PI * t)));
  }, 0);

/** A point of the skull pushed into the face's features; `whole` leaves out the mouth and the sockets. */
const sculpt = ([px, y, pz]: Vec3, ahead: number, whole = false): Vec3 => {
  const x = Math.abs(px);
  let out = 0;
  let side = 0;
  for (const [bx, by, rx, ry, h] of BUMPS) {
    const k = h * bell(x - bx, rx) * bell(y - by, ry);
    out += k;
    side += bx > 0.08 ? k : 0;
  }
  // The nose, from the bridge out to its tip, then under it back to the lip.
  const down = span(y, NOSE.top, NOSE.tip);
  const under = ease((y - NOSE.tip + 0.017) / 0.014);
  out +=
    NOSE.out *
    bell(x, NOSE.wide * (0.75 + 0.35 * down)) *
    (0.25 * ease(down * 4) + 0.75 * down ** 1.4) *
    under;
  out -= furrow(x, y);
  if (!whole) {
    out -= HOLLOW.deep * hollow(x, y);
    out -= MOUTH.deep * ease((1.02 - lips(x, y)) / 0.3);
    // The lips curl back off the teeth: a lifted rim round the opening.
    out += 0.005 * bell(lips(x, y) - 1.25, 0.22);
  }
  const k = ease(ahead * 2.2);
  return [px + Math.sign(px) * side * 0.8 * k, y, pz - out * k];
};
/** The hide at the height `y`, `a` radians from the front, `out` off it, its mouth and sockets filled. */
const hideAt = (a: number, y: number, out = 0): Vec3 => {
  const ring = ringOf(y);
  const p = sculpt(round(ring, a), Math.cos(a), true);
  const n = unit([p[0] / ring[1] ** 2, 0, p[2] / ring[2] ** 2]);
  return [p[0] + out * n[0], y, p[2] + out * n[2]];
};
/** The face's surface at (x, y) ahead, its mouth and sockets filled: where the eyes, brow and teeth sit. */
export const faceAt = (x: number, y: number, out = 0): Vec3 =>
  hideAt(Math.asin(Math.min(1, Math.abs(x) / ringOf(y)[1]) ** (ROUND / 2)) * Math.sign(x), y, out);

/** The stripes into `out`: leaves a hair over the hide, their edges sharp where its own vertices would blur them. */
export function stripes(out: number[], lod: 0 | 1) {
  const n = lod ? 10 : 4;
  for (const [a0, y0, a1, y1, w] of STRIPES) {
    for (const s of [1, -1]) {
      const at = Array.from({ length: n + 1 }, (_, i) =>
        [-1, 0, 1].map(v => {
          const t = i / n;
          const wide = w * v * (1 - t) ** 0.7 * (0.55 + 0.45 * ease(t * 5));
          // Across the leaf: up on the cheeks, aside on the brow, whose stripes stand.
          const up = Math.abs(a1 - a0) > 0.3 || !a0;
          const a = a0 + (a1 - a0) * t + (up ? 0 : wide / 0.13);
          return hideAt(
            s * a,
            y0 + (y1 - y0) * t + (up ? wide + 0.004 * Math.sin(3 * t) : 0),
            0.0014,
          );
        }),
      );
      grid(out, n, 2, (i, j) => [at[i][j], unit([at[i][j][0], 0, at[i][j][2]]), HIDE_SPOT]);
    }
  }
}

/** The hide's colour at `p`, its normal `n`, `ahead` the cosine of its turn from the front: the body's. */
const paint = (p: Vec3, n: Vec3, ahead: number): Vec3 => {
  const [px, y, z] = p;
  const x = Math.abs(px);
  let c = headHide(seated(p), n, BLOTCH)[0] as Vec3;
  /** Darker by `k`, down to SHADE. */
  const shade = (k: number) => (c = c.map(v => v * (1 - k * (1 - SHADE))) as Vec3);
  // Lighter on the cheekbones, the bridge of the nose and the chin, as on the pecs.
  c = mix(
    c,
    HIDE_LIGHT,
    0.25 * bell(x - 0.08, 0.022) * bell(y - 1.772, 0.02) +
      0.35 * bell(x, 0.012) * bell(y - 1.79, 0.025) +
      0.3 * bell(x, 0.034) * bell(y - 1.61, 0.016),
  );
  shade(0.6 * bell(x - 0.083, 0.026) * bell(y - 1.7, 0.03));
  // The scalp behind the temples up to the crown.
  c = mix(c, SCALP, ease((0.05 - ahead) / 0.35) * 0.85);
  c = mix(c, SCALP, ease((y - 1.905) / 0.012));
  if (ahead > 0) {
    shade(110 * furrow(x, y));
    c = mix(c, SOCKET, ease(hollow(x, y) * 1.8));
    const q = lips(x, y);
    shade(ease((1.5 - q) / 0.3));
    c = mix(c, GUM, ease((1.16 - q) / 0.12));
    c = mix(c, THROAT, ease((0.98 - q) / 0.25));
  }
  return z > 0 ? mix(c, SCALP, 0.5) : c;
};

/** Whether the triangle round `p` of the sculpted hide takes the body's round spots: all but the eyes, the nose, the lips, the scalp and the slim chin's edge, which a spot stands off. */
export const spotted = ([x, y, z]: Vec3) => {
  const turn = Math.atan2(Math.abs(x), -z);
  return y > 1.6 && y < 1.9 && turn < 1.75 && turn > 0.4 && hollow(x, y) < 0.05 && lips(x, y) > 1.9;
};

/** The head's hide into `out`: finer round the front than behind. */
export function skull(out: number[], lod: 0 | 1) {
  const turns = [0];
  for (const [n, step] of COLUMNS) {
    const m = lod ? n : Math.ceil(n / 2);
    for (let i = 0; i < m; i++) {
      turns.push(turns[turns.length - 1] + (step * n) / m);
    }
  }
  const end = turns[turns.length - 1];
  const half = turns.map(a => (a / end) * Math.PI * (1 - 0.35 * (1 - a / end)));
  const cols = [
    ...half
      .slice(1)
      .map(a => -a)
      .reverse(),
    ...half,
  ];
  const rows: number[][] = [ringAt(0, 0)];
  for (let k = 1; k < RINGS.length; k++) {
    const n = lod ? RINGS[k][4] : Math.ceil(RINGS[k][4] / 2);
    for (let i = 1; i <= n; i++) {
      rows.push(ringAt(k - 1, i / n));
    }
  }
  const at = rows.map((ring, i) =>
    cols.map(a => (i < 3 ? round(ring, a) : sculpt(round(ring, a), Math.cos(a)))),
  );
  const normals = gridNormals(at).map(row => row.map(neg));
  // The seam behind, whose normals gridNormals() takes from one side only.
  normals.forEach(n => {
    const both = unit([0, n[0][1] + n[n.length - 1][1], n[0][2] + n[n.length - 1][2]]);
    n[0] = n[n.length - 1] = both;
  });
  grid(out, rows.length - 1, cols.length - 1, (i, j) => [
    at[i][j],
    normals[i][j],
    paint(at[i][j], normals[i][j], Math.cos(cols[j])),
  ]);
}
