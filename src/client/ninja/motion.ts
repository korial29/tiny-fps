// What a throw's motion is made of (throw.ts plays them): its keys, how a leg runs between two of
// them, and when each throw is released.
import { TICK_HZ } from '../../shared/constants/core';
import { BOMB_WIND, SHURIKEN_WIND, SMOKE_WIND } from '../../shared/ninja/constants';
import type { Vec3 } from '../mesh';

/**
 * How a leg of a motion runs between its keys: IO slow out of the last key and slow into this one
 * (into a cocked arm, a pause), IN speeding up to this one (the whip to the release), OUT slowing
 * from the last (the follow-through after it).
 */
export const PACE = { IO: 0, IN: 1, OUT: 2 } as const;

/**
 * A key of a throw: its time from the click (s), the hand (right, up, forward from the eye, m), its
 * pole, the handle's way through the fist (camera space; up and forward as a gun's grip when left
 * out), how the leg into it runs (PACE, IO when left out) and, for a hand round a ball (bomb/), the
 * fingers' way from the wrist, the handle's way being the thumb's.
 */
export type Key = [number, Vec3, Vec3, Vec3?, number?, Vec3?];

export interface Motion {
  keys: Key[];
  /** Seconds to take the arm from its hold or stance. */
  in: number;
  /** When it starts back to its hold from the last key, and when it is there. */
  out: [number, number];
  /** When the weapon leaves the hand: the end of the wind-up (shared/ninja/constants.ts). */
  release: number;
  /** When the hand has the next one, out of the pouch; as it starts back when left out. */
  grab?: number;
  /** Its keys run as one curve (bomb/flow.ts), the legs' own paces unused, and how far the wrist trails it (s). */
  trail?: number;
  /** Seconds a throw takes to fade in from the one before. */
  fade: number;
  /** A draw from the sash as the bombs come to hand (release 0): no throw, the hand empty until `grab`. */
  draw?: boolean;
}

/** The release of each throw, seconds from the click (the simulation's wind-up). */
export const AT = {
  SHURIKEN: SHURIKEN_WIND / TICK_HZ,
  BOMB: BOMB_WIND / TICK_HZ,
  SMOKE: SMOKE_WIND / TICK_HZ,
};

/** Where the hand of `m` lets go (camera space). */
export const releaseOf = (m: Motion): Vec3 => m.keys.find(k => k[0] == m.release)![1];
