// The landmarks of a generated Highline half (the user, 2026-12-16: a map told from another at a
// glance): one or two kinds drawn a map, each on a free spot of a roof, from boxes. Each stays
// playable: a plinth, a low wall or a base a body jumps onto, a roof it pulls up onto, a post or a
// tank it hides behind. No DOM, no Node API.
import { box } from '../../highline/brushes';
import { TEX } from '../../types';
import type { Brush } from '../../world';
import type { Draw } from '../random';
import { overlaps } from './connect';
import {
  ATRIUM,
  ATRIUM_H,
  BOARD,
  CLEAR,
  INSET,
  JIB,
  LANDMARKS,
  MAST,
  PLINTH,
  TANK,
  TRIES,
} from './data';
import type { Block, Rect } from './types';

/** A landmark's footprint (along x, along z) and its brushes from its low corner at (x, y, z). */
interface Module {
  size: [number, number];
  build(x: number, y: number, z: number, b: Block): Brush[];
}

/** Metres of a post's or a leg's side. */
const POST = 0.4;

/** The kinds, each drawn to its own sizes; `glass` and `steel` are the palette's tints. */
const MODULES: Record<string, (d: Draw, glass: Brush['tint'], steel: Brush['tint']) => Module> = {
  // A water tank on four legs over a concrete plinth: a perch with a roof over it.
  water: (d, _, steel) => {
    const t = d.step(TANK);
    const s = t + 1;
    return {
      size: [s, s],
      build: (x, y, z) => {
        const top = y + PLINTH;
        const legs = [
          [x + 0.3, z + 0.3],
          [x + s - 0.3 - POST, z + 0.3],
          [x + 0.3, z + s - 0.3 - POST],
          [x + s - 0.3 - POST, z + s - 0.3 - POST],
        ].map(([u, v]) =>
          box([u, top, v], [u + POST, top + 2.4, v + POST], TEX.STEEL, TEX.STEEL, steel),
        );
        return [
          box([x, y, z], [x + s, top, z + s], TEX.CONCRETE),
          ...legs,
          box(
            [x + 0.5, top + 2.4, z + 0.5],
            [x + s - 0.5, top + 2.4 + t, z + s - 0.5],
            TEX.METAL,
            TEX.METAL,
            steel,
          ),
        ];
      },
    };
  },
  // A billboard: a low wall to hide behind or stand on, two posts, a board high over it.
  billboard: (d, _, steel) => {
    const w = d.step(BOARD);
    const along = d.chance(0.5);
    const size: [number, number] = along ? [w, 1.2] : [1.2, w];
    return {
      size,
      build: (x, y, z) => {
        const top = y + PLINTH;
        const [sx, sz] = size;
        const posts = [0.2, 0.8].map(f => {
          const [u, v] = along
            ? [x + f * sx - POST / 2, z + 0.4]
            : [x + 0.4, z + f * sz - POST / 2];
          return box([u, top, v], [u + POST, top + 2.4, v + POST], TEX.STEEL, TEX.STEEL, steel);
        });
        const [b0, b1] = along
          ? [
              [x, z + 0.4],
              [x + sx, z + 0.8],
            ]
          : [
              [x + 0.4, z],
              [x + 0.8, z + sz],
            ];
        return [
          box([x, y, z], [x + sx, top, z + sz], TEX.CONCRETE),
          ...posts,
          box([b0[0], top + 2.4, b0[1]], [b1[0], top + 5.4, b1[1]], TEX.PAINT, TEX.PAINT, steel),
        ];
      },
    };
  },
  // A glass atrium: a roof to pull up onto, a lantern on it to hop onto.
  atrium: (d, glass) => {
    const [w, l] = [d.step(ATRIUM), d.step(ATRIUM)];
    return {
      size: [w, l],
      build: (x, y, z) => [
        box([x, y, z], [x + w, y + ATRIUM_H, z + l], TEX.GLASS, TEX.GLASS, glass),
        box(
          [x + w / 2 - 1.5, y + ATRIUM_H, z + l / 2 - 1.5],
          [x + w / 2 + 1.5, y + ATRIUM_H + 1.2, z + l / 2 + 1.5],
          TEX.GLASS,
          TEX.GLASS,
          glass,
        ),
      ],
    };
  },
  // A tower crane: a base to stand on, a mast to hide behind, a jib high over its own roof.
  crane: (d, _, steel) => {
    const m = d.step(MAST);
    return {
      size: [3, 3],
      build: (x, y, z, b) => {
        const top = y + PLINTH;
        const [u0, u1] = [x + 1, x + 2];
        const [v0, v1] = [z + 1, z + 2];
        const peak = top + m;
        // The jib along x toward the roof's wider side, kept over the roof; the counter-jib behind.
        const east = b.q[2] - u1 > u0 - b.q[0];
        const reach = Math.min(JIB, east ? b.q[2] - u1 : u0 - b.q[0]);
        const back = Math.min(3, east ? u0 - b.q[0] : b.q[2] - u1);
        const [j0, j1] = east ? [u1, u1 + reach] : [u0 - reach, u0];
        const [c0, c1] = east ? [u0 - back, u0] : [u1, u1 + back];
        const paint = (p: [number, number, number], q: [number, number, number]) =>
          box(p, q, TEX.PAINT, TEX.PAINT, steel);
        return [
          box([x, y, z], [x + 3, top, z + 3], TEX.STEEL, TEX.STEEL, steel),
          paint([u0, top, v0], [u1, peak + 0.8, v1]),
          paint([j0, peak, v0 + 0.1], [j1, peak + 0.8, v1 - 0.1]),
          paint([c0, peak, v0 + 0.1], [c1, peak + 0.8, v1 - 0.1]),
          box([c0, peak - 1.2, v0], [Math.min(c1, c0 + 1.5), peak, v1], TEX.CONCRETE),
        ];
      },
    };
  },
};

/** The landmarks of red's half on its roofs (not the tower's: its racks stay in sight), each kept CLEAR round. */
export const landmarks = (
  d: Draw,
  roofs: Block[],
  glass: Brush['tint'],
  steel: Brush['tint'],
): Brush[] => {
  const kinds = d.shuffle(Object.keys(MODULES)).slice(0, d.int(LANDMARKS));
  const out: Brush[] = [];
  for (const k of kinds) {
    const m = MODULES[k](d, glass, steel);
    const [w, l] = m.size;
    for (let t = 0; t < TRIES; t++) {
      const b = d.pick(roofs);
      const [x0, z0, x1, z1] = b.q;
      if (x1 - x0 < w + 2 * INSET || z1 - z0 < l + 2 * INSET) {
        continue;
      }
      const [x, z] = [d.step([x0 + INSET, x1 - INSET - w]), d.step([z0 + INSET, z1 - INSET - l])];
      const q: Rect = [x - CLEAR, z - CLEAR, x + w + CLEAR, z + l + CLEAR];
      if (!b.kept.some(r => overlaps(r, q))) {
        b.kept.push(q);
        out.push(...m.build(x, b.h, z, b));
        break;
      }
    }
  }
  return out;
};
