// Landfall's buggy, its hull (the user, 2026-11-28: an armoured buggy): a closed tub narrower than
// the track, its wheels standing clear outside it, lofted through sections from the tail to the
// nose. A dark rocker low down, the doors and the bonnet painted in the team's colour, the
// shoulders in brushed steel, the engine deck behind; open on top along the cabin (cabin.ts covers
// it). In the body's frame (rover/mesh.ts P()): the team's colour in `t`, the rest in `o`.
// Rounded since 2026-12-19 (the user: no square surface): each section's rocker chamfered, its
// doors bowed, its shoulders a curve, its bonnet and deck crowned; the ends roll in to their
// plates; the skins smooth-shaded within each band, a hard line between bands as a panel's seam.
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { P, panel } from '../rover/mesh';
import { skin } from '../shape/sweep';
import { lerp } from '../shape/vec';
import type { End } from './constants';
import {
  BACK_A,
  BELLY,
  BELT,
  BELT_W,
  BRUSHED,
  CROWN,
  DARK,
  DOOR_BOW,
  DOOR_STEPS,
  DOOR_TALL,
  END_STEPS,
  NOSE_END,
  IRON,
  PAINT,
  SCREEN_A,
  SHOULDER_STEPS,
  STEEL,
  SWELL,
  TAIL_END,
} from './constants';

/** Where the rocker meets the door. */
const MID = -0.12;

/** A station along the hull: ahead, then half width and height at its bottom, shoulder and top. */
export type Station = [number, number, number, number, number, number, number];

/** The hull's stations from the tail to the nose; along the cabin its top is the beltline. */
export const STATIONS: Station[] = [
  [-1.75, 0.6, -0.38, 0.68, 0.12, 0.56, 0.24],
  [BACK_A, 0.72, -0.47, BELT_W + 0.02, 0.31, BELT_W, BELT],
  [SCREEN_A, 0.68, -0.47, BELT_W + 0.02, 0.31, BELT_W, BELT],
  [1.45, 0.56, -0.47, 0.7, 0.16, 0.58, 0.24],
  [1.75, 0.54, -0.44, 0.64, 0.05, 0.5, 0.13],
  [2.02, 0.5, -0.36, 0.56, -0.07, 0.44, -0.02],
];

/** The station at `a` ahead, each number between its two neighbours' (held past the ends). */
const station = (a: number): Station => {
  for (let k = 0; k + 1 < STATIONS.length; k++) {
    const [p, q] = [STATIONS[k], STATIONS[k + 1]];
    if (a <= q[0] || k + 2 === STATIONS.length) {
      const f = Math.max(0, Math.min(1, (a - p[0]) / (q[0] - p[0])));
      return p.map((v, i) => lerp(v, q[i], f)) as Station;
    }
  }
  return STATIONS[0];
};

/** The bonnet's or the deck's edge height at `a` ahead (the beltline along the cabin). */
export const top = (a: number): number => station(a)[6];

/** The crown's lift over the top's edge, `x` right of the middle on a top `wt` half wide. */
const crown = (x: number, wt: number) => CROWN * (1 - Math.min(1, (x / wt) ** 2));

/** The bonnet's or the deck's height at `a` ahead, `x` right of the middle: crowned. */
export const surface = (a: number, x: number): number => {
  const s = station(a);
  return s[6] + crown(x, s[5]);
};

/** The door's outside `x` (as a positive half width) at height `y`, `a` ahead: where its seams lie. */
export const door = (a: number, y: number): number => {
  const [pts, bands] = half(station(a), 2);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [[x0, y0], [x1, y1]] = [pts[i], pts[i + 1]];
    if (bands[i] !== 'top' && y >= y0 && y <= y1) {
      return -lerp(x0, x1, (y - y0) / (y1 - y0));
    }
  }
  return station(a)[3];
};

/** What each stretch round a section's left half is, bottom up. */
export type Band = 'rocker' | 'door' | 'shoulder' | 'top';

/**
 * A station's left half at a level of detail, from the belly's edge up to the middle of the top,
 * as [right, up], and the band of the stretch from each point to the next.
 */
