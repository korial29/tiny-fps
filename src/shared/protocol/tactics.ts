// Tactics' own wire messages (multiplayer lot 3, 2026-12-21): what a commander's page sends the room
// (JSON text, validated here; the sender's team check is the room's, lot 5) and the MSG_TACTICS
// frame the room sends each team about twice a second. Encode and decode only: no room wiring yet.
//
// Frame, 9 + 2 × points + 8 × squads bytes (47 for 3 points and 4 squads; TACTICS_MAX_BYTES caps it):
//   [type u8 = MSG_TACTICS][points u8][squads u8][bank u16][seen u32]
//   points × [owner u8][progress u8]: owner is the holding team, NO_OWNER (255) for none; progress is
//     the capture bar (+1 red's full, -1 blue's) in 254ths from 0 (blue's full) to 254 (red's), 127 neutral.
//   squads × [order u8][flags u8][x i16][y i16][z i16], in squad order (n): order is an ORDER_KIND;
//     flags bit 0 aggressive, bits 1-2 the formation (FORMATIONS' index); the target is the move's
//     or the attack's spot in 1/16 m (POS), 0 for the other orders.
//   bank: the team's points, rounded, to 65535. seen: bit n set when fighter n (ids go below ALL,
//     up to ALL, 32) is an enemy this team sees through the fog.
import { MAX_SQUADS } from '../tactics/data';
import { ALL } from '../tactics/match';
import { MSG_TACTICS } from './constants';
import { clamp16, POS } from './wire';

export const [TACTICS_HEAD, TACTICS_POINT, TACTICS_SQUAD] = [9, 2, 8];
/** The most points and squads a frame carries (MAX_SQUADS is 4; maps have three points). */
export const [MAX_POINTS, MAX_SQUADS_WIRE] = [8, MAX_SQUADS];
/** The biggest frame: 8 points and 4 squads. */
export const TACTICS_MAX_BYTES =
  TACTICS_HEAD + TACTICS_POINT * MAX_POINTS + TACTICS_SQUAD * MAX_SQUADS_WIRE;
export const NO_OWNER = 255;
/** A squad's order on the wire. */
export const ORDER_KIND = { move: 0, attack: 1, hold: 2, stop: 3, cover: 4, follow: 5 } as const;
export type OrderKind = keyof typeof ORDER_KIND;
const KIND_NAMES = Object.keys(ORDER_KIND) as OrderKind[];
const BAR = 127;
/** The most squad types a side picks from (an index bound, a buy's kind and a force's entries). */
const MAX_TYPES = 16;

export interface TacticsPoint {
  /** The holding team, or -1. */
  owner: number;
  /** The bar, -1 to 1. */
  bar: number;
}
export interface TacticsSquad {
  order: OrderKind;
  aggressive: boolean;
  /** FORMATIONS' index, 0 to 3. */
  formation: number;
  /** The spot of a move or an attack, metres. */
  at?: [number, number, number];
}
export interface TacticsFrame {
  points: TacticsPoint[];
  squads: TacticsSquad[];
  bank: number;
  /** Ids of the enemies this team sees. */
  seen: number[];
}

export const encodeTactics = (f: TacticsFrame): ArrayBuffer => {
  const np = Math.min(f.points.length, MAX_POINTS);
  const ns = Math.min(f.squads.length, MAX_SQUADS_WIRE);
  const buf = new ArrayBuffer(TACTICS_HEAD + TACTICS_POINT * np + TACTICS_SQUAD * ns);
  const v = new DataView(buf);
  v.setUint8(0, MSG_TACTICS);
  v.setUint8(1, np);
  v.setUint8(2, ns);
  v.setUint16(3, Math.max(0, Math.min(0xffff, Math.round(f.bank))));
  v.setUint32(
    5,
    f.seen.reduce((m, id) => (id >= 0 && id < ALL ? (m | (1 << id)) >>> 0 : m), 0),
  );
  let o = TACTICS_HEAD;
  for (const p of f.points.slice(0, np)) {
    v.setUint8(o, p.owner < 0 ? NO_OWNER : p.owner);
    v.setUint8(o + 1, Math.round((Math.max(-1, Math.min(1, p.bar)) + 1) * BAR));
    o += TACTICS_POINT;
  }
  for (const q of f.squads.slice(0, ns)) {
    v.setUint8(o, ORDER_KIND[q.order]);
    v.setUint8(o + 1, (q.aggressive ? 1 : 0) | ((q.formation & 3) << 1));
    q.at?.forEach((m, i) => v.setInt16(o + 2 + 2 * i, clamp16(m * POS)));
    o += TACTICS_SQUAD;
  }
  return buf;
};

