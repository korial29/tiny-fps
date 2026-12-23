// Whose emblems stand at each base (the user, 2026-12-23), for any map's statues and banners: in
// the conquest, the faction that holds it; outside it, in capture the flag and on the landing (its
// bunkers' banners, beachhead/banners.ts) only. It reaches the
// main entry, so it imports nothing of the emblems' shapes (data.ts), which stay with their map.
import { ROLE } from '../../shared/kit';
import type { GameMode } from '../../shared/mode';
import { FACTIONS } from '../conquest/data';

/** The faction at a base, its ROLE, or nobody: no statue and no banner. Never two (the user, 2026-12-23). */
export type Crest = readonly [] | readonly [number];

/** Red's base and blue's. */
export type Crests = readonly [Crest, Crest];

/** The conquest's factions in a match (TinyFpsOptions.factions). */
export interface Factions {
  /** The player's faction, a ROLE: his team is red, the lone human being the first to join. */
  player: number;
  /** The rival played against (Pending.enemy); unset against mercenaries or rebels. */
  rival?: number;
}

/** Capture the flag and the landing outside the conquest, red's and blue's; also a map's when nobody says (the harnesses). */
export const CREST_ROLES: Crests = [[ROLE.HUNTER], [ROLE.MARINE]];

/** Bare plinths and no banner: every other mode outside the conquest. */
export const NO_CRESTS: Crests = [[], []];

/**
 * The crests of a match of `mode` (the mode told, so that tactics, whose room plays capture the
 * flag, is its own), with `factions` in the conquest alone. The conquest's other base without a
 * rival has the first of FACTIONS that is not the player's; in survival it has none (xenos).
 */
export const crestsOf = (mode: GameMode, factions?: Factions): Crests => {
  if (!factions) {
    return mode == 'ctf' || mode == 'assault' ? CREST_ROLES : NO_CRESTS;
  }
  const { player, rival } = factions;
  if (mode == 'survival') {
    return [[player], []];
  }
  return [[player], [rival ?? FACTIONS.find(f => f != player)!]];
};
