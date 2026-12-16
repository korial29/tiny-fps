// What keeps a generated Highline's three routes apart, as Highline's heights and towers do: a
// tall building filling the street between two roofs of a row that no crossing joins, and a pylon
// on the plaza in line with each street, standing across the centre line. Neither is climbed:
// they cut the long sights across the map, so a fight is met at a corner, not from the far
// side of it. No DOM, no Node API.
import { box, roof } from '../../highline/brushes';
import { TEX } from '../../types';
import type { Brush } from '../../world';
import type { Draw } from '../random';
import { CLEAR, PYLON_HALF, PYLON_RISE, PYLON_WIDER, WALL, WALL_RISE } from './data';
import type { Plan } from './types';

/** The street walls of red's half and the plaza's pylons (written once, each its own twin). */
export const walls = (d: Draw, p: Plan): { half: Brush[]; centre: Brush[] } => {
  const { blocks, zed } = p;
  const half: Brush[] = [];
  for (const [i, a] of blocks.entries()) {
    for (const [j, b] of blocks.entries()) {
      if (
        a.kind === 'plaza' ||
        b.kind === 'plaza' ||
        a.row !== b.row ||
        b.col !== a.col + 1 ||
        p.links.some(l => (l.a === i && l.b === j) || (l.a === j && l.b === i))
      ) {
        continue;
      }
      if (d.chance(WALL)) {
        const top = Math.max(a.h, b.h) + d.step(WALL_RISE);
        half.push(roof(a.q[2], a.q[1], b.q[0], a.q[3], top, TEX.GLASS));
      }
    }
  }
  // The streets' x, from the tower's row, where every column has its roof.
  const plaza = blocks[p.plaza];
  const row = blocks.filter(b => b.row === blocks[0].row).sort((a, b) => a.col - b.col);
  const centre = row.slice(1).map((b, k) => {
    const [x0, x1] = [row[k].q[2] - PYLON_WIDER, b.q[0] + PYLON_WIDER];
    plaza.kept.push([x0 - CLEAR, zed, x1 + CLEAR, zed + PYLON_HALF + CLEAR]);
    // On the plaza's slab, not through it.
    return box(
      [x0, plaza.h, zed - PYLON_HALF],
      [x1, plaza.h + d.step(PYLON_RISE), zed + PYLON_HALF],
      TEX.CONCRETE,
      TEX.STEEL,
    );
  });
  return { half, centre };
};