/** The frame, or null for a buffer that is not one (wrong type, short, a count too high or an unknown order). */
export const decodeTactics = (buf: ArrayBuffer): TacticsFrame | null => {
  if (buf.byteLength < TACTICS_HEAD) {
    return null;
  }
  const v = new DataView(buf);
  const [np, ns] = [v.getUint8(1), v.getUint8(2)];
  if (
    v.getUint8(0) !== MSG_TACTICS ||
    np > MAX_POINTS ||
    ns > MAX_SQUADS_WIRE ||
    buf.byteLength !== TACTICS_HEAD + TACTICS_POINT * np + TACTICS_SQUAD * ns
  ) {
    return null;
  }
  const mask = v.getUint32(5);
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
    const at: [number, number, number] = [
      v.getInt16(o + 2) / POS,
      v.getInt16(o + 4) / POS,
      v.getInt16(o + 6) / POS,
    ];
    squads.push({
      order,
      aggressive: (flags & 1) === 1,
      formation: (flags >> 1) & 3,
      ...(order === 'move' || order === 'attack' ? { at } : {}),
    });
  }
  const seen = Array.from({ length: ALL }, (_, id) => id).filter(id => (mask >>> id) & 1);
  return { points, squads, bank: v.getUint16(3), seen };
};

/** The orders a commander's page sends as text: SeatOrder's kinds (a buy has its own message). */
export const TEXT_ORDERS = [
  'move',
  'attack',
  'hold',
  'stop',
  'cover',
  'formation',
  'stance',
  'buy',
] as const;
export type TextOrder = (typeof TEXT_ORDERS)[number];
/** Metres a spot may be from the origin on any axis: well past every map. */
const REACH = 1000;
/** The longest `arg` string. */
const ARG_LEN = 16;

/** Client to room, one message a command; the room checks the sender's team (lot 5). */
export type TacticsText =
  /** Orders squads `squads` (0 to 3): `to` for a move, `foe` for an attack, `arg` a move's facing (radians) or a name. */
  | {
      t: 'order';
      squads: number[];
      kind: TextOrder;
      to?: [number, number, number];
      foe?: number;
      arg?: string | number;
    }
  /** Reinforce squad type `kind` (an index into the side's kinds), on the landing pad when `pad`. */
  | { t: 'buy'; kind: number; pad?: boolean }
  /** The drop's spot, metres. */
  | { t: 'drop'; at: [number, number, number] }
  /** The requisition's force (the types of its squads) and the commander ready. */
  | { t: 'ready'; force: number[] }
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
        (m.foe !== undefined && !index(m.foe, ALL)) ||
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
    case 'buy':
      return index(m.kind, MAX_TYPES) && (m.pad === undefined || typeof m.pad === 'boolean')
        ? { t: 'buy', kind: m.kind, ...(m.pad !== undefined ? { pad: m.pad as boolean } : {}) }
        : null;
    case 'drop':
      return spot(m.at) ? { t: 'drop', at: m.at } : null;
    case 'ready':
      return list(m.force, MAX_SQUADS_WIRE, MAX_TYPES) && m.force.length > 0
        ? { t: 'ready', force: m.force }
        : null;
    case 'possess':
      return typeof m.on === 'boolean' ? { t: 'possess', on: m.on } : null;
    default:
      return null;
  }
};

// The seen mask is a u32: ALL must fit it.
if (ALL > 32) {
  throw new Error('protocol/tactics: ALL ids no longer fit the u32 seen mask');
}
