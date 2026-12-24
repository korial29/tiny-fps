// Tactics' own wire messages (multiplayer lot 3, 2026-12-21): what a commander's page sends the room
// (JSON text, validated here; the sender's team check is the room's, lot 5) and the MSG_TACTICS
// frame the room sends each team about twice a second. Encode and decode only.
//
// Frame (lot 7, 2026-12-21: what a remote commander's boards need, the hold, the counts, the
// squads' fighters and the drops in sight), 21 + 2 × points + 14 × squads + 11 × drops
// + 2 × trainings + 1 × enemies seen bytes (83 for 3 points and 4 squads; TACTICS_MAX_BYTES caps it):
//   [type u8 = MSG_TACTICS][points u8][squads u8][drops u8][bank u16][seen u32]
//   [held u16 × 2][bought u8 × 2][up u8 × 2][of u8 × 2][trainings u8]
//   points × [owner u8][progress u8]: owner is the holding team, NO_OWNER (255) for none; progress is
//     the capture bar (+1 red's full, -1 blue's) in 254ths from 0 (blue's full) to 254 (red's), 127 neutral.
//   squads × [order u8][flags u8][x i16][y i16][z i16][type u8][ids u32][key u8], in squad order (n): order
//     is an ORDER_KIND; flags bit 0 aggressive, bits 1-2 and 4 the formation (FORMATIONS' index, bit 4 its third), bit 3
//     on the high ground; the target is the move's or the attack's spot in 1/16 m (POS), 0 for the
//     other orders; type its kind's index; ids bit k set for fighter k in it; key its
//     number (n) in bits 0-1, which a lost squad leaves free, and how many had it before it, modulo
//     64, over them (Squad.wave; the user, 2026-12-24).
//   drops × [team u8][n u8][left u8][due u16][x i16][y i16][z i16]: a drop under way the team may
//     see (its own, the enemy's under its radar), its squad, its seconds left in tenths, the tick
//     it lands (its key, modulo 65536) and its spot in 1/16 m.
//   trainings × [kind u8][state u8]: its squads being loaded (loading.ts), bit 7 held, the
//     others how far it is, 0 to 127.
//   enemies seen × [type u8]: the kind of each one's squad, by id, for the marker over him
//     (demo/rts/insignia.ts; the user, 2026-12-24), NO_TYPE (255) for one in none.
//   then, while there is any it may know of, the vehicles, the last chances come and the jeep
//     being loaded (vehicles.ts): [head u8], a byte a chance, 2 the loading and 13 a vehicle.
//   bank: the team's points, rounded, to 65535. seen: bit n set when fighter n (ids go below ALL,
//     up to ALL, 32) is an enemy this team sees through the fog. held: each side's seconds holding
//     the majority, in tenths; bought: the squads each side bought; up and of: each side's fighters
//     up, and in its squads.
import { ALL, MAX_SQUADS } from '../tactics/data';
import { BODIES, MAX_VEHICLES, SLOTS } from '../tactics/vehicles/data';
import type { Training } from '../tactics/loading';
import { MSG_TACTICS } from './constants';
import { getLoading, LOADING_BYTES, putLoading } from './loading';
import {
  MAX_VEHICLES_WIRE,
  VEHICLE_ORDERS,
  getVehicles,
  putVehicles,
  vehiclesSize,
} from './vehicles';
import type { TacticsVehicle, VehicleText } from './vehicles';
import type { LastChance } from '../tactics/vehicles/types';
import { clamp16, POS } from './wire';

export const [TACTICS_HEAD, TACTICS_POINT, TACTICS_SQUAD, TACTICS_DROP] = [21, 2, 14, 11];
/** The most points, squads and drops a frame carries (MAX_SQUADS is 4; maps have three points). */
export const [MAX_POINTS, MAX_SQUADS_WIRE, MAX_DROPS] = [8, MAX_SQUADS, 2 * MAX_SQUADS];
/**
 * The biggest frame: 8 points, 4 squads, 8 drops, a loading a slot, a side's fighters all seen, and 6 vehicles with
 * both last chances and a jeep loading.
 */
