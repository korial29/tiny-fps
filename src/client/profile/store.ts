// The permanent profile (the user, 2026-12-16): the XP a player has earned, kept in the browser
// across matches and shared with the conquest. Its rank is rankOf(xp); no DOM, a storage that may be
// missing or hold garbage.
import { RANK_MAX, XP_RANKS } from '../../shared/rank/data';
import { addXp } from '../../shared/rank';
import { rankOf } from '../../shared/rank/ladder';
import { PROFILE_KEY } from './data';

/** What is stored. */
export interface Profile {
  xp: number;
}

/** A profile out of whatever the storage held: a finite XP from 0 up, else a fresh one. */
export const parse = (raw: string | null | undefined): Profile => {
  try {
    const v = JSON.parse(raw ?? '') as { xp?: unknown } | null;
    const xp = v && typeof v.xp == 'number' && Number.isFinite(v.xp) ? Math.floor(v.xp) : 0;
    return { xp: Math.max(0, Math.min(xp, XP_RANKS[RANK_MAX - 1] * 100)) };
  } catch {
    return { xp: 0 };
  }
};

/** The stored profile; a missing storage or a garbled value reads as a fresh profile. */
export const loadProfile = (storage?: Pick<Storage, 'getItem'>): Profile => {
  try {
    return parse((storage ?? localStorage).getItem(PROFILE_KEY));
  } catch {
    return { xp: 0 };
  }
};

/** Keeps the profile; false when the storage refuses (a private window): the next visit starts afresh. */
export const saveProfile = (p: Profile, storage?: Pick<Storage, 'setItem'>): boolean => {
  try {
    (storage ?? localStorage).setItem(PROFILE_KEY, JSON.stringify({ xp: p.xp }));
    return true;
  } catch {
    return false;
  }
};

/** Where a profile stands on the ladder: its rank, and the XP into the rank against the XP it takes. */
export interface Standing {
  rank: number;
  /** XP earned since the rank's threshold, and what the next rank asks of it (0 at the top rank). */
  into: number;
  span: number;
  /** 0 to 1: the bar's fill, 1 at the top rank. */
  fill: number;
}

export const standing = (xp: number): Standing => {
  const rank = rankOf(xp);
  const from = XP_RANKS[rank - 1];
  const span = rank >= RANK_MAX ? 0 : XP_RANKS[rank] - from;
  const into = xp - from;
  return { rank, into, span, fill: span ? Math.max(0, Math.min(1, into / span)) : 1 };
};

/**
 * The live profile: its XP and every deed's gain, saved as it goes. `add` returns the XP the deed
 * truly changed (a defeat never takes a profile below its rank) and whether the rank rose.
 */
export const createProfile = (
  storage?: Pick<Storage, 'getItem' | 'setItem'>,
  start: Profile = loadProfile(storage),
) => {
  let xp = start.xp;
  return {
    xp: () => xp,
    rank: () => rankOf(xp),
    standing: () => standing(xp),
    add(delta: number): { gained: number; rankUp: boolean } {
      const before = xp;
      const rank = rankOf(xp);
      xp = addXp(xp, delta);
      saveProfile({ xp }, storage);
      return { gained: xp - before, rankUp: rankOf(xp) > rank };
    },
  };
};

export type LiveProfile = ReturnType<typeof createProfile>;
