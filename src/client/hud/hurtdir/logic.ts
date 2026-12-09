import { ARCS, FADE, MERGE } from './data';

/** One arc: where the attacker stood (metres), seconds since his last hit; `age` >= FADE is free. */
export interface Arc {
  x: number;
  z: number;
  age: number;
}

/**
 * The screen angle in degrees, clockwise, of the point (`sx`, `sz`) seen from (`x`, `z`) looking
 * along `yaw`: 0 straight ahead (the top of the screen), 90 to the right, 180 behind. Yaw 0 faces
 * -z and a positive yaw turns left, so forward is (-sin yaw, -cos yaw) and right (cos yaw, -sin yaw).
 */
export const bearing = (x: number, z: number, yaw: number, sx: number, sz: number): number => {
  const [dx, dz] = [sx - x, sz - z];
  const ahead = -Math.sin(yaw) * dx - Math.cos(yaw) * dz;
  const right = Math.cos(yaw) * dx - Math.sin(yaw) * dz;
  return (Math.atan2(right, ahead) * 180) / Math.PI;
};

/** The smallest absolute difference of two angles in degrees, 0 to 180. */
export const apart = (a: number, b: number): number => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

/** The arcs on show: a fixed pool, so a frame allocates nothing. */
export const createArcs = () => {
  const arcs: Arc[] = Array.from({ length: ARCS }, () => ({ x: 0, z: 0, age: FADE }));
  return {
    arcs,
    /**
     * A hit from (`sx`, `sz`) while the own player is at (`x`, `z`) looking along `yaw`: it refreshes
     * the arc already within MERGE degrees, else takes a free one, else the oldest.
     */
    hit(sx: number, sz: number, x: number, z: number, yaw: number) {
      const at = bearing(x, z, yaw, sx, sz);
      let slot: Arc | undefined;
      for (const a of arcs) {
        if (a.age < FADE && apart(bearing(x, z, yaw, a.x, a.z), at) <= MERGE) {
          slot = a;
          break;
        }
      }
      slot ??= arcs.find(a => a.age >= FADE) ?? arcs.reduce((o, a) => (a.age > o.age ? a : o));
      [slot.x, slot.z, slot.age] = [sx, sz, 0];
    },
    /** Ages the arcs by `dt` seconds. */
    tick(dt: number) {
      for (const a of arcs) {
        a.age = Math.min(FADE, a.age + dt);
      }
    },
    /** Drops every arc (a respawn, a new match). */
    clear() {
      for (const a of arcs) {
        a.age = FADE;
      }
    },
  };
};
