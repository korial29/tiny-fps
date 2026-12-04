// The rocket launcher's triggers, run by gun.ts's step() on the host and in the client's prediction
// alike. No DOM, no Node API.
import { ROCKET_LOAD, ROCKET_TUBES, VOLLEY } from './constants';
import { STRIKE } from '../gun/strike';
import type { Strike } from '../gun/strike';
import { KEY } from '../types';
import type { PlayerState } from '../types';

/** Drops what is loaded: the rockets stay carried, and the next press counts at once. */
export const unload = (p: PlayerState): void => {
  if (p.volley) {
    [p.volley, p.tubes, p.loading] = [VOLLEY.NONE, 0, 0];
  }
  p.tight = false;
};

/** The wait of `loading`, run on every step, the launcher in hand or not. */
export const wait = (p: PlayerState): void => {
  p.loading = Math.max(0, (p.loading ?? 0) - 1);
};

/**
 * One step of the rocket launcher in hand, the hands free, after wait(). The button that starts the
 * volley is the one that loads it and, let go, launches it: FIRE rockets, SPECIAL grenades. SPECIAL
 * while rockets load bundles them (`tight`). The launch puts the rockets it spent in `power`, counts
 * each in `shots` and keeps `tight` to the next step, for rocket/shells.ts to throw them.
 */
export const feed = (p: PlayerState, keys: number): Strike => {
  if (!p.volley) {
    p.tight = false;
    const volley =
      keys & KEY.FIRE ? VOLLEY.ROCKETS : keys & KEY.SPECIAL ? VOLLEY.GRENADES : VOLLEY.NONE;
    if (!volley || p.loading || p.cool || (p.rockets ?? -1) <= 0) {
      return STRIKE.NONE;
    }
    [p.volley, p.tubes, p.loading] = [volley, 1, ROCKET_LOAD];
  }
  const rockets = p.volley === VOLLEY.ROCKETS;
  const held = keys & (rockets ? KEY.FIRE : KEY.SPECIAL);
  if (held && !p.loading && p.tubes! < p.rockets!) {
    [p.tubes, p.loading] = [p.tubes! + 1, ROCKET_LOAD];
  }
  p.tight ||= rockets && !!(keys & KEY.SPECIAL);
  if (held && p.tubes! < ROCKET_TUBES) {
    return STRIKE.NONE;
  }
  p.power = p.tubes!;
  p.rockets! -= p.tubes!;
  p.shots = (p.shots + p.tubes!) & 255;
  [p.volley, p.tubes, p.loading] = [VOLLEY.NONE, 0, ROCKET_LOAD];
  return rockets ? STRIKE.ROCKETS : STRIKE.BOUNCERS;
};
