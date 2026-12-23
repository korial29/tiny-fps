// The vehicles' part of the tactics' wire (the user, 2026-12-22): the section a MSG_TACTICS frame
// ends with while its team has a vehicle or sees one of the enemy's, or once a side's last chance's plane
// has come, or while it loads a jeep (none: the frame is as before),
// and a commander's vehicle messages. Encode, decode and validate only (vehicles.test.ts).
//
// Section: [head u8], a byte for each last chance come, the jeep being loaded, then count × VEHICLE_BYTES; head bits 0-2 the count, bits 3-4 whether red's,
// then blue's, last chance's plane has come this match: both teams are told, whatever the fog. Bit 5
// whether the team loads a jeep: its two bytes (loading.ts), that team alone is told.
// A chance's byte: bits 0-3 the place of the squad come with the plane, bits 4-7 its kind; NONE without one.
//   [flags u8][hp u8][order u8][left u8][rover u8][driver u8][foe u8][x i16][y i16][z i16]
//   flags: bit 0 the team, bits 1-2 the slot, bit 3 the kind, bits 4-5 the state (STATES); order a
//   VEHICLE_ORDERS index, NONE for an enemy's (his orders are his); left the seconds till it
//   arrives, in tenths; rover its place in the snapshot's rovers; driver its driver's id, the `foe`
//   an attack on it names; foe the one it is after, NONE without; the spot of its order in 1/16 m,
//   its own where it stands when the order has none.
import type { Training } from '../tactics/loading';
import { SLOTS } from '../tactics/vehicles/data';
import type { LastChance, VehicleOrder, VehicleState } from '../tactics/vehicles/types';
import { getLoading, LOADING_BYTES, putLoading } from './loading';
import { clamp16, POS } from './wire';

export const VEHICLE_BYTES = 13;
/** The most a frame carries: both sides'. */
export const MAX_VEHICLES_WIRE = 2 * SLOTS;
/** The head's bits of the count, the first of the planes', and the loading's. */
const [COUNT, PLANES, LOADS] = [7, 3, 5];
const NONE = 255;
const TENTH = 10;
const STATES: readonly VehicleState[] = ['none', 'due', 'up', 'lost'];
/** A vehicle's orders, by their index on the wire. */
export const VEHICLE_ORDERS = ['move', 'attack', 'hold', 'stop', 'retreat', 'patrol'] as const;
type Kind = VehicleOrder['kind'];

export interface TacticsVehicle {
  team: number;
  /** The key of its orders: 0 or 1 a jeep, LAST the plane (tactics/vehicles/data.ts). */
  slot: number;
  /** JEEP or PLANE (tactics/vehicles/data.ts). */
  kind: number;
  state: VehicleState;
  hp: number;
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

/** Bytes the section of `n` vehicles, `m` last chances and a loading takes: none for none. */
export const vehiclesSize = (n: number, m = 0, loads = false): number =>
  n || m || loads
    ? 1 + m + (loads ? LOADING_BYTES : 0) + VEHICLE_BYTES * Math.min(n, MAX_VEHICLES_WIRE)
    : 0;

/** Writes the section of `list`, `chances` (one a side at most) and `loading` at `o`: nothing for none of them. */
export const putVehicles = (
  v: DataView,
  o: number,
  list: readonly TacticsVehicle[],
  chances: readonly LastChance[] = [],
  loading?: Training,
): void => {
  if (!list.length && !chances.length && !loading) {
    return;
  }
  const sent = list.slice(0, MAX_VEHICLES_WIRE);
  v.setUint8(
    o++,
    chances.reduce((h, c) => h | (1 << (PLANES + c.team)), sent.length) |
      (loading ? 1 << LOADS : 0),
  );
  for (const { squad } of [...chances].sort((a, b) => a.team - b.team)) {
    v.setUint8(o++, squad ? (squad.n & 15) | ((squad.type & 15) << 4) : NONE);
  }
  if (loading) {
    putLoading(v, o, loading);
    o += LOADING_BYTES;
  }
  for (const q of sent) {
    v.setUint8(
      o,
      (q.team & 1) | ((q.slot & 3) << 1) | ((q.kind & 1) << 3) | (STATES.indexOf(q.state) << 4),
    );
    v.setUint8(o + 1, u8(q.hp));
    v.setUint8(o + 2, q.order ? VEHICLE_ORDERS.indexOf(q.order) : NONE);
    v.setUint8(o + 3, u8(q.left * TENTH));
    v.setUint8(o + 4, u8(q.rover));
    v.setUint8(o + 5, u8(q.driver));
    v.setUint8(o + 6, q.foe === undefined ? NONE : u8(q.foe));
    q.at.forEach((m, i) => v.setInt16(o + 7 + 2 * i, clamp16(m * POS)));
    o += VEHICLE_BYTES;
  }
};

/** The section from `o` to the buffer's end: null when it is not one (its length, an unknown state or order). */
export const getVehicles = (
  v: DataView,
  o: number,
): { vehicles: TacticsVehicle[]; chances: LastChance[]; loading?: Training } | null => {
  const head = o < v.byteLength ? v.getUint8(o) : 0;
  const n = head & COUNT;
  const planes = [0, 1].filter(t => (head >> (PLANES + t)) & 1);
  const loads = !!((head >> LOADS) & 1);
  if (
    !head ||
    head >> (LOADS + 1) ||
    n > MAX_VEHICLES_WIRE ||
    v.byteLength !== o + vehiclesSize(n, planes.length, loads)
  ) {
    return null;
  }
  const chances = planes.map((team, k): LastChance => {
    const b = v.getUint8(o + 1 + k);
    return { team, ...(b === NONE ? {} : { squad: { n: b & 15, type: b >> 4 } }) };
  });
  const at = o + 1 + planes.length;
  const out: TacticsVehicle[] = [];
  for (let k = at + (loads ? LOADING_BYTES : 0); k < v.byteLength; k += VEHICLE_BYTES) {
    const [flags, order, foe] = [v.getUint8(k), v.getUint8(k + 2), v.getUint8(k + 6)];
    if (flags >> 6 || (order !== NONE && !VEHICLE_ORDERS[order])) {
      return null;
    }
    out.push({
      team: flags & 1,
      slot: (flags >> 1) & 3,
      kind: (flags >> 3) & 1,
      state: STATES[(flags >> 4) & 3],
      hp: v.getUint8(k + 1),
      ...(order === NONE ? {} : { order: VEHICLE_ORDERS[order] }),
      left: v.getUint8(k + 3) / TENTH,
      rover: v.getUint8(k + 4),
      driver: v.getUint8(k + 5),
      ...(foe === NONE ? {} : { foe }),
      at: [7, 9, 11].map(b => v.getInt16(k + b) / POS) as [number, number, number],
    });
  }
  return { vehicles: out, chances, ...(loads ? { loading: getLoading(v, at) } : {}) };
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
  /**
   * A click on a vehicle of `kind` (VEHICLE_KINDS: a jeep, the plane is not for sale), as on a squad's:
   * loaded from the bank while a place is free, held, gone on with; its loading given up with `cancel`.
   */
  | { t: 'garage'; kind: number; cancel?: boolean };
