// The Dictator's jails (docs/ESCAPE.md, the user, 2026-12-28: "the hero is held prisoner by the enemy and must
// free himself", "the dictator, in the jails of his palace"): the map of the conquest's first level, a
// blockout to be played before its scenery. Its numbers, in metres, y up, the yard at 0; x west (-) to
// east, z north (-) to south. The palace stands to the south over the jails (docs/PALACE.md); the way goes north, out
// of the dark to its lower yard, then along the ramparts on the rim of the volcano to the landing terrace.
// One way forward, six steps in order: cell, drain and cell block, guardroom, yard, armoury, flight.
/** A point, metres. */
export type Vec3 = [number, number, number];
/** A box on the floor plane and its heights: [x0, x1, y0, y1, z0, z1]. */
export type Box = [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number];

/** The map's key in mapOf() (maps.ts ARENAS). */
export const CELLS_KEY = 'cells';

/** The floors: the cell and its drain, the cell block under them, the yard, the high end of the flight, the court under the ramparts. */
export const FLOOR = { cell: -2.4, block: -4.2, yard: 0, terrace: 1.2, court: -4 } as const;
const { cell: C, block: B, terrace: T, court: K } = FLOOR;

/** The kill floor, and the foot of all that stands. */
export const KILL = -9;
export const FOOT = -7;

/** The map's sides, and the rock and the palace over the jails. */
export const SIDE = 32;
export const ROCK = { z0: -17, z1: 44 } as const;
export const PALACE = { z0: 13, top: 14 } as const;
/** The yard's walls: sheer (Brush.sheer), so that nobody leaves it but by the armoury. */
export const YARD: Box = [-31, 31, 0, 7, -16, 13];

/** The rusted grate, broken by hand: he strikes from the west (client/fort/weak/ draws a grate across x alone). */
export const GRATE = { x0: -24.3, x1: -24, z0: 37.4, z1: 39, h: 1.1 } as const;

/** The guardroom's stair up to the yard: its foot at `z`, `n` rises northward. */
export const STAIR = { x0: 26, x1: 29.4, z: 20, n: 10, rise: 0.42, tread: 0.7 } as const;

/**
 * The air cut out of the rock and the palace (carve.ts), a room each. No way out of one but by the next: the
 * order is the level's.
 */
export const AIR = {
  // His cell, the hole of its grate, the drain gone through crouched, the sump he stands up in, its mouth:
  // he drops from it standing (in the air a body is a whole man high), so nothing hangs lower.
  cell: [-29, -24.3, C, 0, 36, 40.5],
  hole: [-24.3, -24, C, C + GRATE.h, GRATE.z0, GRATE.z1],
  drain: [-24, -17, C, C + 1.5, GRATE.z0, GRATE.z1],
  sump: [-17, -13.4, C, 0, 35.6, 39.4],
  mouth: [-16, -14.4, C, C + 1.9, 34, 35.6],
  // The first guard's hall, and the door he watches.
  hall: [-21, -7, B, B + 3.8, 22, 34],
  door: [-7, -5.5, B, B + 2.3, 22.6, 24.4],
  // The corridor of the first round to let by, and the open cells off it to hide in.
  corridor: [-5.5, 17, B, B + 3, 21.5, 25.5],
  nookA: [-3, 0.4, B, B + 2.6, 25.5, 29],
  nookB: [7, 10.4, B, B + 2.6, 25.5, 29],
  nookC: [2, 5.4, B, B + 2.6, 18, 21.5],
  // The guardroom, and the head of its stair.
  way: [17, 18.5, B, B + 2.3, 22.6, 24.4],
  guardroom: [18.5, 30.5, B, B + 3, 20, 31],
  stairLow: [STAIR.x0, STAIR.x1, B, 0.4, 16.5, 20],
  stairHigh: [STAIR.x0, STAIR.x1, B, 2.8, 13, 16.5],
  // Under the yard, north: a guards' room that opens on the court (GATES).
  den: [-15, -8, K, K + 2.8, -15.9, -12],
  denDoor: [-9.8, -8.2, K, K + 2.3, -17, -15.9],
} satisfies Record<string, Box>;

