// The neck of the Hunter's bare head (the user, 2026-12-23): a column in the body's own hide, its
// colours and its round spots (marine.ts), from the bust's skin (bust.ts) into the jaw.
import { STRIDE, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { bell } from '../../shape/bell';
import { ease, span } from '../../shape/ease';
import { grid } from '../../shape/grid';
import { gridNormals } from '../../shape/normal';
import { neg } from '../../shape/vec';
import { APPLE, CORD, LEAN, NECK, NECK_SPOTS, NECK_TURN } from '../data/face';
import { headHide, spots } from './hide';
import { HEAD_AHEAD, HEAD_RISE } from '../constants';

/** The neck's rings at the height `y`: half width, ahead, behind, smoothed through NECK. */
const ringOf = (y: number) => {
  const last = NECK.length - 1;
  let k = 0;
  while (k < last - 1 && NECK[k + 1][0] < y) {
    k++;
  }
  const [b, c] = [NECK[k], NECK[k + 1]];
  const h = c[0] - b[0];
  const t = (y - b[0]) / h;
  /** The slope at the ring `i`, from its neighbours. */
  const slope = (i: number, n: number) => {
    const [p, q] = [NECK[Math.max(i - 1, 0)], NECK[Math.min(i + 1, last)]];
    return ((q[n] - p[n]) / (q[0] - p[0])) * h;
  };
  return [1, 2, 3].map(
    n =>
      b[n] * (1 - t) ** 2 * (1 + 2 * t) +
      slope(k, n) * t * (1 - t) ** 2 +
      c[n] * t ** 2 * (3 - 2 * t) -
      slope(k + 1, n) * t ** 2 * (1 - t),
  );
};

/** The neck's hide `a` radians from the front at the height `y`. */
const neckAt = (a: number, y: number): Vec3 => {
  const [w, front, back] = ringOf(y);
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const t = Math.min(1, Math.max(0, (y - CORD.from[1]) / (CORD.to[1] - CORD.from[1])));
  const past = Math.abs(a) - CORD.from[0] - (CORD.to[0] - CORD.from[0]) * t ** 0.85;
  const r =
    1 / Math.hypot(s / w, c / (c > 0 ? front : back)) +
    CORD.out * bell(past, CORD.wide) * ease(t * 4) * ease((1 - t) * 4) +
    APPLE.out * bell(a, APPLE.turn) * bell(y - APPLE.y, APPLE.high);
  return [r * s, y, -r * c - HEAD_AHEAD * span(y, LEAN[0], LEAN[1]) ** 1.15];
};

/** The neck into `out`, in the body's hide. */
export function neck(out: number[], lod: 0 | 1) {
  const sides = lod ? 48 : 16;
  const [low, mid, top] = [NECK[0][0], NECK_TURN[1], NECK[NECK.length - 1][0]];
  const half = lod ? 14 : 4;
  const at = Array.from({ length: 2 * half + 1 }, (_, i) => {
    // A row at NECK_TURN's middle, where its two bands meet.
    const y = i <= half ? low + ((mid - low) * i) / half : mid + ((top - mid) * (i - half)) / half;
    return Array.from({ length: sides + 1 }, (_, j) =>
      neckAt((j / sides) * 2 * Math.PI - Math.PI, y),
    );
  });
  const normals = gridNormals(at).map(row => row.map(neg));
  normals.forEach(n => {
    n[0] = n[sides] = unit([0, n[0][1] + n[sides][1], n[0][2] + n[sides][2]]);
  });
  const skin: number[] = [];
  grid(skin, 2 * half, sides, (i, j) => {
    const p = at[i][j];
    return [p, normals[i][j], headHide(p, normals[i][j])[0] as Vec3];
  });
  for (let i = 0; i < skin.length; i++) {
    out.push(skin[i]);
  }
  if (lod) {
    const faces: [number, number][] = [];
    for (let i = 0; i < skin.length; i += 3 * STRIDE) {
      faces.push([
        i,
        NECK_SPOTS * headHide(skin.slice(i, i + 3) as Vec3, skin.slice(i + 3, i + 6) as Vec3)[1],
      ]);
    }
    out.push(...spots(skin, faces));
  }
}

/** The share of the neck's upper bone at the fitted height `y` in the band `k`: chest to neck, neck to head. */
export const neckShare = (y: number, k: number) => {
  const [from, to] = [NECK_TURN[k], NECK_TURN[k + 1]].map(v => v + HEAD_RISE);
  return Math.min(1, Math.max(0, (y - from) / (to - from)));
};
