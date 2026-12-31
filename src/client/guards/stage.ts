// What a scene has the guards do where they stand (caves/cast/threat.ts), by the id each is drawn under: their own bodies play it,
// the room's in a match. Told each frame before they are posed; nobody by default.
import type { Acted } from '../face/expression';
import type { Vec3 } from '../mesh';
import type { Track } from './keys';
import type { Own } from './specials/own';

export interface Part {
  /** His way over his guard, and when in it, seconds. */
  track: Track;
  at: number;
  /** What he looks at: straight ahead when absent. */
  watch?: Vec3;
  /** His face as he speaks. */
  acted?: Acted;
  /** How much his blade is lit, 0 to 1. */
  power: number;
  /** How far he has fallen in on himself, 0 to 1, and toward what point (going/fold.ts). */
  folds?: number;
  heart?: Vec3;
  /**
   * What no moment says of him, once his way is laid on his row `v`: told, he is off the gait's legs, all of him the moments', and goes on from
   * whatever he was doing. `collar`: his collarbones (bearing.ts); `clock`: his own, seconds.
   */
  lays?(own: Own, v: number[], collar: number[], clock: number): void;
}

const NOBODY: ReadonlyMap<number, Part> = new Map();
let parts = NOBODY;

export const setParts = (now: ReadonlyMap<number, Part> = NOBODY): void => void (parts = now);
export const partOf = (id: number): Part | undefined => parts.get(id);
