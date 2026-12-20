// The Dictator's belt, sun, stole and beard (dictator/data.ts): each made once per level of detail
// round its joint's rest place (wear.ts REST_AT), in that joint's frame.
import { GILT, WEAVE } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J } from '../rig';
import { section, skin } from '../shape/sweep';
import { BEARD, BEARD_LAYER, BELT, COLOR, STOLE } from './data';
import { shell } from './surface';
import type { Paint } from './surface';
import { REST_AT, cellsOf } from './wear';

const gold: Paint = () => [COLOR.gold, GILT];

/** The rest point `p` made relative to the joint `j`. */
const from = (j: number) => {
  const o = REST_AT[j];
  return (p: Vec3): Vec3 => [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
};

/**
 * A sun facing ahead (-z) at `c` (relative to its joint): a disc of radius `r` whose rim runs out
 * into `n` rays to `R`, a little domed, `thick` deep.
 */
export const sun = (o: number[], c: Vec3, r: number, R: number, n: number, lod: number) => {
  const ray = (t: number) => {
    const s = Math.abs((((t * n) / (2 * Math.PI)) % 1) - 0.5) * 2;
    return r + (R - r) * Math.max(0, s * 1.6 - 0.6);
  };
  shell(
    o,
    (u, v) => {
      const t = u * 2 * Math.PI;
      const k = v * ray(t);
      return [
        c[0] + k * Math.sin(t),
        c[1] + k * Math.cos(t),
        c[2] - 0.35 * r * (1 - v * v) * (v < 0.5 ? 1 : 0.6),
      ];
    },
    Math.max(n * (lod > 2 ? 4 : 2), 12),
    cellsOf(4, lod),
    0.006,
    gold,
    gold,
    gold,
    true,
  );
};

/** The belt at his waist and the sun on its buckle, on the pelvis (BELT). */
export const belt = (lod: number): number[] => {
  const o: number[] = [];
  const B = BELT;
  const at = from(J.PELVIS);
  const rim = B.rim / (B.high - B.low);
  shell(
    o,
    (u, v) => {
      const t = u * 2 * Math.PI;
      return at([B.r[0] * Math.sin(t), B.high + (B.low - B.high) * v, B.z - B.r[1] * Math.cos(t)]);
    },
    cellsOf(36, lod),
    cellsOf(4, lod),
    0.008,
    (_u, v) => (v < rim || v > 1 - rim ? [COLOR.gold, GILT] : [COLOR.leather, -1]),
    () => [COLOR.leather, -1],
    gold,
    true,
  );
  sun(o, at([0, (B.low + B.high) / 2, B.z - B.r[1] - 0.006]), B.sun, B.rays, B.points, lod);
  return o;
};

/** The front of his chest at the height `y` (STOLE.front, between its points). */
const front = (y: number) => {
  const F = STOLE.front;
  for (let i = 1; i < F.length; i++) {
    if (y >= F[i][0]) {
      const k = (y - F[i][0]) / (F[i - 1][0] - F[i][0]);
      return F[i][1] + (F[i - 1][1] - F[i][1]) * Math.min(1, k);
    }
  }
  return F[F.length - 1][1];
};

/** The stole's two bands down his chest and the sun between them, on the chest (STOLE). */
export const stole = (lod: number): number[] => {
  const o: number[] = [];
  const S = STOLE;
  const at = from(J.CHEST);
  for (const side of [-1, 1]) {
    const f = (u: number, v: number): Vec3 => {
      // Over the shoulder at its top (v under 0.12), then down the chest.
      const over = Math.max(0, 1 - v / 0.12);
      const y = S.top + (S.low - S.top) * v + 0.05 * over * over;
      const x = side * (S.x[0] + (S.x[1] - S.x[0]) * v + 0.03 * over) + (u - 0.5) * S.w;
      const curve = 0.006 * (1 - 4 * (u - 0.5) ** 2);
      return at([x, y, front(y) - S.off - curve + 0.09 * over * over]);
    };
    const face: Paint = u => (u < 0.1 || u > 0.9 ? [COLOR.gold, GILT] : [COLOR.crimson, WEAVE]);
    shell(
      o,
      f,
      cellsOf(6, lod),
      cellsOf(22, lod),
      0.006,
      face,
      () => [COLOR.lining, WEAVE],
      gold,
      side > 0,
    );
    // A small sun at each band's end.
    sun(
      o,
      at([side * S.x[1], S.low + 0.05, front(S.low + 0.05) - S.off - 0.008]),
      0.014,
      0.024,
      8,
      lod,
    );
  }
  const [y, r, R, ahead] = S.medal;
  sun(o, at([0, y, front(y) - S.off - ahead]), r, R, 16, lod);
  return o;
};

/** His pointed beard, on the head (BEARD): grey strands on the hair layer, root to tip. */
export const beard = (lod: number): number[] => {
  const o: number[] = [];
  const at = from(J.HEAD);
  const n = lod > 2 ? 18 : lod ? 12 : 8;
  const [top, tip] = [BEARD[0][0], BEARD[BEARD.length - 1][0]];
  const rings = BEARD.map(([y, w, f, b]) =>
    section(at([0, y, (f + b) / 2]), [1, 0, 0], [0, 0, -1], w, (b - f) / 2, n),
  );
  skin(o, rings, p => {
    const t = (REST_AT[J.HEAD][1] + p[1] - top) / (tip - top);
    const [r, g, b] = COLOR.grey.map(c => c * (0.85 + 0.25 * t));
    return [r, g, BEARD_LAYER[0] + (BEARD_LAYER[1] - BEARD_LAYER[0]) * t, b];
  });
  return o;
};
