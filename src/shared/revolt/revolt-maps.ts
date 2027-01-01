// The insurgent city as each mode plays it: the root of its lazy chunk (load.ts), and what a host without
// chunks registers at once (ready.ts).
import type { GameMode } from '../mode';
import type { WorldDef } from '../world';
import { REVOLT_ARENA } from './arena';
import { REVOLT_CTF } from './ctf';
import { REVOLT } from './level';

/**
 * In deathmatch and survival it is the uprising's without its rules, with racks (arena.ts; the user, 2027-01-01);
 * in capture the flag two sides face each other in it (ctf.ts); else the uprising's own.
 */
export const revoltIn = (mode?: GameMode): WorldDef =>
  mode == 'ctf' ? REVOLT_CTF : mode == 'deathmatch' || mode == 'survival' ? REVOLT_ARENA : REVOLT;
