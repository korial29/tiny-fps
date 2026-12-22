// The lasers of a jeep's driver and of a plane's pilot (the user, 2026-12-22: stronger vehicles, by
// their firepower): short bursts at the foe the vehicle is after, else at the nearest one its side
// sees, on the move too. A shot takes the look for its one tick and leaves the steering alone (the
// wheels and the nose follow the look far slower than that). No DOM (guns.test.ts).
import { flat, toward } from '../../bot/geometry';
import type { Intent } from '../../bot/types';
import { BOLT_SPEED } from '../../constants/guns';
import type { Vec3 } from '../../nav';
import { KEY } from '../../types';
import type { Rover } from '../../types';
import type { World } from '../../world';
import { blocked } from '../cover';
import { GUNS } from './data';

/** The middle of a fighter over his feet. */
const CHEST = 1;

export const createGuns = (w: World, kind: number) => {
  const { every, burst, gap, range, spread } = GUNS[kind];
  /** The salvos left of this burst, and the tick of the next. */
  let left = burst;
  let due = 0;

  return {
    /** Input `i` with the trigger pulled on `foe`, when a salvo is due and he is in range and in the open. */
    fire(
      i: Intent,
      r: Rover,
      foe: { x: number; y: number; z: number; vx: number; vz: number } | undefined,
      t: number,
    ): Intent {
      // A due time long gone is a match before this one's or a foe just met: a whole burst.
      if (!foe || t < due || flat(r.x, r.z, foe.x, foe.z) > range) {
        return i;
      }
      const from: Vec3 = [r.x, r.y, r.z];
      if (blocked(w, from, [foe.x, foe.y + CHEST, foe.z])) {
        // Looked at again a moment later, not at every tick.
        due = t + gap;
        return i;
      }
      left--;
      due = t + (left > 0 ? gap : every);
      left = left > 0 ? left : burst;
      const s = Math.hypot(foe.x - r.x, foe.y - r.y, foe.z - r.z) / BOLT_SPEED;
      const [x, z] = [foe.x + foe.vx * s, foe.z + foe.vz * s];
      // Its own error, side and height, a wander of the ticks' sines: the same on each replay.
      const [a, b] = [Math.sin(t * 1.7 + r.x), Math.sin(t * 2.3 + r.z)];
      return {
        keys: i.keys | KEY.FIRE,
        yaw: toward(r.x, r.z, x, z) + a * spread,
        pitch: Math.atan2(foe.y + CHEST - r.y, flat(r.x, r.z, x, z)) + (b * spread) / 2,
      };
    },
  };
};

export type Guns = ReturnType<typeof createGuns>;
