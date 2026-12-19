// A forest seed's plaza paved round its pyramid (the user, 2026-12-17: broken flagstones with grass
// and moss between them, not bare dirt): slabs of the ruins' stone (ruins.ts) on the joints' grid
// the stone's shader draws (granite.ts, 1.1 m), each sunk a little, some missing, a fern
// growing where one is. The slabs are drawn only: they stand a few centimetres over the ground a
// runner walks on. Large surfaces, in the map's full material program; the ferns in the undergrowth's.
// The same slabs pave a court round each flag of a forest seed (2026-12-18), its base's square bare.
import type { Cove } from '../../shared/beach/cove';
import { hash } from '../../shared/maths/hash';
import type { Ground } from '../jungle/constants';
import { COURT, FLAG, SHADE } from './data';
import { block, tint } from './ruins';

/** Whether the rectangle x0..x1, z0..z1 meets a ruin's footprint. */
const under = (blocks: number[][], x0: number, z0: number, x1: number, z1: number) =>
  blocks.some(b => b[0] < x1 && b[3] > x0 && b[2] < z1 && b[5] > z0);

/** The plaza's and the courts' slabs in the renderer's format (`stone`) and where a missing one leaves room for a fern (`gaps`). */
export const flagstones = (gy: Ground, cove?: Cove) => {
  const stone: number[] = [];
  const gaps: [number, number][] = [];
  const { inner, outer } = COURT;
  // Each area's slabs on a grid from its origin: the map's for the plaza, the flag for a court, so
  // that a ring of whole slabs closes round its square.
  const areas: { q: number[]; o: number[]; hole?: number[] }[] = [
    ...(cove?.plaza ? [{ q: cove.plaza, o: [0, 0] }] : []),
    ...(cove?.courts ?? []).map(([x, z]) => ({
      q: [x - outer, z - outer, x + outer, z + outer],
      o: [x, z],
      hole: [x - inner, z - inner, x + inner, z + inner],
    })),
  ];
  if (!cove || !areas.length) {
    return { stone, gaps };
  }
  const { side, gap, bevel, top, missing, sink } = FLAG;
  const { warm, dark } = tint(cove.sand?.[0]);
  const blocks = cove.ruins ?? [];
  for (const { q, o, hole } of areas) {
    const [px0, pz0, px1, pz1] = q;
    const [ox, oz] = o;
    for (let i = Math.ceil((px0 - ox) / side - 1e-9); ox + (i + 1) * side <= px1 + 1e-9; i++) {
      for (let j = Math.ceil((pz0 - oz) / side - 1e-9); oz + (j + 1) * side <= pz1 + 1e-9; j++) {
        const [x0, z0] = [ox + i * side + gap, oz + j * side + gap];
        const [x1, z1] = [x0 + side - 2 * gap, z0 + side - 2 * gap];
        if (
          under(blocks, x0, z0, x1, z1) ||
          (hole && under([[hole[0], 0, hole[1], hole[2], 0, hole[3]]], x0, z0, x1, z1))
        ) {
          continue;
        }
        const h = (k: number) => hash(i * 977 + j, k, 53);
        const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
        if (h(1) < missing) {
          // A fern in the plaza's gaps; a court's stay bare earth, where its spawns stand.
          if (!hole) {
            gaps.push([cx, cz]);
          }
          continue;
        }
        const g = [gy(x0, z0), gy(x1, z0), gy(x0, z1), gy(x1, z1), gy(cx, cz)];
        const y1 = Math.max(...g) + top - sink * h(2);
        const shade = dark * (SHADE[0] + (SHADE[1] - SHADE[0]) * h(3));
        block(stone, [x0, Math.min(...g) - 0.15, z0], [x1, y1, z1], bevel, shade, [
          warm,
          0.5 + 0.5 * h(4),
        ]);
      }
    }
  }
  return { stone, gaps };
};