/** The cage round the stair's foot in the guardroom: the opening his weapon lies in, the one way to the stair. */
export const CAGE = { x0: 24.6, x1: 25, z0: 20, z1: 31, gap: [22.5, 24.5], h: 2.3 } as const;

/** The stair's house in the yard: its walls, its door on the north, over the whole yard. */
export const HEAD: { out: Box; in: Box; door: Box } = {
  out: [25, 31, 0, 3.4, 8, 13],
  in: [25.5, 30.5, 0, 2.8, 8.5, 13],
  door: [26.5, 28.3, 0, 2.3, 8, 8.5],
};

/** The stores against the palace's foot: their roofs, 3 m apart, are the high way over the yard. */
export const ROOFS = { top: 3.4, z0: 7, rail: 1, thick: 0.3 } as const;
export const STORES: [x0: number, x1: number][] = [
  [11, 21],
  [-2, 8],
  [-15, -5],
];

/** The armoury, as high as the yard's walls to be seen from its far end: closed but for its door on the yard and its way out north; the partition the second weapon lies in. */
export const ARMOURY = {
  out: [-31, -19.5, 0, 7, -16, -2] as Box,
  in: [-31, -20, 0, 3.4, -16, -2.5] as Box,
  /** Over the door, the partition's opening and the way out. */
  lintel: 2.4,
  door: [-7.2, -5.2],
  part: [-25.4, -25],
  exit: [-29.2, -27.2],
} as const;

/** The two watchtowers against the yard's north wall (fort/towers.ts), a lamp and a sentry each. */
export const TOWERS = [
  { x: 14, z: -14, a: [1, 0], b: [0, 1], corner: false },
  { x: -8, z: -14, a: [1, 0], b: [0, 1], corner: false },
] as const;

/** What stands on the floors and hides a man: low (crouched, over 0.95 m) or tall (standing, over 1.8 m). */
export const COVER: Record<'jail' | 'yard' | 'armoury' | 'flight', Box[]> = {
  jail: [
    // The first guard's hall: two pillars and a trough between the mouth and his back.
    [-18.4, -17.4, B, B + 3.8, 29, 30],
    [-14.6, -13, B, B + 1.1, 30.2, 30.8],
    // A bench in each open cell, to lie low behind.
    [-1.6, 0.4, B, B + 1.1, 26.9, 27.4],
    [8.4, 10.4, B, B + 1.1, 26.9, 27.4],
    [2, 4, B, B + 1.1, 19.6, 20.1],
    // The guardroom: lockers by its door, the guard's table.
    [20.4, 21, B, B + 2, 20, 21.8],
    [19.6, 22.4, B, B + 1, 30.2, 31],
  ],
  yard: [
    // The step up to the first roof (over 1.4 m there would be no room to hang from its edge), and the one down
    // from the last.
    [21, 22.4, 0, 1.3, 11.2, 13],
    [-18.8, -15, 0, 1.7, 8.5, 10.5],
    // The low way, west from the stair's house: never more than 6 m from one to the next.
    [19.6, 22.6, 0, 1.2, 1.4, 2.2],
    [14, 16.6, 0, 1.3, -1.6, -0.6],
    [6, 8.4, 0, 2.4, -4, 2],
    [0.4, 3.2, 0, 1.2, -1, -0.2],
    [-5.4, -2.6, 0, 1.2, 1, 1.8],
    [-11.4, -9, 0, 2.2, -3.4, 1.8],
    [-16.4, -14.2, 0, 1.2, -1.4, -0.6],
    [-15, -13.6, 0, 1.2, -7.4, -5],
    // Along the north wall.
    [24.6, 27, 0, 2, -11, -8.6],
    [4, 6, 0, 1.6, -12, -10.4],
  ],
  armoury: [
    // The racks: one keeps the back of the room out of the door's sight.
    [-23.2, -20, 0, 2.2, -12, -11.5],
    [-31, -30.3, 0, 2, -11, -4],
  ],
  flight: [
    // The west rampart.
    [-32, -29.4, 0, 1.2, -25, -24.3],
    [-27, -24.6, 0, 1.2, -32, -31.3],
    [-32, -29.4, 0, 1.2, -40, -39.3],
    // The north one, either side of its breach.
    [-20, -19.3, 0, 1.2, -50.6, -48],
    [-3, -2.3, T, T + 1.2, -51.6, -49],
    [2.6, 3.3, T, T + 1.2, -48.4, -46],
    // The landing terrace.
    [11, 13.6, T, T + 1.2, -40, -39.3],
    [15.6, 16.4, T, T + 1.4, -34, -31],
    [18.4, 21, T, T + 1.2, -38, -37.3],
    [11.4, 12.2, T, T + 1.2, -30, -27],
    [27, 29.6, T, T + 1.2, -36, -35.3],
    // The court.
    [-21, -18.6, K, K + 1.2, -25, -24.3],
    [-3, -2.2, K, K + 1.2, -27, -24.4],
  ],
};

