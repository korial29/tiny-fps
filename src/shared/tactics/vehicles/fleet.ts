// The tactics' vehicles in the match (the user, 2026-12-22): each side's two jeeps, one
// from the start and the rest from the bank, and its last chance's plane (chance.ts), their crews (spare bodies of the room, ids ALL and up, benched
// until then), their arrival at the motor pool, their orders, and their end. A vehicle keeps one
// slot of Room.rovers by its side, place and kind, so that none ever shifts another's index for
// the pages (Room.slots: an empty slot is undrawn and unhittable). No DOM (fleet.test.ts).
import type { Order } from '../../bot/order';
import type { Intent } from '../../bot/types';
import { TICK_HZ } from '../../constants/core';
import type { Vec3 } from '../../nav';
import { respawn } from '../../physics';
import type { Room } from '../../room';
import { board } from '../../rover/seats';
import { park } from '../../rover/park';
import { vacant } from '../../rover/vacant';
import { MODE, NOBODY } from '../../types';
import type { PlayerState, Rover } from '../../types';
import { ALL, DROP_DELAY, FLIGHT_TIME } from '../data';
import type { Shop } from '../force';
import {
  CLEAR_R,
  CLEAR_WAIT,
  COMES_IN,
  JEEP,
  LAST,
  LEVELS,
  MAX_VEHICLES,
  PLANE,
  SEATS_OF,
  SLOTS,
} from './data';
import { gridOf } from './grid';
import { createGuns } from './guns';
import type { Guns } from './guns';
import { createJeep } from './jeep';
import type { Jeep } from './jeep';
import { createPlane } from './plane';
import type { Flight, Plane } from './plane';
import { vehicleCost } from './shop';
import type { Vehicle, VehicleCommand, VehicleOrder } from './types';

type Player = ReturnType<Room['players']>[number];
type Mind = { jeep?: Jeep; plane?: Plane; guns: Guns };

/** Whether body `id` is kept for a vehicle's crew: in no squad, ever. */
export const isCrew = (id: number): boolean => id >= ALL;

/** The place in Room.rovers of side `team`'s `nth` vehicle of `kind`: the cars, then the ships, each red's first (homeOf()). */
export const indexOf = (team: number, nth: number, kind: number): number =>
  (kind === PLANE ? 2 * MAX_VEHICLES : 0) + team * MAX_VEHICLES + nth;

