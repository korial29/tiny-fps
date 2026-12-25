// The drops under way (moved out of tactics.ts, 2026-12-20): the new squads bought and the last
// chance's free one, on their way and landed, each fighter on his feet by the dropship. Nobody buys
// a squad's fallen back (the user, 2026-12-24). The counts are tactics.ts's, handed in. No DOM.
import { TICK_HZ } from '../constants/core';
import { respawn } from '../physics';
import type { Vec3 } from '../nav';
import type { Room } from '../room';
import type { PlayerState } from '../types';
import { FORWARD_DELAY } from './data';
import { dropLanding } from './dropship/land';
import type { Point } from './points';
import { dropOf, flanksOf, landsAt, neediest } from './reinforce';
import type { Drop } from './reinforce';
import { centreOf } from './squads';
import type { Squad } from './squads';

type Player = ReturnType<Room['players']>[number];

export const createDrops = (o: {
  room: Room;
  squads: () => readonly Squad[];
  points: () => readonly Point[];
  alive: (id: number) => PlayerState | undefined;
  byId: () => ReadonlyMap<number, Player>;
  /** The fighters out of the match, and those landed this tick (their EV.RESPAWN is no death). */
  dead: Set<number>;
  /** The fighters in no squad yet, or in a new one not landed (recruit.ts): undrawn. */
  benched: () => Set<number>;
  landed: Set<number>;
  bought: number[];
  ticks: () => number;
  armOne: (p: Player) => void;
  refresh: () => void;
}) => {
  const { alive } = o;
  let drops: Drop[] = [];
  const flying = (sq: Squad) =>
    new Set(drops.filter(d => d.team === sq.team && d.n === sq.n).flatMap(d => d.ids));
  /** A squad's fighters down and not already in a drop. */
  const missing = (sq: Squad) => {
    const on = flying(sq);
    return sq.ids.filter(id => !alive(id) && !on.has(id));
  };
  /**
   * Where `sq`'s drop lands: a flank its side holds (A or C) with `pad` or when nearer its goal, else
   * the side's landing zone (reinforce.ts landsAt()).
   */
  const spotOf = (sq: Squad, pad: boolean): Vec3 => {
    const c = sq.command;
    const goal = c.kind === 'move' || c.kind === 'attack' ? c.at : centreOf(sq, alive);
    return landsAt(o.room.world, o.points(), sq.team, goal, pad);
  };
  /** `sq`'s fighters down on their way: they land at `at`, `delay` seconds on (DROP_DELAY). */
  const fly = (
    sq: Squad,
    pad: boolean,
    ids: number[] = missing(sq),
    at: Vec3 = spotOf(sq, pad),
    delay?: number,
  ): void => {
    drops.push(dropOf(sq.team, sq.n, ids, at, o.ticks(), TICK_HZ, delay));
  };
  /** A drop bought, counted with its side's: FORWARD_DELAY more than `delay` seconds on a flank. */
  const send = (sq: Squad, pad: boolean, delay: number): void => {
    o.bought[sq.team]++;
    const at = spotOf(sq, pad);
    const forward = flanksOf(o.points(), sq.team).some(p => p.at === at);
    fly(sq, pad, missing(sq), at, delay + (forward ? FORWARD_DELAY : 0));
  };
  /**
   * The fallen of `team`'s neediest squad (reinforce.ts neediest()) on their way for its last
   * chance (vehicles/chance.ts), `men` at most, no purchase. The squad, or none short of anyone.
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
    send,
    fly,
    rally,
    /** Whether anyone of `sq` is on his way in a drop. */
    coming: (sq: Squad) => flying(sq).size > 0,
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
