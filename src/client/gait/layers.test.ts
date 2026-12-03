import { describe, expect, it } from 'vitest';
import { PLAYER_H } from '../../shared/constants/core';
import { MODE } from '../../shared/types';
import { createGait } from './create';
import type { Floor } from './types';
import { JOINT as J, JOINTS, solve } from '../rig';
import {
  DT,
  D,
  state,
  sim,
  jog,
  sub,
  mean,
  spread,
  knee,
  sole,
  contacts,
  lean,
  roll,
} from '../../../test/gait';

describe('gait: the layers', () => {
  it('leans forward with the speed, further while it accelerates, back while it brakes', () => {
    const at = (v0: number, v1: number) => {
      const g = createGait();
      const p = state({ vz: -v0 });
      const frames = sim(g, p, 3, (q, t) => {
        q.vz = -(t < 1 ? v0 : v0 + Math.sign(v1 - v0) * Math.min(Math.abs(v1 - v0), 20 * (t - 1)));
        q.z += q.vz * DT;
      });
      // Averaged over the stride that holds the instant: the 0.25 s after the first second.
      return mean(frames.slice(66, 78).map(lean));
    };
    const steady = at(6, 6);
    expect(steady).toBeGreaterThan(0.02);
    expect(at(6, 6) - at(2, 2)).toBeGreaterThan(0.05);
    expect(at(6, 12)).toBeGreaterThan(steady + 0.05);
    expect(at(6, 1)).toBeLessThan(steady - 0.05);
  });

  it('banks into a turn, the way it turns, and not on a straight line', () => {
    const turning = (rate: number) => {
      const g = createGait();
      const p = state();
      const frames = sim(g, p, 2.5, (q, t) => {
        q.yaw = t > 1 ? rate * (t - 1) : 0;
        q.vx = -Math.sin(q.yaw) * 6;
        q.vz = -Math.cos(q.yaw) * 6;
        q.x += q.vx * DT;
        q.z += q.vz * DT;
      });
      // The frame is the runner's: its right is +x, so a lean to the left is negative.
      return mean(frames.slice(-30).map(f => roll(f, p.yaw)));
    };
    const [left, straight, right] = [turning(2), turning(0), turning(-2)];
    expect(Math.abs(straight)).toBeLessThan(0.03);
    expect(left).toBeLessThan(straight - 0.05);
    expect(right).toBeGreaterThan(straight + 0.05);
    expect(Math.abs(turning(4))).toBeLessThan(0.45);
  });

  it('gives every player a stride of their own: two ids are out of phase', () => {
    const [a, b, c] = [1, 2, 3].map(id => jog(6, 3, id));
    const apartBy = (x: number, y: number) => Math.abs(((x - y + 1.5) % 1) - 0.5);
    expect(apartBy(a.g.phase, b.g.phase)).toBeGreaterThan(0.05);
    expect(apartBy(a.g.phase, c.g.phase)).toBeGreaterThan(0.05);
    // And the limbs show it: the left foot is at another place of its swing.
    const [fa, fb] = [a, b].map(r =>
      sub(r.frames[r.frames.length - 1].pos[J.FOOT_L], r.frames[r.frames.length - 1].at),
    );
    expect(Math.hypot(...sub(fa, fb))).toBeGreaterThan(0.05);
    // The same player twice is the same stride.
    const again = jog(6, 3, 1);
    expect(again.g.phase).toBe(a.g.phase);
  });

  it('stands with a slight sway and a breath, and does not step', () => {
    // The sway and the breath alone: the gestures (gait/fidget.test.ts) would come in 12 s.
    const g = createGait(undefined, 0, false);
    const p = state();
    const frames = sim(g, p, 12, () => undefined);
    expect(g.steps).toBe(0);
    const chest = frames.map(f => lean(f));
    expect(spread(chest)).toBeGreaterThan(0.005);
    // 0.105 since the breath shows from afar (BREATH, the user 2026-11-29).
    expect(spread(chest)).toBeLessThan(0.12);
    const hips = frames.map(f => f.pos[J.PELVIS][0]);
    expect(spread(hips)).toBeGreaterThan(0.005);
    expect(spread(hips)).toBeLessThan(0.04);
    // The feet stay where they are.
    const toe = frames.map(f => f.pos[J.TOE_L]);
    expect(spread(toe.map(q => q[2]))).toBeLessThan(0.003);
    // Lower than it was: bare-handed, he stands in a fighter's guard (below).
    expect(frames[0].pos[J.PELVIS][1]).toBeGreaterThan(0.84);
    expect(frames[0].pos[J.HEAD][1]).toBeGreaterThan(1.45);
    expect(frames[0].pos[J.HEAD][1]).toBeLessThan(PLAYER_H);
  });

  it('keeps the stride phase continuous while the speed changes, with no joint jump', () => {
    const g = createGait();
    const p = state();
    const frames = sim(g, p, 6, (q, t) => {
      q.vz = -(2 + 7 * (0.5 - 0.5 * Math.cos(t * 1.5)));
      q.z += q.vz * DT;
    });
    let worst = 0;
    frames.forEach((f, i) => {
      if (i) {
        const dph = (f.phase - frames[i - 1].phase + 1) % 1;
        expect(dph).toBeLessThan(2.2 * DT);
        for (let j = 0; j < JOINTS; j++) {
          const d = Math.hypot(
            ...sub(sub(f.pos[j], f.at), sub(frames[i - 1].pos[j], frames[i - 1].at)),
          );
          worst = Math.max(worst, d);
        }
      }
    });
    // A sprinting foot moves 20 cm in a frame at the most; a pop would be more.
    expect(worst).toBeLessThan(0.3);
  });

  it('follows the floor: a slope, with the feet on it', () => {
    const floor: Floor = (_x, z) => -0.15 * z;
    const g = createGait();
    const p = state({ vz: -4.5 });
    const frames = sim(
      g,
      p,
      5,
      q => {
        q.z += q.vz * DT;
        q.y = floor(q.x, q.z);
      },
      { floor },
    ).slice(120);
    const runs = [0, 1].flatMap(e => contacts(frames, 'L', e as 0 | 1, floor));
    expect(runs.length).toBeGreaterThan(2);
    for (const r of runs) {
      expect(spread(r.map(q => q[0]))).toBeLessThan(0.005);
      expect(spread(r.map(q => q[2]))).toBeLessThan(0.005);
    }
    for (const f of frames) {
      const low = Math.min(
        ...sole(f, 'L')
          .concat(sole(f, 'R'))
          .map(q => q[1] - floor(q[0], q[2])),
      );
      // The floor is read under the ankle: a 15% slope puts the heel and the ball 2 cm off it.
      expect(low).toBeGreaterThan(-0.025);
    }
  });

  it('lowers the pelvis in a crouch, and a landing dips it and lets it come back', () => {
    const stand = jog(0.01, 2).frames.pop()!;
    const g = createGait();
    const p = state({ mode: MODE.CROUCH, vz: -2.5 });
    const low = sim(g, p, 3, q => (q.z += q.vz * DT)).pop()!;
    expect(low.pos[J.PELVIS][1]).toBeLessThan(stand.pos[J.PELVIS][1] - 0.15);
    expect(Math.min(knee(low, 'L'), knee(low, 'R')) * D).toBeGreaterThan(20);
    // Lands from a fall at 12 m/s.
    const h = createGait();
    const q = state({ mode: MODE.AIR, vy: -12, y: 3 });
    const fall = sim(h, q, 3, (s, t) => {
      if (t < 0.5) {
        s.y = 3 - 12 * t;
      } else {
        Object.assign(s, { mode: MODE.GROUND, y: 0, vy: 0, ev: 8 });
      }
    });
    const heights = fall.slice(31).map(f => f.pos[J.PELVIS][1]);
    expect(Math.min(...heights)).toBeLessThan(stand.pos[J.PELVIS][1] - 0.15);
    expect(heights[heights.length - 1]).toBeGreaterThan(stand.pos[J.PELVIS][1] - 0.04);
  });
});

