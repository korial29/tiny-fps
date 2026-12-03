// Deathmatch (the user, 2026-12-03): everyone against everyone, no flag, the most frags win. Each
// player is a team of his own, so that every foe test stays as it is: his team is FFA plus a slot
// no other player present has, and the slot is his colour.
import type { Kit } from '../kit';
import { modeOf } from '../mode';
import type { Rules } from '../types';

/** The first deathmatch team: 0 and 1 stay the map's two sides (its bases, its parked vehicles). */
export const FFA = 2;

/** Frags that end a match at once. */
export const FRAG_LIMIT = 20;

/** Seconds a match lasts: the most frags win, a tie at the top is a draw. */
export const DEATHMATCH_TIME = 480;

/** A colour a slot, MAX_PLAYERS of them, the easiest to tell apart first. */
export const PLAYER_COLORS = [
  '#ff3d4f',
  '#2f80ff',
  '#2ecc40',
  '#ffd60a',
  '#b14cff',
  '#ff8a1f',
  '#1fe0e6',
  '#ff5fc4',
  '#ffffff',
  '#b6ff3c',
  '#a5673f',
  '#14a38b',
  '#8f9bb3',
  '#ffc9a3',
  '#c2185b',
  '#6a6ee0',
];

export const isDeathmatch = (rules: Pick<Rules, 'mode'>): boolean =>
  modeOf(rules.mode) === 'deathmatch';

/** The map's side (0 or 1) whose base and spawns a team uses: itself in the team modes. */
export const sideOf = (team: number): number => team & 1;

/** The colour of a deathmatch team. */
export const playerColor = (team: number): string =>
  PLAYER_COLORS[(team - FFA) % PLAYER_COLORS.length];

/** The first deathmatch team none of `taken` is. */
export const freeTeam = (taken: readonly number[]): number => {
  let team = FFA;
  while (taken.includes(team)) {
    team++;
  }
  return team;
};

/**
 * The gun a class of `team` comes in with: in deathmatch the marine (and the astronaut, his like on
 * the moon) has his pistol, loaded (the user, 2026-12-03); else none, it is on the racks.
 */
export const sidearm = (team: number, kit: Kit): { ammo: number; mag: number } =>
  team >= FFA && kit.gear && !kit.katana ? { ammo: kit.ammo, mag: kit.mag } : { ammo: -1, mag: 0 };