/** The ramparts (z -17 to -53), the breach in the north one with the plank left across it, the terrace, the court under them. */
export const RAMPARTS: Box[] = [
  [-SIDE, -24, FOOT, 0, -53, -17],
  [-24, -14, FOOT, 0, -53, -45],
  [-10, 8, FOOT, T, -53, -45],
  [8, SIDE, FOOT, T, -53, -17],
  // The court, and the breach's floor.
  [-24, 8, FOOT, K, -45, -17],
  [-14, -10, FOOT, K, -53, -45],
  // The plank, and the two steps from it.
  [-14, -11.4, -0.4, 0, -46.8, -45],
  [-11.4, -10.7, -0.4, 0.4, -46.8, -45],
  [-10.7, -10, -0.4, 0.8, -46.8, -45],
];
/** The broken piers across the court, 4 m from edge to edge: the runner's short cut to the terrace. */
export const PIERS: Box[] = [
  [-20, -14, K, 0.5, -36, -30],
  [-10, -4, K, 0.9, -36, -30],
  [0, 4.4, K, 1.2, -36, -30],
];
/** The court's stair up to the terrace, eastward along the yard's wall: who falls comes back up by it. */
export const UP = { x: 0.8, n: 12, tread: 0.6, rise: 0.4, z0: -20.4, z1: -17 } as const;

/** A closed room with a door and a wall behind it, so that nobody outside sees who comes in (EscapeDef.gates). */
export const TURRET = {
  out: [-32, -27, 0, 3.8, -53, -47] as Box,
  in: [-31.5, -27.5, 0, 3, -52.5, -47.5] as Box,
  door: [-27.5, -27, 0, 2.3, -52.3, -50.6] as Box,
  wall: [-29.6, -27.5, 0, 3, -50.3, -50] as Box,
} as const;
export const LODGE = {
  out: [24, SIDE, T, T + 3.8, -26, -17] as Box,
  in: [24.5, 31.5, T, T + 3, -25.5, -17.5] as Box,
  door: [24.6, 26.4, T, T + 2.3, -26, -25.5] as Box,
  wall: [26.9, 27.3, T, T + 3, -25.5, -20] as Box,
} as const;

/** The shuttle: its hull, the hold open to the south, the ramp's two steps, its wings. */
export const SHUTTLE = {
  hull: [19.5, 28.5, T, T + 6.2, -52, -43.6] as Box,
  hold: [22.4, 25.6, T + 0.7, T + 3.4, -47.4, -43.6] as Box,
  ramp: { x0: 22.4, x1: 25.6, z0: -43.6, tread: 1, rise: 0.35 },
  wings: [
    [14.4, 19.5, T + 1.6, T + 2.1, -51, -46.4],
    [28.5, 31.6, T + 1.6, T + 2.1, -51, -46.4],
  ] as Box[],
} as const;

/** The parapets outside the ramparts: seen over, never crossed (Brush.sheer). */
export const PARAPET = { t: 0.4, h: 1.1 } as const;
