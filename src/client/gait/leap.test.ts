import { describe, expect, it } from 'vitest';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { DT, sim, state, sub } from '../../../test/gait';
import type { Frame } from '../../../test/gait';
import { leapGun, leapHand } from '../body/leap';
import { JOINT as J } from '../rig';
import { createGait } from './create';
import type { Leap } from './leap';

/** Seconds on the floor before the take-off, and the flight of a jump at 7 m/s up under 20 m/s². */
const [RUN, FLIGHT] = [0.5, 0.7];

/**
 * A runner at `v` m/s jumps at RUN and lands FLIGHT later on a flat floor; `vy` is its speed up at
 * the take-off (0: a step off a ledge). Returns the jump's state, a copy each frame, and the poses.
 */
const jump = (v: number, { dt = DT, vy = 7 } = {}) => {
  const g = createGait();
  const p = state({ vz: -v });
  const leaps: Leap[] = [];
  const drive = (q: PlayerState, t: number) => {
    const s = t - RUN;
    const air = s >= 0 && s < FLIGHT;
    Object.assign(q, { mode: air ? MODE.AIR : MODE.GROUND, ground: !air });
    q.vy = air ? vy - 20 * s : 0;
    q.y = air ? Math.max(vy * s - 10 * s * s, 0) : 0;
    q.z -= v * dt;
  };
  const frames: Frame[] = [];
  for (let i = 0; i * dt < RUN + FLIGHT + 0.6; i++) {
    const t = i * dt;
    frames.push(...sim(g, p, dt, q => drive(q, t), { dt, floor: () => 0 }));
    leaps.push({ ...g.leap, cue: { ...g.leap.cue }, fl: { ...g.leap.fl } });
  }
  return { leaps, frames, at: (s: number) => Math.round((RUN + s) / dt) };
};
const local = (f: Frame, j: number) => sub(f.pos[j], f.at);

describe('a jump of the body', () => {
  it('starts at the take-off, at the speed it is taken, and not on a step off a ledge', () => {
    const { leaps, at } = jump(9);
    expect(leaps[at(0) - 1].w).toBe(0);
    expect(leaps[at(0)].w).toBe(1);
    expect(leaps[at(0)].cue.t).toBeLessThan(DT);
    expect(leaps[at(0)].run).toBeCloseTo(1, 5);
    expect(jump(4).leaps[at(0)].run).toBeCloseTo(4 / 9, 5);
    expect(jump(0).leaps[at(0)].run).toBe(0);
    expect(jump(6, { vy: 0 }).leaps.every(l => l.w == 0)).toBe(true);
  });

  it('plays on the time, whatever the frame rate', () => {
    const [a, b] = [jump(9), jump(9, { dt: 1 / 144 })];
    expect(a.leaps[a.at(0.3)].cue.t).toBeCloseTo(b.leaps[b.at(0.3)].cue.t, 1);
  });

  it('drives the free knee up and trails the push-off leg at the take-off', () => {
    const { frames, leaps, at } = jump(9);
    const f = frames[at(0.15)];
    // The push-off leg (1 the right) trails, the other knee comes up ahead and above it.
    const [push, free] = leaps[at(0)].side > 0 ? [J.SHIN_R, J.SHIN_L] : [J.SHIN_L, J.SHIN_R];
    const [p, q] = [local(f, push), local(f, free)];
    expect(q[1] - p[1]).toBeGreaterThan(0.15);
    expect(p[2] - q[2]).toBeGreaterThan(0.2);
  });

  it('keeps the push-off leg straight just after the take-off', () => {
    const { frames, leaps, at } = jump(9);
    const [hip, knee, ankle] =
      leaps[at(0)].side > 0 ? [J.THIGH_R, J.SHIN_R, J.FOOT_R] : [J.THIGH_L, J.SHIN_L, J.FOOT_L];
    const len = (f: Frame, a: number, b: number) => Math.hypot(...sub(f.pos[a], f.pos[b]));
    for (const s of [0.07, 0.1, 0.13]) {
      const f = frames[at(s)];
      expect(len(f, hip, ankle)).toBeGreaterThan(0.97 * (len(f, hip, knee) + len(f, knee, ankle)));
    }
  });

  it('reaches the lead foot ahead and takes the landing in the legs, the feet on the floor', () => {
    const { frames, leaps, at } = jump(9);
    const lead = leaps[at(0)].side > 0 ? J.FOOT_L : J.FOOT_R;
    const f = frames[at(FLIGHT) - 1];
    // Yaw 0 faces -z: the foot ahead of the pelvis.
    expect(f.pos[J.PELVIS][2] - f.pos[lead][2]).toBeGreaterThan(0.25);
    for (let i = at(FLIGHT) - 1; i < at(FLIGHT) + 5; i++) {
      for (const j of [J.FOOT_L, J.FOOT_R]) {
        expect(local(frames[i], j)[1]).toBeLessThan(0.13);
        expect(local(frames[i], j)[1]).toBeGreaterThan(0);
      }
    }
  });

  it('reaches for the floor as it nears, and lets go after the landing with no jump', () => {
    const { frames, leaps, at } = jump(9);
    expect(leaps[at(FLIGHT / 2)].reach).toBe(0);
    expect(leaps[at(FLIGHT) - 1].reach).toBeGreaterThan(0.8);
    // The feet come down from the tuck to meet the floor: the ankles a hand above the soles' height.
    const [top, low] = [frames[at(FLIGHT / 2)], frames[at(FLIGHT) - 1]];
    for (const j of [J.FOOT_L, J.FOOT_R]) {
      expect(local(low, j)[1]).toBeLessThan(local(top, j)[1] - 0.1);
      expect(local(low, j)[1]).toBeLessThan(0.12);
    }
    // Let go in a quarter of a second, eased: no frame drops more than a tenth of it.
    const w = leaps.slice(at(FLIGHT) - 1).map(l => l.w);
    expect(w[0]).toBe(1);
    expect(w[Math.round(0.3 / DT)]).toBe(0);
    expect(Math.max(...w.slice(1).map((v, i) => w[i] - v))).toBeLessThan(0.11);
  });
});

