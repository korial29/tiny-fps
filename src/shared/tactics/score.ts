// The match's score (moved out of tactics.ts, 2026-12-22): the points taken and held, the points
// they earn, a side wiped out, and the winner handed to the room. No DOM.
import { TICK_HZ } from '../constants/core';
import type { Room } from '../room';
import { bountyOf } from './bounty';
import { WIN_HOLD } from './data';
import type { SquadKind } from './data';
import { capture, majority, winnerOf, wipedOf } from './points';
import type { Point, Runner } from './points';
import { incomeOf } from './reinforce';
import { isCrew } from './vehicles/fleet';

export const createScore = (o: {
  room: Room;
  points: () => Point[];
  bank: number[];
  /** Whether `team`, nobody of its up, stays in the match (points.ts wipedOf()). */
  stays: (team: number) => boolean;
  /** The kind of fighter `id`'s squad, whose capture rate he has (SquadKind.capture); none in no squad. */
  kindOf: (id: number) => SquadKind | undefined;
}) => {
  const { room, bank } = o;
  const rate = (q: Runner) => o.kindOf(q.id!)?.capture ?? 1;
  const held = [0, 0];
  let winner = -1;
  /** Whether the match ends on a side wiped out (points.ts wipedOf()). */
  let wiped = false;
  /** Each side's fighters up at the last tick. */
  let upNow = [0, 0];
  /** The fighters whose bounty is paid this tick: one each, a body back on its feet in it too. */
  const paid = new Set<number>();
  // Seated crews take no point, and are no fighter up (the user, 2026-12-22).
  const foot = () => room.players().filter(p => !isCrew(p.info.id));

  // The side behind is paid for each fighter it puts down: no fall, own blast nor crew.
  room.onDown = (foe, by) => {
    const { id, team } = foe.info;
    if (by && by.info.team !== team && !isCrew(id) && !paid.has(id)) {
      paid.add(id);
      bank[by.info.team] += bountyOf(held, by.info.team);
    }
  };

  return {
    held: () => held,
    winner: () => winner,
    wiped: () => wiped,
    /** Each side's fighters up. */
    sides: () => upNow,
    reset() {
      held.fill(0);
      winner = -1;
      wiped = false;
      paid.clear();
    },
    /** A tick of the points: who takes them, the majority's seconds, each side's income. */
    earn() {
      paid.clear();
      const points = o.points();
      const runners = foot().map(p => ({ team: p.info.team, ...p.state }));
      capture(points, runners, 1 / TICK_HZ, rate);
      const m = majority(points);
      if (m >= 0) {
        held[m] = Math.min(WIN_HOLD, held[m] + 1 / TICK_HZ);
      }
      for (const t of [0, 1]) {
        bank[t] += incomeOf(t, points) / TICK_HZ;
      }
    },
    /** Whether the match is won, once the tick's drops and vehicles are down: the room told so. */
    judge() {
      const up = foot().filter(p => !p.state.down);
      upNow = [0, 1].map(t => up.filter(p => p.info.team === t).length);
      winner = winnerOf(held);
      const out = winner < 0 ? wipedOf(upNow, o.stays) : [];
      wiped = out.length > 0;
      if (out.length === 1) {
        winner = 1 - out[0];
      }
      // The counts stay out of the room's score: each change of it is a 'capture' beat with its sound
      // on the client (play/beats.ts), one a second; the page's own bar shows them (board.ts). The
      // winner's score is set once, at WIN_HOLD (Rules.scoreLimit), and the room ends the match; both
      // sides' when they wiped each other out in the same tick, a draw.
      if (winner >= 0 || wiped) {
        const score = (t: number) => (winner < 0 || winner === t ? WIN_HOLD : 0);
        room.ctf.score = [score(0), score(1)];
      }
    },
  };
};
