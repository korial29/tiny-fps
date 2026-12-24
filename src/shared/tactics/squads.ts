// The squads (lot 1, 2026-12-19; 1 to 4 a side of 3 or 4 fighters, one class each, by the requisition since 2026-12-20), and the orders a
// commander gives them, turned into each fighter's Order (src/shared/bot/order.ts) round a loose
// ring. Pure, no DOM (squads.test.ts).
import { ashore, navOf } from '../nav';
import type { Vec3 } from '../nav';
import type { Order } from '../bot/order';
import type { PlayerState } from '../types';
import type { World } from '../world';
import { FORMATIONS, formationSlots } from './formation';
import type { Formation } from './formation';
import {
  POINT_R,
  REGROUP,
  RUSH,
  RUSH_REPLAN,
  SLOT_R,
  STAGE,
  DEFAULT_FORCE,
  SQUAD_TYPES,
} from './data';
import type { Kinds } from './data';
import type { Force } from './force';

/** What a squad was told: go and hold a spot, go for an enemy, hold where each stands, follow the hero. */
export type Command =
  | {
      kind: 'move';
      at: Vec3;
      facing?: number;
      /**
       * Not a plain move: a retreat (X), which chases nobody on its way, or a formation laid where
       * the squad stood (orders.ts), which does not take cover on its own (settle.ts).
       */
      why?: 'retreat' | 'form';
    }
  | { kind: 'attack'; at: Vec3; foe: number }
  | {
      kind: 'hold';
      spots: Map<number, Vec3>;
      /** Why it holds, for the panel: told to hold (H), stopped (S), or in cover (C, cover.ts). */
      why?: 'hold' | 'stop' | 'cover';
      /** The fighters who crouch at their spots: behind cover lower than a man standing. */
      low?: ReadonlySet<number>;
    }
  | { kind: 'follow'; lead: number };

export interface Squad {
  team: number;
  /**
   * 0 to MAX_SQUADS - 1: its number and its key (1 to 4), its own till it is lost; a new squad takes
   * the lowest one free (roll.ts).
   */
  n: number;
  /** How many squads of its side had its number before it this match: with `n`, which squad it is. */
  wave: number;
  /** Its type (index into its side's Kinds, SQUAD_TYPES by default) and the class that type's fighters have. */
  type: number;
  role: number;
  /** Its fighters' ids, the hero first in his. */
  ids: number[];
  command: Command;
  /** Aggressive: it chases what it fights; defensive: it shoots on its way but never leaves it. */
  aggressive: boolean;
  /** How it stands at the spot it is sent to (formation.ts, key F). */
  formation: Formation;
}

/** Each fighter's squad's type, by id. */
export const typesOf = (squads: readonly Squad[]): Map<number, number> =>
  new Map(squads.flatMap(sq => sq.ids.map((id): [number, number] => [id, sq.type])));

/** A player as the squads see him. */
export interface Member {
  id: number;
  team: number;
  state: PlayerState;
}

/**
 * Each team's squads from its players in id order (the hero first on his side; `hero` may list
 * each seat's, multiplayer lot 2): squad n takes the
 * next of its type's size ids, by the side's `forces` entry (the requisition's); players past the
 * force are in no squad. Each holds where it stands until told otherwise.
 */
export const squadsOf = (
  players: readonly Member[],
  hero: number | readonly (number | undefined)[] | undefined,
  forces: readonly Force[] = [DEFAULT_FORCE, DEFAULT_FORCE],
  kinds: readonly Kinds[] = [SQUAD_TYPES, SQUAD_TYPES],
): Squad[] =>
  [0, 1].flatMap(team => {
    const heroes: readonly (number | undefined)[] = typeof hero === 'object' ? hero : [hero];
    const lead = (id: number) => heroes.includes(id);
    const mine = players
      .filter(p => p.team === team)
      .sort((a, b) => (lead(a.id) ? -1 : lead(b.id) ? 1 : a.id - b.id));
    let from = 0;
    return forces[team].map((type, n) => {
      const { size, role } = kinds[team][type];
      const ids = mine.slice(from, from + size).map(p => p.id);
      from += size;
      const spots = new Map<number, Vec3>(
        mine.filter(p => ids.includes(p.id)).map(p => [p.id, [p.state.x, p.state.y, p.state.z]]),
      );
      return {
        team,
        n,
        wave: 0,
        type,
        role,
        ids,
        command: { kind: 'hold', spots },
        aggressive: true,
        formation: FORMATIONS[0],
      } satisfies Squad;
    });
  });

/**
 * The k-th of n places on a loose ring round `at` (the first in the middle), on the nav's floor:
 * a place that falls off the floor's level (a roof's edge) stays on the spot itself.
 */
export const slot = (w: World, at: Vec3, k: number, n: number): Vec3 => {
  if (k === 0) {
    return at;
  }
  const a = (2 * Math.PI * (k - 1)) / Math.max(1, n - 1);
  const v: Vec3 = [at[0] + SLOT_R * Math.sin(a), at[1], at[2] + SLOT_R * Math.cos(a)];
  const on = ashore(navOf(w), w, v);
  return on && Math.abs(on[1] - at[1]) < 0.6 && Math.hypot(on[0] - v[0], on[2] - v[2]) < 1
    ? on
    : at;
};

