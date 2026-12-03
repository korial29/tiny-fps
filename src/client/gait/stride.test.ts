import { describe, expect, it } from 'vitest';
import { createGait } from './create';
import { JOINT as J, JOINTS, solve, turn } from '../rig';
import {
  DT,
  D,
  state,
  sim,
  jog,
  stride,
  sub,
  mean,
  spread,
  knee,
  elbow,
  sole,
  contacts,
  yawOf,
  apart,
} from '../../../test/gait';
import type { Frame } from '../../../test/gait';

describe('gait: the stride', () => {
  it('comes back to where it started after a stride', () => {
    for (const v of [1.4, 5, 9]) {
      const f = stride(jog(v, 5, 1, { dt: 1 / 1000 }).frames);
      const [a, b] = [f[0], f[f.length - 1]];
      const d = Math.abs(b.phase - a.phase);
      expect(Math.min(d, 1 - d)).toBeLessThan(0.01);
      const local = (x: Frame, j: number) => sub(x.pos[j], x.at);
      for (let j = 0; j < JOINTS; j++) {
        const d = sub(local(a, j), local(b, j));
        expect(Math.hypot(...d)).toBeLessThan(0.015);
        expect(apart(a.rot[j], b.rot[j]), `v ${v} joint ${j}`).toBeLessThan(0.05);
      }
    }
  });

  it('plants the stance foot: a few millimetres of drift at a walk, a run and a sprint', () => {
    for (const v of [1.4, 5, 9]) {
      const frames = jog(v, 5).frames.slice(120);
      for (const side of ['L', 'R'] as const) {
        for (const end of [0, 1] as const) {
          // The heel is on the floor from the strike to the flat foot, the ball from there to the toe-off.
          const runs = contacts(frames, side, end);
          // A sprinter lands on the ball of the foot: no heel strike.
          expect(runs.length).toBeGreaterThan(v > 8 && end == 0 ? -1 : 1);
          for (const r of runs) {
            expect(spread(r.map(q => q[0]))).toBeLessThan(0.005);
            expect(spread(r.map(q => q[2]))).toBeLessThan(0.005);
          }
        }
      }
    }
  });

  it('keeps the sole on the floor and never through it', () => {
    for (const v of [1.4, 5, 9]) {
      const frames = jog(v, 4).frames.slice(60);
      const lowest = frames.map(f =>
        Math.min(...(['L', 'R'] as const).flatMap(s => sole(f, s).map(q => q[1]))),
      );
      expect(Math.min(...lowest)).toBeGreaterThan(-0.008);
      // One foot is down, or both are flying (a run), and then none is far above it.
      expect(Math.max(...lowest)).toBeLessThan(v < 3 ? 0.01 : 0.3);
    }
  });

  it('plants along a heading that is not the look: strafing and turned', () => {
    const g = createGait();
    const p = state({ vx: 4.2, vz: -4.2, yaw: 0.4 });
    const frames = sim(g, p, 4, q => {
      q.x += q.vx * DT;
      q.z += q.vz * DT;
    }).slice(90);
    for (const side of ['L', 'R'] as const) {
      for (const end of [0, 1] as const) {
        for (const r of contacts(frames, side, end)) {
          expect(spread(r.map(q => q[0]))).toBeLessThan(0.006);
          expect(spread(r.map(q => q[2]))).toBeLessThan(0.006);
        }
      }
    }
  });

  it('bends the knee most in the swing, loads it in the stance, and never hyperextends it', () => {
    for (const v of [1.4, 5, 9]) {
      const frames = stride(jog(v, 5).frames);
      const flex = frames.map(f => knee(f, 'L'));
      const down = frames.map(f => sole(f, 'L').some(q => q[1] < 0.004));
      expect(Math.min(...flex)).toBeGreaterThan(-0.02);
      const peak = (on: boolean) => Math.max(...flex.filter((_, i) => down[i] == on)) * D;
      expect(peak(false)).toBeGreaterThan(peak(true) + 25);
      // A real swing folds the knee past a right angle at a run; the stance bends it to 20 to 50 degrees.
      if (v >= 5) {
        expect(peak(false)).toBeGreaterThan(95);
        expect(peak(true)).toBeGreaterThan(25);
        expect(peak(true)).toBeLessThan(60);
      }
    }
  });

  it('holds hip and ankle angles in the ranges of real strides', () => {
    for (const [v, hip, ankle] of [
      [1.4, [25, 45], [-60, -15]],
      [5, [50, 75], [-85, -25]],
      [9, [55, 85], [-90, -30]],
    ] as const) {
      const frames = stride(jog(v, 5).frames);
      // Hip flexion: the thigh's angle forward of the vertical.
      const flex = frames.map(f => {
        const t = sub(f.pos[J.SHIN_L], f.pos[J.THIGH_L]);
        return Math.atan2(-t[2], -t[1]) * D;
      });
      const toes = frames.map(f => Math.asin(turn(f.rot[J.FOOT_L], [0, 0, -1])[1]) * D);
      expect(Math.max(...flex)).toBeGreaterThan(hip[0]);
      expect(Math.max(...flex)).toBeLessThan(hip[1]);
      expect(Math.min(...flex)).toBeGreaterThan(-45);
      expect(Math.min(...toes)).toBeGreaterThan(ankle[0]);
      expect(Math.min(...toes)).toBeLessThan(ankle[1]);
    }
  });

  it('folds the elbows deeper the faster it goes', () => {
    const bend = [1.4, 5, 9].map(v => mean(stride(jog(v, 5).frames).map(f => elbow(f, 'L') * D)));
    expect(bend[0]).toBeLessThan(40);
    expect(bend[1]).toBeGreaterThan(bend[0] + 30);
    expect(bend[2]).toBeGreaterThan(bend[1] + 8);
    expect(bend[2]).toBeGreaterThan(80);
  });

  it('swings the arms against the legs', () => {
    const frames = stride(jog(5, 5).frames);
    // The left hand is forward when the right foot is.
    const hand = frames.map(f => -f.pos[J.HAND_L][2] + f.pos[J.PELVIS][2]);
    const foot = frames.map(f => -f.pos[J.FOOT_R][2] + f.pos[J.PELVIS][2]);
    const [mh, mf] = [mean(hand), mean(foot)];
    const cov = mean(hand.map((h, i) => (h - mh) * (foot[i] - mf)));
    expect(cov).toBeGreaterThan(0.005);
    expect(spread(hand)).toBeGreaterThan(0.4);
  });

  it('hangs the arms along the body at rest with a gun in hand, and swings them like a pendulum in a stride', () => {
    const armed = createGait();
    const [still] = sim(armed, state({ ammo: 0 }), 3, () => undefined).slice(-1);
    for (const [hand, shoulder] of [
      [J.HAND_L, J.ARM_L],
      [J.HAND_R, J.ARM_R],
    ]) {
      const d = sub(still.pos[hand], still.pos[shoulder]);
      // Straight down from the shoulder, a little bent and out: nowhere near the front of the body.
      expect(d[1]).toBeLessThan(-0.45);
      expect(Math.abs(d[0])).toBeLessThan(0.15);
      expect(Math.abs(d[2])).toBeLessThan(0.15);
    }
    // Running, the same hands go up and forward and back and down, by a good half metre.
    const frames = stride(jog(6, 5).frames);
    const [fore, up] = [J.HAND_R].flatMap(j => [
      frames.map(f => -(f.pos[j][2] - f.pos[J.ARM_R][2])),
      frames.map(f => f.pos[j][1] - f.pos[J.ARM_R][1]),
    ]);
    expect(spread(fore)).toBeGreaterThan(0.4);
    expect(spread(up)).toBeGreaterThan(0.2);
    // It pumps higher the faster it goes.
    const rise = (v: number) => spread(stride(jog(v, 5).frames).map(f => f.pos[J.HAND_L][1]));
    expect(rise(9)).toBeGreaterThan(rise(3));
  });

  it('gives each foot set down, left and right in turn, where it stands', () => {
    const g = createGait();
    const p = state({ id: 1, vz: -3 });
    const plants: { n: number; x: number; z: number; side: number }[] = [];
    sim(g, p, 4, q => (q.z += q.vz * DT));
    for (let t = 0; t < 2; t += DT) {
      const n = g.plant.n;
      p.z += p.vz * DT;
      g.update(p, DT);
      if (g.plant.n !== n) {
        plants.push({ ...g.plant });
        // Under the body, a stride's length at most from it, on its own side.
        expect(Math.abs(g.plant.z - p.z)).toBeLessThan(1.2);
        expect(g.plant.x * g.plant.side).toBeGreaterThan(0);
      }
    }
    expect(plants.length).toBeGreaterThan(3);
    plants.forEach((f, i) => i && expect(f.side).toBe(-plants[i - 1].side));
  });

  it('takes more steps per second and longer ones as it speeds up', () => {
    const rate: number[] = [];
    const length: number[] = [];
    for (const v of [1.4, 3, 5, 7, 9]) {
      const { frames } = jog(v, 8);
      const per =
        (frames[frames.length - 1].steps - frames[179].steps) / ((frames.length - 180) * DT);
      rate.push(per);
      length.push(v / per);
    }
    rate.forEach((r, i) => i && expect(r).toBeGreaterThan(rate[i - 1]));
    length.forEach((l, i) => i && expect(l).toBeGreaterThan(length[i - 1]));
    // About 110 steps a minute walking, 170 running; steps of 0.75 m and about 2 m.
    expect(rate[0] * 60).toBeGreaterThan(100);
    expect(rate[0] * 60).toBeLessThan(125);
    expect(rate[2] * 60).toBeGreaterThan(155);
    expect(rate[2] * 60).toBeLessThan(190);
    expect(length[0]).toBeGreaterThan(0.6);
    expect(length[0]).toBeLessThan(0.85);
    expect(length[2]).toBeGreaterThan(1.6);
    expect(length[2]).toBeLessThan(2.3);
  });

  it('has a flight phase at a run and none at a walk', () => {
    const airborne = (v: number) => {
      const frames = stride(jog(v, 5).frames);
      const none = frames.filter(f =>
        [sole(f, 'L'), sole(f, 'R')].every(s => s.every(q => q[1] > 0.01)),
      );
      return none.length / frames.length;
    };
    expect(airborne(1.4)).toBe(0);
    expect(airborne(5)).toBeGreaterThan(0.1);
    expect(airborne(9)).toBeGreaterThan(0.15);
  });

  it('keeps the pelvis as high as the legs allow: a bounce of a few centimetres, higher when sprinting than walking', () => {
    const range = (v: number) => spread(stride(jog(v, 5).frames).map(f => f.pos[J.PELVIS][1]));
    expect(range(1.4)).toBeGreaterThan(0.02);
    expect(range(1.4)).toBeLessThan(0.07);
    expect(range(5)).toBeGreaterThan(0.04);
    expect(range(5)).toBeLessThan(0.11);
    // Every frame stands the runner at a plausible height.
    for (const f of jog(5, 4).frames.slice(60)) {
      expect(f.pos[J.PELVIS][1]).toBeGreaterThan(0.8);
      expect(f.pos[J.PELVIS][1]).toBeLessThan(1);
    }
  });

  it('drops the pelvis on the swing side and turns it against the shoulders', () => {
    const frames = stride(jog(1.4, 5).frames);
    const [swingL, swingR] = [[], []] as number[][];
    for (const f of frames) {
      const [onL, onR] = (['L', 'R'] as const).map(s => sole(f, s).some(q => q[1] < 0.004));
      const drop = f.pos[J.THIGH_L][1] - f.pos[J.THIGH_R][1];
      if (onR && !onL) {
        swingL.push(drop);
      } else if (onL && !onR) {
        swingR.push(drop);
      }
    }
    expect(mean(swingL)).toBeLessThan(-0.004);
    expect(mean(swingR)).toBeGreaterThan(0.004);
    for (const v of [1.4, 5, 9]) {
      const fs = stride(jog(v, 5).frames);
      const pelvis = fs.map(f =>
        yawOf(solve({ at: [0, 0, 0], yaw: 0, hips: [0, 0, 0], rot: f.rot }).rot[J.PELVIS]),
      );
      const chest = fs.map(f => yawOf(f.rot[J.CHEST]));
      const [mp, mc] = [mean(pelvis), mean(chest)];
      const cov = mean(pelvis.map((p, i) => (p - mp) * (chest[i] - mc)));
      expect(cov).toBeLessThan(0);
      expect(spread(pelvis) * D).toBeGreaterThan(5);
    }
  });

  it('keeps the head steadier than the chest', () => {
    const frames = stride(jog(7, 5).frames);
    const [c0, h0] = [frames[0].rot[J.CHEST], frames[0].rot[J.HEAD]];
    const chest = Math.max(...frames.map(f => apart(f.rot[J.CHEST], c0)));
    const head = Math.max(...frames.map(f => apart(f.rot[J.HEAD], h0)));
    expect(chest).toBeGreaterThan(0.08);
    expect(head).toBeLessThan(chest * 0.6);
  });

  it('keeps the head on the look: yaw and pitch of the player', () => {
    const g = createGait();
    const p = state({ vz: -6, yaw: 0.5, pitch: 0.4 });
    const frames = sim(g, p, 2, q => {
      q.x -= Math.sin(q.yaw) * 6 * DT;
      q.z -= Math.cos(q.yaw) * 6 * DT;
      q.vx = -Math.sin(q.yaw) * 6;
      q.vz = -Math.cos(q.yaw) * 6;
    });
    const f = frames[frames.length - 1];
    const ahead = turn(f.rot[J.HEAD], [0, 0, -1]);
    expect(Math.atan2(-ahead[0], -ahead[2])).toBeCloseTo(0.5, 1);
    expect(Math.asin(ahead[1])).toBeGreaterThan(0.25);
  });
});
