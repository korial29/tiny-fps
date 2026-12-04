import { describe, expect, it } from 'vitest';
import { INTERP_DELAY, TICK_HZ } from '../../shared/constants/core';
import { ROOFTOPS } from '../../shared/map';
import { STILL, spawn } from '../../shared/physics';
import { BOUNCER, BOUNCER_FUSE, ROCKET, VOLLEY } from '../../shared/rocket/constants';
import { soar } from '../../shared/rocket/flight';
import { bouncers, rockets } from '../../shared/rocket/shells';
import { build } from '../../shared/world';
import { createBalls } from './balls';

const world = build(ROOFTOPS);
const TICK = 1000 / TICK_HZ;
const man = (over = {}) =>
  Object.assign(spawn(1, world, 0, 0), STILL, { x: 14, y: 10, z: 70, yaw: 0 }, over);

describe('the rocket launcher’s volleys on screen', () => {
  it('flies the own ones where the host does: a fan, a bundle, grenades to their fuse', () => {
    for (const [volley, make, tight] of [
      [VOLLEY.ROCKETS, rockets, false],
      [VOLLEY.ROCKETS, rockets, true],
      [VOLLEY.GRENADES, bouncers, false],
    ] as const) {
      const p = man({ power: 3, shots: 3, tight, pitch: 0.4 });
      const balls = createBalls(world);
      balls.volley(p, 0, volley);
      const host = make(p);
      for (let k = 1; k <= 30; k++) {
        host.forEach(b => soar(world, b, []));
        const { orbs } = balls.frame(k * TICK, () => undefined);
        expect(orbs).toHaveLength(3);
        // Past the moment they take from the muzzle to their line.
        if (k > 10) {
          orbs.forEach((o, i) => {
            const at = [host[i].x, host[i].y, host[i].z];
            expect(Math.hypot(...o.p.map((c, j) => c - at[j]))).toBeLessThan(0.02);
          });
        }
      }
    }
  });

  it('bursts an own grenade at its fuse, once, whatever the host then says', () => {
    const p = man({ power: 1, shots: 1 });
    const balls = createBalls(world);
    balls.volley(p, 0, VOLLEY.GRENADES);
    let bursts = 0;
    for (let k = 1; k < BOUNCER_FUSE + 30; k++) {
      bursts += balls.frame(k * TICK, () => undefined).bursts.length;
      if (k === BOUNCER_FUSE + 10) {
        balls.snapshot([{ ...bouncers(p)[0], burst: true }], 1, k * TICK);
      }
    }
    expect(bursts).toBe(1);
  });

  it('draws the others’ between the places the snapshots gave, and bursts them at the last', () => {
    for (const power of [ROCKET, BOUNCER]) {
      const balls = createBalls(world);
      const ball = (x: number, burst = false) => ({
        ...{ id: 1, by: 2, y: 12, z: 60, dx: 1, dy: 0, dz: 0, power },
        x,
        burst,
      });
      balls.snapshot([ball(10)], 1, 0);
      balls.snapshot([ball(11)], 1, 50);
      balls.snapshot([ball(12, true)], 1, 100);
      balls.frame(INTERP_DELAY, () => undefined);
      const { orbs } = balls.frame(INTERP_DELAY + 25, () => [10.5, 12, 60]);
      expect(orbs[0].p[0]).toBeGreaterThan(10);
      expect(orbs[0].p[0]).toBeLessThanOrEqual(10.5);
      const { bursts } = balls.frame(INTERP_DELAY + 100, () => undefined);
      expect(bursts.map(b => b.slice(0, 2))).toEqual([[[12, 12, 60], power]]);
    }
  });
});