export const half = (
  [, wb, yb, ws, ys, wt, yt]: Station,
  level: number,
): [[number, number][], Band[]] => {
  const wm = wb + ((ws - wb) * (MID - yb)) / (ys - yb);
  // The belly's chamfer, its upper edge left out far off (the rocker slopes in to the belly).
  const pts: [number, number][] = [
    [wb - BELLY, yb],
    ...(level ? [[wb + ((ws - wb) * BELLY) / (ys - yb), yb + BELLY] as [number, number]] : []),
    [wm, MID],
  ];
  const bands: Band[] = pts.slice(1).map(() => 'rocker');
  // The door: a curve from the rocker's line to the shoulder, bowed out at its middle (less on a
  // door lower than DOOR_TALL, as the nose's).
  const d = DOOR_STEPS[level];
  const bow = [(wm + ws) / 2 + 2 * DOOR_BOW * Math.min(1, (ys - MID) / DOOR_TALL), (MID + ys) / 2];
  for (let k = 1; k <= d + 1; k++) {
    const u = k / (d + 1);
    const [p, q, r] = [(1 - u) ** 2, 2 * u * (1 - u), u * u];
    pts.push([p * wm + q * bow[0] + r * ws, p * MID + q * bow[1] + r * ys]);
    bands.push('door');
  }
  // The shoulder: a curve from the door's top to the top's edge, swollen from the old chamfer
  // toward the square corner it cut.
  const c = [lerp((ws + wt) / 2, ws, SWELL), lerp((ys + yt) / 2, yt, SWELL)];
  const n = SHOULDER_STEPS[level];
  for (let k = 1; k <= n + 1; k++) {
    const u = k / (n + 1);
    const [p, q, r] = [(1 - u) ** 2, 2 * u * (1 - u), u * u];
    pts.push([p * ws + q * c[0] + r * wt, p * ys + q * c[1] + r * yt]);
    bands.push('shoulder');
  }
  // The crowned top in to the middle.
  for (const f of level ? [0.55, 0] : [0]) {
    pts.push([wt * f, yt + crown(wt * f, wt)]);
    bands.push('top');
  }
  return [pts.map(([x, y]) => [-x, y]), bands];
};

/**
 * A station's whole ring at a level of detail, `a` ahead: its left half up to the top's middle,
 * then the right half down, mirrored; drawn in `plan` m at its widest and `tuck` m at its top and
 * bottom toward the section's middle, its points `tumble` m back (toward `-dir`) at its top and
 * bottom from its middle height.
 */
export const ring = (
  s: Station,
  level = 0,
  a = s[0],
  plan = 0,
  tuck = 0,
  tumble = 0,
  dir = 1,
): Vec3[] => {
  const [left] = half(s, level);
  const ys = left.map(p => p[1]);
  const [lo, hi] = [Math.min(...ys), Math.max(...ys)];
  const [yc, hh] = [(lo + hi) / 2, (hi - lo) / 2];
  const w = Math.max(...left.map(p => -p[0]));
  const pts = left.map(([x, y]): Vec3 => {
    const v = (y - yc) / hh;
    return P(x * (1 - plan / w), yc + v * (hh - tuck), a - dir * tumble * v * v);
  });
  return [
    ...pts,
    ...pts
      .slice(0, -1)
      .map(([x, y, z]): Vec3 => [-x, y, z])
      .reverse(),
  ];
};

/** The end plate's place ahead at height `y` on an end rolled in as `e` (`dir` 1 the nose, -1 the tail). */
export const endAt = (s: Station, e: End, dir: number, y: number): number => {
  const [left] = half(s, 2);
  const ys = left.map(p => p[1]);
  const [lo, hi] = [Math.min(...ys), Math.max(...ys)];
  const v = (y - (lo + hi) / 2) / ((hi - lo) / 2 - e.tuck);
  return s[0] - dir * e.tumble * v * v;
};

/** The hull's rings from the tail to the nose at a level, each end rolled in to its plate. */
export const rings = (level: number): Vec3[][] => {
  const [tail, nose] = [STATIONS[0], STATIONS[STATIONS.length - 1]];
  const n = END_STEPS[level] + 1;
  const roll = (s: Station, dir: number, e: End) =>
    Array.from({ length: n + 1 }, (_, k) => {
      // Far off, the end ring alone; else a quarter round from the full section to the plate.
      const q = n ? ((k / n) * Math.PI) / 2 : Math.PI / 2;
      const [b, i] = [1 - Math.sin(q), 1 - Math.cos(q)];
      return ring(s, level, s[0] - dir * e.back * b, e.plan * i, e.tuck * i, e.tumble * i, dir);
    });
  return [
    ...roll(tail, -1, TAIL_END).reverse(),
    ...STATIONS.slice(1, -1).map(s => ring(s, level)),
    ...roll(nose, 1, NOSE_END),
  ];
};

