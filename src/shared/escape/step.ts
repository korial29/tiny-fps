// The escaping player's own steps (docs/ESCAPE.md): the weapons he walks onto and the step he comes to,
// one call a step of his in gun.ts, the same on the host and in his page's prediction; and what he comes back with.
import { within } from '../gun/maths';
import type { Kit } from '../kit';
import { arm, classOf } from '../rank';
import type { PlayerState } from '../types';
import { FIND_ARMS, FIND_R, FOUND } from './data';
import { inZone } from './state';
import type { EscapeState } from './state';
import { STEP } from './types';
import type { Find, Step } from './types';

const give = (p: PlayerState, kit: Kit, kind: Find['kind']): void =>
  arm(p, kit, FIND_ARMS[classOf(kit)][kind]);

/** Whether step `k` may start with what is `found`: the way past a weapon does not count without it. */
const open = (k: number, found: number): boolean =>
  (k <= STEP.POST || !!(found & FOUND.first)) && (k <= STEP.ARMOURY || !!(found & FOUND.second));

/** The finds within his reach are his, full, and the furthest step whose zone he is in is the current one: never one behind. */
export const progress = (p: PlayerState, s: EscapeState, kit: Kit): void => {
  for (const { kind, at } of s.def.finds) {
    if (!(s.found & FOUND[kind]) && within(p, at, FIND_R)) {
      s.found |= FOUND[kind];
      give(p, kit, kind);
    }
  }
  for (let k = s.def.steps.length - 1; k > s.step; k--) {
    const { enter } = s.def.steps[k];
    if (enter && open(k, s.found) && inZone(enter, p)) {
      s.step = k as Step;
    }
  }
};

/** What he has found by now in his hands again, full: a spawn's (physics/state.ts). */
export const rearm = (p: PlayerState, s: EscapeState, kit: Kit): void => {
  // As grant() (rank/index.ts): no charge held at the death fires on the first release.
  p.charge = 0;
  for (const kind of ['first', 'second'] as const) {
    if (s.found & FOUND[kind]) {
      give(p, kit, kind);
    }
  }
  p.wield = !!p.blade;
};
