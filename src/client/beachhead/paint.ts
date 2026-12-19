// The landing's concrete (docs/ASSAULT.md): TEX.CONCRETE, its texture laid along the face a vertex's
// normal turns to, in metres, as stone() lays the rock's; `light` its shade.
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import type { Paint } from '../shape/sweep';

/**
 * A Paint (shape/sweep.ts) of concrete of light `light`, `dark` at the foot (under `foot` + 0.6 m),
 * its texture `size` m a repeat (the main session, 2026-12-19: the 1 m panel grid read as tiles on
 * the seawall; larger panels).
 */
export const concrete =
  (light: number, foot = -Infinity, dark = 0.75, size = 1): Paint =>
  (p: Vec3, n: Vec3) => {
    const [ax, ay, az] = n.map(Math.abs);
    const [u, v] = ay > Math.max(ax, az) ? [p[0], p[2]] : ax > az ? [p[2], p[1]] : [p[0], p[1]];
    const k = p[1] < foot + 0.6 ? dark + (1 - dark) * Math.max((p[1] - foot) / 0.6, 0) : 1;
    return [u / size, v / size, TEX.CONCRETE, light * k];
  };

/** A Paint of one flat colour (layer -1, lit). */
export const flat =
  (rgb: number[]): Paint =>
  () => [rgb[0], rgb[1], -1, rgb[2]];

/** Paints again with `paint` the vertices of `o` from the float `from` on (a lathe's or a rod's, made in a flat colour). */
export const repaint = (o: number[], from: number, paint: Paint) => {
  for (let i = from; i < o.length; i += 10) {
    const c = paint([o[i], o[i + 1], o[i + 2]], [o[i + 3], o[i + 4], o[i + 5]]);
    [o[i + 6], o[i + 7], o[i + 8], o[i + 9]] = c;
  }
};
