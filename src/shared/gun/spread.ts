// How the aim opens as the plasma pistol and the laser rifle are fired fast (the user, 2026-12-12),
// the same on the host and in the shooter's prediction. No DOM, no Node API.
import { BLOOM_MAX, PISTOL_STRAY, RIFLE_STRAY } from '../constants/guns';
import type { PlayerState } from '../types';

/** How far off the look the next shot of `p` may leave on each axis, radians: 0 once he has rested. */
export const strayOf = (p: Pick<PlayerState, 'bloom' | 'rifled'>): number =>
  ((p.rifled ? RIFLE_STRAY : PISTOL_STRAY) * (p.bloom ?? 0)) / BLOOM_MAX;

/** A plain shot of `p`: it strays as open as his aim was, and opens it by `by` more. */
export const loosen = (p: PlayerState, by: number): void => {
  p.stray = strayOf(p);
  p.bloom = Math.min(BLOOM_MAX, (p.bloom ?? 0) + by);
};