describe('gait: the contract', () => {
  it('hands out one pose, rewritten by each frame, with unit rotations', () => {
    const g = createGait();
    const p = state({ vz: -6 });
    g.update(p, DT);
    const a = g.pose();
    expect(g.pose()).toBe(a);
    expect(a.rot).toHaveLength(JOINTS);
    p.z -= 1;
    g.update(p, DT);
    expect(g.pose()).toBe(a);
    expect(a.at[2]).toBeCloseTo(p.z, 9);
    for (const q of a.rot) {
      expect(Math.hypot(...q)).toBeCloseTo(1, 5);
    }
  });

  it('never produces a NaN, whatever the states it is fed', () => {
    const g = createGait();
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const p = state({ id: 5 });
    for (let i = 0; i < 4000; i++) {
      if (i % 40 == 0) {
        const mode = Math.floor(rnd() * 7);
        Object.assign(p, {
          mode,
          vx: (rnd() - 0.5) * 30,
          vz: (rnd() - 0.5) * 30,
          vy: (rnd() - 0.5) * 20,
          yaw: rnd() * 7,
          pitch: (rnd() - 0.5) * 3,
          wall: Math.floor(rnd() * 5),
          edge: rnd() * 3,
          dash: Math.floor(rnd() * 60),
          stun: rnd() < 0.2 ? 30 : 0,
          jumps: rnd() < 0.5 ? 0 : 1,
        });
      }
      p.x += p.vx / 60;
      p.z += p.vz / 60;
      p.y = Math.max(0, p.y + p.vy / 60);
      g.update(p, rnd() < 0.1 ? 0 : 1 / (30 + rnd() * 110));
      const f = solve(g.pose());
      for (let j = 0; j < JOINTS; j++) {
        expect(f.rot[j].every(Number.isFinite)).toBe(true);
        expect(Math.hypot(...sub(f.pos[j], [p.x, p.y, p.z]))).toBeLessThan(3);
      }
    }
  });

  it('is cheap: well under 150 microseconds a runner and a frame (a frame is 16,000)', () => {
    const gaits = Array.from({ length: 16 }, () => createGait());
    const ps = gaits.map((_, i) => state({ id: i + 1, vz: -6 }));
    const frame = () =>
      gaits.forEach((g, i) => {
        ps[i].z -= 0.1;
        g.update(ps[i], DT);
        g.pose();
      });
    for (let i = 0; i < 300; i++) {
      frame();
    }
    const t0 = performance.now();
    for (let i = 0; i < 600; i++) {
      frame();
    }
    const per = ((performance.now() - t0) * 1000) / (600 * gaits.length);
    expect(per).toBeLessThan(150);
  });
});
