// The night fort (docs/INFILTRATION.md, the user, 2026-12-28: "assault his fortified base,
// infiltrate, find a way in and kill the officer; it happens at night, in the calm"): the map of the
// conquest's assassination, played by one human against eleven bots. Its numbers, in metres, y up, the
// yard at 0; x west (-) to east, z north (-) to south: the player starts in the rocks to the south-west.
// Not symmetric: one side attacks, the other holds it. Four ways in: the gate (south), open and guarded,
// and three weak spots the player finds and breaks (the user, 2026-12-28, after playing: "harder and more
// discreet"): a cracked stretch of the east wall, the window of the loft on the west one, climbed to, and the
// grate in the sewer under it.
/** A point, metres. */
export type Vec3 = [number, number, number];
/** A box on the floor plane and its heights: [x0, x1, y0, y1, z0, z1]. */
export type Box = [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number];
/** An opening in a wall: from `a` to `b` along it, `lo` to `hi` over its foot. */
export type Hole = [a: number, b: number, lo: number, hi: number];

/** The map's key in mapOf() (maps.ts ARENAS). */
export const FORT_KEY = 'fort';

/**
 * The compound: 70 m by 70 to its walls' outer faces, their inner ones `half` off its middle, the
 * walls `top` high. Sheer (Brush.sheer): no body gets over them, whatever its jump or its chain. Wire
 * runs along them.
 */
export const WALL = { half: 34, out: 35, top: 6 } as const;

/**
 * The strip outside the walls the player walks round on: `far` out to the rocks that close it, west, south and
 * east (to `east` northward); nothing north, the wall stands on the cliff there.
 */
export const RIM = { far: 50, north: -34.5, east: -10, top: 9 } as const;

/** A step up a body walks, and the depth of the ditch, the tunnel and the pit under the yard. */
export const DEEP = 1.9;

/**
 * The sewer: an open ditch outside, `z0` to `z1` wide, a tunnel under the wall gone through crouched
 * (`lid` thick over it, 1.5 m of air) and a pit in the north-west yard, stairs at either end.
 */
export const SEWER = {
  z0: -28.7,
  z1: -25.7,
  ditch: [-47, -38],
  tunnel: [-38, -18],
  /** The tunnel's own width on z. */
  bore: [-28, -26.4],
  pit: [-18, -14],
  lid: 0.4,
  tread: 0.7,
  /** The rusted grate that closes it, in the dark of the tunnel near its yard's end, 2 blows (weak/data.ts). */
  grate: [-20.7, -20.4],
} as const;

/** The gate in the south wall: its opening, its lintel, and the leaf that is shut. */
export const GATE = { x0: -3, x1: 3, lintel: 4, leaf: -0.6 } as const;

/**
 * The cracked stretch of the east wall, whole until it is knocked down: over 14 m from the sentry of the tower
 * beside it, who would hear each blow (BLOW_HEARD).
 */
export const CRACKED = { z0: -0.6, z1: 1, top: 2.2 } as const;

/**
 * The way over the roofs: a loft on the barracks' roof, astride the west wall, whose window looks out over the
 * strip. `y`: the roof it stands on; the window's sill is a step over the cornice, its top under `ceil`.
 */
export const LOFT = {
  x0: -35,
  x1: -30.4,
  z0: 8,
  z1: 12.4,
  y: 4,
  ceil: 7.5,
  top: 7.8,
  win: { z0: 9.4, z1: 11, lo: 5.4, hi: 7.3 },
} as const;
/**
 * The climb to it, on the wall's outer face: a corbel hung from by the hands off the ground, then a leap up along
 * the wall to a cornice too narrow to hang from (under GRAB_MIN's hold: a body's middle has no room on it), and along it
 * to the window. A fall from it is a hard landing the guards hear (LANDING_HARD). No class gets to the
 * cornice from the ground alone.
 */
export const CORBEL = { out: 0.8, z0: 17.2, z1: 18.8, y: 3.2, thick: 0.35 } as const;
export const CORNICE = { out: 0.5, z0: 8.6, z1: 15.4, y: 5, thick: 0.3 } as const;

