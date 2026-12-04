// The clock of the ninja's throws (the user, 2026-12-03): the seconds since the click that wound the
// throw up. The simulation counts the wind-up in `charge` (shared/ninja/throw.ts) and releases the
// projectile at its end (`shots` goes up), so a throw is drawn from the click on, on the predicted
// own state and on the others' snapshots alike; between ticks the clock runs on the frame time,
// held within the tick the wind-up is at.
import { NADE_COOL } from '../../shared/constants/guns';
import { TICK_HZ } from '../../shared/constants/core';
import { reaping } from '../../shared/ninja/hook';
import { HAND, SMOKE_MARK, windOf } from '../../shared/ninja/throw';
import type { PlayerState } from '../../shared/types';

/** The weapons thrown: as gun.ts names the hand's slots (2 the rail gun's: the kusarigama's chain, 3 the rifle's, 4 the pistol's), 5 the smoke bomb. */
export const THROWN = { HOOK: 2, BOMB: 3, SHURIKEN: 4, SMOKE: 5 } as const;

/** The throwing weapon in `p`'s hand (THROWN, the bomb's for a smoke bomb), -1 for none. */
export const throwHand = (p: PlayerState): number =>
  p.down || p.fists || p.wield
    ? -1
    : p.sided
      ? THROWN.SHURIKEN
      : p.railed
        ? THROWN.HOOK
        : p.rifled
          ? THROWN.BOMB
          : -1;

/** Whether `p`, a ninja, has his bombs in hand. */
export const bombIn = (p: PlayerState) => throwHand(p) == THROWN.BOMB;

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
});

/** One tick, in seconds. */
const TICK = 1 / TICK_HZ;

/** A released throw whose wind-up was never seen (a late snapshot) is drawn from its release. */
const LATE = 0.25;

/** Moves the clock of `w` on by `dt` seconds for the state `p`. */
export const windOn = (w: Wind, p: PlayerState, dt: number) => {
  const hand = throwHand(p);
  // The kusarigama's sweep counts in `charge` too: no throw.
  const c = hand < 0 || reaping(p) ? 0 : (p.charge ?? 0);
  const shot = w.shots >= 0 && p.shots !== w.shots;
  // The gun's slot the hand is in, and whether a smoke bomb is wound up with the bombs in hand.
  const slot = hand == THROWN.SHURIKEN ? HAND.SHURIKEN : hand;
  const smoke = hand == THROWN.BOMB && (p.burst ?? 0) === SMOKE_MARK;
  if (hand < 0) {
    [w.t, w.kind, w.after] = [Infinity, -1, Infinity];
  } else if (c > 0 && (w.charge == 0 || c < w.charge)) {
    // A click: the wind-up began c - 1 ticks ago.
    [w.before, w.t, w.after] = [w.t, (c - 1) * TICK, Infinity];
    w.kind = smoke ? THROWN.SMOKE : hand;
    w.release = windOf(slot, p.burst ?? 0) * TICK;
  } else if (c > 0) {
    // Within the tick the wind-up is at.
    w.t = Math.min(Math.max(w.t + dt, (c - 1) * TICK), c * TICK);
  } else if (shot && w.kind >= 0 && w.t <= w.release + LATE) {
    // The release (or the next of a volley): from here on the clock runs free.
    w.t = Math.max(w.t + dt, w.release);
  } else if (shot) {
    // A throw seen only once it left: a smoke bomb's set `lob` to NADE_COOL as it went.
    const late = hand == THROWN.BOMB && (p.lob ?? 0) >= NADE_COOL - 2;
    w.kind = late ? THROWN.SMOKE : hand;
    w.release = windOf(slot, late ? SMOKE_MARK : 0) * TICK;
    [w.before, w.t] = [w.t, w.release];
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
  w.charge = c;
  w.shots = p.shots;
};
