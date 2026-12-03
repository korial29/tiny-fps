// Landfall's buggy, its hull (the user, 2026-11-28: an armoured buggy): a closed tub narrower than
// the track, its wheels standing clear outside it, lofted through sections from the tail to the
// nose. A dark rocker low down, the doors and the bonnet painted in the team's colour, the
// shoulders in brushed steel, the engine deck behind; open on top along the cabin (cabin.ts covers
// it). In the body's frame (rover/mesh.ts P()): the team's colour in `t`, the rest in `o`.
import { add, mix, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { P, panel } from '../rover/mesh';
import { BACK_A, BELT, BELT_W, BRUSHED, DARK, IRON, PAINT, SCREEN_A, STEEL } from './constants';

/** Where the rocker meets the door. */
const MID = -0.12;

/** A station along the hull: ahead, then half width and height at its bottom, shoulder and top. */
type Station = [number, number, number, number, number, number, number];

/** The hull's stations from the tail to the nose; along the cabin its top is the beltline. */
export const STATIONS: Station[] = [
  [-1.75, 0.6, -0.38, 0.68, 0.12, 0.56, 0.24],
  [BACK_A, 0.72, -0.47, BELT_W + 0.02, 0.31, BELT_W, BELT],
  [SCREEN_A, 0.68, -0.47, BELT_W + 0.02, 0.31, BELT_W, BELT],
  [1.45, 0.56, -0.47, 0.7, 0.16, 0.58, 0.24],
  [1.75, 0.54, -0.44, 0.64, 0.05, 0.5, 0.13],
  [2.02, 0.5, -0.36, 0.56, -0.07, 0.44, -0.02],
];

/** The bonnet's or the deck's top at `a` ahead (the beltline along the cabin). */
export const top = (a: number): number => {
  for (let k = 0; k + 1 < STATIONS.length; k++) {
    const [p, q] = [STATIONS[k], STATIONS[k + 1]];
    if (a <= q[0]) {
      return p[6] + ((q[6] - p[6]) * (a - p[0])) / (q[0] - p[0]);
    }
  }
  return STATIONS[STATIONS.length - 1][6];
};

/** A station's ring: bottom, rocker line, shoulder and top on the left, then the same on the right, mirrored. */
export const ring = ([a, wb, yb, ws, ys, wt, yt]: Station): Vec3[] => {
  const wm = wb + ((ws - wb) * (MID - yb)) / (ys - yb);
  const left: Vec3[] = [P(-wb, yb, a), P(-wm, MID, a), P(-ws, ys, a), P(-wt, yt, a)];
  return [...left, ...left.map(([x, y, z]): Vec3 => [-x, y, z]).reverse()];
};

const centre = (ps: Vec3[]): Vec3 => ps.reduce(add).map(v => v / ps.length) as Vec3;

/** The streaks per brushed panel at each level of detail. */
const STREAKS = [1, 3, 6];

/**
 * A brushed panel [a, b, c, d] facing `to`, cut from a-b to d-c into strips a shade apart from
 * each other: the brushing's streaks along d - a, big enough to read at a vehicle's distance (the
 * shader's TWILL brushes too finely to show past a metre, on the world's place: it would slide
 * over a buggy driving by).
 */
export const streaks = (
  o: number[],
  [a, b, c, d]: Vec3[],
  rgb: number[],
  to: Vec3,
  level: number,
) => {
  const n = STREAKS[level];
  for (let k = 0; k < n; k++) {
    const [u, v] = [k / n, (k + 1) / n];
    // A fixed shade per strip, so every buggy is brushed alike.
    const f = n > 1 ? 1 + 0.22 * (((k * 0.618034) % 1) - 0.5) : 1;
    const shade = rgb.map((x, i) => (i < 3 ? x * f : x));
    panel(o, [mix(a, b, u), mix(a, b, v), mix(d, c, v), mix(d, c, u)], shade, to);
  }
};

/** Appends the hull at a level of detail (0 far, 1 mid, 2 near). */
export const hull = (o: number[], t: number[], level: number): void => {
  const rings = STATIONS.map(ring);
  // Its faces round a ring: rocker, door, shoulder, top, shoulder, door, rocker, belly.
  const looks: [number[], number[]][] = [
    [o, IRON],
    [t, PAINT],
    [o, BRUSHED],
    [t, PAINT],
    [o, BRUSHED],
    [t, PAINT],
    [o, IRON],
  ];
  for (let k = 0; k + 1 < rings.length; k++) {
    const [a, b] = [rings[k], rings[k + 1]];
    const mid = centre([...a, ...b]);
    // Along the cabin, from the engine deck to the windscreen, the top is open.
    const open = STATIONS[k][0] === BACK_A;
    looks.forEach(([to, rgb], i) => {
      if (open && i === 3) {
        return;
      }
      const face = [a[i], a[i + 1], b[i + 1], b[i]];
      const out = sub(mix(face[0], face[2], 0.5), mid);
      if (rgb === BRUSHED) {
        streaks(to, face, rgb, out, level);
      } else {
        panel(to, face, rgb, out);
      }
    });
  }
  // The tail's end, dark, and the nose's: the grille low (front.ts puts its bars), plate above.
  const [tail, nose] = [rings[0], rings[rings.length - 1]];
  panel(o, [tail[0], tail[3], tail[4], tail[7]], IRON, [0, 0, 1]);
  panel(t, [nose[1], nose[2], nose[5], nose[6]], PAINT, [0, 0, -1]);
  panel(o, [nose[2], nose[3], nose[4], nose[5]], BRUSHED, [0, 0, -1]);
  panel(o, [nose[0], nose[1], nose[6], nose[7]], DARK, [0, 0, -1]);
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
  const [back, front] = [rings[1], rings[2]];
  for (const i of [0, 1, 2, 4, 5, 6]) {
    panel(o, [back[i], back[i + 1], front[i + 1], front[i]], DARK, [i < 3 ? 1 : -1, 0, 0]);
  }
  panel(o, [front[0], front[3], front[4], front[7]], DARK, [0, 0, 1]);
  panel(o, [back[0], back[3], back[4], back[7]], DARK, [0, 0, -1]);
};
