// Quantizers shared by the input and snapshot codecs; not part of the public protocol.
import { FLAG } from '../types';

/** A rover's floats, in wire order. */
export const ROVER_F = [
  ...['x', 'y', 'z', 'vx', 'vy', 'vz', 'yaw'],
  ...['pitch', 'roll', 'wy', 'wp', 'wr', 'steer'],
] as const;
/** The match block after the players and the rovers: the captures, the clock, the packs; the flags follow (2 to 16 bytes). */

/** The no-gun value of the ammo's 7 bits. */
export const NO_GUN = 127;

/** A flag's resting place on the wire: 1/16 m in an i16, so ±2 km. A ball's: 1/32 m, ±1 km. */
export const POS = 16;
export const BALL_POS = 32;
/** A ball's yaw: 256ths of a turn; its pitch: 127ths of a quarter turn. */
export const YAW8 = 128 / Math.PI;
export const PITCH8 = 254 / Math.PI;

export const TURN = 65536 / (2 * Math.PI);
/** Radians to 65536ths of a turn; the mask also folds negative and ≥ 2π angles into one turn. */
export const toTurn = (yaw: number): number => Math.round(yaw * TURN) & 0xffff;
export const clamp16 = (v: number): number => Math.max(-32768, Math.min(32767, Math.round(v)));
/** Pitch in 1/10000 rad, and back. */
export const toPitch = (pitch: number): number => clamp16(pitch * 10000);
export const fromPitch = (w: number): number => w / 10000;
export const fromTurn = (w: number): number => w / TURN;
/** A view tick in 1/256 tick, modulo the u16 tick circle (24 bits); absent is 0. */
export const toView = (view = 0): number => Math.round(view * 256) & 0xffffff;

/** Bytes of a flag on the wire, by its state. */
export const flagBytes = (state: number): number =>
  state === FLAG.CARRIED ? 2 : state === FLAG.DROPPED ? 8 : 1;

/** The bits of a flag's state byte that are its state (FLAG); the red flag's high nibble is the zone's. */
export const FLAG_STATE = 15;

/** Snapshot.zone in the high nibble of the red flag's state byte, plus one: 0 is no zone. */
export const zoneBits = (zone: number | undefined): number =>
  zone === undefined ? 0 : (zone + 1) << 4;
