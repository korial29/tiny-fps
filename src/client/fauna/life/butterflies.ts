// The butterflies' life: a wandering flight that never goes straight for long, thrown up and down by its own beats.
import { rng } from '../../../shared/maths/rng';
import { ground } from '../../../shared/relief';
import type { World } from '../../../shared/world';
import { BUTTERFLY, WINGS } from '../data';
import type { Habitat } from '../data';
import { homes } from '../perches';
import { ease, free, lim, wrap } from '../solid';
import type { Fear } from './fear';

const born = ([x, z]: [number, number], r: () => number, i: number) => ({
  x,
  y: 0,
  z,
  hx: x,
  hz: z,
  yaw: 6.283 * r(),
  roll: 0,
  /** How fast it turns, its speed, its climb and the height over the ground it makes for. */
  spin: 0,
  speed: 1,
  vy: 0,
  high: 1.3,
  /** Seconds till it changes its mind on its way, and on its height; seconds of a glide left. */
  veer: 0,
  lift: 0,
  glide: 0,
  phase: 6 * r(),
  /** The wings' angle over the level, radians. */
  wing: 0.5,
  size: 1 + 0.45 * r(),
  pace: 0.85 + 0.35 * r(),
  tint: WINGS[(i * 3 + (i >> 2)) % WINGS.length],
});
export type Butterfly = ReturnType<typeof born>;

export const createButterflies = (w: World, h: Habitat, n: number, fear: Fear) => {
  const r = rng(5519);
  const span = ([lo, hi]: readonly number[]) => lo + (hi - lo) * r();
  const open = (x: number, y: number, z: number) => free(w, x, y, z, BUTTERFLY.room);
  const list = homes(h.flutter, n, 80, (x, z) => open(x, ground(w, x, z) + 1.3, z)).map((at, i) =>
    born(at, r, i),
  );
  for (const b of list) {
    b.y = ground(w, b.x, b.z) + 1.3;
  }
  const step = (dt: number) => {
    for (const b of list) {
      const scared = fear.within(b.x, b.y, b.z, BUTTERFLY.shy);
      b.veer -= dt;
      b.lift -= dt;
      b.glide -= dt;
      if (b.veer < 0) {
        b.veer = 0.12 + 0.5 * r();
        b.spin = 11 * (r() - 0.5);
        if (r() < 0.12) {
          b.glide = 0.15 + 0.3 * r();
        }
      }
      if (b.lift < 0) {
        b.lift = 0.25 + 0.9 * r();
        b.high = span(BUTTERFLY.high);
      }
      const ox = b.hx - b.x;
      const oz = b.hz - b.z;
      let spin = b.spin;
      if (ox * ox + oz * oz > BUTTERFLY.home ** 2) {
        spin += lim(wrap(Math.atan2(-ox, -oz) - b.yaw), 1) * 7;
      }
      if (scared) {
        spin = lim(wrap(Math.atan2(-(b.x - fear.x), -(b.z - fear.z)) - b.yaw), 1) * 12;
        b.high = BUTTERFLY.high[1];
        b.glide = 0;
      }
      b.yaw += spin * dt;
      b.roll += (lim(spin * 0.09, 0.6) - b.roll) * ease(7, dt);
      const pace = BUTTERFLY.speed * b.pace * (scared ? 2 : 1);
      b.speed += (pace - b.speed) * ease(3, dt);
      const over = b.y - ground(w, b.x, b.z);
      const vy = b.glide > 0 ? -0.55 : lim((b.high - over) * 2.4, scared ? 1.8 : 1);
      b.vy += (vy - b.vy) * ease(7, dt);
      const x = b.x - Math.sin(b.yaw) * b.speed * dt;
      const y = b.y + b.vy * dt;
      const z = b.z - Math.cos(b.yaw) * b.speed * dt;
      if (open(x, y, z)) {
        b.x = x;
        b.y = y;
        b.z = z;
      } else {
        // Off what it met, toward its home.
        b.yaw += wrap(Math.atan2(-ox, -oz) - b.yaw) * ease(12, dt);
        b.vy = 0;
      }
      if (b.glide > 0) {
        b.wing += (0.55 - b.wing) * ease(14, dt);
      } else {
        b.phase += dt * 6.2832 * BUTTERFLY.beat * b.pace * (scared ? 1.35 : 1);
        const to = 0.5 + 0.92 * Math.sin(b.phase) + 0.1 * Math.sin(2.7 * b.phase);
        b.wing += (to - b.wing) * ease(60, dt);
      }
    }
  };
  return { list, step };
};
