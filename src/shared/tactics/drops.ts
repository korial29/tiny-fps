// The reinforcements under way (moved out of tactics.ts, 2026-12-20): what a squad's reinforcement
// brings and costs, its purchase, and the drops that land, each fighter back on his feet by the
// dropship. The bank and the counts are tactics.ts's, handed in. No DOM.
import { TICK_HZ } from '../constants/core';
import { respawn } from '../physics';
import type { Room } from '../room';
import type { PlayerState } from '../types';
import { dropLanding } from './dropship/land';
import type { Shop } from './force';
import type { Point } from './points';
import { costOf, dropOf, holds, landsAt, neediest } from './reinforce';
import type { Drop } from './reinforce';
import { centreOf } from './squads';
import type { Squad } from './squads';

type Player = ReturnType<Room['players']>[number];

export const createDrops = (o: {
  room: Room;
  squads: () => readonly Squad[];
  points: () => readonly Point[];
  shops: () => readonly Shop[];
  alive: (id: number) => PlayerState | undefined;
  byId: () => ReadonlyMap<number, Player>;
  /** The fighters out of the match, and those landed this tick (their EV.RESPAWN is no death). */
  dead: Set<number>;
  /** The fighters in no squad yet, or in a new one not landed (recruit.ts): undrawn. */
  benched: () => Set<number>;
  landed: Set<number>;
  bank: number[];
  bought: number[];
  ticks: () => number;
  armOne: (p: Player) => void;
  refresh: () => void;
}) => {
  const { alive } = o;
  let drops: Drop[] = [];
  /**
   * A squad's fighters down and not already in a drop: what a reinforcement brings. A second drop
   * may follow one under way, so that a squad never counts more than its fighters, those in
   * flight with them (the main session, 2026-12-20).
   */
  const flying = (sq: Squad) =>
    new Set(drops.filter(d => d.team === sq.team && d.n === sq.n).flatMap(d => d.ids));
  const missing = (sq: Squad) => {
    const on = flying(sq);
    return sq.ids.filter(id => !alive(id) && !on.has(id));
  };
  /** What reinforcing `sq` costs now, its fighters in flight counted up: Infinity, nothing to buy. */
  const priceOf = (sq: Squad): number =>
    costOf(
      sq.ids.length - missing(sq).length,
      holds(o.points(), sq.team, 'generator'),
      sq.type,
      o.shops()[sq.team].kinds,
    );
  /**
   * `sq`'s fighters down on their way: they land `delay` seconds on (DROP_DELAY), at a flank its side holds
   * (A or C) with `pad` or when nearer its goal, else at the side's landing zone (reinforce.ts
   * landsAt()).
   */
  const fly = (sq: Squad, pad: boolean, ids: number[], delay?: number): void => {
    const c = sq.command;
    const goal = c.kind === 'move' || c.kind === 'attack' ? c.at : centreOf(sq, alive);
    drops.push(
      dropOf(
        sq.team,
        sq.n,
        ids,
        landsAt(o.room.world, o.points(), sq.team, goal, pad),
        o.ticks(),
        TICK_HZ,
        delay,
      ),
    );
  };
  /** A drop bought (fly()), counted with its side's. */
  const send = (sq: Squad, pad: boolean, delay?: number): void => {
    o.bought[sq.team]++;
    fly(sq, pad, missing(sq), delay);
  };
  /**
   * The free squad of `team`'s last chance on its way (vehicles/chance.ts): its neediest one
   * (reinforce.ts neediest()), `men` fighters at most, no purchase. The squad, or none short of anyone.
   */
  const rally = (team: number, men: number): Squad | undefined => {
    const mine = o.squads().filter(s => s.team === team);
    const k = neediest(
      mine.map(sq => ({
        up: sq.ids.filter(id => alive(id)).length,
        lost: missing(sq).length,
        coming: flying(sq).size > 0,
      })),
    );
    if (k === undefined) {
      return undefined;
    }
    fly(mine[k], false, missing(mine[k]).slice(0, men));
    return mine[k];
  };
  /** Buys `sq` its reinforcement when its side can pay (send()). Whether it was bought. */
  const buy = (sq: Squad, pad = false): boolean => {
    const cost = priceOf(sq);
    if (!(cost <= o.bank[sq.team])) {
      return false;
    }
    o.bank[sq.team] -= cost;
    send(sq, pad);
    return true;
  };
  /**
   * The drops due this tick: each fighter back on his feet in a spread round the landing spot, his
   * class's kit at DROP_RANK, the spawn's effect with him (EV.RESPAWN); he joins his squad's order.
   */
  const land = () => {
    const due = drops.filter(d => d.due <= o.ticks());
    if (!due.length) {
      return;
    }
    drops = drops.filter(d => d.due > o.ticks());
    for (const d of due) {
      const sq = o.squads().find(q => q.team === d.team && q.n === d.n);
      // Out of the dropship at the ramp's foot (dropship/land.ts), never under its hull.
      const places = dropLanding(o.room.world, d.at, d.team).places;
      d.ids.forEach((id, k) => {
        const p = o.byId().get(id);
        if (!p || alive(id)) {
          return;
        }
        o.dead.delete(id);
        o.benched().delete(id);
        o.landed.add(id);
        respawn(p.state, o.room.world, p.info.team, o.room.kit(p));
        Object.assign(p.state, {
          x: places[k][0],
          y: places[k][1],
          z: places[k][2],
          vx: 0,
          vy: 0,
          vz: 0,
        });
        o.armOne(p);
        // A squad that holds: the newcomer holds by his mates, or where he landed.
        const c = sq?.command;
        if (c?.kind === 'hold') {
          c.spots.set(id, centreOf(sq!, q => (q === id ? undefined : alive(q))) ?? places[k]);
        }
      });
    }
    o.refresh();
  };

  return {
    missing,
    priceOf,
    buy,
    send,
    rally,
    land,
    /** The drops under way. */
    list: (): readonly Drop[] => drops,
    reset() {
      drops = [];
    },
    /** Fighters `a` and `b` changed places (takeover.ts): so do they in the drops under way. */
    swap(a: number, b: number) {
      for (const d of drops) {
        d.ids = d.ids.map(id => (id === a ? b : id === b ? a : id));
      }
    },
  };
};
