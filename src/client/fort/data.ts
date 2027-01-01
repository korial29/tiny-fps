// The numbers of the night fort's dressing (client/fort/), drawn only: what stands is in
// shared/fort/data.ts. Metres, y up; yaws as a player's (0 looks to -z).
import { TOWERS } from '../../shared/fort/data';
import type { Vec3 } from '../mesh';

/** Where each of the fort's lamps hangs: against a wall it lights the foot of, or under a ceiling. */
export interface LampAt {
  /** The bracket on the wall's face, or the ceiling over the lamp. */
  at: Vec3;
  /** The way a wall's lamp stands out; none under a ceiling. */
  yaw?: number;
  /** Under a roof: lit from a room's height, for the room alone. */
  room?: boolean;
  /** A bare bulb on a cord this long under a ceiling: it lights all round it, the ceiling too (client/revolt/). */
  low?: number;
  /** A bare bulb's own colour and range, where it stands for a shop's window, a sign or a fire (client/revolt/). */
  color?: Vec3;
  range?: number;
}

const [N, S, W, E] = [0, Math.PI, Math.PI / 2, -Math.PI / 2];

/**
 * The lamps: one at each door and gate, none by the cracked wall, the sewer nor the loft, so that the ways
 * between them stay dark (the user, 2026-12-28: by night, in the calm).
 */
export const LAMPS: LampAt[] = [
  // The gate, outside and in.
  { at: [1, 4.9, 35], yaw: S },
  { at: [-1.6, 4.9, 34], yaw: N },
  // The doors.
  { at: [-22, 3.3, 7], yaw: E },
  { at: [-21, 3.3, -8.1], yaw: E },
  { at: [-6.1, 3.2, 4], yaw: N },
  { at: [19, 3.4, -13], yaw: S },
  { at: [9, 3, -27.1], yaw: W },
  { at: [-4.1, 3.2, -26], yaw: S },
  // The walls between the doors: the south-west corner, the east yard, the north yard.
  { at: [-25, 4.4, 34], yaw: N },
  { at: [34, 4.4, -10.6], yaw: W },
  { at: [-24, 4.4, -34], yaw: S },
  // The motor pool's roof and the towers'.
  { at: [26, 3.7, 23.5] },
  ...TOWERS.at.map(({ x, z }): LampAt => ({ at: [x, TOWERS.eaves + 0.06, z], room: true })),
  // The rooms.
  { at: [-28, 3.7, 4.6], room: true },
  { at: [-28, 3.7, 14.6], room: true },
  { at: [-28, 3.7, -8.4], room: true },
  { at: [-29.4, 3.7, -15.6], room: true },
  { at: [-10, 3.4, 9.2], room: true },
  { at: [17, 3.3, -17.6], room: true },
  { at: [25, 3.3, -18], room: true },
  { at: [14.4, 3.3, -26.6], room: true },
  { at: [23.6, 3.3, -26.4], room: true },
  { at: [14, 6.6, -17.6], room: true },
  { at: [24, 6.6, -17.6], room: true },
  { at: [14, 6.6, -27], room: true },
  { at: [-4, 3, -30.6], room: true },
];

/** How far a wall's lamp stands out of it, and how far it hangs under its bracket or its ceiling. */
export const REACH = 0.8;
export const DROP = 0.16;

/**
 * Their light (render/lights.ts): the cosine of the cone's half-angle, the metres it carries and its
 * colour, outside and in a room. A light casts no shadow and would show through the walls: a room's goes
 * straight down and no farther than its floor, a wall's leans out by LEAN, so that its cone ends at the
 * wall's far foot.
 */
export const YARD_LIGHT = { cone: 0.57, range: 10, color: [4.6, 2.9, 1.35] as Vec3 };
export const ROOM_LIGHT = { cone: 0.6, range: 5, color: [2.6, 1.8, 1] as Vec3 };
export const LEAN = 0.56;
/** A bare bulb's. */
export const BARE_LIGHT = { range: 9, color: [1.9, 1.25, 0.62] as Vec3 };
/** The bulb as it is drawn: over 1, the bloom picks it up. */
export const BULB: Vec3 = [1.9, 1.35, 0.7];

/** Lamps lit at once, the nearest to the eye: the rest of MAX_LIGHTS is the shots'. A room's counts as `far` times farther. */
export const LIT = 13;
export const FAR = 1.5;
/** So does a lamp of its own range under this (metres). */
export const SMALL = 7;
/** Metres over which the farthest lit one fades out before the next takes its place. */
export const FADE = 6;

/**
 * The shapes the fort's concrete is cast in (the user, 2026-12-28: "round it, no raw angles"): profiles of
 * [offset out of the wall's face, height], the heights from the foot, or from the top (`TOP`, going up to it).
 * Where a player walks, none stands over 0.15 m off its box.
 */