/** The barracks and the radio building: their roofs, 5 m apart, are the parkour line over the yard. */
export const BARRACKS = { x0: -34, x1: -22, z0: 0, z1: 20, ceil: 3.7, top: 4 } as const;
export const RADIO = { x0: -34, x1: -21, z0: -19, z1: -5, ceil: 3.7, top: 4 } as const;
/** The officers' mess, in the yard's middle. */
export const MESS = { x0: -16, x1: -4, z0: 4, z1: 14, ceil: 3.4, top: 3.7 } as const;
/** The officer's building: two floors. */
export const HQ = {
  x0: 9,
  x1: 29,
  z0: -31,
  z1: -13,
  ceil: 3.3,
  floor: 3.6,
  ceil2: 6.6,
  top: 6.9,
  /** Its stair along the east wall: from `z` north, 9 rises, `w` wide. */
  stair: { x: 26.9, z: -23.6, tread: 0.7, rise: 0.4, n: 8 },
} as const;
/**
 * The shelter against the north wall: thick walls, one door to the south, and slits low enough to shoot
 * through from outside, so that the officer is never out of reach in it.
 */
export const SHELTER = { x0: -9, x1: 1, z0: -34, z1: -26, ceil: 3, top: 3.5, thick: 0.8 } as const;
/** A slit's heights: under LOW_H tall, so no body goes through, but a look and a shot do. */
export const SLIT = [1.15, 1.85] as const;
/** A door's height. */
export const DOOR = 2.3;

/** The covered bridge from the radio building's roof to the officer's upper floor: its sides hide a crouched man. */
export const BRIDGE = { x0: -21, x1: 9, z0: -17, z1: -15, under: 3.35, y: 3.6, side: 4.6 } as const;
/** Its pillars, x. */
export const PIERS = [-14, -6, 2];

/**
 * The three watchtowers (the user, 2026-12-28), a sentry and a big lamp on each: a round shaft `r` in
 * radius, its platform `top` high, stairs of `n` rises along the wall that make no noise (each under
 * STEP_H), a parapet, and a roof over it that nobody reaches (`eaves` to `crown`).
 */
export const TOWERS = {
  r: 2,
  /** The boxes a quarter of the round is cut in (round.ts). */
  cuts: 6,
  top: 5,
  n: 12,
  tread: 0.55,
  /** The stairs' width, against the wall. */
  w: 1.6,
  rail: 1,
  thick: 0.3,
  eaves: 8.15,
  crown: 9.4,
  /** The lamp's pivot: its height, over a man's head, and how far it hangs out over the parapet. */
  lamp: { y: 7.4, out: 1.8 },
  /** Each one's middle, the way its stairs go (`a`) and the yard's (`b`); `corner`: a second wall behind `-a`. */
  at: [
    // By the gate.
    { x: 15, z: 32, a: [1, 0], b: [0, -1], corner: false },
    // Over the cracked wall's yard.
    { x: 32, z: 14.5, a: [0, -1], b: [-1, 0], corner: false },
    // Over the sewer's yard.
    { x: -32, z: -32, a: [1, 0], b: [0, 1], corner: true },
  ],
} as const;

/**
 * The drums that round the curtain wall's corners and break its long faces, on its middle line: `r` in
 * radius, as high as `top`. `half`: only outside, where a building stands against the wall.
 */
export const DRUMS = {
  r: 2,
  cuts: 6,
  top: 6.6,
  at: [
    { x: -34.5, z: 34.5 },
    { x: 34.5, z: 34.5 },
    { x: -19, z: 34.5 },
    { x: 28, z: 34.5 },
    { x: -34.5, z: 24 },
    { x: 34.5, z: -6.5 },
    { x: -34.5, z: -12, half: true },
  ] as { x: number; z: number; half?: true }[],
} as const;

/** The buildings' free corners: their radius, and the boxes each is cut in. */
export const CORNER = { r: 1, cuts: 3 } as const;

/** The dome on the officer's building, seen over the walls from anywhere: a drum, then the dome. */
export const CUPOLA = { x: 19, z: -18.4, r: 4.4, cuts: 8, drum: 9.1, top: 12.4 } as const;

/** What a drawn-only mesh stands for (client/fort/props/): its boxes are ghosts. */
export type Kind =
  | 'rock'
  | 'truck'
  | 'container'
  | 'crate'
  | 'bags'
  | 'drums'
  | 'tank'
  | 'machine'
  | 'block'
  | 'bunk'
  | 'table';

