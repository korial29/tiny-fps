// The marine's pistol in both hands as others see him fire it (the user, 2026-12-21: "l'animation de
// tenue du pistolet n'est pas réaliste et pas humaine en 3rd person avec un marine"): the right arm
// near straight, the left hand closed round the right on the grip, the gun before his eyes at
// their height; at a run, pulled in before his chest, both elbows bent. Played as pose-report
// plays its moves (shoot, runshoot), the shots at irregular gaps.
import { beforeAll, describe, expect, it } from 'vitest';
import { axes, grip } from '../gun/reload';
import { tip } from '../gun/held';
import { basis } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, turn } from '../rig';
import { load, replay } from '../pose/report/run';
import { BRACE_KICK, EYES } from './data/brace';

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: Vec3) => Math.hypot(...a);
const angle = (a: Vec3, b: Vec3) => (Math.acos(dot(a, b) / len(a) / len(b)) * 180) / Math.PI;

interface Hold {
  /** The right elbow's angle, degrees (180 straight). */
  elbow: number;
  /** The gun's middle ahead of his eyes along his look, and its muzzle over them, metres. */
  ahead: number;
  muzzle: number;
  /** From the left hand's grip (its fist's middle) to the right's, metres. */
  gap: number;
}

/** The hold on every frame of `move` once aimed, between two shots' kicks. */
const holds = (move: string, role = 'marine', weapon = 'pistol'): Hold[] => {
  const out: Hold[] = [];
  replay({ role, move, weapon }, ({ i, p, r, s }) => {
    if (i < 20 || r.since < BRACE_KICK.secs) {
      return;
    }
    const [, u, f] = basis(p.yaw, p.pitch);
    const eye = s.pos[J.HEAD].map((v, k) => v + turn(s.rot[J.HEAD], EYES)[k]) as Vec3;
    const q = s.rot[J.HAND_R];
    const g = grip(s.pos[J.HAND_R], q, 0);
    const m = tip(g, axes(q, 0), 0);
    const mid = g.map((v, k) => (v + m[k]) / 2) as Vec3;
    // The left fist's middle, as wield() puts it round a handle: along the fingers, toward the palm.
    const [fing, back] = [turn(s.rot[J.HAND_L], [0, -1, 0]), turn(s.rot[J.HAND_L], [1, 0, 0])];
    const fist = s.pos[J.HAND_L].map((v, k) => v + fing[k] * 0.08 + back[k] * 0.02) as Vec3;
    out.push({
      elbow: angle(
        sub(s.pos[J.ARM_R], s.pos[J.FOREARM_R]),
        sub(s.pos[J.HAND_R], s.pos[J.FOREARM_R]),
      ),
      ahead: dot(sub(mid, eye), f),
      muzzle: dot(sub(m, eye), u),
      gap: len(sub(fist, g)),
    });
  });
  return out;
};

describe('the pistol held in both hands in third person', () => {
  beforeAll(load);

  it('aims standing with the arm near straight, the gun before his eyes and both hands on it', () => {
    const h = holds('shoot');
    expect(h.length).toBeGreaterThan(25);
    for (const { elbow, ahead, muzzle, gap } of h) {
      expect(elbow).toBeGreaterThanOrEqual(145);
      expect(elbow).toBeLessThanOrEqual(170);
      expect(ahead).toBeGreaterThanOrEqual(0.45);
      expect(ahead).toBeLessThanOrEqual(0.65);
      expect(Math.abs(muzzle)).toBeLessThanOrEqual(0.06);
      expect(gap).toBeLessThanOrEqual(0.045);
    }
    // Most of the time near straight, not folded before his face (the old hold's 65 degrees).
    const straight = h.filter(x => x.elbow >= 150).length / h.length;
    expect(straight).toBeGreaterThan(0.7);
  });

  it('pulls it in before his chest at a run, both hands still on it', () => {
    const h = holds('runshoot');
    expect(h.length).toBeGreaterThan(20);
    for (const { elbow, ahead, gap } of h) {
      expect(elbow).toBeGreaterThanOrEqual(70);
      expect(elbow).toBeLessThanOrEqual(130);
      expect(ahead).toBeGreaterThanOrEqual(0.3);
      expect(gap).toBeLessThanOrEqual(0.045);
    }
  });

  it("puts the Hunter's own pistol out in his one hand at his eyes, the arm near straight", () => {
    const h = holds('shoot', 'hunter', 'sidearm');
    expect(h.length).toBeGreaterThan(25);
    for (const { elbow, ahead, muzzle } of h) {
      expect(elbow).toBeGreaterThanOrEqual(140);
      expect(ahead).toBeGreaterThanOrEqual(0.45);
      expect(Math.abs(muzzle)).toBeLessThanOrEqual(0.06);
    }
  });
});