export const TACTICS_MAX_BYTES =
  TACTICS_HEAD +
  TACTICS_POINT * MAX_POINTS +
  TACTICS_SQUAD * MAX_SQUADS_WIRE +
  TACTICS_DROP * MAX_DROPS +
  LOADING_BYTES * MAX_SQUADS_WIRE +
  ALL / 2 +
  vehiclesSize(MAX_VEHICLES_WIRE, 2, true);
export const NO_OWNER = 255;
export const NO_TYPE = 255;
/** The squads that had a number before, told modulo this (the key's six bits). */
const WAVES = 64;
/** A squad's order on the wire. */
export const ORDER_KIND = {
  move: 0,
  attack: 1,
  hold: 2,
  stop: 3,
  cover: 4,
  follow: 5,
  retreat: 6,
} as const;
export type OrderKind = keyof typeof ORDER_KIND;
const KIND_NAMES = Object.keys(ORDER_KIND) as OrderKind[];
const BAR = 127;
/** The most squad types a side picks from (an index bound, a new squad's kind and a force's entries). */
const MAX_TYPES = 16;
/** Tenths of a second, the hold's and a drop's quantum. */
const TENTH = 10;

export interface TacticsPoint {
  /** The holding team, or -1. */
  owner: number;
  /** The bar, -1 to 1. */
  bar: number;
}
export interface TacticsSquad {
  /** Its number and which squad to have it (Squad.n, Squad.wave modulo 64): together, its key. */
  n: number;
  wave: number;
  order: OrderKind;
  aggressive: boolean;
  /** FORMATIONS' index, 0 to 7. */
  formation: number;
  /** Most of its fighters up hold the high ground over their enemy. */
  high: boolean;
  /** Its kind's index in its side's kinds. */
  type: number;
  /** Its fighters' ids, ascending (the hero's place first is the receiver's to know). */
  ids: number[];
  /** The spot of a move or an attack, metres. */
  at?: [number, number, number];
}
export interface TacticsDrop {
  team: number;
  /** The squad's key (Squad.n). */
  n: number;
  /** Seconds till it lands. */
  left: number;
  /** The tick it lands, modulo 65536: its key. */
  due: number;
  at: [number, number, number];
}
export interface TacticsFrame {
  points: TacticsPoint[];
  squads: TacticsSquad[];
  drops: TacticsDrop[];
  /** Its squads being loaded: unset without any. */
  trainings?: Training[];
  bank: number;
  /** Ids of the enemies this team sees. */
  seen: number[];
  /** The kind of each one's squad (its index in its side's kinds), beside `seen`: -1 for one in none. */
  seenTypes: number[];
  /** Each side's seconds holding the majority. */
  held: number[];
  /** The squads each side bought. */
  bought: number[];
  /** Each side's fighters up, and in its squads. */
  up: number[];
  of: number[];
  /** Its vehicles, those there or on their way, and the enemy's it sees: unset without any. */
  vehicles?: TacticsVehicle[];
  /** The sides' last chances come this match, plane and squad, whatever the fog: unset without any. */
  chances?: LastChance[];
  /** Its jeep being loaded: unset without one. */
  loading?: Training;
}

const maskOf = (ids: readonly number[]) =>
  ids.reduce((m, id) => (id >= 0 && id < ALL ? (m | (1 << id)) >>> 0 : m), 0);
const idsOf = (mask: number) =>
  Array.from({ length: ALL }, (_, id) => id).filter(id => (mask >>> id) & 1);
const u8 = (x: number) => Math.max(0, Math.min(255, Math.round(x)));
const u16 = (x: number) => Math.max(0, Math.min(0xffff, Math.round(x)));
const spotTo = (v: DataView, o: number, at: readonly number[]) =>
  at.forEach((m, i) => v.setInt16(o + 2 * i, clamp16(m * POS)));
const spotOf = (v: DataView, o: number): [number, number, number] => [
  v.getInt16(o) / POS,
  v.getInt16(o + 2) / POS,
  v.getInt16(o + 4) / POS,
];

