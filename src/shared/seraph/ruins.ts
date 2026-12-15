// Seraphfall's ruins (docs/SERAPH.md, the user, 2026-12-15): wall sections of a Gothic sanctuary
// fallen with the seraph, standing apart round each camp on the perch's back and its two sides; its
// front (z = PERCH.z[0]), where the three routes leave, stays open. Red's, written once; level.ts
// mirrors it for blue. A low section is a box a step of its broken top, run along and climbed on;
// a windowed one is a box to its sill and one either side of its empty lancet; the sanctuary's arch
// is a wall between two piers whose haunches spring and break off. Two fallen blocks are boxes; the
// rest of the rubble is drawn only (client/seraph/ruins/).
import { piece } from './boxes';
import type { Piece } from './constants';
import { LEVEL, PERCH } from './frame';

/** The rim's fill the walls stand on (fill.ts). */
export const FOOT = LEVEL.perch - 0.1;
/** How thick a wall is, metres. */
export const THICK = 1.8;
/** The courses' heights: the first from the foot, then each one (every height over the perch here falls on a joint). */
export const COURSE = [0.7, 0.5];

/**
 * The walls' lines, red's: the back's inner face on the perch's back edge, the sides' on the rim's
 * fill 0.7 m short of the perch's (2.3 m clear of the nearest spawn, 3.2 m of the rail gun's rack).
 */
export const WALLS = {
  back: { x: [PERCH.x[0] - 2.5, PERCH.x[1] + 2.5], z: [PERCH.z[1], PERCH.z[1] + THICK] },
  west: { x: [PERCH.x[0] - 2.5, PERCH.x[0] - 2.5 + THICK], z: [PERCH.z[0] + 3, PERCH.z[1]] },
  east: { x: [PERCH.x[1] + 2.5 - THICK, PERCH.x[1] + 2.5], z: [PERCH.z[0] + 3, PERCH.z[1]] },
};
export type Wall = keyof typeof WALLS;

/**
 * A section of wall, [from, to] along its wall. `steps`: its broken top, a box a step, [from, to,
 * height over the perch]. `window`: an empty pointed lancet at `c`, `w` wide, from its sill to where
 * its arch springs (over the perch), the section about `h` high round it, broken over its head.
 * `arch`: a wall `h` high between two piers `pier` wide rising to `top`, where the haunches of a
 * pointed arch spring from them.
 */
export type Section = {
  wall: Wall;
  at: number[];
  steps?: number[][];
  window?: { c: number; w: number; sill: number; spring: number; h: number };
  arch?: { h: number; pier: number; top: number };
};

/**
 * Red's sections, gaps between them: the east breached where the runners leap to the wing's arm
 * (z 182) and land back from it (z 190, the limbs' tests in stairs.test.ts); the arch behind the flag.
 */
export const SECTIONS: Section[] = [
  { wall: 'back', at: [19.5, 26], window: { c: 22.9, w: 2, sill: 1.1, spring: 3.4, h: 5.1 } },
  {
    wall: 'back',
    at: [29, 36],
    steps: [
      [29, 30.6, 2.6],
      [30.6, 34.2, 3.1],
      [34.2, 36, 2.6],
    ],
  },
  { wall: 'back', at: [37, 46.4], arch: { h: 2.6, pier: 1.6, top: 3.6 } },
  { wall: 'back', at: [49.4, 56.6], window: { c: 53, w: 2, sill: 1.1, spring: 3.2, h: 4.8 } },
  {
    wall: 'back',
    at: [58.6, 64.5],
    steps: [
      [58.6, 60.4, 3.1],
      [60.4, 64.5, 2.6],
    ],
  },
  {
    wall: 'west',
    at: [179.5, 184.5],
    steps: [
      [179.5, 181.2, 2.6],
      [181.2, 184.5, 3.6],
    ],
  },
  { wall: 'west', at: [186, 192], window: { c: 189, w: 1.8, sill: 1.1, spring: 3.4, h: 5.1 } },
  { wall: 'east', at: [179, 180.4], steps: [[179, 180.4, 2.6]] },
  {
    wall: 'east',
    at: [184.2, 187.6],
    steps: [
      [184.2, 185.6, 3.1],
      [185.6, 187.6, 2.6],
    ],
  },
];

/**
 * The fallen blocks that are boxes: one in the back corner by the west wall, against both walls;
 * one on the rim in the gap behind the spawns. x, z, and its foot and top over the perch.
 */
export const BLOCKS = [
  { x: [WALLS.west.x[1], 23.7], z: [189.6, PERCH.z[1]], y: [0, 0.8] },
  { x: [26, 28], z: [192.2, WALLS.back.z[1]], y: [-0.1, 1] },
];

const box = (w: Wall, s0: number, s1: number, y0: number, y1: number): Piece => {
  const { x, z } = WALLS[w];
  return w == 'back'
    ? piece('ruin', s0, y0, z[0], s1, y1, z[1], 'x')
    : piece('ruin', x[0], y0, s0, x[1], y1, s1, 'z');
};

/** A section's boxes: its steps; its sill and the two sides of its window; its wall and its piers. */
export const sectionBoxes = (s: Section): Piece[] => {
  const y = (h: number) => LEVEL.perch + h;
  const [s0, s1] = s.at;
  if (s.window) {
    const { c, w, sill, h } = s.window;
    return [
      box(s.wall, s0, s1, FOOT, y(sill)),
      box(s.wall, s0, c - w / 2, y(sill), y(h)),
      box(s.wall, c + w / 2, s1, y(sill), y(h)),
    ];
  }
  if (s.arch) {
    const { h, pier, top } = s.arch;
    return [
      box(s.wall, s0, s1, FOOT, y(h)),
      box(s.wall, s0, s0 + pier, y(h), y(top)),
      box(s.wall, s1 - pier, s1, y(h), y(top)),
    ];
  }
  return s.steps!.map(([a, b, h]) => box(s.wall, a, b, FOOT, y(h)));
};

/** Red's ruins: every section's boxes, then the fallen blocks. */
export const RUIN_PIECES: Piece[] = [
  ...SECTIONS.flatMap(sectionBoxes),
  ...BLOCKS.map(b =>
    piece('ruin', b.x[0], LEVEL.perch + b.y[0], b.z[0], b.x[1], LEVEL.perch + b.y[1], b.z[1]),
  ),
];
