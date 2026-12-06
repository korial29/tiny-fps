// The play towers' facades in relief, drawn only and always under the roof's top, so nothing new can
// be stood on: a band per storey (dark painted spandrels on glass, concrete slabs on concrete), a stone
// podium low down, and a crown under the roof's edge (a dark frieze, brackets, a pale cornice). A band
// runs on through a neighbour flush against the face, hidden in it. Fins and lamps are fins.ts's.
import { TEX } from '../../shared/types';
import type { Brush } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { EPS, chamferOf, touching } from './bevel';
import type { Out } from './parts';
import { cube } from './parts';
import { ARCH } from './surface/ids';

/** A storey, metres: the glass's frames are 1 m apart, so a slab lines up with one. */
export const STOREY = 4;
/** The lowest relief, metres: under it the haze hides the street's depths. */
export const LOWEST = -8;
/** The top of the podium, metres: far under every roof. */
const PODIUM = 4;
/** The crown under a roof's chamfer: the cornice's height, the frieze's under it, and the brackets' pitch. */
const CORNICE = 0.6;
const FRIEZE = 0.8;
const BRACKET = 1.5;

/** A tower of the map: reaching down past the kill floor, wide on both sides, a facade of its own. */
export const isTower = (b: Brush, floor: number) =>
  b.min[1] <= floor &&
  !b.ghost &&
  b.max[0] - b.min[0] >= 6 &&
  b.max[2] - b.min[2] >= 6 &&
  (b.side == TEX.GLASS || b.side == TEX.CONCRETE || b.side == TEX.STEEL);

/** Where a tower's crown starts: under the cornice and the frieze, under the top's chamfer. */
export const crownOf = (b: Brush) => b.max[1] - chamferOf(b) - CORNICE - FRIEZE;

/** The brushes of `all` that touch the box of `b`, but for it: what can touch or cover its faces. */
export const around = (b: Brush, all: Brush[]) =>
  all.filter(
    o =>
      o !== b &&
      !o.ghost &&
      [0, 1, 2].every(a => o.min[a] <= b.max[a] + EPS && o.max[a] >= b.min[a] - EPS),
  );

/** A face of a tower: its normal axis `a` (0 or 2), 1 for its max side, its plane `at`, and the axis `o` along it. */
export type Face = { a: 0 | 2; hi: number; at: number; o: 0 | 2 };

export const facesOf = (b: Brush): Face[] =>
  ([0, 2] as const).flatMap(a =>
    [0, 1].map(hi => ({ a, hi, at: (hi ? b.max : b.min)[a], o: (a == 0 ? 2 : 0) as 0 | 2 })),
  );

/** The box standing `proud` off face f, from y0 to y1, from s0 to s1 along it. */
export const off = (
  f: Face,
  s0: number,
  s1: number,
  y0: number,
  y1: number,
  proud: number,
  back = 0,
) => {
  const min: Vec3 = [0, y0, 0];
  const max: Vec3 = [0, y1, 0];
  const [p, q] = f.hi ? [f.at - back, f.at + proud] : [f.at - proud, f.at + back];
  [min[f.a], max[f.a]] = [p, q];
  [min[f.o], max[f.o]] = [s0, s1];
  return [min, max] as const;
};

/** A band of the facade: from y0 to y1, `proud` off the face, its light and texture. */
type Band = [y0: number, y1: number, proud: number, light: number, tex: number];

/**
 * The bands of the towers among `brushes` (the drawn ones, their neighbours among `all`): on each
 * face the storeys from LOWEST to the crown, the podium, the frieze and the cornice; a band a
 * neighbour covers flush over its whole length is left out, and its ends stop short of a chamfered corner.
 */
export const facade = (brushes: Brush[], all: Brush[], floor: number): number[] => {
  const out: Out = [];
  for (const b of brushes) {
    if (!isTower(b, floor)) {
      continue;
    }
    const others = around(b, all);
    const c = chamferOf(b);
    const top = b.max[1];
    const crown = crownOf(b);
    const glass = b.side != TEX.CONCRETE;
    const bands: Band[] = [];
    for (let y = Math.ceil((PODIUM + 2) / STOREY) * STOREY; y < crown - 0.6; y += STOREY) {
      bands.push(
        glass
          ? [y - 0.4, y + 0.4, 0.07, 0.42, TEX.PAINT]
          : [y - 0.18, y + 0.18, 0.06, 0.8, TEX.CONCRETE],
      );
    }
    if (crown > PODIUM + 3) {
      bands.push(
        [LOWEST, PODIUM, 0.2, 0.9, ARCH.PODIUM],
        [PODIUM, PODIUM + 0.25, 0.3, 1, ARCH.PODIUM],
      );
    }
    bands.push(
      [crown, crown + FRIEZE, 0.04, 0.32, TEX.PAINT],
      [top - c - CORNICE, top - c, 0.14, 1.05, TEX.CONCRETE],
    );
    for (const f of facesOf(b)) {
      for (const [y0, y1, proud, light, tex] of bands) {
        const covered = others.some(
          x =>
            (f.hi ? x.min[f.a] : x.max[f.a]) == f.at &&
            x.min[f.o] <= b.min[f.o] &&
            x.max[f.o] >= b.max[f.o] &&
            x.min[1] <= y0 &&
            x.max[1] >= y1,
        );
        if (covered) {
          continue;
        }
        // A corner nothing touches at this height is chamfered (bevel.ts): the band stops short of it.
        const cut = (s: number) => {
          const p: [number, number] = f.a == 0 ? [f.at, s] : [s, f.at];
          return c > 0 && touching(others, [0, 2], p, 1, y0, y1).length == 0 ? c : 0;
        };
        const [s0, s1] = [b.min[f.o] + cut(b.min[f.o]), b.max[f.o] - cut(b.max[f.o])];
        cube(out, ...off(f, s0, s1, y0, y1, proud), light, tex);
        // Brackets under the cornice, in from the corners.
        if (y1 == top - c) {
          const n = Math.floor((s1 - s0 - 1) / BRACKET);
          for (let k = 0; k <= n; k++) {
            const s = (s0 + s1) / 2 + (k - n / 2) * BRACKET;
            cube(out, ...off(f, s - 0.08, s + 0.08, y0 - 0.3, y0, 0.12), 0.95, TEX.CONCRETE);
          }
        }
      }
    }
  }
  return out;
};