export const encodeTactics = (f: TacticsFrame): ArrayBuffer => {
  const np = Math.min(f.points.length, MAX_POINTS);
  const ns = Math.min(f.squads.length, MAX_SQUADS_WIRE);
  const nd = Math.min(f.drops.length, MAX_DROPS);
  const trainings = (f.trainings ?? []).slice(0, MAX_SQUADS_WIRE);
  const { vehicles = [], chances = [], loading } = f;
  const seen = maskOf(f.seen);
  const enemies = idsOf(seen);
  const buf = new ArrayBuffer(
    TACTICS_HEAD +
      TACTICS_POINT * np +
      TACTICS_SQUAD * ns +
      TACTICS_DROP * nd +
      LOADING_BYTES * trainings.length +
      enemies.length +
      vehiclesSize(vehicles.length, chances.length, !!loading),
  );
  const v = new DataView(buf);
  v.setUint8(0, MSG_TACTICS);
  v.setUint8(1, np);
  v.setUint8(2, ns);
  v.setUint8(3, nd);
  v.setUint8(20, trainings.length);
  v.setUint16(4, u16(f.bank));
  v.setUint32(6, seen);
  [0, 1].forEach(t => {
    v.setUint16(10 + 2 * t, u16((f.held[t] ?? 0) * TENTH));
    v.setUint8(14 + t, u8(f.bought[t] ?? 0));
    v.setUint8(16 + t, u8(f.up[t] ?? 0));
    v.setUint8(18 + t, u8(f.of[t] ?? 0));
  });
  let o = TACTICS_HEAD;
  for (const p of f.points.slice(0, np)) {
    v.setUint8(o, p.owner < 0 ? NO_OWNER : p.owner);
    v.setUint8(o + 1, Math.round((Math.max(-1, Math.min(1, p.bar)) + 1) * BAR));
    o += TACTICS_POINT;
  }
  for (const q of f.squads.slice(0, ns)) {
    v.setUint8(o, ORDER_KIND[q.order]);
    v.setUint8(
      o + 1,
      (q.aggressive ? 1 : 0) |
        ((q.formation & 3) << 1) |
        (q.high ? 8 : 0) |
        ((q.formation & 4) << 2),
    );
    if (q.at) {
      spotTo(v, o + 2, q.at);
    }
    v.setUint8(o + 8, q.type & 0xff);
    v.setUint32(o + 9, maskOf(q.ids));
    v.setUint8(o + 13, (q.n & 3) | ((q.wave % WAVES) << 2));
    o += TACTICS_SQUAD;
  }
  for (const d of f.drops.slice(0, nd)) {
    v.setUint8(o, d.team & 0xff);
    v.setUint8(o + 1, d.n & 0xff);
    v.setUint8(o + 2, u8(d.left * TENTH));
    v.setUint16(o + 3, d.due & 0xffff);
    spotTo(v, o + 5, d.at);
    o += TACTICS_DROP;
  }
  for (const t of trainings) {
    putLoading(v, o, t);
    o += LOADING_BYTES;
  }
  for (const id of enemies) {
    const type = f.seenTypes[f.seen.indexOf(id)] ?? -1;
    v.setUint8(o++, type < 0 ? NO_TYPE : type);
  }
  putVehicles(v, o, vehicles, chances, loading);
  return buf;
};

