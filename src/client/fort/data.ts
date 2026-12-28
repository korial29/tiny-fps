// The numbers of the night fort's dressing (client/fort/), drawn only: what stands is in
// shared/fort/data.ts. Metres, y up; yaws as a player's (0 looks to -z).
import type { Vec3 } from '../mesh';

/** Where each of the fort's lamps hangs: against a wall it lights the foot of, or under a ceiling. */
export interface LampAt {
  /** The bracket on the wall's face, or the ceiling over the lamp. */
  at: Vec3;
  /** The way a wall's lamp stands out; none under a ceiling. */
  yaw?: number;
  /** Under a roof: lit from a room's height, for the room alone. */
  room?: boolean;
}

const [N, S, W, E] = [0, Math.PI, Math.PI / 2, -Math.PI / 2];

/**
 * The lamps: one at each door and gate, none on the breach, the sewer nor the roofs, so that the ways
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
  { at: [15, 7.5, 32], room: true },
  { at: [-32, 7.5, -32], room: true },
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
/** The bulb as it is drawn: over 1, the bloom picks it up. */
export const BULB: Vec3 = [1.9, 1.35, 0.7];

/** Lamps lit at once, the nearest to the eye: the rest of MAX_LIGHTS is the shots'. A room's counts as `far` times farther. */
export const LIT = 13;
export const FAR = 1.5;
/** Metres over which the farthest lit one fades out before the next takes its place. */
export const FADE = 6;
