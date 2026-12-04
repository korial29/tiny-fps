// The kusarigama (the user, 2026-12-03, in place of the bo-shuriken), the ninja's chain sickle, in
// the rail gun's slot. FIRE reaps: the sickle whirls round him on its chain, sweep after sweep while
// FIRE is held (the host strikes: room/sickle.ts). SPECIAL winds up the hook: the weighted chain flies
// out along the look, and the first foe it reaches is pulled to the ninja (the host's: room/hook.ts); a
// wall it reaches pulls him there (grapple.ts), and the end of its range sends it back empty. Called by the host and the predicting client
// alike. No DOM, no Node API.
//
// The chain cannot be in two places: a throw ends a sweep under way, and FIRE reaps again HOOK_AWAY
// ticks after the throw, the hook itself ready only HOOK_COOL after it. That is a fixed time, not when
// the chain is really back: the client could not tell.
//
// `cap` is 1 while the hook is ready and 0 from the throw on, `rail` the ticks before it is back to
// 1, whatever is in his hands then. `charge` counts the wind-up, as for his throws (throw.ts), or the
// sweep, `burst` telling which (0 the throw, REAP_MARK a sweep; 2 and 3 are free).
import { STRIKE } from '../gun/strike';
import type { Strike } from '../gun/strike';
import { KEY } from '../types';
import type { Input, PlayerState } from '../types';
import type { World } from '../world';
import { HOOK, HOOK_AWAY, HOOK_COOL, HOOK_WIND, REAP } from './constants';
import { anchor, reach } from './grapple';

/** `burst` while `charge` counts a sweep of the sickle. */
export const REAP_MARK = 1;

/** The tick of its sweep (1 to REAP.ticks) the sickle of a ninja `p` is in, 0 when it does not whirl. */
export const reaping = (p: Pick<PlayerState, 'railed' | 'charge' | 'burst'>): number =>
  p.railed && p.burst === REAP_MARK ? (p.charge ?? 0) : 0;

/** One step of the wait for the next throw and of the grapple's, whatever the ninja `p` holds (gun/racks.ts). */
export const rearm = (p: PlayerState) => {
  reach(p);
  if (p.cap) {
    p.rail = 0;
  } else if (p.rail! > 1) {
    p.rail!--;
  } else {
    [p.rail, p.cap] = [0, 1];
  }
};

/** One step of the kusarigama in hand: the hook's wind-up and its throw (STRIKE.SHOT), or the sweeps and their strikes (STRIKE.CUT). */
export const casting = (p: PlayerState, i: Input, busy: boolean, w: World): Strike => {
  const sweep = reaping(p);
  if (busy) {
    [p.charge, p.burst] = [0, 0];
  } else if (p.charge && !sweep) {
    if (++p.charge > HOOK_WIND) {
      [p.charge, p.cap, p.rail, p.power] = [0, 0, HOOK_COOL, HOOK];
      p.shots = (p.shots + 1) & 255;
      anchor(p, w);
      return STRIKE.SHOT;
    }
  } else if (i.keys & KEY.SPECIAL && p.cap && (!p.cool || sweep)) {
    [p.charge, p.burst] = [1, 0];
  } else if (sweep && sweep < REAP.ticks) {
    p.charge = sweep + 1;
  } else {
    const home = p.cap || p.rail! <= HOOK_COOL - HOOK_AWAY;
    if (i.keys & KEY.FIRE && home && !p.cool) {
      // A sweep strikes as it starts.
      [p.charge, p.burst, p.cool] = [1, REAP_MARK, REAP.cool];
      return STRIKE.CUT;
    }
    [p.charge, p.burst] = [0, 0];
  }
  return STRIKE.NONE;
};
