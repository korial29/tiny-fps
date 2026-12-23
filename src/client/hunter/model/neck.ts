// The neck of the Hunter's bare head (the user, 2026-12-23: he had none, his chin on the yoke), in his
// hide, from the shoulders into the jaw, and the yoke cut down to a low collar round its foot.
import { STRIDE, mix, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { bell } from '../../shape/bell';
import { ease } from '../../shape/ease';
import { grid } from '../../shape/grid';
import { gridNormals } from '../../shape/normal';
import { neg } from '../../shape/vec';
import { HIDE, leather, stature } from '../constants';
import { APPLE, COLLAR, CORD, NECK, NECK_STRIPES, NECK_TURN, SKIN, SKIN_SHADE } from '../data/face';
import { yokeLine } from '../marine';
import { stripes } from './face';
import { HEAD_RISE } from './fit';
import { part, sweep } from './surface';
import type { Model } from './types';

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

/** How far up the cords the height `y` is, 0 to 1, and how far past them the turn `a` is. */
const cordAt = (a: number, y: number) => {
  const t = Math.min(1, Math.max(0, (y - CORD.from[1]) / (CORD.to[1] - CORD.from[1])));
  return [t, Math.abs(a) - CORD.from[0] - (CORD.to[0] - CORD.from[0]) * t ** 0.85];
};

/** The neck's hide `a` radians from the front at the height `y`, `off` it. */
const neckAt = (a: number, y: number, off = 0): Vec3 => {
  const [w, front, back] = ringOf(y);
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const [t, past] = cordAt(a, y);
  const r =
    1 / Math.hypot(s / w, c / (c > 0 ? front : back)) +
    CORD.out * bell(past, CORD.wide * (1 + 0.5 * t)) * ease((1.02 - t) * 5) -
    CORD.hollow * bell(past - 0.42, 0.2) * bell(t - 0.35, 0.3) +
    APPLE.out * bell(a, APPLE.turn) * bell(y - APPLE.y, APPLE.high) +
    off;
  return [r * s, y, -r * c];
};

/** The neck into `out`: grey under the jaw, the body's olive at its foot, its stripes. */
export function neck(out: number[], lod: 0 | 1) {
  const sides = lod ? 64 : 16;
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
  grid(out, 2 * half, sides, (i, j) => {
    const p = at[i][j];
    // The back in the dreadlocks' shade, the grey coming down from the jaw.
    const c = mix(HIDE, mix(SKIN, SKIN_SHADE, 0.35), 0.8 * ease((p[1] - 1.595) / 0.075));
    // Shade under the jaw, in the hollows behind the cords and between them, for the muscles to read.
    const [t, past] = cordAt((j / sides) * 2 * Math.PI - Math.PI, p[1]);
    const dark =
      0.45 * ease((p[1] - 1.61) / 0.05) * ease((0.02 - p[2]) / 0.06) +
      0.5 * bell(past - 0.45, 0.2) * bell(t - 0.35, 0.35) +
      0.35 * bell(past + 0.5, 0.2) * bell(t - 0.45, 0.3) +
      0.3 * ease((p[2] - 0.05) / 0.08);
    return [p, normals[i][j], mix(c, SKIN_SHADE, Math.min(0.75, dark))];
  });
  stripes(out, lod, NECK_STRIPES, neckAt);
}

/** The necklace's cord from where the match's goes under the yoke, round the nape, into `m`. */
export function napeCord(m: Model) {
  part(m, 'Nape cord');
  const n = m.lod ? 20 : 8;
  const path = Array.from({ length: n + 1 }, (_, i): Vec3 => {
    const u = (2 * i) / n - 1;
    if (Math.abs(u) === 1) {
      return [u * 0.125, 1.87 - HEAD_RISE, -0.011];
    }
    // From beside the neck back and up on it.
    return neckAt(Math.sign(u) * Math.PI - u * 1.45, 1.638 - 0.016 * u * u, 0.003);
  });
  sweep(
    m,
    path,
    path.map(() => 0.0035),
    m.lod ? 6 : 4,
    leather,
  );
}

/** The share of the neck's upper bone at the fitted height `y` in the band `k`: chest to neck, neck to head. */
export const neckShare = (y: number, k: number) => {
  const [from, to] = [NECK_TURN[k], NECK_TURN[k + 1]].map(v => v + HEAD_RISE);
  return Math.min(1, Math.max(0, (y - from) / (to - from)));
};

/** The yoke's triangles `v` cut down to a low collar, its upper edge laid on the skin as its lower. */
export const lowCollar = (v: number[]): number[] => {
  const out: number[] = [];
  const high = (p: number[]) => p[1] / stature - yokeLine(p[0]);
  /** The polygon `poly` where `far` is not negative. */
  const cut = (poly: number[][], far: (p: number[]) => number) =>
    poly.flatMap((a, i) => {
      const b = poly[(i + 1) % poly.length];
      const [da, db] = [far(a), far(b)];
      const t = da / (da - db);
      return [
        ...(da >= 0 ? [a] : []),
        ...(da >= 0 !== db >= 0 ? [a.map((x, k) => x + (b[k] - x) * t)] : []),
      ];
    });
  for (let i = 0; i < v.length; i += 3 * STRIDE) {
    const tri = [0, 1, 2].map(k => v.slice(i + k * STRIDE, i + (k + 1) * STRIDE));
    const rim = COLLAR - 0.006;
    for (const part of [
      cut(tri, p => rim - high(p)),
      cut(
        cut(tri, p => high(p) - rim),
        p => COLLAR - high(p),
      ),
    ]) {
      const laid = part.map(p => {
        // Down into the skin over the rim's last millimetres.
        const lift = 0.01 * Math.max(0, (high(p) - rim) / (COLLAR - rim));
        return p.map((x, k) => (k < 3 ? x - lift * p[k + 3] : x));
      });
      for (let k = 2; k < laid.length; k++) {
        out.push(...laid[0], ...laid[k - 1], ...laid[k]);
      }
    }
  }
  return out;
};
