// The crossbow's bolt: a thick rod of energy, orange at its tail to bright yellow at its tip, with
// darker strokes wound round it.
import type { Lod } from '../../shape/cache';
import type { Paint } from '../../shape/sweep';
import { BOLT_HUE, BOLT_LONG, BOLT_R, FINE, WOUND } from './data';
import { turned } from './kit';

/** Its light at `t` along it (0 the tail, 1 the tip). */
const hue = (t: number) => {
  const i = Math.max(
    1,
    BOLT_HUE.findIndex(r => r[0] >= t),
  );
  const [a, b] = [BOLT_HUE[i - 1], BOLT_HUE[i]];
  const k = (t - a[0]) / (b[0] - a[0]);
  return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k);
};

export const bolt = (out: number[], lod: Lod) => {
  const n = FINE.boltRows[lod];
  const paint: Paint = p => {
    const t = Math.min(Math.max(-p[2] / BOLT_LONG, 0), 1);
    const turn = Math.sin(2 * Math.PI * WOUND[0] * t + 2 * Math.atan2(p[1], p[0]));
    const k = lod > 1 ? 1 - WOUND[1] * Math.max(turn, 0) : 1;
    const [r, g, b] = hue(t);
    return [r * k, g * k, -2, b * k];
  };
  const round = BOLT_R * 0.35;
  turned(
    out,
    [
      [0, 0],
      ...(lod ? [[BOLT_R * 0.9, 0]] : []),
      ...Array.from({ length: n + 1 }, (_, i) => [
        BOLT_R,
        0.002 + ((BOLT_LONG - round - 0.002) * i) / n,
      ]),
      ...(lod ? [[BOLT_R * 0.7, BOLT_LONG - round * 0.25]] : []),
      [0, BOLT_LONG],
    ],
    FINE.bolt[lod],
    paint,
  );
};
