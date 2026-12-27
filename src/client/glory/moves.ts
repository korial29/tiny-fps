// The moves there are, and which one a kill plays. A new one: its Move (types.ts) in a folder of its
// own, added here.
import { KICK } from './kick/kick';
import type { Move } from './types';

export const MOVES: readonly Move[] = [KICK];

/** The page's `?glory=<name>`: every kill plays that one. */
const forced = () => new URLSearchParams(globalThis.location?.search ?? '').get('glory');

/** The move of the kill seeded `fate` (feast/flex.ts fateOf(), 0 to 1), or the one `name`d. */
export const pick = (fate: number, name: string | null = forced()): Move =>
  MOVES.find(m => m.name === name) ?? MOVES[Math.floor(fate * MOVES.length) % MOVES.length];
