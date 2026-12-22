// The landing's lanes in the room, a tick at a time (assault/lanes.ts): the barge aground held by its
// living riders until the last has got off (the user, 2026-12-22), and the next ones setting out on
// the lanes that are free.
import { RUN_TICKS } from '../assault';
import { freeAt, sailsAt } from '../assault/back';
import { aboardAt, groundedAt } from '../assault/barge';
import { offAfter, runOf } from '../assault/lanes';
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
 * One tick of the lanes, after the bodies' (carry()): at each wave the lanes whose barge has backed
 * off send the next one; a wave with no lane free, or that left someone without a slot
 * (Assault.owed), sends it on the first freed. True when a barge set out this tick.
 */
export const sailOn = (a: Assault, players: readonly Player[]): boolean => {
  hold(a, players);
  if (a.t === 0) {
    return true;
  }
  if (!sailsAt(a.t, a.owed)) {
    return false;
  }
  const free = a.lanes.flatMap((l, k) => (freeAt(l, a.t) ? [k] : []));
  for (const k of free) {
    a.lanes[k] = { start: a.t, off: 0, was: a.lanes[k].off };
    a.crews[k] = new Set();
  }
  a.owed = !free.length;
  return free.length > 0;
};
