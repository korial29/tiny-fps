// A gunner at a landing bunker's gun as drawn (assault/gun/rider.ts, gait/reach.ts, build.ts): his
// fists round its spade grips over its whole arc, the elbows bent within a man's range, out and
// below the line from shoulder to hand, the trunk leaned in. The arena with the landing's places
// (test/assault.ts) passed explicitly.
import { describe, expect, it } from 'vitest';
import { GUN_DOWN, GUN_PITCH, GUN_UP, GUN_YAW } from '../../shared/assault/data';
import { gunSpot } from '../../shared/assault/gun';
import { build } from '../../shared/world';
import { BEACHHEAD, LANDING } from '../../../test/assault';
import { mounted, gripsAt } from '../assault/gun/rider';
import { add } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, solve, turn } from '../rig';
import { kit } from '../classes/kit';
import { MOVES } from '../pose/report/moves';
import { load, replay } from '../pose/report/run';
import { stance } from '../soldier/stance';
import { createGait } from './create';
import { GUN_PALM } from './data/gun';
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
      gripsAt(SEAT, yaw, p).forEach((grip, i) => {
        const [arm, fore, hand] = i
          ? [J.ARM_R, J.FOREARM_R, J.HAND_R]
          : [J.ARM_L, J.FOREARM_L, J.HAND_L];
        // The palm's middle on the handle's, whichever way the fist is turned round it.
        const palm = add(s.pos[hand], turn(s.rot[hand], [0, -GUN_PALM, 0]));
        expect(len(sub(palm, grip))).toBeLessThan(0.03);
        // Bent at the elbow: neither straight nor folded shut.
        const bend = 180 - angle(sub(s.pos[arm], s.pos[fore]), sub(s.pos[hand], s.pos[fore]));
        expect(bend).toBeGreaterThan(25);
        expect(bend).toBeLessThan(130);
        // The elbow well under the line from the shoulder to the hand, fully down too (it came 6 cm
        // over it there; the user, 2026-12-23: his posture as he fires).
        const mid = (s.pos[arm][1] + s.pos[hand][1]) / 2;
        expect(s.pos[fore][1]).toBeLessThan(mid - 0.03);
      });
    });
  }

  it('leans the trunk in over the gun, his head never under the barrels as it points down', () => {
    const lean = (p: number) => {
      const { s, yaw } = man(0, p);
      const up = sub(s.pos[J.NECK], s.pos[J.PELVIS]);
      // The neck ahead of the pelvis along the gun's yaw, as a share of the trunk's length.
      return (-Math.sin(yaw) * up[0] - Math.cos(yaw) * up[2]) / len(up);
    };
    expect(lean(0)).toBeGreaterThan(0.12);
    // Taller over it fully down (the user, 2026-12-23), where he hunched under his own hands.
    expect(lean(-GUN_DOWN)).toBeGreaterThan(0.12);
    const head = (p: number) => man(0, p).s.pos[J.HEAD][1];
    expect(head(-GUN_DOWN)).toBeGreaterThan(head(0) + 0.03);
  });

  it('stands braced: the feet on the floor, staggered, the knees bent, lower to aim up', () => {
    const legs = (p: number) => {
      const { s, yaw } = man(0, p);
      const gap = sub(s.pos[J.FOOT_L], s.pos[J.FOOT_R]);
      const knees = [J.THIGH_L, J.THIGH_R].map(
        j => 180 - angle(sub(s.pos[j], s.pos[j + 1]), sub(s.pos[j + 2], s.pos[j + 1])),
      );
      const soles = [J.FOOT_L, J.FOOT_R].map(j => s.pos[j][1] - (SEAT[1] - GUN_UP));
      return {
        ahead: -Math.sin(yaw) * gap[0] - Math.cos(yaw) * gap[2],
        knees,
        soles,
        hips: s.pos[J.PELVIS][1],
      };
    };
    const level = legs(0);
    expect(level.ahead).toBeGreaterThan(0.4);
    // The ankles over their soles: none sunk in the floor (8 cm before).
    level.soles.forEach(y => expect(y).toBeGreaterThan(0.055));
    level.knees.forEach(k => expect(k).toBeGreaterThan(15));
    expect(legs(GUN_PITCH).hips).toBeLessThan(level.hips - 0.05);
  });

  /** The chest's and the head's places over 3 s: 1 s held, a second's burst (`fires`), then let go. */
  const burst = (fires: boolean, own = false) => {
    const g = createGait(own ? 0 : undefined, 0, !own, own);
    const p = state({ ...gunSpot(SEAT), yaw: SEAT[3], pitch: 0 });
    let warmth = 0;
    return Array.from({ length: 180 }, (_, i) => {
      warmth = fires && i >= 60 && i < 120 ? warmth + 3 : Math.max(0, warmth - 4);
      g.update(mounted(p, 0, SEAT, warmth), DT, undefined, undefined, WORLD);
      const s = solve(g.pose());
      const back = (j: number) => s.pos[j][0] * Math.sin(SEAT[3]) + s.pos[j][2] * Math.cos(SEAT[3]);
      const palms = [J.HAND_L, J.HAND_R].map(h => add(s.pos[h], turn(s.rot[h], [0, -GUN_PALM, 0])));
      return { chest: back(J.CHEST), head: back(J.HEAD), palms };
    });
  };

  it('is shoved back by a burst he is seen to fire by the heat alone, and settles after it', () => {
    const [still, fired] = [burst(false), burst(true)];
    const off = fired.map((f, i) => f.chest - still[i].chest);
    expect(Math.max(...off.slice(0, 60).map(Math.abs))).toBeLessThan(1e-9);
    const mean = off.slice(80, 120).reduce((a, b) => a + b) / 40;
    expect(mean).toBeGreaterThan(0.02);
    expect(mean).toBeLessThan(0.09);
    expect(Math.abs(off[179])).toBeLessThan(0.008);
    // The bolts are not one sine: no two of their kicks alike.
    const jolts = off.slice(80, 120).map((v, i) => v - off[79 + i]);
    const peaks = jolts.filter((v, i) => v > (jolts[i - 1] ?? 0) && v >= (jolts[i + 1] ?? 0));
    expect(peaks.length).toBeGreaterThan(4);
    expect(new Set(peaks.map(v => v.toFixed(4))).size).toBeGreaterThan(4);
    // The fists stay round the grips through it.
    const grips = gripsAt(SEAT, SEAT[3], 0);
    fired
      .slice(60)
      .forEach(({ palms }) =>
        palms.forEach((palm, i) => expect(len(sub(palm, grips[i]))).toBeLessThan(0.03)),
      );
  });

  it('leaves the eye’s own body as it is, firing or not', () => {
    const [still, fired] = [burst(false, true), burst(true, true)];
    fired.forEach((f, i) => expect(f).toEqual(still[i]));
  });

  it('has the Hunter’s own, longer arms close on the grips too', async () => {
    await load();
    let worst = 0;
    replay({ role: 'hunter', move: 'gunner' }, ({ i, p, s, r }) => {
      if (i < 60) {
        return;
      }
      const pos = kit.hunter.hunterPose(s.pos, s.rot, [r.p.x, r.p.y, r.p.z], stance(r).yaw);
      gripsAt(MOVES.gunner.gunner!.seat, p.yaw, p.pitch).forEach((grip, n) => {
        const h = n ? J.HAND_R : J.HAND_L;
        const palm = add(pos[h], turn(s.rot[h], [0, -GUN_PALM - 0.015, 0]));
        worst = Math.max(worst, len(sub(palm, grip)));
      });
    });
    // They hung by his thighs, 70 cm off, before.
    expect(worst).toBeLessThan(0.03);
  });
});
