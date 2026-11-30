import { describe, expect, it } from 'vitest';
import { RUN_SPEED } from '../../shared/constants';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { axes, handOf } from '../gun';
import { hunterPose } from '../hunter';
import { JOINT as J } from '../rig';
import type { Pose } from '../rig';
import { animate, soldier, stance } from '../soldier';
import type { Runner } from '../soldier';
import { hunterAt } from '../soldier/hunter';
import { settle, supple } from './motion';

const DT = 1 / 60;
const man = (o: Partial<PlayerState> = {}): PlayerState => ({
  id: 1,
  x: 5,
  y: 1,
  z: -3,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
  ...o,
});
const looks = new Map([[1, { role: ROLE.HUNTER }]]) as never;

/** A Hunter held in `o` for `n` frames (running along -z at `speed`); `each` sees him at every frame. */
const live = (
  o: Partial<PlayerState>,
  n: number,
  speed = 0,
  each?: (r: Runner, i: number) => void,
) => {
  const book = new Map<number, Runner>();
  let z = -3;
  for (let i = 0; i < n; i++) {
    animate(book, [man({ ...o, z, vz: -speed })], DT, undefined, undefined, [], undefined, looks);
    z -= speed * DT;
    each?.(book.get(1)!, i);
  }
  return book.get(1)!;
};

/** His own joints this frame. */
const joints = (r: Runner) => {
  const { s, yaw } = stance(r);
  return { s, j: hunterPose(s.pos, s.rot, [r.p.x, r.p.y, r.p.z], yaw) };
};

describe('settle()', () => {
  it('stands at ease on the ground and not on the move', () => {
    let e = settle([0, 0], man(), 5);
    expect(e[0]).toBeCloseTo(1, 3);
    expect(e[1]).toBeCloseTo(1, 3);
    e = settle(e, man({ vx: 5 }), 5);
    expect(e[0]).toBeCloseTo(0, 3);
    expect(e[1]).toBeCloseTo(1, 3);
  });

  it('leaves his arms to the climb on a ledge', () => {
    const e = settle([1, 1], man({ mode: MODE.HANG }), 5);
    expect(e[1]).toBeCloseTo(0, 3);
  });
});

describe('supple()', () => {
  it('returns the pose untouched when the arms are not his own', () => {
    const pose = { rot: [[0, 0, 0, 1]] } as unknown as Pose;
    expect(supple(pose, [1, 0], 3, 0, 0, false)).toBe(pose);
  });
});

describe('a Hunter with nothing in his hands (the user, 2026-11-30: too stiff)', () => {
  const bare = (n: number) => live({ fists: false }, n);
  it('lets his arms hang, not in the fists’ guard, and each its own way', () => {
    const r = bare(240);
    const { j } = joints(r);
    const hand = [J.HAND_R, J.HAND_L].map(k => j[k][1] - r.p.y);
    const chest = j[J.CHEST][1] - r.p.y;
    expect(hand[0]).toBeLessThan(chest - 0.4);
    expect(hand[1]).toBeLessThan(chest - 0.4);
    // Not mirror images: the two hands differ in height or in reach.
    expect(Math.abs(hand[0] - hand[1]) + Math.abs(j[J.HAND_R][2] - j[J.HAND_L][2])).toBeGreaterThan(
      0.005,
    );
  });

  it('drifts over time', () => {
    const a = joints(bare(240)).j[J.HAND_R];
    const b = joints(bare(240 + 90)).j[J.HAND_R];
    expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeGreaterThan(0.003);
  });
});

describe('a Hunter with the harpoon in both hands (the user, 2026-11-30)', () => {
  /** The left wrist in the right hand's own axes, at each of the last 40 frames of a run of `speed`. */
  const grips = (speed: number) => {
    const out: number[][] = [];
    live({ ammo: 10 }, 190, speed, (r, i) => {
      const { s, j } = joints(r);
      const d = [0, 1, 2].map(k => j[J.HAND_L][k] - j[J.HAND_R][k]);
      const ax = axes(s.rot[J.HAND_R]);
      if (i >= 150) {
        out.push(ax.map(v => v[0] * d[0] + v[1] * d[1] + v[2] * d[2]));
      }
    });
    return out;
  };

  for (const speed of [0, RUN_SPEED]) {
    it(`keeps the left hand on its body at ${speed} m/s`, () => {
      expect(handOf(live({ ammo: 10 }, 1, speed).p)).toBe(0);
      const d = grips(speed);
      // Fixed in the right hand's frame (a couple of cm): both hands stay on it.
      for (let k = 0; k < 3; k++) {
        const v = d.map(x => x[k]);
        expect(Math.max(...v) - Math.min(...v)).toBeLessThan(0.04);
      }
      expect(Math.hypot(...d[0])).toBeGreaterThan(0.2);
    });
  }

  it('is drawn at his own hand', () => {
    const r = live({ ammo: 10 }, 120);
    soldier([], r, [0.9, 0.2, 0.1], 0);
    const mine = joints(r).j[J.HAND_R];
    expect(hunterAt[J.HAND_R]).toBeDefined();
    expect(Math.hypot(...mine.map((v, i) => v - hunterAt[J.HAND_R][i]))).toBeLessThan(0.01);
  });
});