/** The frame, or null for a buffer that is not one (wrong type, short, a count too high or an unknown order). */
export const decodeTactics = (buf: ArrayBuffer): TacticsFrame | null => {
  if (buf.byteLength < TACTICS_HEAD) {
    return null;
  }
  const v = new DataView(buf);
  const [np, ns, nd, nt] = [1, 2, 3, 20].map(at => v.getUint8(at));
  const seen = idsOf(v.getUint32(6));
  const base =
    TACTICS_HEAD +
    TACTICS_POINT * np +
    TACTICS_SQUAD * ns +
    TACTICS_DROP * nd +
    LOADING_BYTES * nt +
    seen.length;
  if (
    v.getUint8(0) !== MSG_TACTICS ||
    np > MAX_POINTS ||
    ns > MAX_SQUADS_WIRE ||
    nd > MAX_DROPS ||
    nt > MAX_SQUADS_WIRE ||
    buf.byteLength < base
  ) {
    return null;
  }
  const more = buf.byteLength > base ? getVehicles(v, base) : undefined;
  if (more === null) {
    return null;
  }
  let o = TACTICS_HEAD;
  const points = Array.from({ length: np }, (_, i): TacticsPoint => {
    const owner = v.getUint8(o + i * TACTICS_POINT);
    return {
      owner: owner === NO_OWNER ? -1 : owner,
      bar: v.getUint8(o + i * TACTICS_POINT + 1) / BAR - 1,
    };
  });
  o += TACTICS_POINT * np;
  const squads: TacticsSquad[] = [];
  for (let i = 0; i < ns; i++, o += TACTICS_SQUAD) {
    const order = KIND_NAMES[v.getUint8(o)];
    if (!order) {
      return null;
    }
    const flags = v.getUint8(o + 1);
    const key = v.getUint8(o + 13);
    squads.push({
      n: key & 3,
      wave: key >> 2,
      order,
      aggressive: (flags & 1) === 1,
      formation: ((flags >> 1) & 3) | ((flags >> 2) & 4),
      high: (flags & 8) === 8,
      type: v.getUint8(o + 8),
      ids: idsOf(v.getUint32(o + 9)),
      ...(order === 'move' || order === 'attack' || order === 'retreat'
        ? { at: spotOf(v, o + 2) }
        : {}),
    });
  }
  const drops: TacticsDrop[] = [];
  for (let i = 0; i < nd; i++, o += TACTICS_DROP) {
    drops.push({
      team: v.getUint8(o),
      n: v.getUint8(o + 1),
      left: v.getUint8(o + 2) / TENTH,
      due: v.getUint16(o + 3),
      at: spotOf(v, o + 5),
    });
  }
  const trainings = Array.from({ length: nt }, (_, i) => getLoading(v, o + i * LOADING_BYTES));
  o += LOADING_BYTES * nt;
  const seenTypes = seen.map((_, i) => {
    const type = v.getUint8(o + i);
    return type === NO_TYPE ? -1 : type;
  });
  const both = (read: (t: number) => number) => [read(0), read(1)];
  return {
    points,
    squads,
    drops,
    bank: v.getUint16(4),
    seen,
    seenTypes,
    held: both(t => v.getUint16(10 + 2 * t) / TENTH),
    bought: both(t => v.getUint8(14 + t)),
    up: both(t => v.getUint8(16 + t)),
    of: both(t => v.getUint8(18 + t)),
    ...(nt ? { trainings } : {}),
    ...(more?.vehicles.length ? { vehicles: more.vehicles } : {}),
    ...(more?.chances.length ? { chances: more.chances } : {}),
    ...(more?.loading ? { loading: more.loading } : {}),
  };
};

/** The orders a commander's page sends as text: SeatOrder's kinds. */
export const TEXT_ORDERS = [
  'move',
  'attack',
  'hold',
  'stop',
  'cover',
  'retreat',
  'formation',
  'stance',
] as const;
export type TextOrder = (typeof TEXT_ORDERS)[number];
/** Metres a spot may be from the origin on any axis: well past every map. */
const REACH = 1000;
/** The longest `arg` string. */
const ARG_LEN = 16;

/** Client to room, one message a command; the room checks the sender's team (lot 5). */
export type TacticsText =
  /** Orders squads `squads` (0 to 3): `to` for a move, `foe` for an attack, `arg` a move's facing (radians), a stance (1 aggressive, 0 not) or a name. */
  | {
      t: 'order';
      squads: number[];
      kind: TextOrder;
      to?: [number, number, number];
      foe?: number;
      arg?: string | number;
    }
  /**
   * A click on a new squad of type `kind` (an index into the side's kinds; tactics/training.ts): loaded while a slot is free, held,
   * gone on with; its loading given up with `cancel`. Landed on a flank held when `pad`.
   */
  | { t: 'recruit'; kind: number; pad?: boolean; cancel?: boolean }
  /** The drop's spot, metres. */
  | { t: 'drop'; at: [number, number, number] }
  /** The requisition's force (the types of its squads), its vehicles (kinds) and the commander ready. */
  | { t: 'ready'; force: number[]; vehicles?: number[] }
  | VehicleText
  /** Tab: the hero played by hand, or back to the tactics view. */
  | { t: 'possess'; on: boolean };

