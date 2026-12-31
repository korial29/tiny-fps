// The landing's lanes in the room, a tick at a time (assault/lanes.ts): the barge aground held by its
// living riders until the last has got off (the user, 2026-12-22), and the next ones setting out on
// the lanes that are free.
import { LEAD_TICKS, RUN_TICKS } from '../assault';
import { sailsAt } from '../assault/back';
import { aboardAt, groundedAt } from '../assault/barge';
import { bargesFor, offAfter, runOf, sentOn } from '../assault/lanes';
import type { Assault } from '../assault/match';
import type { Player } from './shared';

/** Who is still to get off each lane's barge: its riders on the way in, then those of them yet to leave it. */
const hold = (a: Assault, players: readonly Player[]): void => {
  const riders = players.filter(p => p.info.team === a.attack && !p.state.down);
  a.lanes.forEach((l, k) => {
    const ticks = runOf(l, a.t);
    if (ticks === undefined || l.off) {
      return;
    }
    const at = ticks < RUN_TICKS ? aboardAt : groundedAt;
    const on = riders.filter(p => at(a.def, a.lanes, p.state, a.t)?.k === k).map(p => p.info.id);
    // Aground, whoever has got off holds it no more, nor does one who climbs in.
    a.crews[k] = new Set(ticks < RUN_TICKS ? on : on.filter(id => a.crews[k].has(id)));
    if (ticks >= RUN_TICKS && !a.crews[k].size) {
      l.off = offAfter(l.start, a.t);
    }
  });
};

/**
 * One tick of the lanes, after the bodies' (carry()): at the round's start and at each wave, the
 * barges those to bring ashore fill set out on the lanes that are free, and none for nobody (the
 * user, 2026-12-31); a wave short of a lane (Assault.owed) sends the rest on the first freed. True
 * when a barge set out this tick.
 */
export const sailOn = (a: Assault, players: readonly Player[]): boolean => {
  hold(a, players);
  if (!sailsAt(a.t, a.owed)) {
    return false;
  }
  // The dead, and those the round has not placed yet: all of them at its start.
  const riders = players.filter(
    p => p.info.team === a.attack && (p.state.down > 0 || !a.seen.has(p.info.id)),
  ).length;
  const sent = sentOn(a.lanes, a.t, riders);
  for (const k of sent) {
    // The round's first come from further out (LEAD).
    a.lanes[k] = { start: a.t || LEAD_TICKS, off: 0, was: a.lanes[k].off };
    a.crews[k] = new Set();
  }
  a.owed = sent.length < bargesFor(riders);
  return sent.length > 0;
};