/** A brushed band's streaks: a fixed shade per stretch round it, so every buggy is brushed alike. */
const shade = (k: number) => 1 + 0.22 * (((k * 0.618034) % 1) - 0.5);

/**
 * The smooth skin over the stretches i0 to i1 round `rs` (rings marching to the nose), facing out
 * (in when `inside`), each stretch coloured `rgb(its index round the ring)`.
 */
const band = (
  o: number[],
  rs: Vec3[][],
  i0: number,
  i1: number,
  rgb: (k: number) => number[],
  inside = false,
) => {
  const from = o.length;
  skin(
    o,
    rs.map(r => r.slice(i0, i1 + 1)),
    () => [0, 0, -1, 0],
    false,
    !inside,
  );
  // skin() writes two triangles a stretch, ring pair after ring pair: each takes its stretch's colour.
  const per = i1 - i0;
  const tri = 3 * STRIDE;
  for (let i = from, k = 0; i < o.length; i += tri, k++) {
    const [r, g, b, l = -1] = rgb(i0 + (Math.floor(k / 2) % per));
    for (let j = i; j < i + tri; j += STRIDE) {
      [o[j + 6], o[j + 7], o[j + 8], o[j + 9]] = [r, g, l, b];
    }
  }
};

/** Appends the hull at a level of detail (0 far, 1 mid, 2 near). */
export const hull = (o: number[], t: number[], level: number): void => {
  const [left, bands] = half(STATIONS[0], level);
  const rs = rings(level);
  const m = left.length;
  // The ring's last index; the right's point i mirrors the left's last - i.
  const last = 2 * m - 2;
  const span = (b: Band) => [bands.indexOf(b), bands.lastIndexOf(b) + 1];
  const steel = (k: number) => BRUSHED.map(v => v * (level ? shade(k) : 1));
  for (const [b, to, rgb] of [
    ['rocker', o, () => IRON],
    ['door', t, () => PAINT],
    ['shoulder', o, steel],
  ] as [Band, number[], (k: number) => number[]][]) {
    const [i0, i1] = span(b);
    band(to, rs, i0, i1, rgb);
    band(to, rs, last - i1, last - i0, rgb);
  }
  // The top across the middle, on the engine deck and on the bonnet; along the cabin it is open.
  const [i0] = span('top');
  const open = rs.findIndex(r => Math.abs(-r[0][2] - BACK_A) < 1e-9);
  band(t, rs.slice(0, open + 1), i0, last - i0, () => PAINT);
  band(t, rs.slice(open + 1), i0, last - i0, () => PAINT);

  // The plates closing the ends, strip by strip across: the tail's dark; the nose's grille low
  // (front.ts puts its bars), painted across the doors' height, steel above.
  const plate = (r: Vec3[], to: Vec3, look: (b: Band) => [number[], number[]]) => {
    for (let i = 0; i + 1 < m; i++) {
      const [out, rgb] = look(bands[i]);
      const q = [r[i], r[i + 1], r[last - i - 1], r[last - i]];
      panel(out, i + 2 < m ? q : [q[0], q[1], q[3]], rgb, to);
    }
  };
  plate(rs[0], [0, 0, 1], () => [o, IRON]);
  plate(rs[rs.length - 1], [0, 0, -1], b =>
    b === 'rocker' ? [o, DARK] : b === 'door' ? [t, PAINT] : [o, BRUSHED],
  );
  // The floor under the crew.
  panel(
    o,
    [
      P(-0.7, -0.44, BACK_A),
      P(0.7, -0.44, BACK_A),
      P(0.68, -0.44, SCREEN_A),
      P(-0.68, -0.44, SCREEN_A),
    ],
    STEEL,
    [0, 1, 0],
  );
  if (!level) {
    return;
  }
  // Inside, seen through the side windows: the hull's sides dark, the dash and the bulkhead behind the seats.
  const cabin = rs.slice(open, open + 2);
  const [, edge] = span('shoulder');
  band(o, cabin, 0, edge, () => DARK, true);
  band(o, cabin, last - edge, last, () => DARK, true);
  const [back, front] = cabin;
  panel(o, [front[0], front[edge], front[last - edge], front[last]], DARK, [0, 0, 1]);
  panel(o, [back[0], back[edge], back[last - edge], back[last]], DARK, [0, 0, -1]);
};
