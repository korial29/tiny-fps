// The clock of the ninja's throws (the user, 2026-12-03): the seconds since the click that wound the
// throw up. The simulation counts the wind-up in `charge` (shared/ninja/throw.ts) and releases the
// projectile at its end (`shots` goes up), so a throw is drawn from the click on, on the predicted
// own state and on the others' snapshots alike; between ticks the clock runs on the frame time,
// held within the tick the wind-up is at. A bomb's charged throw (the user, 2026-12-10) holds the
// clock at the cocked arm while its key is held, then runs the whip (shared windTick()); `draw` is
// how far it is charged.
import { NADE_COOL } from '../../shared/constants/guns';
import { TICK_HZ } from '../../shared/constants/core';
import { reaping } from '../../shared/ninja/hook';
import { HAND, SMOKE_MARK, drawnOf, smoking, windOf, windTick } from '../../shared/ninja/throw';
import type { PlayerState } from '../../shared/types';
import { LATE } from './data/throw';
import { THROWN, throwHand } from './wind';

/** A player's throw as drawn. */
export interface Wind {
  /** Seconds since the click of the last throw (Infinity: none, or dropped). */
  t: number;
  /** What it throws (THROWN), -1 for none. */
  kind: number;
  /** Seconds from the click to the release. */
  release: number;
  /** How far the throw before had got when this one was clicked (Infinity: none): it fades in from it. */
  before: number;
  /** Where a wind-up dropped before its release had got to (s), and the seconds since. */
  drop: number;
  after: number;
  /** The `charge` and `shots` last seen. */
  charge: number;
  shots: number;
  /** The throwing weapon in hand last seen (THROWN, -1 none). */
  hand: number;
  /** Whether the clock plays the bombs' draw from the sash (motions DRAWN), and whether the throw clicked during one fades in from it. */
  draw: boolean;
  cut: boolean;
  /** How far a bomb's throw is charged (0 a tap to 1), kept to its end. */
  pull: number;
}

export const newWind = (): Wind => ({
  t: Infinity,
  kind: -1,
  release: 0,
  before: Infinity,
  drop: 0,
  after: Infinity,
  charge: 0,
  shots: -1,
  hand: -1,
  draw: false,
  cut: false,
  pull: 0,
});

/** One tick, in seconds. */
const TICK = 1 / TICK_HZ;

/** Moves the clock of `w` on by `dt` seconds for the state `p`. */
export const windOn = (w: Wind, p: PlayerState, dt: number) => {
  const hand = throwHand(p);
  // The kusarigama's sweep counts in `charge` too: no throw.
  const c = hand < 0 || reaping(p) ? 0 : hand == THROWN.BOMB ? windTick(p) : (p.charge ?? 0);
  const shot = w.shots >= 0 && p.shots !== w.shots;
  // The gun's slot the hand is in, and whether a smoke bomb is wound up with the bombs in hand.
  const slot = hand == THROWN.SHURIKEN ? HAND.SHURIKEN : hand;
  const smoke = hand == THROWN.BOMB && smoking(p);
  if (hand < 0) {
    [w.t, w.kind, w.after, w.draw] = [Infinity, -1, Infinity, false];
  } else if (c > 0 && (w.charge == 0 || c < w.charge)) {
    // A click: the wind-up began c - 1 ticks ago.
    [w.before, w.t, w.after, w.cut, w.draw] = [w.t, (c - 1) * TICK, Infinity, w.draw, false];
    w.kind = smoke ? THROWN.SMOKE : hand;
    w.release = windOf(slot, p.burst ?? 0) * TICK;
  } else if (hand == THROWN.BOMB && w.hand != THROWN.BOMB) {
    // The bombs come to hand (the user, 2026-12-10): the hand fetches one from the sash first.
    [w.t, w.kind, w.release, w.before, w.after] = [0, THROWN.BOMB, 0, Infinity, Infinity];
    [w.draw, w.cut] = [true, false];
  } else if (c > 0) {
    // Within the tick the wind-up is at.
    w.t = Math.min(Math.max(w.t + dt, (c - 1) * TICK), c * TICK);
  } else if (shot && !w.draw && w.kind >= 0 && w.t <= w.release + LATE) {
    // The release (or the next of a volley): from here on the clock runs free.
    w.t = Math.max(w.t + dt, w.release);
  } else if (shot) {
    // A throw seen only once it left: a smoke bomb's set `lob` to NADE_COOL as it went.
    const late = hand == THROWN.BOMB && (p.lob ?? 0) >= NADE_COOL - 2;
    w.kind = late ? THROWN.SMOKE : hand;
    w.release = windOf(slot, late ? SMOKE_MARK : 0) * TICK;
    [w.before, w.t, w.cut, w.draw] = [w.t, w.release, w.draw, false];
  } else if (w.charge > 0 && w.t < w.release) {
    // Dropped before its release (a swap, a reload, busy hands): the hand goes back from there.
    [w.drop, w.after, w.t] = [w.t, 0, Infinity];
  } else {
    w.t += dt;
    w.after += dt;
  }
  // A bomb's throw is no smoke bomb's: the hand's weapon decides once it changes.
  if (w.kind >= 0 && w.kind != hand && !(w.kind == THROWN.SMOKE && hand == THROWN.BOMB)) {
    [w.t, w.kind, w.after] = [Infinity, -1, Infinity];
  }
  if (c > 0) {
    w.pull = hand == THROWN.BOMB ? drawnOf(p.charge ?? 0, p.burst ?? 0) : 0;
  }
  w.charge = c;
  w.shots = p.shots;
  w.hand = hand;
};