/** A piece of cover: hides a crouched man (over 0.95 m) or a standing one (over 1.8 m). */
export interface Prop {
  kind: Kind;
  box: Box;
}

const p = (kind: Kind, x0: number, x1: number, z0: number, z1: number, h: number, y = 0): Prop => ({
  kind,
  box: [x0, x1, y, y + h, z0, z1],
});

/** Outside: the rocks between the start and each way in, a truck and blocks on the gate's road. */
const OUTSIDE: Prop[] = [
  // The start's nook.
  p('rock', -39.6, -37.4, 41.5, 47.8, 3.4),
  p('rock', -46.5, -40.8, 38.4, 40.6, 3),
  // South, along the wall and the road.
  p('rock', -31, -28, 42, 44.6, 1.5),
  p('rock', -22, -19, 38.2, 40.4, 1.4),
  p('truck', -13.5, -7.5, 41.4, 44, 2.5),
  p('block', -5.4, -3.4, 38, 38.7, 1.05),
  p('block', -1, 1, 45, 45.7, 1.05),
  p('bags', 3.4, 7, 39.6, 40.3, 1.1),
  p('rock', 8, 11, 45.6, 48, 1.7),
  p('rock', 15.4, 18.4, 41.6, 44, 1.5),
  p('rock', 25, 28, 37.6, 40, 1.4),
  p('rock', 33, 36, 43, 46, 2.2),
  // East, up to the cracked wall, hidden among the last three.
  p('rock', 41, 44, 32, 35, 1.6),
  p('rock', 37.4, 39.8, 20.5, 23.2, 1.4),
  p('rock', 44, 47, 11, 14, 2),
  p('rock', 38, 40.4, 6, 8.6, 1.4),
  p('rock', 37.6, 40, 1.8, 4, 1.7),
  p('rock', 38.2, 41.2, -4.2, -1.4, 1.9),
  // West, up to the climb and the ditch.
  p('rock', -46.5, -43.6, 26, 29, 1.7),
  p('rock', -39.6, -37.2, 18.4, 21, 1.3),
  p('rock', -47, -44.2, 1, 4, 1.8),
  p('rock', -40.2, -37.6, -8.4, -5.6, 1.4),
  p('rock', -46.4, -43.4, -18, -15.2, 1.6),
];

/** The yard's cover. */
const YARD: Prop[] = [
  // The gate: a blast wall across the way in, a truck, barrels.
  p('block', -4.5, 3.5, 26, 26.7, 2.3),
  p('truck', -12, -9.4, 18.6, 24.6, 2.5),
  p('drums', -12.2, -10.9, 30.4, 31.7, 1.1),
  p('crate', -20, -18.2, 29, 30.8, 1.8),
  p('bags', -18.6, -15.2, 20.6, 21.3, 1.1),
  p('container', -31, -25, 26, 28.4, 2.6),
  p('bags', 0, 3.4, 18.4, 19.1, 1.1),
  p('crate', 14, 15.8, 22, 23.8, 1.8),
  // The motor pool, under its shed.
  p('truck', 22, 24.6, 20.6, 26.6, 2.5),
  p('truck', 27.4, 30, 20.6, 26.6, 2.5),
  p('table', 33, 34, 21, 26, 1),
  p('machine', 11, 12.4, 15.4, 16.8, 1.5),
  p('bags', 18.4, 21.6, 13.6, 14.3, 1.1),
  p('bags', 26, 29, 13.2, 13.9, 1.1),
  // The east yard: crates piled before the cracked wall, which hide it from the yard; containers, drums.
  p('crate', 30.4, 32, -1, 1.2, 1.7),
  p('drums', 31.2, 32.5, -3.9, -2.6, 1.1),
  p('container', 20.6, 23, 3.4, 9.4, 2.6),
  p('container', 23, 29, -7.6, -5.2, 2.6),
  p('drums', 26, 27.4, 7.4, 8.8, 1.1),
  p('container', 4, 10, 0, 2.4, 2.6),
  p('truck', 13.4, 16, 3.6, 9.6, 2.5),
  // Before the mess and round the emblem.
  p('crate', -1.2, 0.6, 7.4, 9.2, 1.6),
  p('block', -5.5, -2.5, -6.5, -3.5, 1.2),
  p('bags', -13, -9.6, -7.2, -6.5, 1.1),
  p('bags', 1.6, 5, -7.2, -6.5, 1.1),
  p('truck', -17.4, -14.8, -5.4, 0.6, 2.5),
  // Before the officer's building, and round it.
  p('bags', 12.4, 15.6, -10, -9.3, 1.1),
  p('bags', 22.4, 25.6, -10, -9.3, 1.1),
  p('container', 31.6, 34, -19, -13, 2.6),
  p('machine', 32.4, 34, -28, -25, 1.5),
  p('drums', 17, 18.3, -34, -32.8, 1.1),
  p('crate', 25.6, 27.4, -34, -32.6, 1.6),
  // The shelter's front, and between it and the officer's building.
  p('bags', -7, -1.4, -22.2, -21.5, 1.1),
  p('crate', 3.6, 5.4, -31, -29.2, 2),
  p('crate', 4.2, 5.8, -23.6, -22, 1.5),
  // The north-west yard, the sewer's.
  p('tank', -28, -25, -30, -27, 2.8),
  p('tank', -24.6, -21.6, -25, -22, 2.8),
  p('machine', -19.4, -16.8, -22.2, -20.8, 1.6),
  p('crate', -13, -11.3, -31.6, -29.9, 1.6),
  p('bags', -13, -12.3, -25.4, -22, 1.1),
  // Down from the barracks' roof without a noise: two metres, then two.
  p('crate', -22, -19.2, 15.6, 17.4, 2),
];

