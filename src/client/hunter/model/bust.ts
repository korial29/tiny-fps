// The Hunter's bust under his bare head (the user, 2026-12-23: a neck in keeping with the body): the
// body's own skin and spots, its wide stump gone inside the neck (neck.ts), its net carried on over
// the shoulders where the match's yoke covers them, up to a thin hem.
import { STRIDE, WEAVE, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { ease } from '../../shape/ease';
import { grid } from '../../shape/grid';
import { gridNormals } from '../../shape/normal';
import { whole } from '../../shape/slices';
import { stature, strap } from '../constants';
import { BUST, COLLAR, HEM } from '../data/face';
import { net, yokeLift, yokeLine } from './net';
import { part, sweep } from './surface';
import type { Model } from './types';

/** The mesh `v` flattened as the shoulders are (BUST), the stump's own vertices sunk in the neck. */
const settled = (v: number[], stump = false) => {
  const out = v.slice();
  for (let i = 0; i < v.length; i += STRIDE) {
    const [x, y, z] = [v[i], v[i + 1], v[i + 2]];
    const r = Math.hypot(x, z);
    const k = BUST.flat * ease((BUST.near + BUST.fade - r) / BUST.fade);
    if (y <= BUST.from || !k) {
      continue;
    }
    if (stump && y > BUST.stump) {
      [out[i], out[i + 1], out[i + 2]] = [x / 2, BUST.from, z / 2];
      continue;
    }
    out[i + 1] = y - k * (y - BUST.from);
    const n = unit([v[i + 3], v[i + 4] / (1 - k), v[i + 5]]);
    [out[i + 3], out[i + 4], out[i + 5]] = n;
  }
  return out;
};

/** The skin under the yoke's triangles `v`: yoke()'s lift taken off. */
const under = (v: number[]) => {
  const out = v.slice();
  for (let i = 0; i < v.length; i += STRIDE) {
    for (let n = 0; n < 4; n++) {
      const lift = yokeLift(out[i + 1] / stature - yokeLine(out[i]));
      for (let k = 0; k < 3; k++) {
        out[i + k] = v[i + k] - lift * v[i + 3 + k];
      }
    }
  }
  return out;
};

/** How high the topmost of the triangles of `meshes` is over (x, z). */
const topOver = (meshes: number[][]) => (x: number, z: number) => {
  let top = -Infinity;
  for (const v of meshes) {
    for (let i = 0; i < v.length; i += 3 * STRIDE) {
      const [a, b, c] = [i, i + STRIDE, i + 2 * STRIDE];
      const d = (v[b + 2] - v[c + 2]) * (v[a] - v[c]) + (v[c] - v[b]) * (v[a + 2] - v[c + 2]);
      const u = ((v[b + 2] - v[c + 2]) * (x - v[c]) + (v[c] - v[b]) * (z - v[c + 2])) / d;
      const w = ((v[c + 2] - v[a + 2]) * (x - v[c]) + (v[a] - v[c]) * (z - v[c + 2])) / d;
      if (u >= 0 && w >= 0 && u + w <= 1) {
        top = Math.max(top, u * v[a + 1] + w * v[b + 1] + (1 - u - w) * v[c + 1]);
      }
    }
  }
  return top;
};

/** The parts of the match's Hunter `parts` that change under his bare `neck`, at the level `lod`. */
export function bust(
  parts: Record<string, number[]>,
  neck: number[],
  lod: 0 | 1 | 2,
): Record<string, number[]> {
  const skin = settled(parts['Marine anatomy'], true);
  if (!lod) {
    return { 'Marine anatomy': skin };
  }
  const shoulders = settled(under(parts['Yoke']), true);
  const faces = Array.from(
    { length: shoulders.length / (3 * STRIDE) },
    (_, i) => i * 3 * STRIDE,
  ).filter(i => shoulders[i + 1] > BUST.from - 0.1);
  const m: Model = { lod, parts: {}, out: [] };
  const top = topOver([shoulders]);
  // The net's hem: a cord's width flat on the skin, on the chest's bones as the yoke was.
  part(m, 'Yoke');
  const [sides, rows] = [56, 1];
  const at = Array.from({ length: rows + 1 }, (_, i) =>
    Array.from({ length: sides + 1 }, (_, j): Vec3 => {
      const a = (j / sides) * 2 * Math.PI;
      const q = 1 + (COLLAR.band * i) / rows;
      const [x, z] = [COLLAR.wide * q * Math.sin(a), -COLLAR.deep * q * Math.cos(a)];
      return [x, top(x, z) + COLLAR.off, z];
    }),
  );
  const up = gridNormals(at).map(row => row.map(n => (n[1] < 0 ? (n.map(v => -v) as Vec3) : n)));
  up.forEach(n => (n[sides] = n[0]));
  grid(m.out, rows, sides, (i, j) => [at[i][j], up[i][j], HEM], WEAVE);
  // Its net, the chest's cords carried on over the shoulders; the arms' cords crowd at the top, under
  // the yoke, and stop at its edge.
  m.parts['Arm net'] = [];
  const arms = parts['Arm net'];
  for (let i = 0; i < arms.length; i += 3 * STRIDE) {
    const [x, y] = [0, 1].map(
      k => (arms[i + k] + arms[i + k + STRIDE] + arms[i + k + 2 * STRIDE]) / 3,
    );
    if (y / stature < yokeLine(x)) {
      m.parts['Arm net'].push(...arms.slice(i, i + 3 * STRIDE));
    }
  }
  m.parts['Chest net'] = parts['Chest net'].concat(
    whole(
      net(
        shoulders,
        faces,
        ([x, y, z]) => ({
          angle: Math.atan2(x, -z) / (2 * Math.PI),
          // The shoulders are nearly level at the sides: longer cords there than their height gives.
          y: y / stature + (0.4 + 8 * Math.abs(x)) * Math.max(0, y / stature - yokeLine(x)),
          collar: Math.hypot(x / COLLAR.wide, z / COLLAR.deep) - 1 - COLLAR.band / 2,
          low: 1,
        }),
        28,
        18,
      ),
    ),
  );
  // The spots stay on the skin; those of the stump go with it.
  const dots = settled(parts['Spots']);
  m.parts['Spots'] = [];
  for (let i = 0; i < dots.length; i += 12 * STRIDE) {
    if (parts['Spots'][i + 1] < BUST.stump - 0.022 || Math.hypot(dots[i], dots[i + 2]) > 0.16) {
      m.parts['Spots'].push(...dots.slice(i, i + 12 * STRIDE));
    }
  }
  // The necklace's cord down on the shoulders, and round the nape.
  const over = topOver([shoulders, neck]);
  const lace = parts['Necklace'].slice();
  for (let i = 0; i < lace.length; i += STRIDE) {
    if (lace[i + 1] > BUST.from) {
      lace[i + 1] = Math.min(lace[i + 1], over(lace[i], lace[i + 2]) + 0.004);
    }
  }
  part(m, 'Nape cord');
  const path = Array.from({ length: 21 }, (_, i): Vec3 => {
    const a = ((i / 10 - 1) * Math.PI) / 2;
    const [x, z] = [0.125 * Math.sin(a), 0.112 * Math.cos(a) - 0.011];
    return [x, over(x, z) + 0.002, z];
  });
  sweep(
    m,
    path,
    path.map(() => 0.0035),
    4,
    strap,
    WEAVE,
  );
  return { ...m.parts, 'Marine anatomy': skin, Necklace: lace };
}
