import {
  FAIL_GODLIKE,
  FAIL_NINJA,
  FAIL_NOVICE,
  GUARD_SHARE,
  PARRY_SHARE,
  HEAD_GODLIKE,
  HEAD_NOVICE,
  SKILL,
} from './constants';
import type { Persona } from './types';

/** A number in [0, 1) that looks random, the same for the same n. */
const frac = (n: number): number => {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
};

/** The character of the bot `id` in a room of this skill. */
export const personaOf = (id: number, skill = SKILL): Persona => {
  const r = (k: number) => frac((id + 1) * 7.31 + k);
  const s = Math.max(0, Math.min(7, skill)) / 7;
  return {
    miss: (0.3 - 0.22 * s) * (0.75 + 0.5 * r(1)),
    react: Math.round((40 - 24 * s) * (0.75 + 0.5 * r(2))),
    turn: 0.04 + 0.06 * s,
    jumpy: 0.001 + 0.004 * r(3),
    strafe: Math.round(25 + 45 * r(4)),
    duck: 0.1 + 0.4 * s,
    warn: Math.round(1 + 2 * (1 - s) + r(5)),
    shake: (0.15 - 0.1 * s) * (0.75 + 0.5 * r(6)),
    clicks: 14 - 5 * s + 3 * r(7),
    lead: 0.3 + 0.6 * s,
    track: 0.03 + 0.09 * s,
    ride: 0.25 + 0.4 * r(7),
    fail: FAIL_NOVICE + (FAIL_GODLIKE - FAIL_NOVICE) * s,
    failNinja: FAIL_NINJA[0] + (FAIL_NINJA[1] - FAIL_NINJA[0]) * s,
    guard: GUARD_SHARE[0] + (GUARD_SHARE[1] - GUARD_SHARE[0]) * s,
    parry: PARRY_SHARE[0] + (PARRY_SHARE[1] - PARRY_SHARE[0]) * s,
    head: HEAD_NOVICE + (HEAD_GODLIKE - HEAD_NOVICE) * s,
  };
};