/** Inside the buildings. */
const ROOMS: Prop[] = [
  // The barracks: beds against the west wall, lockers.
  ...[1.4, 5.4, 9.4, 13.4, 17.4].map(z => p('bunk', -33.6, -31.6, z, z + 1, 1.7)),
  p('table', -29.4, -27.6, 11.6, 12.6, 1),
  p('machine', -23.6, -22.4, 6.6, 9.4, 1.7),
  // The radio room, the store before it.
  p('machine', -33.6, -32.7, -18.6, -15, 1.7),
  p('table', -29, -27, -16, -15, 1),
  p('crate', -33.6, -31.9, -10.6, -8.9, 1.5),
  p('crate', -23, -21.4, -6.7, -5.4, 1.2),
  // The mess: a long table and a bar.
  p('table', -12.4, -8, 8.6, 9.7, 1),
  p('machine', -15.6, -14.8, 4.4, 8, 1.2),
  // The officer's building: the hall's desk and benches, the map room, the stair's store.
  p('table', 22.6, 26, -17.2, -16.2, 1.05),
  p('machine', 9.5, 10.3, -17.6, -15, 1.6),
  p('machine', 14.8, 18.4, -21.85, -21.15, 1.7),
  p('table', 12.4, 15, -16.6, -15.6, 1),
  p('table', 13.6, 16.8, -27.6, -25.8, 1),
  p('crate', 20.15, 21.6, -30.5, -29.1, 1.4),
  // Its upper floor: the archives, his desk.
  p('machine', 17.6, 20.6, -14.3, -13.5, 1.7, 3.6),
  p('machine', 17.4, 20.4, -19, -18.2, 1.7, 3.6),
  p('table', 11.8, 14.4, -26, -25, 1, 3.6),
  p('crate', 20.15, 21.6, -30.5, -29.4, 1.2, 3.6),
  // The shelter's blast block behind its door.
  p('block', -5.6, -2.6, -30, -29.3, 1.1),
];

/** On the roofs: hatches and vents to hide behind. */
const ROOFTOP: Prop[] = [
  p('machine', -30, -28.2, 3.4, 5.2, 1.2, 4),
  p('machine', -26.4, -24.8, 14.6, 16.2, 1.2, 4),
  p('machine', -31, -29.4, -12, -10.4, 1.2, 4),
  p('machine', -25.4, -23.8, -9.4, -7.8, 1.2, 4),
];

export const PROPS: Prop[] = [...OUTSIDE, ...YARD, ...ROOMS, ...ROOFTOP];

/** The motor pool's shed: its roof over its posts. */
export const SHED = { x0: 20.4, x1: 34, z0: 19, z1: 28, under: 3.7, top: 3.95, rise: 1 } as const;
/** The guard house by the gate: shut, its window lit. */
export const LODGE = { x0: 6.4, x1: 11, z0: 28.4, z1: 33, ceil: 2.8, top: 3.1 } as const;

/** The kill floor: under the sewer. */
export const KILL = -6;
