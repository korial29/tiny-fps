// The mounted guns' muzzles as they fire (the user, 2026-12-23: a green flash at each shot and a laser that
// leaves): a flash at the barrel that fired, and where a gunner's bolts are first drawn from, the same one.
import type { Seat } from '../../shared/assault/types';
import type { Tracer } from '../beams/types';
import { BARRELS, MUZZLE } from './gun/data';
import { onGun } from './gun/rider';
import type { Shake } from './shake';

/** How far ahead of the mouth its flash sits, metres. */
const AHEAD = 0.05;

/** A held gun: its seat, its gunner, his look and its kick this frame. */
export interface Firing {
  seat: Seat;
  by: number;
  yaw: number;
  pitch: number;
  kick: Shake;
}

/** Tells the tracer where each gunner's bolts leave from, and flashes the barrels that fired this frame. */
export const muzzles = (tracer: Pick<Tracer, 'flash' | 'guns'>, held: readonly Firing[]): void => {
  tracer.guns.clear();
  for (const { seat, by, yaw, pitch, kick } of held) {
    const [x, y] = BARRELS[kick.side];
    const tip = onGun(seat, yaw, pitch, [x, y, -MUZZLE - AHEAD]);
    tracer.guns.set(by, tip);
    if (kick.shot) {
      tracer.flash(tip, false, 0, false, true);
    }
  }
};
