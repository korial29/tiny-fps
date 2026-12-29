// The fallen trunks of the gorge and the clearing as bodies and shots meet them: a row of boxes along each (outside.data.ts TRUNKS).
import { TEX } from '../types';
import type { Brush } from '../world';
import { TRUNKS } from './outside.data';

/** The boxes' length along a trunk, metres. */
const PIECE = 0.7;

export const trunkBrushes = (): Brush[] =>
  TRUNKS.flatMap(({ at: [x, z], y, way, len, r, up = 0 }) => {
    const n = Math.round(len / PIECE);
    const [c, s] = [Math.cos(way), Math.sin(way)];
    const half = len / n / 2;
    // Half the box over a piece that lies askew: its length and its width along each axis, the corners off.
    const [dx, dz] = [
      half * Math.abs(c) + 0.8 * r * Math.abs(s),
      half * Math.abs(s) + 0.8 * r * Math.abs(c),
    ];
    return Array.from({ length: n }, (_, i): Brush => {
      const t = (i + 0.5) * (len / n) - len / 2;
      return {
        min: [x + c * t - dx, y + up * t, z + s * t - dz],
        max: [x + c * t + dx, y + up * t + 1.9 * r, z + s * t + dz],
        top: TEX.ROCK,
        side: TEX.ROCK,
        ghost: true,
      };
    });
  });