const index = (x: unknown, max: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < max;
const spot = (x: unknown): x is [number, number, number] =>
  Array.isArray(x) && x.length === 3 && x.every(m => Number.isFinite(m) && Math.abs(m) <= REACH);
const list = (x: unknown, len: number, max: number): x is number[] =>
  Array.isArray(x) && x.length <= len && x.every(n => index(n, max));

/** The tactics message in `raw`, or null for anything malformed, out of range or unknown. */
export const parseTacticsText = (raw: string): TacticsText | null => {
  let m: Record<string, unknown>;
  try {
    m = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!m || typeof m !== 'object') {
    return null;
  }
  switch (m.t) {
    case 'order': {
      const kind = TEXT_ORDERS.find(k => k === m.kind);
      const arg = m.arg;
      if (
        !kind ||
        !Array.isArray(m.squads) ||
        m.squads.length === 0 ||
        !list(m.squads, MAX_SQUADS_WIRE, MAX_SQUADS_WIRE) ||
        new Set(m.squads).size !== m.squads.length ||
        (m.to !== undefined && !spot(m.to)) ||
        (m.foe !== undefined && !index(m.foe, BODIES)) ||
        (arg !== undefined &&
          !(typeof arg === 'string' ? arg.length <= ARG_LEN : Number.isFinite(arg))) ||
        (kind === 'move' && m.to === undefined) ||
        (kind === 'attack' && m.foe === undefined)
      ) {
        return null;
      }
      return {
        t: 'order',
        squads: m.squads,
        kind,
        ...(m.to !== undefined ? { to: m.to as [number, number, number] } : {}),
        ...(m.foe !== undefined ? { foe: m.foe as number } : {}),
        ...(arg !== undefined ? { arg: arg as string | number } : {}),
      };
    }
    case 'recruit': {
      const flag = (x: unknown): x is boolean | undefined =>
        x === undefined || typeof x === 'boolean';
      const { pad, cancel } = m;
      if (!index(m.kind, MAX_TYPES) || !flag(pad) || !flag(cancel)) {
        return null;
      }
      return {
        t: 'recruit',
        kind: m.kind,
        ...(pad !== undefined ? { pad } : {}),
        ...(cancel !== undefined ? { cancel } : {}),
      };
    }
    case 'drop':
      return spot(m.at) ? { t: 'drop', at: m.at } : null;
    case 'ready':
      return list(m.force, MAX_SQUADS_WIRE, MAX_TYPES) &&
        m.force.length > 0 &&
        (m.vehicles === undefined || list(m.vehicles, MAX_VEHICLES, MAX_TYPES))
        ? {
            t: 'ready',
            force: m.force,
            ...(m.vehicles !== undefined ? { vehicles: m.vehicles as number[] } : {}),
          }
        : null;
    case 'vehicle': {
      const kind = VEHICLE_ORDERS.find(k => k === m.kind);
      const goes = kind === 'move' || kind === 'patrol';
      if (
        !kind ||
        !list(m.slots, SLOTS, SLOTS) ||
        !m.slots.length ||
        new Set(m.slots).size !== m.slots.length ||
        (goes ? !spot(m.to) : m.to !== undefined) ||
        (kind === 'attack' ? !index(m.foe, BODIES) : m.foe !== undefined)
      ) {
        return null;
      }
      return {
        t: 'vehicle',
        slots: m.slots,
        kind,
        ...(goes ? { to: m.to as [number, number, number] } : {}),
        ...(kind === 'attack' ? { foe: m.foe as number } : {}),
      };
    }
    case 'garage':
      return index(m.kind, MAX_TYPES) && (m.cancel === undefined || typeof m.cancel === 'boolean')
        ? { t: 'garage', kind: m.kind, ...(m.cancel ? { cancel: true } : {}) }
        : null;
    case 'possess':
      return typeof m.on === 'boolean' ? { t: 'possess', on: m.on } : null;
    default:
      return null;
  }
};

// The seen mask is a u32: ALL must fit it, and a squad's number the key's two bits.
if (ALL > 32 || MAX_SQUADS > 4) {
  throw new Error('protocol/tactics: ALL ids or MAX_SQUADS numbers no longer fit the frame');
}
