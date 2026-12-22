// The AI commander's vehicles (the user, 2026-12-22: it buys and uses them too): its plane circles
// the point its squads fight for next and goes at the enemies it uncovers, home for missiles in
// between; its jeep drives with its strongest squad and leaves it for an enemy close by. It buys one
// when no squad of its needs the points. Run at each look at the field (ai.ts). No DOM.
import { COMMAND_EVERY } from '../data';
import type { Vec3 } from '../../nav';
import type { Room } from '../../room';
import { SHIP } from '../../ship/constants';
import type { PlayerState } from '../../types';
import type { Point } from '../points';
import { centreOf } from '../squads';
import type { Squad } from '../squads';
import { AHEAD, FORAY, JEEP, PLANE, REST } from './data';
import { isCrew } from './fleet';
import type { Fleet } from './fleet';
import type { Vehicle, VehicleOrder } from './types';

const far = (a: { x: number; z: number }, b: Vec3) => Math.hypot(a.x - b[0], a.z - b[2]);

export const createPilots = (o: {
  room: Room;
  fleet: Fleet;
  squads: () => readonly Squad[];
  points: () => readonly Point[];
  alive: (id: number) => PlayerState | undefined;
  sees: (team: number, id: number) => boolean;
  bank: readonly number[];
  /** What it keeps in the bank beside a vehicle's price: its dearest rebuy (force.ts reserveOf()). */
  reserve: (team: number) => number;
}) => {
  const { fleet, alive } = o;
  /** The looks since each side last bought one, and the vehicles it bought: the kinds in turn. */
  const looks = [0, 0];
  const turns = [0, 0];

  /** Where its squads go: the point the strongest is sent to, and that squad's middle. */
  const front = (team: number) => {
    const best = o
      .squads()
      .filter(s => s.team === team)
      .map(s => ({ s, up: s.ids.filter(alive).length }))
      .sort((a, b) => b.up - a.up)[0];
    const c = best?.s.command;
    return {
      goal: c?.kind === 'move' || c?.kind === 'attack' ? c.at : undefined,
      middle: best && centreOf(best.s, alive),
    };
  };

  /** The nearest enemy on foot or at a wheel `team` sees within `range` of `from`. */
  const foeNear = (team: number, from: Vec3, range: number, air: boolean): number | undefined => {
    let [best, id] = [range, undefined as number | undefined];
    for (const p of o.room.players()) {
      const seen = p.info.team !== team && !p.state.down && o.sees(team, p.info.id);
      const flies = isCrew(p.info.id) && fleet.of(p.info.id)?.kind === PLANE;
      if (seen && (air || !flies) && far(p.state, from) < best) {
        [best, id] = [far(p.state, from), p.info.id];
      }
    }
    return id;
  };

  const same = (v: Vehicle, c: VehicleOrder) =>
    v.command.kind === c.kind &&
    ('foe' in c ? v.command.foe === c.foe : true) &&
    ('at' in c
      ? !!v.command.at && far({ x: v.command.at[0], z: v.command.at[2] }, c.at) < 8
      : true);
  const give = (v: Vehicle, c: VehicleOrder) => {
    if (!same(v, c)) {
      fleet.order(v.team, v.slot, c);
    }
  };

  /** The point its plane watches: one of its own in dispute, else the one its squads go to, else the nearest to the enemy's. */
  const watched = (team: number, goal: Vec3 | undefined): Vec3 => {
    const points = o.points();
    const open = points.find(p => p.owner === team && Math.abs(p.bar) < 1);
    return open?.at ?? goal ?? points[Math.floor(points.length / 2)].at;
  };

  /** The spot `ahead` metres before the squad at `middle` on its way to `goal`: `goal` once it is nearer. */
  const before = (middle: Vec3 | undefined, goal: Vec3, ahead: number): Vec3 => {
    const d = middle ? far({ x: goal[0], z: goal[2] }, middle) : 0;
    const k = ahead / d;
    return middle && d > ahead
      ? [middle[0] + (goal[0] - middle[0]) * k, goal[1], middle[2] + (goal[2] - middle[2]) * k]
      : goal;
  };

  return {
    /** `team`'s vehicles each toward what they do next. */
    command(team: number): void {
      const { goal, middle } = front(team);
      for (const v of fleet.list()) {
        if (v.team !== team || v.state !== 'up') {
          continue;
        }
        const r = fleet.rover(v);
        if (v.kind === PLANE) {
          const at = before(middle, watched(team, goal), AHEAD[PLANE]);
          // Out of missiles, home, and there till it is full again.
          const n = r.nades ?? 0;
          if (!n || (v.command.kind === 'retreat' && n < SHIP.MISSILES)) {
            give(v, { kind: 'retreat' });
            continue;
          }
          const on = v.command.foe;
          if (v.command.kind === 'attack' && alive(on!) && o.sees(team, on!)) {
            continue;
          }
          const foe = foeNear(team, at, FORAY, false);
          give(v, foe === undefined ? { kind: 'patrol', at } : { kind: 'attack', foe });
          continue;
        }
        const base = goal ? before(middle, goal, AHEAD[JEEP]) : middle;
        const foe = foeNear(team, [r.x, r.y, r.z], FORAY, false);
        if (foe !== undefined) {
          give(v, { kind: 'attack', foe });
        } else if (base) {
          give(v, { kind: 'move', at: base });
        } else {
          give(v, { kind: 'retreat' });
        }
      }
    },
    /** A vehicle for `team` when the bank pays it and its reserve, REST seconds after the last: a plane and a jeep in turn. */
    spend(team: number): void {
      looks[team]++;
      if (looks[team] * COMMAND_EVERY < REST) {
        return;
      }
      // The same turns for both: red bought its planes first, blue its jeeps (until 2026-12-22).
      const kind = turns[team] % 2 ? JEEP : PLANE;
      if (fleet.priceOf(team, kind) + o.reserve(team) <= o.bank[team] && fleet.buy(team, kind)) {
        looks[team] = 0;
        turns[team]++;
      }
    },
  };
};
