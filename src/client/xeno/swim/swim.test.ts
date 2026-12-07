import { describe, expect, it } from 'vitest';
import { BLOW } from '../../../shared/constants/health';
import { MODE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { JOINT as J, rest, solve } from '../../rig';
import { BACK, bonesOf } from '../back';
import { createFours } from '../fours';
import { createSwim } from './swim';
import { heading } from './wave';
import { HOOKED } from '../data/tail';
import { STATION, TOP } from './data';

const DT = 1 / 60;

const state = (o: Partial<PlayerState> = {}): PlayerState =>
  ({
    id: 1,
    x: 0,
    y: -1.1,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: 0,
    mode: MODE.SWIM,
    down: 0,
    ...o,
  }) as PlayerState;

const swimFor = (o: Partial<PlayerState>, secs: number) => {
  const s = createSwim();
  const p = state(o);
  for (let t = 0; t < secs; t += DT) {
    s.update(p, DT);
  }
  return s;
};

describe('the xenomorph swimming', () => {
  it('blends in, in the water, and out of it', () => {
    const s = swimFor({ vz: -4 }, 1);
    expect(s.weight).toBeGreaterThan(0.99);
    for (let t = 0; t < 1.5; t += DT) {
      s.update(state({ mode: MODE.GROUND }), DT);
    }
    expect(s.weight).toBeLessThan(0.01);
  });

  it('runs a wave that grows from the head to the tail', () => {
    const peak = (k: number) =>
      Math.max(...Array.from({ length: 40 }, (_, i) => Math.abs(heading(k, i / 40, 1))));
    expect(peak(STATION.head)).toBeLessThan(0.1);
    expect(peak(STATION.pelvis)).toBeGreaterThan(peak(STATION.chest));
    expect(peak(1)).toBeGreaterThan(1);
  });

  it('beats faster and harder at its top speed than treading water', () => {
    const [idle, top] = [swimFor({}, 2), swimFor({ vz: -TOP }, 2)];
    expect(top.share).toBeGreaterThan(0.95);
    expect(idle.share).toBeLessThan(0.05);
    expect(top.wave.amp).toBeGreaterThan(idle.wave.amp);
    const rate = (s: ReturnType<typeof createSwim>) => {
      const p = state({ vz: s === top ? -TOP : 0 });
      const a = s.wave.ph;
      s.update(p, 0.05);
      return (s.wave.ph - a + 1) % 1;
    };
    expect(rate(top)).toBeGreaterThan(2 * rate(idle));
  });

  it('lies stretched out along the water, head ahead and pelvis behind', () => {
    const s = swimFor({ vz: -4 }, 2);
    const { pos } = solve(s.apply(rest([0, -1.1, 0], 0)));
    // The head well ahead (-z) of the pelvis, nearly level with it.
    expect(pos[J.PELVIS][2] - pos[J.HEAD][2]).toBeGreaterThan(0.45);
    expect(Math.abs(pos[J.HEAD][1] - pos[J.PELVIS][1])).toBeLessThan(0.3);
    // The feet trailing behind the pelvis, the hands back by the hips.
    expect(pos[J.FOOT_L][2]).toBeGreaterThan(pos[J.PELVIS][2] + 0.5);
    expect(Math.abs(pos[J.HAND_R][2] - pos[J.PELVIS][2])).toBeLessThan(0.3);
  });

  it('lets its arms go to a claw blow', () => {
    const s = swimFor({ vz: -4, swing: 10, cut: BLOW.CLAW_R }, 0.5);
    const pose = rest([0, -1.1, 0], 0);
    pose.rot[J.ARM_R] = [0.5, 0, 0, Math.sqrt(0.75)];
    expect(s.apply(pose).rot[J.ARM_R][0]).toBeCloseTo(0.5, 2);
  });

  it('trails its tail flat behind, its length kept, on the wave', () => {
    const s = swimFor({ vz: -4 }, 2);
    const sol = solve(s.apply(rest([0, -1.1, 0], 0)));
    const bones = bonesOf(sol, 0, 0, HOOKED, 1, 0, s.wave);
    const tail = bones.slice(BACK.length);
    const tip = tail[tail.length - 1][0];
    expect(tip[2] - sol.pos[J.PELVIS][2]).toBeGreaterThan(1);
    expect(Math.abs(tip[1] - sol.pos[J.PELVIS][1])).toBeLessThan(0.45);
    const len = tail
      .slice(1)
      .reduce((l, b, i) => l + Math.hypot(...b[0].map((v, j) => v - tail[i][0][j])), 0);
    const dry = bonesOf(sol, 0, 0, HOOKED, 1, 0).slice(BACK.length);
    const dryLen = dry
      .slice(1)
      .reduce((l, b, i) => l + Math.hypot(...b[0].map((v, j) => v - dry[i][0][j])), 0);
    expect(len).toBeCloseTo(dryLen, 0);
  });

  it('lets go of the ground on all fours as it goes into the water off a gallop', () => {
    const f = createFours();
    const p = state({ mode: MODE.GROUND, y: 0, vz: -16 });
    for (let t = 0; t < 1; t += DT) {
      p.z += p.vz * DT;
      f.update(p, DT);
    }
    Object.assign(p, { mode: MODE.SWIM, vz: -4, y: -1.1 });
    for (let t = 0; t < 0.15; t += DT) {
      p.z += p.vz * DT;
      f.update(p, DT);
      const { pos } = solve(f.apply(rest([p.x, p.y, p.z], 0)));
      // No paw left reaching back to where it stood: each stays within a leg of the pelvis.
      for (const j of [J.FOOT_L, J.FOOT_R, J.HAND_L, J.HAND_R]) {
        expect(Math.hypot(...pos[j].map((v, i) => v - pos[J.PELVIS][i]))).toBeLessThan(1.3);
      }
    }
  });
});
