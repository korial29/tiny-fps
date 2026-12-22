// The defenders' spawns (AssaultDef.rear; the user, 2026-12-22: "a random spawn in the defenders'
// camp, never at the same place"): a seat drawn from the match's seed, so that a run replays. No
// room here: room/assault.ts keeps each player's draws and puts him there.
import { hash } from '../maths/hash';
import { REAR_CLEAR, ROUNDS } from './data';
import type { Seat } from './types';

/** Where a player's draw stands: the draws he has had, and the seat of the last. */
export interface Draws {
  n: number;
  last: number;
}

type Feet = { x: number; y: number; z: number };

/**
 * The index in `rear` player `id` comes back at for his draw `was` (none yet: undefined), in the
 * match `game` (Assault.game) and the `round`, from `seed`: never his last seat (unless it is the
 * only one), and of the others one of those with the fewest of `bodies` within REAR_CLEAR metres:
 * an empty one while there is one.
 */
export const drawSeat = (
  rear: readonly Seat[],
  bodies: readonly Feet[],
  seed: number,
  game: number,
  round: number,
  id: number,
  was?: Draws,
): number => {
  const near = rear.map(([x, y, z], k) =>
    k === was?.last && rear.length > 1
      ? Infinity
      : bodies.filter(b => Math.hypot(b.x - x, b.y - y, b.z - z) < REAR_CLEAR).length,
  );
  const least = Math.min(...near);
  const free = near.flatMap((n, k) => (n === least ? [k] : []));
  const at = (game * ROUNDS + round) * 4096 + (was?.n ?? 0);
  // `y` 128 and on: the shells of the same seed draw from 0 to 2 * SHELL_TRIES (shells.ts).
  return free[Math.floor(hash(at, 128 + id, seed) * free.length)];
};
