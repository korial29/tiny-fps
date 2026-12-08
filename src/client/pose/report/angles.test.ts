import { describe, expect, it } from 'vitest';
import type { Vec3 } from '../../mesh';
import { JOINT as J, axis, rest, solve } from '../../rig';
import type { Pose } from '../../rig';
import { measure } from './angles';
import { between, contacts } from './contacts';
import { HUMAN } from './data';
import { anatomy } from './limits';

const X: Vec3 = [1, 0, 0];
const Y: Vec3 = [0, 1, 0];
const Z: Vec3 = [0, 0, 1];

/** The rest pose with `f` applied, its readings by 'joint what'. */
const read = (f: (p: Pose) => void = () => undefined) => {
  const p = rest();
  f(p);
  return Object.fromEntries(measure(solve(p)).map(r => [`${r.joint} ${r.dof}`, r.deg]));
};

describe('pose-report: the joint angles', () => {
  it('reads the rest pose as neutral, within every range', () => {
    const r = read();
    for (const [k, v] of Object.entries(r)) {
      // The rig's arms hang a little out and bent (REST): 6 degrees at the elbow and across.
      expect(Math.abs(v), k).toBeLessThan(7);
    }
    expect(anatomy(solve(rest()), HUMAN)).toEqual([]);
  });

  it('signs each movement as its limits are given', () => {
    // A knee bent back is flexion; bent forward, hyperextension.
    expect(read(p => (p.rot[J.SHIN_R] = axis(X, -1)))['knee.R flex']).toBeCloseTo(57.3, 0);
    expect(read(p => (p.rot[J.SHIN_R] = axis(X, 1)))['knee.R flex']).toBeCloseTo(-57.3, 0);
    // The thigh forward, the forearm forward: flexion.
    expect(read(p => (p.rot[J.THIGH_L] = axis(X, 1)))['hip.L flex']).toBeCloseTo(57.3, 0);
    expect(read(p => (p.rot[J.FOREARM_L] = axis(X, 1)))['elbow.L flex']).toBeCloseTo(57.5, 0);
    // The forearm turned so the thumb goes in: pronation, on either side.
    expect(read(p => (p.rot[J.FOREARM_R] = axis(Y, 1)))['forearm.R pronate']).toBeCloseTo(57.3, 0);
    expect(read(p => (p.rot[J.FOREARM_L] = axis(Y, -1)))['forearm.L pronate']).toBeCloseTo(57.3, 0);
    // The right hand's fingers toward its back: extension; toward the thumb: radial (negative).
    expect(read(p => (p.rot[J.HAND_R] = axis(Z, 1)))['wrist.R extend']).toBeCloseTo(57.3, 0);
    expect(read(p => (p.rot[J.HAND_R] = axis(X, 1)))['wrist.R ulnar']).toBeCloseTo(-57.3, 0);
    // The toes up: dorsiflexion; the right sole turned out: eversion (negative).
    expect(read(p => (p.rot[J.FOOT_R] = axis(X, 0.5)))['ankle.R dorsi']).toBeCloseTo(28.6, 0);
    expect(read(p => (p.rot[J.FOOT_R] = axis(Z, 0.3)))['ankle.R invert']).toBeCloseTo(-17.2, 0);
    // The chest back: extension, negative.
    expect(read(p => (p.rot[J.CHEST] = axis(X, 0.5)))['trunk flex']).toBeCloseTo(-28.6, 0);
    // The upper arm turned in, the elbow bent: internal rotation, negative.
    const arm = read(p => {
      p.rot[J.ARM_R] = axis(Y, 0.8);
      p.rot[J.FOREARM_R] = axis(X, 1.5);
    });
    expect(arm['shoulder.R rotate']).toBeLessThan(-40);
    // The thigh turned so the bent knee's shin goes out: internal rotation of the hip.
    const hip = read(p => {
      p.rot[J.THIGH_R] = axis(Y, 0.5);
      p.rot[J.SHIN_R] = axis(X, -1.5);
    });
    expect(hip['hip.R rotate']).toBeCloseTo(-28.6, 0);
  });

  it('flags a hyperextended knee and a wrist bent back too far, by how much', () => {
    const p = rest();
    p.rot[J.SHIN_L] = axis(X, 0.3);
    p.rot[J.HAND_R] = axis(Z, 1.6);
    const out = anatomy(solve(p), HUMAN);
    const knee = out.find(v => v.joint == 'knee.L' && v.dof == 'flex')!;
    expect(knee.value).toBeCloseTo(-17.2, 0);
    expect(knee.over).toBeCloseTo(12.2, 0);
    expect(out.find(v => v.joint == 'wrist.R')?.dof).toBe('extend');
  });
});

describe('pose-report: the contacts', () => {
  it('measures the least distance between two segments', () => {
    expect(between([0, 0, 0], [1, 0, 0], [0.5, 1, -1], [0.5, 1, 1])).toBeCloseTo(1, 9);
    expect(between([0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0])).toBeCloseTo(1, 9);
    expect(between([0, 0, 0], [0, 0, 0], [1, 1, 0], [1, -1, 0])).toBeCloseTo(1, 9);
  });

  it('finds nothing off in the rest pose standing on the floor', () => {
    expect(contacts(solve(rest()), { floor: () => 0 })).toEqual([]);
  });

  it('flags knees knocked in, a foot through the floor and a forearm through the chest', () => {
    const p = rest();
    // Both thighs out, the shins back in under them (bow legs: fine); then the thighs in, the
    // shins out: the knees knock.
    p.rot[J.THIGH_L] = axis(Z, -0.25);
    p.rot[J.SHIN_L] = axis(Z, 0.5);
    p.rot[J.THIGH_R] = axis(Z, 0.25);
    p.rot[J.SHIN_R] = axis(Z, -0.5);
    expect(contacts(solve(p)).map(v => `${v.joint} ${v.dof}`)).toEqual([]);
    p.rot[J.THIGH_L] = axis(Z, 0.25);
    p.rot[J.SHIN_L] = axis(Z, -0.5);
    p.rot[J.THIGH_R] = axis(Z, -0.25);
    p.rot[J.SHIN_R] = axis(Z, 0.5);
    const knocked = contacts(solve(p)).map(v => `${v.joint} ${v.dof}`);
    expect(knocked).toContain('knee.L knock');
    expect(knocked).toContain('knee.R knock');
    expect(knocked).toContain('knees narrow');
    const q = rest();
    q.hips = [0, -0.05, 0];
    // The right arm swung in across the body, through it.
    q.rot[J.ARM_R] = axis(Z, -0.7);
    const sunk = contacts(solve(q), { floor: () => 0 }).map(v => `${v.joint} ${v.dof}`);
    expect(sunk).toContain('foot.L heel');
    expect(sunk.some(k => k.startsWith('forearm.R in') || k.startsWith('hand.R in'))).toBe(true);
  });
});
