import { describe, expect, it } from 'vitest';
import { RUN_SPEED } from '../../shared/constants/core';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { axes, handOf } from '../gun/reload';
import { hunterPose } from './animation';
import { JOINT as J, solve } from '../rig';
import type { Pose } from '../rig';
import { animate } from '../soldier/animate';
import { brandish } from '../soldier/brandish';
import { createRunner } from '../soldier/runner';
import { soldier } from '../soldier/draw';
import { stance } from '../soldier/stance';
import type { Runner } from '../soldier/types';
import { hunterAt } from '../soldier/hunter';
import { swing, settle, supple } from './motion';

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
  it('holds his arms off his sides and down, not in the fists’ guard, and each its own way (the ready stance, 2026-12-21)', () => {
    const r = bare(240);
    const { j } = joints(r);
    const hand = [J.HAND_R, J.HAND_L].map(k => j[k][1] - r.p.y);
    const chest = j[J.CHEST][1] - r.p.y;
    expect(hand[0]).toBeLessThan(chest - 0.2);
    expect(hand[1]).toBeLessThan(chest - 0.2);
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

/** The angle of a quaternion (radians). */
const angle = (q: number[]) => 2 * Math.acos(Math.min(1, Math.abs(q[3])));

describe('a man’s arm swing (the user, 2026-11-30: his left arm hung on the move)', () => {
  const phases = Array.from({ length: 16 }, (_, i) => i / 16);

  it('swings the two arms opposite in phase, the forearm always bent', () => {
    for (const ph of phases) {
      const r = swing(1, ph, RUN_SPEED);
      const l = swing(-1, ph, RUN_SPEED);
      const o = swing(1, ph + 0.5, RUN_SPEED);
      expect(angle(r[1])).toBeGreaterThan(1);
      expect(angle(l[1])).toBeGreaterThan(1);
      // Half a stride on, the right arm is where the left was.
      expect(angle(o[0])).toBeCloseTo(angle(l[0]), 3);
    }
  });

  it('puts the claws’ left forearm on that swing at a run', () => {
    for (const ph of [0, 0.25, 0.5, 0.75]) {
      const p = man({ wield: true, vz: -RUN_SPEED });
      const r = createRunner(p);
      const pose = brandish(r.gait.pose(), p, -1, ph, 0, Infinity, true);
      const want = swing(-1, ph, RUN_SPEED)[1];
      for (let k = 0; k < 4; k++) {
        expect(pose.rot[J.FOREARM_L][k]).toBeCloseTo(want[k], 3);
      }
    }
  });

  it('keeps both hands below his chest with the pistol through a stride', () => {
    live({ sided: true, ammo: 10 }, 120, RUN_SPEED, (r, i) => {
      if (i < 60) {
        return;
      }
      const { j } = joints(r);
      for (const h of [J.HAND_L, J.HAND_R]) {
        expect(j[h][1]).toBeLessThan(j[J.CHEST][1]);
      }
    });
  });

  it('goes with the steps at a slow walk and is still standing', () => {
    const at = (speed: number, ph: number) => {
      const p = man({ wield: true, vz: -speed });
      const r = createRunner(p);
      const { s } = { s: solve(brandish(r.gait.pose(), p, -1, ph, 0, Infinity, true)) };
      return s.pos[J.HAND_L].slice();
    };
    const d = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    expect(d(at(1.5, 0), at(1.5, 0.5))).toBeGreaterThan(0.03);
    expect(d(at(0, 0), at(0, 0.5))).toBeLessThan(0.005);
  });
});
