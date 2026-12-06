// The towers' vertical relief, drawn only: aluminium fins on glass, concrete pilasters on concrete,
// from low down up to the crown (facade.ts). Beside anything a runner stands on (a lower roof, a
// ledge, a stair against the face) a fin stops short from its top to over a runner's head, so a body
// running along the wall never passes through one; a wall lamp lights that stretch instead.
import { TEX } from '../../shared/types';
import type { Brush } from '../../shared/world';
import { chamferOf } from './bevel';
import {
  ALONG,
  BESIDE,
  BRIGHT,
  CLEAR,
  FIN,
  FIN_IN,
  FIN_LEAST,
  LAMP,
  LAMP_ARM,
  LAMP_ARM_K,
  LAMP_GLOW,
  LAMP_PLATE,
  LAMP_PLATE_HIGH,
  LAMP_RUN,
  LAMP_SHADE,
  LAMP_SHADE_OUT,
  LAMP_UNDER,
  LAMP_UP,
  LOWEST,
  PILASTER,
  PILASTER_LIGHT,
} from './data';
import type { Face } from './facade';
import { around, crownOf, facesOf, isTower, off, point } from './facade';
import type { Out } from './parts';
import { bar, cube } from './parts';

/** The spans [y0, y1] of face f of b at s along it that are hidden in a neighbour flush on it, or kept clear over a top beside it. */
const gaps = (b: Brush, f: Face, others: Brush[], s: number): [number, number][] =>
  others.flatMap((x): [number, number][] => {
    if (x.min[f.o] > s + ALONG || x.max[f.o] < s - ALONG || x.max[1] >= b.max[1]) {
      return x.max[1] >= b.max[1] &&
        x.min[f.o] <= s &&
        x.max[f.o] >= s &&
        (f.hi ? x.min[f.a] : x.max[f.a]) == f.at
        ? [[x.min[1], x.max[1]]]
        : [];
    }
    const out = f.hi
      ? x.max[f.a] > f.at && x.min[f.a] <= f.at + BESIDE
      : x.min[f.a] < f.at && x.max[f.a] >= f.at - BESIDE;
    if (!out) {
      return [];
    }
    const flush = (f.hi ? x.min[f.a] : x.max[f.a]) == f.at && x.min[f.o] <= s && x.max[f.o] >= s;
    return [[flush ? x.min[1] : x.max[1] - 0.05, x.max[1] + CLEAR]];
  });

/** The spans of [lo, hi] left outside `cut`, none shorter than `least`. */
const keep = (lo: number, hi: number, cut: [number, number][], least: number) => {
  let spans: [number, number][] = [[lo, hi]];
  for (const [a, b] of cut) {
    spans = spans.flatMap(([p, q]): [number, number][] =>
      b <= p || a >= q
        ? [[p, q]]
        : [
            ...(a > p ? [[p, a] as [number, number]] : []),
            ...(b < q ? [[b, q] as [number, number]] : []),
          ],
    );
  }
  return spans.filter(([p, q]) => q - p >= least);
};

/** The tops of `others` a runner stands on beside face f: the lower roofs and ledges against it, as [top, s0, s1]. */
const beside = (b: Brush, f: Face, others: Brush[]) =>
  others
    .filter(
      x =>
        x.max[1] < b.max[1] - LAMP_UP - 1 &&
        x.max[1] > LOWEST &&
        (f.hi
          ? x.max[f.a] > f.at && x.min[f.a] <= f.at + 0.05
          : x.min[f.a] < f.at && x.max[f.a] >= f.at - 0.05),
    )
    .map(
      x => [x.max[1], Math.max(x.min[f.o], b.min[f.o]), Math.min(x.max[f.o], b.max[f.o])] as const,
    );

/** A wall lamp at s along face f, y high: a plate, an arm and a pale shade. */
const lamp = (out: Out, f: Face, s: number, y: number) => {
  const [p, h, k] = [LAMP_PLATE, LAMP_PLATE_HIGH, LAMP_SHADE];
  cube(out, ...off(f, s - p, s + p, y - h, y + h, 0.03));
  bar(out, point(f, s, y + 0.1, 0.03), point(f, s, y + 0.1, LAMP_ARM), LAMP_ARM_K);
  cube(
    out,
    ...off(f, s - k, s + k, y - 0.05, y + 0.08, LAMP_SHADE_OUT, -0.2),
    BRIGHT * LAMP_GLOW,
    TEX.PAINT,
  );
};

/** The fins and lamps of the towers among `brushes`, their neighbours among `all`. */
export const fins = (brushes: Brush[], all: Brush[], floor: number): number[] => {
  const out: Out = [];
  for (const b of brushes) {
    if (!isTower(b, floor)) {
      continue;
    }
    const others = around(b, all);
    const [pitch, wide, deep] = b.side == TEX.CONCRETE ? PILASTER : FIN;
    const c = chamferOf(b);
    const crown = crownOf(b);
    for (const f of facesOf(b)) {
      const [s0, s1] = [b.min[f.o] + c + FIN_IN, b.max[f.o] - c - FIN_IN];
      const n = Math.floor((s1 - s0) / pitch);
      for (let k = 0; k <= n; k++) {
        const s = (s0 + s1) / 2 + (k - n / 2) * pitch;
        for (const [y0, y1] of keep(LOWEST, crown, gaps(b, f, others, s), FIN_LEAST)) {
          cube(
            out,
            ...off(f, s - wide / 2, s + wide / 2, y0, y1, deep),
            b.side == TEX.CONCRETE ? PILASTER_LIGHT : BRIGHT,
            b.side == TEX.CONCRETE ? TEX.CONCRETE : TEX.STEEL,
          );
        }
      }
      for (const [t, a0, a1] of beside(b, f, others)) {
        const m = Math.floor((a1 - a0 - 2) / LAMP);
        if (a1 - a0 < LAMP_RUN || t + LAMP_UP > crown - LAMP_UNDER) {
          continue;
        }
        for (let k = 0; k <= m; k++) {
          lamp(out, f, (a0 + a1) / 2 + (k - m / 2) * LAMP, t + LAMP_UP);
        }
      }
    }
  }
  return out;
};
