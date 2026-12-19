// Escort (mode 'escort', the user, 2026-12-18; the rules by the main session, 2026-12-19): red
// escorts its VIP, one of its bots, from its flag stand to blue's (the extraction) along a route the
// host draws once on the nav (vip/route.ts); he walks on only while a living mate stands within
// ESCORT_R of him, else he stops and crouches, and he never fights. Red wins when he reaches the
// extraction, blue when he is downed Rules.scoreLimit times or the clock runs out; no draw. The
// cheap part the client reads too: the VIP's kit (his health at most, for his bar). The route and
// the match's state are the host's (route.ts and match.ts read the nav, which the browser entry
// does not carry).
import { modeOf } from '../mode';
import type { Kit } from '../kit';
import type { Rules } from '../types';
import { VIP_HP, VIP_PACE } from './data';

/** A point of the map: x, y (up), z, in metres. */
export type Vec3 = [number, number, number];

export const isEscortMode = (rules: Pick<Rules, 'mode'>): boolean =>
  modeOf(rules.mode) === 'escort';

const kits = new WeakMap<Kit, Kit>();

/**
 * The kit of `kit`'s player while he is the VIP, built once: VIP_HP times its health, and a walk of
 * VIP_PACE for its run (no faster than its own).
 */
export const vipKit = (kit: Kit): Kit => {
  let out = kits.get(kit);
  if (!out) {
    out = { ...kit, hp: Math.round(kit.hp * VIP_HP), run: Math.min(kit.run, VIP_PACE) };
    kits.set(kit, out);
  }
  return out;
};
