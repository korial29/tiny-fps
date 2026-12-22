// The squads' cover (lot 1d, 2026-12-19; moved out of tactics.ts, 2026-12-20): a squad told to take
// cover, or standing on a point of its side's it was sent to, holds behind the obstacles nearest
// its threat (cover.ts), and takes it afresh once the threat has moved COVER_MOVED metres. No DOM.
import type { Vec3 } from '../nav';
import type { Room } from '../room';
import type { PlayerState } from '../types';
import { coverFor } from './cover';
import { COVER_MOVED, POINT_R } from './data';
import type { Point } from './points';
import { centreOf } from './squads';
import type { Squad } from './squads';
import { isCrew } from './vehicles/fleet';

export const createSettle = (o: {
  room: Room;
  squads: () => readonly Squad[];
  points: () => readonly Point[];
  alive: (id: number) => PlayerState | undefined;
  /** The squad the hero leads by hand (Tab), which never settles on its own. */
  led: (sq: Squad) => boolean;
}) => {
  const { room, alive } = o;
  /** The nearest enemy up to `at`, else his side's base: where the threat comes from. */
  const threatTo = (team: number, at: Vec3): Vec3 => {
    let best: { at: Vec3; d: number } | undefined;
    for (const p of room.players()) {
      // A plane overhead is no way to hide from: the fighters and the jeeps alone.
      if (p.info.team !== team && !p.state.down && !(isCrew(p.info.id) && p.state.y > at[1] + 10)) {
        const d = Math.hypot(p.state.x - at[0], p.state.z - at[2]);
        if (!best || d < best.d) {
          best = { at: [p.state.x, p.state.y, p.state.z], d };
        }
      }
    }
    return best?.at ?? room.world.def.teams[1 - team].base;
  };
  /** Where each threat to a squad in cover was when its cover was taken. */
  const coverFrom = new Map<Squad, Vec3>();
  /** Every fighter of `sq` up behind cover from the nearest threat (cover.ts), or where he stands. */
  const takeCover = (sq: Squad) => {
    const middle = centreOf(sq, alive);
    if (!middle) {
      return;
    }
    const threat = threatTo(sq.team, middle);
    const takers = sq.ids.flatMap(id => {
      const p = alive(id);
      return p ? [{ id, at: [p.x, p.y, p.z] as Vec3 }] : [];
    });
    const { spots, low } = coverFor(room.world, takers, threat);
    for (const t of takers) {
      if (!spots.has(t.id)) {
        spots.set(t.id, t.at);
      }
    }
    coverFrom.set(sq, threat);
    sq.command = { kind: 'hold', spots, why: 'cover', low };
  };
  /**
   * A squad that stands on a point of its side's it was sent to takes cover there; one in cover
   * takes it afresh once its threat has moved COVER_MOVED metres.
   */
  const settle = () => {
    for (const sq of o.squads()) {
      const c = sq.command;
      if (c.kind === 'hold' && c.why === 'cover') {
        const middle = centreOf(sq, alive);
        const was = coverFrom.get(sq);
        const now = middle && threatTo(sq.team, middle);
        if (was && now && Math.hypot(now[0] - was[0], now[2] - was[2]) > COVER_MOVED) {
          takeCover(sq);
        }
        continue;
      }
      if (c.kind !== 'move' || c.why === 'form' || o.led(sq)) {
        continue;
      }
      const on = o
        .points()
        .find(
          p => p.owner === sq.team && Math.hypot(p.at[0] - c.at[0], p.at[2] - c.at[2]) <= POINT_R,
        );
      const up = sq.ids.map(alive).filter(p => !!p);
      if (
        on &&
        up.length &&
        up.every(p => Math.hypot(p.x - on.at[0], p.z - on.at[2]) <= POINT_R + 3)
      ) {
        takeCover(sq);
      }
    }
  };
  return { takeCover, settle };
};