export const createFleet = (o: {
  room: Room;
  shops: () => readonly Shop[];
  bank: number[];
  /** Whether `team` holds the point that lends the generator's cut. */
  generator: (team: number) => boolean;
  /** Whether `team` sees body `id`: its own, or one out of its fog. */
  sees: (team: number, id: number) => boolean;
  /** Fighter `id` when he is up. */
  alive: (id: number) => PlayerState | undefined;
  byId: () => ReadonlyMap<number, Player>;
  dead: Set<number>;
  benched: () => Set<number>;
  landed: Set<number>;
  ticks: () => number;
  /** The side whose planes fly lower in this match (data.ts LEVELS). */
  low: () => number;
  /** Where `team`'s plane goes by itself once it is there, until told otherwise. */
  post: (team: number) => Vec3;
  armOne: (p: Player) => void;
}) => {
  const { room, alive } = o;
  const w = room.world;
  // Read as the match loads: the ways' floor (grid.ts).
  gridOf(w);
  const parked = park(w);
  const pads = [...w.def.rovers!, ...w.def.ships!];
  const vehicles: Vehicle[] = [0, 1].flatMap(team =>
    Array.from({ length: SLOTS }, (_, slot): Vehicle => {
      const kind = slot === LAST ? PLANE : JEEP;
      return {
        team,
        slot,
        kind,
        state: 'none',
        index: indexOf(team, kind === PLANE ? 0 : slot, kind),
        crew: [],
        due: 0,
        command: { kind: 'hold' },
      };
    }),
  );
  let minds = new Map<Vehicle, Mind>();
  /** The places kept for the vehicles being loaded (loading.ts). */
  const kept = new Set<Vehicle>();
  /** Jeeps bought, and vehicles lost, by side, over the match. */
  const [bought, lost] = [
    [0, 0],
    [0, 0],
  ];

  const roverOf = (v: Vehicle): Rover => room.rovers[v.index];
  const padOf = (v: Vehicle) => pads[v.index];

  /** The bodies kept for vehicle `slot` of `team`, by id: two for a jeep, one for its plane. */
  const bodies = (team: number, slot: number): number[] =>
    room
      .players()
      .filter(p => isCrew(p.info.id) && p.info.team === team)
      .map(p => p.info.id)
      .sort((a, b) => a - b)
      .slice(slot * SEATS_OF, (slot + 1) * SEATS_OF);

  /** The nearest enemy the side sees, for its lasers. */
  const preyOf = (v: Vehicle, r: Rover): PlayerState | undefined => {
    let [best, prey]: [number, PlayerState | undefined] = [Infinity, undefined];
    for (const { info, state } of room.players()) {
      const d = Math.hypot(state.x - r.x, state.z - r.z);
      if (info.team !== v.team && !state.down && d < best && o.sees(v.team, info.id)) {
        // Another plane is no target for it: it fires at the ground.
        if (v.kind === JEEP || state.y < r.y - 8) {
          [best, prey] = [d, state];
        }
      }
    }
    return prey;
  };

  /** The foe of an attack, or, in the fog, where he was last seen; the order over once he is down. */
  const foeOf = (
    v: Vehicle,
  ): { x: number; y: number; z: number; vx: number; vz: number } | undefined => {
    const c = v.command;
    const p = c.foe === undefined ? undefined : alive(c.foe);
    if (!p) {
      return undefined;
    }
    if (o.sees(v.team, c.foe!)) {
      c.at = [p.x, p.y, p.z];
      return p;
    }
    return { x: c.at![0], y: c.at![1], z: c.at![2], vx: 0, vz: 0 };
  };

  const flightOf = (v: Vehicle, r: Rover): Flight => {
    const c = v.command;
    if (c.kind === 'attack') {
      const foe = foeOf(v);
      if (!foe) {
        v.command = { kind: 'hold', at: [r.x, r.y, r.z] };
        return { kind: 'hold', at: [r.x, r.y, r.z] };
      }
      return { kind: 'attack', foe };
    }
    if (c.kind === 'retreat') {
      const [x, y, z, yaw] = padOf(v);
      return { kind: 'land', pad: [x, y, z, yaw] };
    }
    return c.kind === 'patrol'
      ? { kind: 'patrol', at: c.at! }
      : { kind: 'hold', ...(c.at ? { at: c.at } : {}) };
  };

  /** The driver's or the pilot's input this tick (Room.minds). */
  const steer = (v: Vehicle): Intent | undefined => {
    const [r, m, t] = [roverOf(v), minds.get(v), o.ticks()];
    if (m?.plane) {
      const f = flightOf(v, r);
      const prey = v.command.kind === 'stop' ? undefined : preyOf(v, r);
      const i = m.plane.think(r, f, room.rovers);
      return r.steer < 0 ? i : m.guns.fire(i, r, f.kind === 'attack' ? f.foe : prey, t);
    }
    const c = v.command;
    const armed = (i: Intent | undefined, foe: Parameters<Guns['fire']>[2]) =>
      i && m!.guns.fire(i, r, foe, t);
    if (c.kind === 'attack') {
      const foe = foeOf(v);
      if (!foe) {
        v.command = { kind: 'hold' };
      }
      return armed(m?.jeep?.think(r, foe ? { foe } : {}, t, room.rovers), foe ?? preyOf(v, r));
    }
    return armed(m?.jeep?.think(r, c.at ? { to: c.at } : {}, t, room.rovers), preyOf(v, r));
  };

  /** Body `id`'s mind: out of play while benched, at the wheel, or (a gunner, one lying) his own bot's. */
  const mindOf = (id: number) => () => {
    if (o.benched().has(id)) {
      return null;
    }
    const v = vehicles.find(q => q.state === 'up' && q.crew[0] === id);
    return v && alive(id) ? steer(v) : undefined;
  };

  /** Vehicle `v` on spot `at` (a place in `pads`): whole, its crew back on their feet and seated. */
  const arrive = (v: Vehicle, at: number) => {
    const r = roverOf(v);
    Object.assign(r, { ...parked[at], driver: NOBODY, rider: NOBODY });
    if (v.kind === PLANE) {
      // Its lasers alone, never a missile (the user, 2026-12-22).
      r.nades = 0;
    }
    v.state = 'up';
    v.command = v.kind === PLANE ? { kind: 'patrol', at: o.post(v.team) } : { kind: 'hold' };
    minds.set(
      v,
      v.kind === PLANE
        ? {
            plane: createPlane(w, LEVELS[v.team === o.low() ? 0 : 1]),
            guns: createGuns(w, PLANE),
          }
        : { jeep: createJeep(w), guns: createGuns(w, JEEP) },
    );
    v.crew.forEach((id, k) => {
      const p = o.byId().get(id);
      if (!p) {
        return;
      }
      o.dead.delete(id);
      o.benched().delete(id);
      o.landed.add(id);
      respawn(p.state, w, p.info.team, room.kit(p));
      o.armOne(p);
      board(p.state, r, k as 0 | 1);
    });
  };

  /**
   * The spot a due vehicle comes down on: its own, else the side's other of its kind, clear of
   * every vehicle and every person; for CLEAR_WAIT seconds of the bots too. None: it waits.
   */
  const spotFor = (v: Vehicle): number | undefined => {
    const late = o.ticks() - v.due > CLEAR_WAIT * TICK_HZ;
    const all = [0, 1].map(nth => indexOf(v.team, nth, v.kind));
    return [v.index, ...all.filter(k => k !== v.index)].find(k => {
      const [x, y, z] = pads[k];
      const near = (q: { x: number; y: number; z: number }, d: number) =>
        Math.hypot(q.x - x, q.z - z) < d && Math.abs(q.y - y) < 6;
      return (
        !room.rovers.some(r => !vacant(r) && near(r, 2 * CLEAR_R)) &&
        !room.players().some(p => !p.state.down && (!late || !p.bot) && near(p.state, CLEAR_R))
      );
    });
  };

  /** The place a new vehicle of `kind` takes: a lost one's, else a free one, none kept for a loading. */
  const placeFor = (team: number, kind: number): Vehicle | undefined => {
    const mine = vehicles.filter(v => v.team === team && v.kind === kind && !kept.has(v));
    return mine.find(v => v.state === 'lost') ?? mine.find(v => v.state === 'none');
  };

  /** What a vehicle of `kind` costs `team` now: Infinity for a plane, never for sale, and with two jeeps on the field, on their way or loading. */
  const priceOf = (team: number, kind: number): number => {
    const v = placeFor(team, kind);
    return v ? vehicleCost(kind, o.shops()[team], v.state === 'lost', o.generator(team)) : Infinity;
  };

  const enlist = (v: Vehicle, due: number) => {
    Object.assign(v, {
      due,
      state: 'due',
      crew: bodies(v.team, v.slot),
      command: { kind: 'hold' } satisfies VehicleCommand,
    });
  };

  /** The place kept for `team`'s loading of `kind`, given up. */
  const release = (team: number, kind: number): Vehicle | undefined => {
    const v = [...kept].find(q => q.team === team && q.kind === kind);
    kept.delete(v!);
    return v;
  };

  return {
    /** Every crew's class, a marine's, before the roster goes out. */
    dress() {
      for (const p of room.players()) {
        if (isCrew(p.info.id)) {
          p.info = { ...p.info, role: 0 };
        }
      }
    },
    /** A new match with the jeeps each side starts with (their kinds, shop.ts startOf()), on their spots from the start. */
    reset(kinds: readonly (readonly number[])[]) {
      minds = new Map();
      kept.clear();
      bought.fill(0);
      lost.fill(0);
      room.minds.clear();
      room.fresh();
      for (const p of room.players()) {
        if (isCrew(p.info.id)) {
          room.minds.set(p.info.id, mindOf(p.info.id));
        }
      }
      for (const v of vehicles) {
        Object.assign(v, { state: 'none', crew: [], command: { kind: 'hold' } });
      }
      kinds.forEach((list, team) =>
        list.slice(0, MAX_VEHICLES).forEach((_, slot) => {
          const v = vehicles.find(q => q.team === team && q.slot === slot)!;
          enlist(v, o.ticks());
          bought[team]++;
          arrive(v, v.index);
        }),
      );
    },
    /** After each room tick: the vehicles lost, those due, and the crews of the gone out of play. */
    tick() {
      for (const v of vehicles) {
        const r = roverOf(v);
        if (v.state === 'up' && (r.wreck || vacant(r) || !alive(v.crew[0]))) {
          if (!r.wreck && !vacant(r)) {
            // Its driver is down and it stands (a fall under the map): nobody's any more.
            room.wreck(r, NOBODY, v.team);
          }
          v.state = 'lost';
          lost[v.team]++;
        }
        if (v.state === 'due' && o.ticks() >= v.due) {
          const at = spotFor(v);
          if (at !== undefined) {
            arrive(v, at);
          }
        }
        if (v.state === 'up') {
          // The crew never leaves its seat: whatever took one off it, he is back.
          v.crew.forEach((id, k) => {
            const p = alive(id);
            if (p && (p.mode !== MODE.RIDE || r[k ? 'rider' : 'driver'] !== id)) {
              board(p, r, k as 0 | 1);
            }
          });
        } else if (vacant(r)) {
          for (const id of v.crew) {
            o.benched().add(id);
            o.dead.add(id);
          }
        }
      }
    },
    /** The gunners' orders, with each refresh of the squads' (Order.seated). */
    orders(out: Map<number, Order>) {
      for (const v of vehicles) {
        const id = v.crew[1];
        if (v.state === 'up' && id !== undefined) {
          const r = roverOf(v);
          out.set(id, { to: [r.x, r.y, r.z], seated: true });
        }
      }
    },
    priceOf,
    /** Keeps the place priceOf() priced, for the vehicle of `kind` `team` has paid and loads. */
    keep(team: number, kind: number): void {
      const v = placeFor(team, kind);
      if (v) {
        kept.add(v);
      }
    },
    release,
    /** `team`'s vehicle of `kind`, loaded, is on its way to the place kept for it. Whether it had one. */
    send(team: number, kind: number): boolean {
      const v = release(team, kind);
      if (!v) {
        return false;
      }
      enlist(v, o.ticks() + FLIGHT_TIME * TICK_HZ);
      bought[team]++;
      return true;
    },
    /** The AI's way: buys `team` a vehicle of `kind` when its bank pays: it arrives DROP_DELAY seconds on. Whether it was bought. */
    buy(team: number, kind: number): boolean {
      const v = placeFor(team, kind);
      const cost = priceOf(team, kind);
      if (!v || !(cost <= o.bank[team])) {
        return false;
      }
      o.bank[team] -= cost;
      enlist(v, o.ticks() + DROP_DELAY * TICK_HZ);
      bought[team]++;
      return true;
    },
    /** `team`'s last chance's plane on its way (chance.ts): once a match, whatever its jeeps. Whether it was given. */
    grant(team: number): boolean {
      const v = vehicles.find(q => q.team === team && q.slot === LAST)!;
      if (v.state !== 'none') {
        return false;
      }
      enlist(v, o.ticks() + COMES_IN * TICK_HZ);
      return true;
    },
    /** The sides whose plane has come this match, since lost or not: both are told (view.ts). */
    planes: (): number[] =>
      vehicles
        .filter(v => v.kind === PLANE && (v.state === 'up' || v.state === 'lost'))
        .map(v => v.team),
    /** Order `c` to `team`'s vehicle `slot`: refused when it is not on the field, or cannot (a jeep's patrol, a foe unseen or its own). */
    order(team: number, slot: number, c: VehicleOrder): boolean {
      const v = vehicles.find(q => q.team === team && q.slot === slot);
      if (v?.state !== 'up') {
        return false;
      }
      const r = roverOf(v);
      const here: Vec3 = [r.x, r.y, r.z];
      switch (c.kind) {
        case 'move':
          v.command = { kind: 'move', at: c.at };
          return true;
        case 'patrol':
          if (v.kind !== PLANE) {
            return false;
          }
          v.command = { kind: 'patrol', at: c.at };
          return true;
        case 'attack': {
          const p = alive(c.foe);
          if (!p || o.byId().get(c.foe)?.info.team === team || !o.sees(team, c.foe)) {
            return false;
          }
          v.command = { kind: 'attack', foe: c.foe, at: [p.x, p.y, p.z] };
          return true;
        }
        case 'retreat': {
          const [x, y, z] = padOf(v);
          v.command = { kind: 'retreat', at: [x, y, z] };
          return true;
        }
        default:
          // A plane on the ground stays there; in the air it keeps over the spot. A jeep stands.
          v.command =
            v.kind === PLANE && r.steer >= 0 ? { kind: c.kind, at: here } : { kind: c.kind };
          return true;
      }
    },
    /** Both sides' vehicles, there or not: red's jeeps and its plane, then blue's. */
    list: (): readonly Vehicle[] => vehicles,
    rover: roverOf,
    /** Seconds till a due vehicle arrives, else 0. */
    left: (v: Vehicle) => (v.state === 'due' ? Math.max(0, (v.due - o.ticks()) / TICK_HZ) : 0),
    /** The sides' vehicles on the field or on their way: such a side is not wiped out (points.ts). */
    living: () => vehicles.filter(v => v.state === 'up' || v.state === 'due'),
    bought: () => bought,
    lost: () => lost,
    /** The vehicle body `id` is aboard, while it is on the field. */
    of: (id: number) => vehicles.find(v => v.state === 'up' && v.crew.includes(id)),
    /** Whether `team` sees vehicle `v`: its own, a wreck, or one whose crew is out of its fog. */
    seen: (team: number, v: Vehicle) => v.team === team || v.crew.some(id => o.sees(team, id)),
    /** The vehicles as `team` sees them, for its snapshot: an enemy's in its fog is its empty slot, on its spot. */
    shown(team: number, rovers: readonly Rover[]): Rover[] {
      const hidden = new Set(
        vehicles
          .filter(v => v.state === 'up' && v.team !== team && !v.crew.some(id => o.sees(team, id)))
          .map(v => v.index),
      );
      return rovers.map((r, k) => (hidden.has(k) ? { ...parked[k], hp: 0 } : r));
    },
  };
};

export type Fleet = ReturnType<typeof createFleet>;
