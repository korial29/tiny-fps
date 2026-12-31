// Which weapon a gun model is, and how each kind sits in the hand.
import type { PlayerState } from '../../shared/types';
import { hunterPistol } from './pistol';
import { FLAK_FIST, FLAK_TILT } from './flak/constants';
import { TILT } from './sidearm';
import { HOLD, LONG_CURL, LONG_HOLD, LONG_TILT } from './data/kinds';

// The names importers take from here.
export { LONG_CURL, LONG_HOLD, LONG_TILT } from './data/kinds';

/** The Hunter's pistol: its own model (pistol.ts), on the gun's marks. */
export const hunterGun = (lod: number): number[] => hunterPistol(Math.min(lod, 1));
/**
 * The weapon a gun model is, from a player or a flag: 0 the gun, 2 the rail gun (or true), 3 the
 * laser rifle, 4 the flak shotgun (the user, 2026-12-01), 5 the rocket launcher (the user, 2026-12-04).
 * The ninja's crossbow (the user, 2026-12-31), in the launcher's fields, is held as the laser rifle: 3.
 */
export const kindOf = (
  p: Pick<PlayerState, 'railed' | 'rifled' | 'flaked' | 'rocketed' | 'crossbow'> | boolean | number,
): number =>
  typeof p == 'number'
    ? p
    : typeof p == 'boolean'
      ? +p * 2
      : p.rocketed
        ? p.crossbow
          ? 3
          : 5
        : p.flaked
          ? 4
          : p.rifled
            ? 3
            : p.railed
              ? 2
              : 0;

/** The hold of a weapon of `kind` (kindOf()) in the hand that has its grip. */
export const holdOf = (kind: boolean | number = 0) =>
  kindOf(kind) == 4 ? FLAK_FIST.at : kindOf(kind) >= 2 ? LONG_HOLD : HOLD;
/** How closed the right hand is round the grip of a long gun of `kind` (kindOf()). */
export const curlOf = (kind: number) => (kind == 4 ? FLAK_FIST.curl : LONG_CURL);
/** The grip's tilt in the hand for a weapon of `kind` (kindOf()): the pistol's, a long gun's, or the flak shotgun's wrist. */
export const tiltOf = (kind: boolean | number = 0) =>
  kindOf(kind) == 4 ? FLAK_TILT : kindOf(kind) >= 2 ? LONG_TILT : TILT;
