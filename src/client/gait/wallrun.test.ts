import { describe, expect, it } from 'vitest';
import { MODE } from '../../shared/types';
import { createGait } from './create';
import type { Vec3 } from '../mesh';
import { JOINT as J, JOINTS, turn } from '../rig';
import { DT, state, sim, sub } from '../../../test/gait';
import type { Frame } from '../../../test/gait';
import { stanceOf, wallCadence } from './wallrun';

/** The angle at `b` between `a` and `c`, degrees, 0 for a straight limb. */
const bend = (a: Vec3, b: Vec3, c: Vec3) => {
  const [u, v] = [sub(a, b), sub(c, b)];
  const d = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v);
  return 180 - (Math.acos(Math.max(-1, Math.min(1, d))) * 180) / Math.PI;
};

/** A runner along a wall on his right (SIDE 1, +x) at `v` m/s for `s` seconds, then off it into the air. */
const run = (v: number, s = 2, off = 0) => {
  const g = createGait();
  const p = state({ x: 5, y: 3, z: 0, vz: -v, ground: false, mode: MODE.WALLRUN, wall: 1 });
  let t = 0;
  return sim(g, p, s + off, q => {
    t += DT;
    if (t > s) {
      Object.assign(q, { mode: MODE.AIR });
      q.vy -= 20 * DT;
      q.y += q.vy * DT;
    }
    q.z += q.vz * DT;
  });
};

describe('the wall-run, in third person', () => {
  it('strides at a sprinter cadence, the stance short enough for the foot to stand still', () => {
    for (const v of [7, 9, 12]) {
      expect(wallCadence(v)).toBeGreaterThan(1.3);
      expect(wallCadence(v)).toBeLessThan(2.5);
      expect(stanceOf(v)).toBeGreaterThan(0.1);
      expect(stanceOf(v)).toBeLessThan(0.35);
    }
  });

  it.each([7, 10, 13])('keeps every joint in a human range at %i m/s', v => {
    const frames = run(v).slice(30);
    for (const f of frames) {
      for (const [a, b, c] of [
        [J.THIGH_L, J.SHIN_L, J.FOOT_L],
        [J.THIGH_R, J.SHIN_R, J.FOOT_R],
      ]) {
        expect(bend(f.pos[a], f.pos[b], f.pos[c])).toBeLessThan(150);
      }
      // The trunk leans out from the wall (to -x) and ahead, never over toward it.
      const up = sub(f.pos[J.NECK], f.pos[J.PELVIS]);
      expect(up[0]).toBeLessThan(0);
      expect(-up[0] / up[1]).toBeLessThan(Math.tan((35 * Math.PI) / 180));
      // The head nearly level: its up within 15 degrees of the world's.
      expect(turn(f.rot[J.HEAD], [0, 1, 0])[1]).toBeGreaterThan(Math.cos((15 * Math.PI) / 180));
    }
  });

  it('turns the pelvis with each step and the chest against it', () => {
    const frames = run(9).slice(30);
    const yawOf = (f: Frame, j: number) => {
      const a = turn(f.rot[j], [0, 0, -1]);
      return Math.atan2(-a[0], -a[2]);
    };
    const pelvis = frames.map(f => yawOf(f, J.PELVIS));
    const twist = frames.map(f => yawOf(f, J.CHEST) - yawOf(f, J.PELVIS));
    expect(Math.max(...pelvis) - Math.min(...pelvis)).toBeGreaterThan(0.2);
    expect(Math.max(...twist) - Math.min(...twist)).toBeGreaterThan(0.3);
  });

  it('pops nowhere through the run, onto it and off it into the air', () => {
    const frames = run(9, 1.2, 0.5);
    let worst = 0;
    for (let i = 1; i < frames.length; i++) {
      for (let j = 0; j < JOINTS; j++) {
        const [a, b] = [frames[i], frames[i - 1]];
        const d = Math.hypot(...sub(sub(a.pos[j], a.at), sub(b.pos[j], b.at)));
        worst = Math.max(worst, d);
      }
    }
    // At 9 m/s a swinging foot passes the hip at about the body's speed, 15 cm a frame; the
    // knee driven through a little faster. No more.
    expect(worst).toBeLessThan(0.22);
  });
});
