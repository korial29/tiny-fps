import type { PlayerState } from '../../shared/types';
import { ease, rnd } from './maths';

/** The gestures of one standing still: the weight onto one leg, a roll of the shoulders, a look at the weapon. */
export const [SHIFT, SHRUG, CHECK] = [0, 1, 2];

/**
 * When the gestures come (the user, 2026-11-29: an idle in the third person): the seconds standing
 * still before the first, the least and most seconds from one to the next (each player his own), and
 * how long one lasts.
 */
export const FIDGET = { after: 2.5, every: [4.5, 7], last: 2.2 };

/** A gesture: which (SHIFT, SHRUG, CHECK), how far into it (0 to 1), its weight eased in and out (0 to 1), and its side (-1 left, 1 right). */
export interface Fidget {
  kind: number;
  u: number;
  k: number;
  side: number;
}

/** Whether `p` holds a gun to look at (CHECK): not the katana, nor bare fists. */
export const checks = (p: PlayerState): boolean =>
  !p.wield && !p.fists && (p.ammo >= 0 || !!p.railed || !!p.rifled || !!p.flaked || !!p.rocketed);

/**
 * The gesture of player `id` after `rest` seconds standing still, the same for every client: its
 * kind and side drawn from the player and the gesture's count, CHECK only for one with a gun
 * (`gun`). Between two the weight is 0. Half a second to come in, held, 0.6 s to go.
 */
export const fidget = (rest: number, id: number, gun: boolean): Fidget => {
  const every = FIDGET.every[0] + (FIDGET.every[1] - FIDGET.every[0]) * rnd(id, 11);
  const t = rest - FIDGET.after;
  const n = Math.floor(t / every);
  const at = t - n * every;
  if (t < 0 || at > FIDGET.last) {
    return { kind: SHIFT, u: 0, k: 0, side: 1 };
  }
  const kinds = gun ? 3 : 2;
  // The first one is never a look at the gun: the body moves before the hands.
  const kind = n ? Math.floor(rnd(id, 12 + n) * kinds) % kinds : SHIFT;
  const u = at / FIDGET.last;
  const k = ease(at / 0.5) * ease((FIDGET.last - at) / 0.6);
  return { kind, u, k, side: rnd(id, 40 + n) < 0.5 ? -1 : 1 };
};
