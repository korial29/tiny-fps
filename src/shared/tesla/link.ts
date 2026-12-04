// The Tesla gun's hold on a target (the user, 2026-12-04, after Unreal Tournament 2004's link gun):
// the longer the bolt stays on one enemy, the faster it hurts. The host deals the damage by it, and
// every client swells the bolt by it. No DOM, no Node API.
import { TICK_HZ } from '../constants/core';

/** Ticks on one target for the bolt to reach full strength, and the hp a second it takes at first and then. */
export const LINK_RAMP = 90;
export const LINK_HP = [3, 10] as const;
/** Ticks the bolt may slip off its target and find it again as strong. */
export const LINK_GRACE = 12;
/** What a vehicle's hull takes of it. */
export const LINK_HULL = 0.5;

/** A bolt's hold: on whom, for how many ticks, the tick of the last touch, and the part of an hp still owed. */
export interface Link {
  foe: number;
  held: number;
  at: number;
  owed: number;
}

/** The hold `l` after `n` more ticks on `foe` at the tick `now`: a new one on another target, or after LINK_GRACE off it. */
export const hold = (l: Link | undefined, foe: number, now: number, n = 1): Link =>
  l && l.foe === foe && now - l.at <= LINK_GRACE
    ? { ...l, held: Math.min(l.held + n, LINK_RAMP), at: now }
    : { foe, held: 0, at: now, owed: 0 };

/** How strong the hold is, 0 at the first touch to 1. */
export const strength = (l: Link): number => l.held / LINK_RAMP;

/** One step of the bolt's damage, `share` of it: the whole hp due now, the rest kept in `l`. */
export const drain = (l: Link, share = 1): number => {
  const [from, to] = LINK_HP;
  l.owed += ((from + (to - from) * strength(l)) * share) / TICK_HZ;
  const hp = Math.floor(l.owed);
  l.owed -= hp;
  return hp;
};
