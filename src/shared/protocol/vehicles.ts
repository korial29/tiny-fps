// The vehicles' part of the tactics' wire (the user, 2026-12-22): the section a MSG_TACTICS frame
// ends with while its team has a vehicle or sees one of the enemy's (none: the frame is as before),
// and a commander's vehicle messages. Encode, decode and validate only (vehicles.test.ts).
//
// Section: [count u8] then count × VEHICLE_BYTES:
//   [flags u8][hp u8][missiles u8][order u8][left u8][rover u8][driver u8][foe u8][x i16][y i16][z i16]
//   flags: bit 0 the team, bit 1 the slot, bits 2-3 the kind, bits 4-5 the state (STATES); order a
//   VEHICLE_ORDERS index, NONE for an enemy's (his orders are his); left the seconds till it
//   arrives, in tenths; rover its place in the snapshot's rovers; driver its driver's id, the `foe`
//   an attack on it names; foe the one it is after, NONE without; the spot of its order in 1/16 m,
//   its own where it stands when the order has none.
import { MAX_VEHICLES } from '../tactics/vehicles/data';
import type { VehicleOrder, VehicleState } from '../tactics/vehicles/types';
import { clamp16, POS } from './wire';

export const VEHICLE_BYTES = 14;
/** The most a frame carries: both sides'. */
export const MAX_VEHICLES_WIRE = 2 * MAX_VEHICLES;
const NONE = 255;
const TENTH = 10;
const STATES: readonly VehicleState[] = ['none', 'due', 'up', 'lost'];
/** A vehicle's orders, by their index on the wire. */
export const VEHICLE_ORDERS = ['move', 'attack', 'hold', 'stop', 'retreat', 'patrol'] as const;
type Kind = VehicleOrder['kind'];

export interface TacticsVehicle {
  team: number;
  /** 0 or 1: the key of its orders. */
  slot: number;
  /** Its index in VEHICLE_KINDS (tactics/vehicles/data.ts): JEEP or PLANE. */
  kind: number;
  state: VehicleState;
  hp: number;
  missiles: number;
  /** What its commander told it: unset for an enemy's. */
  order?: Kind;
  /** Seconds till it arrives (state 'due'), else 0. */
  left: number;
  /** Its place in the snapshot's rovers. */
  rover: number;
  /** Its driver's id: the `foe` of an attack on it. */
  driver: number;
  /** The enemy it goes for. */
  foe?: number;
  /** Where its order takes it, metres; the place it arrives at while it is due. */
  at: [number, number, number];
}

const u8 = (x: number) => Math.max(0, Math.min(255, Math.round(x)));

/** Bytes the section of `n` vehicles takes: none for none. */
export const vehiclesSize = (n: number): number =>
  n ? 1 + VEHICLE_BYTES * Math.min(n, MAX_VEHICLES_WIRE) : 0;

/** Writes the section of `list` at `o`: nothing for an empty one. */
export const putVehicles = (v: DataView, o: number, list: readonly TacticsVehicle[]): void => {
  if (!list.length) {
    return;
  }
  const sent = list.slice(0, MAX_VEHICLES_WIRE);
  v.setUint8(o++, sent.length);
  for (const q of sent) {
    v.setUint8(
      o,
      (q.team & 1) | ((q.slot & 1) << 1) | ((q.kind & 3) << 2) | (STATES.indexOf(q.state) << 4),
    );
    v.setUint8(o + 1, u8(q.hp));
    v.setUint8(o + 2, u8(q.missiles));
    v.setUint8(o + 3, q.order ? VEHICLE_ORDERS.indexOf(q.order) : NONE);
    v.setUint8(o + 4, u8(q.left * TENTH));
    v.setUint8(o + 5, u8(q.rover));
    v.setUint8(o + 6, u8(q.driver));
    v.setUint8(o + 7, q.foe === undefined ? NONE : u8(q.foe));
    q.at.forEach((m, i) => v.setInt16(o + 8 + 2 * i, clamp16(m * POS)));
    o += VEHICLE_BYTES;
  }
};

/** The section from `o` to the buffer's end: null when it is not one (its length, an unknown state or order). */
export const getVehicles = (v: DataView, o: number): TacticsVehicle[] | null => {
  const n = o < v.byteLength ? v.getUint8(o) : 0;
  if (!n || n > MAX_VEHICLES_WIRE || v.byteLength !== o + vehiclesSize(n)) {
    return null;
  }
  const out: TacticsVehicle[] = [];
  for (let k = o + 1; k < v.byteLength; k += VEHICLE_BYTES) {
    const [flags, order, foe] = [v.getUint8(k), v.getUint8(k + 3), v.getUint8(k + 7)];
    if (flags >> 6 || (order !== NONE && !VEHICLE_ORDERS[order])) {
      return null;
    }
    out.push({
      team: flags & 1,
      slot: (flags >> 1) & 1,
      kind: (flags >> 2) & 3,
      state: STATES[(flags >> 4) & 3],
      hp: v.getUint8(k + 1),
      missiles: v.getUint8(k + 2),
      ...(order === NONE ? {} : { order: VEHICLE_ORDERS[order] }),
      left: v.getUint8(k + 4) / TENTH,
      rover: v.getUint8(k + 5),
      driver: v.getUint8(k + 6),
      ...(foe === NONE ? {} : { foe }),
      at: [8, 10, 12].map(b => v.getInt16(k + b) / POS) as [number, number, number],
    });
  }
  return out;
};

/** A commander's vehicle messages (the room checks his seat: tactics/hook.ts). */
export type VehicleText =
  /** Orders vehicles `slots`: `to` for a move and a patrol, `foe` for an attack. */
  | {
      t: 'vehicle';
      slots: number[];
      kind: Kind;
      to?: [number, number, number];
      foe?: number;
    }
  /** Buys a vehicle of `kind` (VEHICLE_KINDS) from the bank. */
  | { t: 'garage'; kind: number };