describe('a jump in first person', () => {
  const { leaps, at } = jump(9);
  const still = jump(0).leaps;

  it('shows no hand off a jump', () => {
    expect(leapHand(leaps[at(0) - 1], 1, 0)[4]).toBe(0);
    expect(leapGun(leaps[at(0) - 1], [1, 1, 1])).toEqual([0, 0, 0]);
  });

  it('swings the lead hand up into the view, the other later and lower', () => {
    const l = leaps[at(0.14)];
    const [lead, trail] = [leapHand(l, -l.side, 0).slice(), leapHand(l, l.side, 0).slice()];
    expect(lead[4]).toBe(1);
    expect(lead[1]).toBeGreaterThan(-0.25);
    expect(trail[1]).toBeLessThan(lead[1] - 0.05);
    // Standing, both hands lead.
    const s = still[at(0.14)];
    expect(leapHand(s, 1, 0)[1]).toBeCloseTo(leapHand(s, -1, 0)[1], 9);
  });

  it('keeps the free hand out of the aim with a weapon, and lowers it partly before the floor', () => {
    const l = leaps[at(0.2)];
    const [free, armed] = [leapHand(l, -l.side, 0).slice(), leapHand(l, -l.side, 1).slice()];
    expect(armed[0]).toBeGreaterThan(free[0] + 0.04);
    expect(armed[1]).toBeLessThan(free[1]);
    // Before the floor it comes down, but stays in the lower view: forward of the eye, not under it.
    const low = leapHand(leaps[at(FLIGHT) - 1], -l.side, 0);
    expect(low[1]).toBeLessThan(free[1] - 0.04);
    expect(low[1] / low[2]).toBeGreaterThan(-0.75);
    // Through the flight both hands keep in the lower view, spread out to the sides.
    for (let s = 0.14; s < FLIGHT; s += 0.05) {
      for (const sd of [-1, 1]) {
        const h = leapHand(leaps[at(s)], sd, 0);
        expect(h[0] / h[2]).toBeLessThan(0.9);
        expect(h[0]).toBeGreaterThan(0.2);
      }
    }
  });

  it('lets the gun lag the push by a couple of centimetres and settle', () => {
    expect(leapGun(leaps[at(0.07)], [0, 0, 0])[1]).toBeLessThan(-0.015);
    expect(Math.abs(leapGun(leaps[at(0.5)], [0, 0, 0])[1])).toBeLessThan(0.003);
  });
});
