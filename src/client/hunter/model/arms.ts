import { STRIDE, TWILL, unit } from '../../mesh';
import { wristBlade } from '../../katana/wrist';
import { WRIST_LIFT, WRIST_UP, silver } from '../constants';
import type { Model } from './types';
import { part } from './surface';

export function cuffs(m: Model) {
  const { parts } = m;
  // Cut the cuffs from the forearm surface. Only the dorsal ridge stands
  // proud; the sides and palm side keep the arm's natural taper.
  const forearms = parts['Marine anatomy'];
  for (const side of [1, -1]) {
    part(m, side > 0 ? 'Blade cuff' : 'Left bracer');
    for (let i = 0; i < forearms.length; i += 3 * STRIDE) {
      const y0 = forearms[i + 1],
        y1 = forearms[i + STRIDE + 1],
        y2 = forearms[i + 2 * STRIDE + 1];
      if (
        side * forearms[i] < 0.28 ||
        Math.max(y0, y1, y2) < 0.884 ||
        Math.min(y0, y1, y2) > 1.093
      ) {
        continue;
      }
      let face = [0, 1, 2].map(k => forearms.slice(i + k * STRIDE, i + k * STRIDE + 6));
      for (const bound of [0.884, 1.093]) {
        const polygon: number[][] = [];
        for (let j = 0; j < face.length; j++) {
          const a = face[j],
            b = face[(j + 1) % face.length];
          if (bound === 0.884 ? a[1] >= bound : a[1] <= bound) {
            polygon.push(a);
          }
          if ((a[1] - bound) * (b[1] - bound) < 0) {
            const t = (bound - a[1]) / (b[1] - a[1]);
            polygon.push(a.map((v, k) => v + t * (b[k] - v)));
          }
        }
        face = polygon;
      }
      for (let j = 2; j < face.length; j++) {
        for (const v of [face[0], face[j - 1], face[j]]) {
          const n = unit([v[3], v[4], v[5]]);
          const dorsal = Math.max(0, side * n[0]) ** 4;
          // Clear of the hide's spots, which are flat.
          const offset = 0.0045 + (side > 0 ? 0.014 + WRIST_LIFT : 0.014) * dorsal;
          m.out.push(
            v[0] + n[0] * offset,
            v[1] + n[1] * offset,
            v[2] + n[2] * offset,
            ...n,
            silver[0],
            silver[1],
            TWILL,
            silver[2],
          );
        }
      }
    }
  }
}

export function bladeMount(m: Model) {
  const { lod } = m;
  part(m, 'Wrist blade');
  const twin = wristBlade(lod);
  for (let i = 0; i < twin.length; i += STRIDE) {
    m.out.push(
      0.392 + WRIST_LIFT + twin[i] * 0.86,
      0.884 + WRIST_UP + twin[i + 1] * 0.86,
      twin[i + 2] * 0.86,
      twin[i + 3],
      twin[i + 4],
      twin[i + 5],
      ...twin.slice(i + 6, i + STRIDE),
    );
  }
}
