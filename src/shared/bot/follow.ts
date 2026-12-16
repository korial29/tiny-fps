// The escort's steering (the user, 2026-12-16; escort/): it keeps a slot behind and beside its
// owner (escort/slot.ts), stands there while he is within its band and fights what it sees, runs
// back without fighting once he is past the leash, and guards his body while he is down. Its way
// to him is any bot's (plan(), pilot()): the escort adds goals, not a new way to move.
import { sideOf } from '../deathmatch';
import { FAR, GUARD, LEAD, LEASH, LEVEL, MOVING, NEAR, SETTLE } from '../escort/data';
import { flank, floorUnder, slotOf } from '../escort/slot';
import type { Vec3 } from '../nav';
import { speedOf } from '../physics/state';
import { FLAG } from '../types';
import type { PlayerState } from '../types';
import type { World } from '../world';
import { flat } from './geometry';
import type { Seen, Sight } from './types';

/** Its `why` while it follows its owner, and while it guards him down. */
export const FOLLOW = 'follow';
export const WARD = 'guard owner';

/**
 * The owner an escort follows now: none for a bot that is no escort, nor while it carries the enemy
 * flag, which it runs home as any bot (it never goes for a flag, but takes one it walks over).
 */
export const leaderOf = (s: Sight): Seen | undefined => {
  const theirs = s.flags[1 - sideOf(s.me.team)];
  return s.lead && !(theirs?.state === FLAG.CARRIED && theirs.by === s.me.id) ? s.lead : undefined;
};

/**
 * Where an escort goes: its slot beside its owner, taken where he will be LEAD seconds on when he
 * runs, else where he is; his feet when he is down or has no slot.
 */
export const spotBy = (w: World, lead: PlayerState, id: number): Vec3 => {
  const side = flank(id);
  const ahead = { ...lead, x: lead.x + lead.vx * LEAD, z: lead.z + lead.vz * LEAD };
  return (
    (!lead.down && (slotOf(w, ahead, side) || slotOf(w, lead, side))) || [
      lead.x,
      floorUnder(w, lead) ?? lead.y,
      lead.z,
    ]
  );
};

/**
 * Whether the escort stays where it stands: at his level and within its band of him, from NEAR to
 * SETTLE when it is on its way, to FAR once it stands, and he not on his way (MOVING); within
 * GUARD of him when he is down.
 */
export const holds = (me: PlayerState, lead: PlayerState, held: boolean): boolean => {
  const d = flat(me.x, me.z, lead.x, lead.z);
  if (Math.abs(me.y - lead.y) > LEVEL) {
    return false;
  }
  if (lead.down) {
    return d <= GUARD;
  }
  return speedOf(lead) < MOVING && d >= NEAR && d <= (held ? FAR : SETTLE);
};

/** Whether its owner is past the leash: it breaks off its fight and runs back to him. */
export const astray = (me: PlayerState, lead: PlayerState): boolean =>
  flat(me.x, me.z, lead.x, lead.z) > LEASH;
