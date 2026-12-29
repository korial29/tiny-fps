// The ships' moving parts among their still ones (the user, 2026-12-29: four big legs that unfold as it lands); the
// legs in motion are in legs.motion.test.ts.
import { describe, expect, it } from 'vitest';
import { KINDS, PAINT, legsPoints, pointsOf } from '../../../test/dropship';
import { POD as HYOKO_POD, WING } from './hyoko/data';
import { HYOKO } from './hyoko/model';
import { legPlaces } from './legs';
import { PIVOT_Y, podFrames } from './pods';

describe.each(KINDS)('the $name ship', ({ kind, housings: still_, slot, yoke }) => {
  const LEGS = kind.legs(3, PAINT);
  const { joints, temper } = LEGS;

  describe('its legs', () => {
    it('stand with their soles flat on the ground, their feet at the approved place', () => {
      const feet = legsPoints(LEGS, legPlaces(joints, temper)).filter(l => l.piece === 2);
      expect(feet).toHaveLength(4);
      for (const { points } of feet) {
        expect(Math.min(...points.map(p => p[1]))).toBeCloseTo(0, 5);
        const xs = points.map(p => Math.abs(p[0]));
        expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(2.75, 1);
      }
    });

    it('tuck under the belly, off the ground, clear of each other', () => {
      const hull = { at: [0, 30, 0] as [number, number, number], yaw: 0, pitch: 0, roll: 0 };
      const tucked = legPlaces(joints, temper, { out: 0, fold: 0, bears: 0, hull });
      const folded = legPlaces(joints, temper, { out: 1, fold: 1, bears: 1, hull });
      tucked.forEach((p, i) => p.at.forEach((v, k) => expect(folded[i].at[k]).toBeCloseTo(v, 9)));
      for (const { points } of legsPoints(LEGS, tucked)) {
        expect(Math.min(...points.map(p => p[1]))).toBeGreaterThan(0.12);
        const [x0] = points[0];
        expect(points.every(p => Math.sign(p[0]) === Math.sign(x0))).toBe(true);
      }
    });

    it('turn in their housings without touching them', () => {
      const still: number[] = [];
      still_(still, 3);
      const {
        hip: [x, y],
        z: at,
      } = joints;
      // All a thigh's root sweeps.
      const swept = pointsOf(still).filter(p => {
        const [d, z] = [Math.hypot(Math.abs(p[0]) - x, p[1] - y), Math.abs(Math.abs(p[2]) - at)];
        return z > slot.z[0] && z < slot.z[1] && d > slot.r[0] && d < slot.r[1];
      });
      expect(swept).toEqual([]);
    });
  });

  describe('the engines in their yokes', () => {
    /** The most they tilt either way in the two scenes (flight.ts, arrival.ts). */
    const MOST = 0.62;

    it('tilt without going through them', () => {
      const each: number[][] = podFrames().map(() => []);
      kind.pods([], 3, PAINT, each);
      podFrames().forEach(({ c }, i) => {
        if (c[0] < 0) {
          return;
        }
        const f = c[2] < 0 ? 1 : -1;
        for (let a = -MOST; a <= MOST; a += MOST / 6) {
          const [k, s] = [Math.cos(a), Math.sin(a)];
          const through = pointsOf(each[i]).filter(([x, y, z]) => {
            const [u, v] = [y - PIVOT_Y, z - c[2]];
            const [h, w] = [u * k + v * s, (v * k - u * s) * f];
            // Where the yoke's beam is: on the arm's side, at its height, past its inner edge.
            return w > 0.1 && Math.abs(h) < 0.16 && yoke(x - c[0], w);
          });
          expect(through.slice(0, 3), `pod ${i} tilted by ${a}`).toEqual([]);
        }
      });
    });
  });
});

describe('the Hyoko ship’s rotors between its blades and its hull', () => {
  it('sweep a space nothing else stands in, whatever they tilt to', () => {
    const each: number[][] = podFrames().map(() => []);
    HYOKO.pods([], 3, PAINT, each);
    const still: number[] = [];
    HYOKO.body(still, 3, PAINT, true);
    const body = pointsOf(still).filter(p => p[0] > 0);
    expect(WING.x[0] - 3.1).toBeGreaterThan(HYOKO_POD.reach);
    podFrames().forEach(({ c }, i) => {
      if (c[0] < 0) {
        return;
      }
      const pod = pointsOf(each[i]);
      const wide = pod.reduce((m, [x]) => Math.max(m, Math.abs(x - c[0])), 0);
      const reach = pod.reduce((m, [, y, z]) => Math.max(m, Math.hypot(y - PIVOT_Y, z - c[2])), 0);
      expect(wide).toBeLessThanOrEqual(HYOKO_POD.reach + 1e-6);
      const hit = body.filter(
        ([x, y, z]) => Math.abs(x - c[0]) < wide && Math.hypot(y - PIVOT_Y, z - c[2]) < reach,
      );
      expect(hit.slice(0, 3)).toEqual([]);
    });
  });
});
