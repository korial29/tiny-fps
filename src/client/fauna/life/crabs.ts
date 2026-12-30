// The crabs' life: still most of the time, a claw stirring; a short dash to one side; away from who comes near.
import { rng } from '../../../shared/maths/rng';
import { ground } from '../../../shared/relief';
import type { World } from '../../../shared/world';
import { CRAB } from '../data';
import type { Habitat } from '../data';
import { homes } from '../perches';
import { ease, free, lim, wrap } from '../solid';
import type { Fear } from './fear';

/** Half the body's height over the ground: what a solid must leave free. */
const MIDDLE = 0.22;

const born = ([x, z]: [number, number], r: () => number) => ({
  x,
  y: 0,
  z,
  hx: x,
  hz: z,
  yaw: 6.283 * r(),
  pitch: 0,
  roll: 0,
  /** The yaw it turns to, the side it goes (1: its right), its speed that way and the one it wants. */
  to: 0,
  side: 1,
  speed: 0,
  want: 0,
  /** Metres left of the dash, seconds still, seconds of fright left. */
  left: 0,
  wait: 5 * r(),
  fright: 0,
  /** Where in a step, and how much of the gait shows. */
  phase: r(),
  gait: 0,
  claws: [0, 0],
  size: 0.8 + 0.45 * r() * r() + 0.1 * r(),
  pace: 0.8 + 0.4 * r(),
  tone: 0.8 + 0.35 * r(),
  seed: 100 * r(),
});
export type Crab = ReturnType<typeof born>;

export const createCrabs = (w: World, h: Habitat, n: number, fear: Fear) => {
  const r = rng(733);
  const span = ([lo, hi]: readonly number[]) => lo + (hi - lo) * r();
  const dry = (x: number, z: number) => {
    const y = ground(w, x, z);
    return y > -0.02 && free(w, x, y + MIDDLE, z, CRAB.room);
  };
  const list = homes(h.crabs, n, 40, dry).map(at => born(at, r));
  let [nx, nz] = [0, 0];

  const lay = (c: Crab) => {
    c.y = ground(w, c.x, c.z);
    // The slope under it, along its nose and its right.
    const s = Math.sin(c.yaw);
    const k = Math.cos(c.yaw);
    const e = 0.08;
    const nose =
      (ground(w, c.x - s * e, c.z - k * e) - ground(w, c.x + s * e, c.z + k * e)) / (2 * e);
    const right =
      (ground(w, c.x + k * e, c.z - s * e) - ground(w, c.x - k * e, c.z + s * e)) / (2 * e);
    c.pitch = Math.atan(nose);
    c.roll = Math.atan(right);
  };
  for (const c of list) {
    c.to = c.yaw;
    lay(c);
  }
  /** Turned the least so that one of its sides points along the heading (dx, dz), and that side taken. */
  const face = (c: Crab, dx: number, dz: number) => {
    // Its right is (cos yaw, -sin yaw).
    const yaw = Math.atan2(-dz, dx);
    const by = wrap(yaw - c.yaw);
    c.side = Math.abs(by) < Math.PI / 2 ? 1 : -1;
    c.to = c.yaw + (c.side > 0 ? by : wrap(by + Math.PI));
  };
  const step = (dt: number, now: number) => {
    for (const c of list) {
      const d = fear.reach(c.x, c.y, c.z);
      if (d < CRAB.shy * c.pace) {
        if (c.fright <= 0) {
          const spread = 1.1 * (r() - 0.5);
          const a = Math.atan2(c.z - fear.z, c.x - fear.x) + spread;
          face(c, Math.cos(a), Math.sin(a));
        }
        c.fright = 0.5 + 0.4 * r();
      } else if (c.fright > 0 && d > CRAB.safe) {
        c.fright -= dt;
      }
      if (c.fright > 0) {
        c.want = CRAB.run * c.pace;
        c.wait = 1.5 + 5 * r();
        c.left = 0;
      } else if (c.left > 0) {
        c.want = CRAB.walk * c.pace;
      } else {
        c.want = 0;
        c.wait -= dt;
        if (c.wait < 0) {
          c.wait = CRAB.rest[0] + (CRAB.rest[1] - CRAB.rest[0]) * r() * r();
          c.left = span(CRAB.dash);
          const ox = c.hx - c.x;
          const oz = c.hz - c.z;
          if (ox * ox + oz * oz > CRAB.home ** 2) {
            face(c, ox, oz);
            c.left = 0.5 + r();
          } else {
            c.side = r() < 0.5 ? 1 : -1;
            c.to = c.yaw + (r() < 0.4 ? 1.4 * (r() - 0.5) : 0);
          }
        }
      }
      const by = lim(wrap(c.to - c.yaw), (c.fright > 0 ? 9 : 3) * dt);
      c.yaw += by;
      c.speed += (c.want * c.side - c.speed) * ease(11, dt);
      const go = c.speed * dt;
      const moving = Math.abs(c.speed) > 0.03;
      if (moving) {
        nx = c.x + Math.cos(c.yaw) * go;
        nz = c.z - Math.sin(c.yaw) * go;
        if (dry(nx, nz)) {
          c.x = nx;
          c.z = nz;
          c.left -= Math.abs(go);
          // The feet that bear it stay where they are: half a cycle a stride.
          c.phase += (0.5 * go) / (CRAB.stride * c.size);
        } else {
          // Along what stops it, one way or the other.
          c.speed = c.left = 0;
          c.to = c.yaw + (c.fright > 0 ? (c.seed > 50 ? 1.2 : -1.2) : 0);
          if (c.fright > 0) {
            c.yaw += lim(wrap(c.to - c.yaw), 9 * dt);
          }
        }
      }
      const steps = moving ? 1 : Math.min(Math.abs(by) / Math.max(dt, 1e-3), 1);
      if (!moving) {
        c.phase += by * 1.2;
      }
      c.gait += (steps - c.gait) * ease(steps > c.gait ? 18 : 7, dt);
      // A claw lifted now and then, never both alike; up at him who comes near.
      const near = d < CRAB.safe ? 0.5 : 0;
      for (let k = 0; k < 2; k++) {
        const a =
          Math.sin(now * (0.37 + 0.13 * k) + c.seed + 2.1 * k) +
          Math.sin(now * 0.91 + c.seed * (k + 1.7));
        const up = Math.max(0, a - 1.1) * 0.7 + near + 0.05 * Math.sin(now * 2.3 + c.seed + k);
        c.claws[k] += (up - c.claws[k]) * ease(6, dt);
      }
      if (moving || by) {
        lay(c);
      }
    }
  };
  /** A noise: those it reaches run from it. */
  const stir = (x: number, y: number, z: number, d: number) => {
    for (const c of list) {
      if ((c.x - x) ** 2 + (c.y - y) ** 2 + (c.z - z) ** 2 < d * d && c.fright <= 0) {
        c.fright = 0.3 + 0.5 * r();
        face(c, c.x - x || 1, c.z - z);
      }
    }
  };
  return { list, step, stir };
};
