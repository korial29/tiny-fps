// Kazehime's arena in numbers (docs/KAZEHIME.md): a placeholder, a flat closed room 44 m across with covers, until
// the level designer gives her a closed part of Seraphfall. Metres, y up; red comes in at high z and faces -z.

/** The floor inside the walls and its height. */
export const FLOOR = [-22, -22, 22, 22] as const;
export const DECK = 0;
/** The walls' thickness and height over the floor: nobody gets over them. */
export const WALL = { thick: 1, top: 9 } as const;

/** Where she hangs, over the altar; and her three shrines round the room. */
export const ALTAR_AT = [0, -4] as const;
export const SHRINES_AT: readonly (readonly [x: number, z: number])[] = [
  [-15, -6],
  [0, -17],
  [15, -6],
];

/** The covers, x0, z0, x1, z1 and how far each stands over the floor: pillars and tombs, all taller than a man. */
export const COVERS: readonly (readonly [
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  h: number,
])[] = [
  ...[-1, 1].flatMap((s): [number, number, number, number, number][] =>
    (
      [
        [8, 8, 1.3, 1.3, 3],
        [15, 3, 1.3, 1.3, 3],
        [9, -11, 1.3, 1.3, 3],
        [16, 13, 1.3, 1.3, 3],
        [6.5, 16, 1.6, 0.7, 2.6],
      ] as const
    ).map(([x, z, w, d, h]) => [s * x - w, z - d, s * x + w, z + d, h]),
  ),
];

/** Where red comes in. */
export const RED_AT: readonly (readonly [x: number, z: number])[] = [
  [0, 19],
  [-3, 19.5],
  [3, 19.5],
  [0, 20.5],
];