export const FOOT = [
  [0.13, 0],
  [0.12, 0.3],
  [0.05, 0.46],
  [0, 0.62],
] as const;
/** A building's cove and rolled eave, under and over its roof's top. */
export const EAVE = [
  [0, -0.62],
  [0.03, -0.46],
  [0.12, -0.34],
  [0.15, -0.2],
  [0.15, -0.02],
  [0.1, 0.09],
  [0, 0.13],
  [-0.12, 0.1],
  [-0.2, 0],
] as const;
/** The officer's: a parapet over it, a round coping. */
export const PARAPET = [
  [0, -0.75],
  [0.04, -0.55],
  [0.15, -0.4],
  [0.18, -0.2],
  [0.06, -0.1],
  [0, 0.05],
  [0, 0.5],
  [0.09, 0.56],
  [0.12, 0.66],
  [0.06, 0.77],
  [-0.1, 0.82],
  [-0.28, 0.76],
  [-0.32, 0.6],
  [-0.3, 0],
] as const;
/** The curtain wall's round coping. */
export const COPING = [
  [0, -0.62],
  [0.05, -0.5],
  [0.15, -0.36],
  [0.17, -0.18],
  [0.12, -0.02],
  [0, 0.09],
  [-0.2, 0.14],
] as const;
/** The section of a door's or a slit's rounded frame: [out from the opening's edge, off the wall's face]. */
export const ARCHITRAVE = [
  [0, -0.04],
  [0, 0.09],
  [0.035, 0.13],
  [0.11, 0.13],
  [0.16, 0.08],
  [0.17, 0],
] as const;
/** The radius of the corners of a door and of a slit. */
export const DOOR_R = 0.34;
export const SLIT_R = 0.2;
/** Pieces to a building's round corner, and to a whole drum, a tower or a dome. */
export const ARC = 5;
export const ROUND = 20;
/** The shallow half-round piers that break a long wall's face: metres between two, width, how far they stand out. */
export const PIER = { every: 5.6, w: 1.1, out: 0.15 } as const;
/**
 * A searchlight's head, about its pivot: the drum's radius, its depth behind and before the pivot, the glass's
 * own light. LAMP_AIM: the leg of its way it is drawn looking at, before it turns.
 */
export const LAMP_HEAD = { r: 0.6, back: 0.55, front: 0.46, glow: [2.4, 2.3, 1.9] as Vec3 };
export const LAMP_AIM = 1;

/** The cast roads (x, z), their width: from outside the gate round its blast wall to the officer's door, and their branches. */
export const ROADS: { at: [number, number][]; w: number }[] = [
  {
    w: 4.6,
    at: [
      [4, 49],
      [1.6, 42],
      [0.4, 34],
      [-0.4, 29.4],
      [-7.6, 29],
      [-7.6, 21.6],
      [8, 20.6],
      [9.4, 12],
      [11.4, 6],
      [11.8, -8],
      [19, -9],
      [19, -12.6],
    ],
  },
  // Along the north to the shelter and the sewer's yard.
  {
    w: 3.4,
    at: [
      [11.8, -11.6],
      [6.6, -12],
      [6.4, -20],
      [-4, -19.2],
      [-11.4, -19.4],
      [-15.4, -21.6],
      [-20.6, -21],
    ],
  },
  // To the motor pool.
  {
    w: 4,
    at: [
      [9, 17],
      [17, 17.4],
      [27, 17.2],
      [27, 22],
    ],
  },
];
/** The ruts of the lorries' wheels, off the roads. */
export const RUTS: { at: [number, number][]; gauge: number }[] = [
  {
    gauge: 1.7,
    at: [
      [4.4, 49],
      [2, 42],
      [0.8, 35.4],
    ],
  },
  {
    gauge: 1.7,
    at: [
      [-10.6, 18.4],
      [-10.4, 27],
      [-16, 27.4],
      [-22.4, 23],
      [-20, 12],
      [-19.6, 0],
    ],
  },
  {
    gauge: 1.7,
    at: [
      [14.8, 10],
      [15.4, 15],
      [22.6, 15.8],
      [23.4, 20.4],
    ],
  },
];
/** Cast slabs before the doors: x0, x1, z0, z1. */
export const APRONS: [number, number, number, number][] = [
  [-21.8, -19.6, 3, 6.4],
  [-20.8, -18.8, -9.8, -6.4],
  [-8, -4.4, 2, 3.8],
  [-18, -16.2, 9, 12.4],
  [15.4, 22.6, -12.8, -9.6],
  [6.8, 8.8, -28.8, -25.4],
  [-6.4, -1.8, -25.8, -23.4],
  [-27, -23.4, 20.2, 22],
];
export const MANHOLES: [number, number][] = [
  [-7.4, 25],
  [10.2, 13.4],
  [-12, -21],
  [6.4, -16],
  [22, -4.6],
];
/** Drains across the ground: x, z, their length, whether it runs along x. */
export const DRAINS: [x: number, z: number, l: number, along: boolean][] = [
  [0.4, 32.9, 5.4, true],
  [-15, 25.6, 2.4, true],
  [13.6, 1.6, 2.4, false],
  [-1, -21.2, 2.4, true],
  [26, 14.8, 2.4, true],
];
export const PUDDLES: [x: number, z: number, r: number][] = [
  [-13.6, 16.6, 0.9],
  [4.6, 10.4, 1.1],
  [-20.4, -21.6, 0.8],
  [25, 10.6, 0.9],
  [-3, 41, 1],
  [2.6, -14.2, 0.7],
  [-24, 29.6, 0.8],
];
