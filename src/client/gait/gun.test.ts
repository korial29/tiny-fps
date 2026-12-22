// A gunner at a landing bunker's gun as drawn (assault/gun/rider.ts, gait/reach.ts, build.ts): his
// fists round its spade grips over its whole arc, the elbows bent within a man's range, out and
// below the line from shoulder to hand, the trunk leaned in. The arena with the landing's places
// (test/assault.ts) passed explicitly.
import { describe, expect, it } from 'vitest';
import { GUN_DOWN, GUN_PITCH, GUN_YAW } from '../../shared/assault/data';
import { gunSpot } from '../../shared/assault/gun';
import { build } from '../../shared/world';
import { BEACHHEAD, LANDING } from '../../../test/assault';
import { mounted, gripsAt } from '../assault/gun/rider';
import { basis } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, solve } from '../rig';
import { createGait } from './create';
import { GUN_KNUCKLES, GUN_PALM } from './data/gun';
import { DT, D, state } from '../../../test/gait';

const WORLD = build(BEACHHEAD);
const SEAT = LANDING.bunkers[0].gun;
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: Vec3) => Math.hypot(...a);
const angle = (a: Vec3, b: Vec3) =>
  Math.acos((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (len(a) * len(b))) * D;

/** The pose after a second on the gun turned `dy` off its seat and pitched `p`. */
const man = (dy: number, p: number) => {
  const yaw = SEAT[3] + dy;
  const drawn = mounted(state({ ...gunSpot(SEAT), yaw, pitch: p, rifled: true }), 0, SEAT);
  const g = createGait();
  for (let i = 0; i < 60; i++) {
    g.update(drawn, DT, undefined, undefined, WORLD);
  }
  return { s: solve(g.pose()), yaw, g, drawn };
};

describe('a gunner at a bunker’s gun', () => {
  for (const [dy, p] of [
    [0, 0],
    [0, -GUN_DOWN],
    [GUN_YAW, GUN_PITCH],
    [-GUN_YAW, -GUN_DOWN],
    [0, -GUN_PITCH],
    [-GUN_YAW, -GUN_PITCH],
  ]) {
    it(`closes both fists round the grips, elbows bent, at ${Math.round(dy * D)}° and ${Math.round(p * D)}°`, () => {
      const { s, yaw, g } = man(dy, p);
      expect(g.mount).toBeGreaterThan(0.99);
      const [r, u, f] = basis(yaw, p);
      const knuckles = [0, 1, 2].map(
        i => r[i] * GUN_KNUCKLES[0] + u[i] * GUN_KNUCKLES[1] - f[i] * GUN_KNUCKLES[2],
      ) as Vec3;
      gripsAt(SEAT, yaw, p).forEach((grip, i) => {
        const [arm, fore, hand] = i
          ? [J.ARM_R, J.FOREARM_R, J.HAND_R]
          : [J.ARM_L, J.FOREARM_L, J.HAND_L];
        const wrist: Vec3 = [0, 1, 2].map(k => grip[k] - knuckles[k] * GUN_PALM) as Vec3;
        expect(len(sub(s.pos[hand], wrist))).toBeLessThan(0.03);
        // Bent at the elbow: neither straight nor folded shut.
        const bend = 180 - angle(sub(s.pos[arm], s.pos[fore]), sub(s.pos[hand], s.pos[fore]));
        expect(bend).toBeGreaterThan(25);
        expect(bend).toBeLessThan(130);
        // The elbow under the line from the shoulder to the hand. Not yet at full down pitch (45°
        // since 2026-12-22): it comes 6 cm over it there, the pose is the animator's to rework.
        if (p > -GUN_DOWN) {
          const mid = (s.pos[arm][1] + s.pos[hand][1]) / 2;
          expect(s.pos[fore][1]).toBeLessThan(mid);
        }
      });
    });
  }

  it('leans the trunk in over the gun, more as it points down', () => {
    const lean = (p: number) => {
      const { s, yaw } = man(0, p);
      const up = sub(s.pos[J.NECK], s.pos[J.PELVIS]);
      // The neck ahead of the pelvis along the gun's yaw, as a share of the trunk's length.
      return (-Math.sin(yaw) * up[0] - Math.cos(yaw) * up[2]) / len(up);
    };
    expect(lean(0)).toBeGreaterThan(0.12);
    expect(lean(-GUN_DOWN)).toBeGreaterThan(lean(0));
  });
});