/** The yaw from the squad's middle to `at` (0 faces -z), 0 when it stands on it. */
export const wayOf = (
  sq: Squad,
  alive: (id: number) => PlayerState | undefined,
  at: Vec3,
): number => {
  const c = centreOf(sq, alive);
  return c && Math.hypot(at[0] - c[0], at[2] - c[2]) > 0.5
    ? Math.atan2(-(at[0] - c[0]), -(at[2] - c[2]))
    : 0;
};

/** The squad's fighters up, by `alive`. */
export const upOf = (sq: Squad, alive: (id: number) => PlayerState | undefined) =>
  sq.ids.filter(id => alive(id));

/** Where the squad stands: its fighters' middle, or undefined once they are all down. */
export const centreOf = (
  sq: Squad,
  alive: (id: number) => PlayerState | undefined,
): Vec3 | undefined => {
  const up = sq.ids.map(alive).filter(p => !!p);
  if (!up.length) {
    return undefined;
  }
  const sum = up.reduce((s, p) => [s[0] + p.x, s[1] + p.y, s[2] + p.z], [0, 0, 0]);
  return sum.map(v => v / up.length) as Vec3;
};

/**
 * Each fighter's Order from his squad's command, by id: his place round the spot (the up ones
 * counted), the enemy to go for, the stance. A follower's places are round the hero (`skip`: the
 * hero himself, who plays by hand, gets none).
 */
export const ordersOf = (
  w: World,
  sq: Squad,
  alive: (id: number) => PlayerState | undefined,
  skip?: number,
): Map<number, Order> => {
  const out = new Map<number, Order>();
  const up = upOf(sq, alive).filter(id => id !== skip);
  const c = sq.command;
  const away = c.kind === 'move' && c.why === 'retreat';
  const stance = sq.aggressive && !away ? { chase: true } : {};
  const lead = c.kind === 'follow' ? alive(c.lead) : undefined;
  // A move or an attack: the formation's places, facing the way given, else the way there.
  const places =
    c.kind === 'move' || c.kind === 'attack'
      ? formationSlots(
          w,
          c.at,
          (c.kind === 'move' ? c.facing : undefined) ?? wayOf(sq, alive, c.at),
          sq.formation,
          up.length,
        )
      : undefined;
  up.forEach((id, k) => {
    if (c.kind === 'hold') {
      const p = alive(id)!;
      const low = c.low?.has(id) ? { crouch: true } : {};
      // In cover or stopped, it fires from where it is and never runs after an enemy.
      const keep = c.why === 'cover' || c.why === 'stop' ? {} : stance;
      out.set(id, { to: c.spots.get(id) ?? [p.x, p.y, p.z], ...keep, ...low });
      return;
    }
    const at: Vec3 | undefined = c.kind === 'follow' ? lead && [lead.x, lead.y, lead.z] : c.at;
    if (!at) {
      return;
    }
    // Far behind the hero, a follower runs for the hero himself, his way kept fresh, and chases nobody.
    const me = alive(id)!;
    if (c.kind === 'follow' && Math.hypot(me.x - at[0], me.z - at[2]) > RUSH) {
      out.set(id, { to: at, replan: RUSH_REPLAN });
      return;
    }
    if (c.kind !== 'follow') {
      out.set(id, {
        to: places![k],
        ...(c.kind === 'attack' ? { foe: c.foe } : {}),
        ...stance,
      });
      return;
    }
    // A follower keeps off the hero's own place: the ring round him, not its middle.
    out.set(id, { to: slot(w, at, k + 1, up.length + 1), ...stance });
  });
  return out;
};

/**
 * Ground Control's regroup (lot 1c, 2026-12-19): a squad sent onto a point it does not hold stops
 * STAGE metres short of it (neutral ones too: squads that went in one by one lost every even
 * fight, a mirrored test gave 41 kills against 134), its fighters gathering round the first of them up, until all stand
 * within REGROUP of him; then it goes in, and does not stop again for that command (`grouped`).
 * The command it plays now: its own, or a move to its leader's place.
 */
export const staged = (
  sq: Squad,
  alive: (id: number) => PlayerState | undefined,
  points: readonly { at: Vec3; owner: number }[],
  grouped: WeakSet<Command>,
): Command => {
  const c = sq.command;
  if (c.kind !== 'move' || grouped.has(c)) {
    return c;
  }
  // The point the move lands on, by place: a click gives its own array.
  const held = points.some(
    p => p.owner !== sq.team && Math.hypot(p.at[0] - c.at[0], p.at[2] - c.at[2]) <= POINT_R,
  );
  const up = sq.ids.map(alive).filter(p => !!p);
  const lead = up[0];
  if (!held || !lead || Math.hypot(lead.x - c.at[0], lead.z - c.at[2]) > STAGE) {
    return c;
  }
  if (up.every(p => Math.hypot(p.x - lead.x, p.z - lead.z) <= REGROUP)) {
    grouped.add(c);
    return c;
  }
  return { kind: 'move', at: [lead.x, lead.y, lead.z] };
};
