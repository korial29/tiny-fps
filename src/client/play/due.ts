// The landing barges about to set out (the user, 2026-12-31: one comes only when someone respawns): the
// client draws and hears them coming in from the sea before the host sends them, by the room's own rule
// (assault/lanes.ts sentOn()), from who is down in the latest snapshot. No DOM.
import { WAVE_TICKS } from '../../shared/assault';
import { sentOn } from '../../shared/assault/lanes';
import type { LaneState } from '../../shared/assault/lanes';
import type { AssaultState, Snapshot } from '../../shared/types';

let last: AssaultState | undefined;
let lanes: readonly LaneState[] = [];

/** The lanes' times in `s`, each with the tick its next barge is due (LaneState.next); worked out once a snapshot. */
export const dueOf = (
  s: Pick<Snapshot, 'assault' | 'players'>,
  team: (id: number) => number | undefined,
): readonly LaneState[] => {
  const a = s.assault;
  if (!a) {
    return [];
  }
  if (a !== last) {
    last = a;
    let down = 0;
    for (const p of s.players) {
      down += p.down && team(p.id) === a.attack ? 1 : 0;
    }
    const next = (Math.floor(a.t / WAVE_TICKS) + 1) * WAVE_TICKS;
    // A wave owed goes on a lane being freed: it cannot be told ahead.
    const sent = a.owed ? [] : sentOn(a.lanes, next, down);
    lanes = sent.length ? a.lanes.map((l, k) => (sent.includes(k) ? { ...l, next } : l)) : a.lanes;
  }
  return lanes;
};
