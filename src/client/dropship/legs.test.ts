// The Terran transport's moving parts among its still ones (the user, 2026-12-29: four big legs that unfold as it
// lands), in both modes.
import { describe, expect, it } from 'vitest';
import { CAVES_PLACES } from '../../shared/caves/places';
import { FLIGHT, HULL } from '../../shared/tactics/dropship/data';
import { poseAt } from '../../shared/tactics/dropship/flight';
import { ROLE } from '../../shared/kit';
import { legsAt } from '../../../demo/rts/dropship/draw';
import { arriveAt } from '../caves/ship/arrival';
import { LANDS } from '../caves/ship/arrival.data';
import { flightAt } from '../caves/ship/flight';
import { CUES } from '../caves/ship/flight.data';
import { STRIDE, basis, place } from '../mesh';
import type { Vec3 } from '../mesh';
import { arms } from './arms';
import { JOINTS } from './data';
import { housings, legsOf } from './leg';
import { legPlaces } from './legs';
import { PIVOT_Y, podFrames, pods } from './pods';

const PAINT = [0, 0, 1];
const LEGS = legsOf(3, PAINT);

/** Its triangles' corners, middles and edges' middles. */
const pointsOf = (v: readonly number[]): Vec3[] => {
  const out: Vec3[] = [];
  for (let i = 0; i < v.length; i += 3 * STRIDE) {
    const t = [0, 1, 2].map(k => v.slice(i + k * STRIDE, i + k * STRIDE + 3));
    const mix = (w: number[]) => [0, 1, 2].map(d => t.reduce((s, p, k) => s + w[k] * p[d], 0));
    for (const w of [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
      [0.5, 0.5, 0],
      [0, 0.5, 0.5],
      [0.5, 0, 0.5],
      [1 / 3, 1 / 3, 1 / 3],
    ]) {
      out.push(mix(w) as Vec3);
    }
  }
  return out;
};
/** The legs' points `k` of the way out, in the ship's space, by piece. */
const legsPoints = (k: number) =>
  legPlaces(LEGS.joints, k).map(({ piece, at, axes: [x, y, z] }) => {
    const out: number[] = [];
    place(out, LEGS.pieces[piece], at, [x, y, z.map(v => -v) as Vec3], [0, 0, 0], 1);
    return { piece, points: pointsOf(out) };
  });
const STEPS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.08];

/** Inside the hull's section round z -1.95 and 1.95, all one from its rear to past the front legs. */
const inHull = ([x, y]: Vec3) => {
  const [, ...at] = HULL[0];
  const half = [0, 2, 4, 6, 8].map(i => [at[i], at[i + 1]]);
  const u = Math.abs(x);
  if (y <= half[0][1] || y >= half[4][1]) {
    return false;
  }
  const i = half.findIndex((_, k) => k < 4 && y >= half[k][1] && y < half[k + 1][1]);
  const [[a, b], [c, d]] = [half[i], half[i + 1]];
  return u < a + ((c - a) * (y - b)) / (d - b) - 0.02;
};

describe('the transport’s legs', () => {
  it('stand with their soles flat on the ground, their feet at the approved place', () => {
    const feet = legsPoints(1).filter(l => l.piece === 2);
    expect(feet).toHaveLength(4);
    for (const { points } of feet) {
      expect(Math.min(...points.map(p => p[1]))).toBeCloseTo(0, 5);
      const xs = points.map(p => Math.abs(p[0]));
      expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(2.75, 1);
    }
  });

  it('tuck under the belly, off the ground, clear of each other', () => {
    for (const { points } of legsPoints(0)) {
      expect(Math.min(...points.map(p => p[1]))).toBeGreaterThan(0.15);
      const [x0] = points[0];
      expect(points.every(p => Math.sign(p[0]) === Math.sign(x0))).toBe(true);
    }
  });

  it('never go through the hull on their way', () => {
    for (const k of STEPS) {
      for (const { points, piece } of legsPoints(k)) {
        const inside = points.filter(p => inHull(p));
        expect(inside.slice(0, 3), `piece ${piece} at ${k}`).toEqual([]);
      }
    }
  });

  it('turn in their housings without touching them', () => {
    const still: number[] = [];
    housings(still, 3);
    const [x, y] = JOINTS.hip;
    // All a thigh's bars sweep: within their own width of the hip, on the quarter they turn through.
    const swept = pointsOf(still).filter(p => {
      const [d, z] = [
        Math.hypot(Math.abs(p[0]) - x, p[1] - y),
        Math.abs(Math.abs(p[2]) - JOINTS.z),
      ];
      return z > 0.27 && z < 0.45 && d > 0.14 && d < 0.2;
    });
    expect(swept).toEqual([]);
  });

  it('stay clear of the engines, whatever these tilt to', () => {
    const each: number[][] = podFrames().map(() => []);
    pods([], 3, PAINT, each);
    const legs = STEPS.flatMap(k => legsPoints(k).flatMap(l => l.points)).filter(p => p[0] > 0);
    podFrames().forEach(({ c }, i) => {
      if (c[0] < 0) {
        return;
      }
      // All a pod sweeps, turned about its pivot any way at all: its reach for each x.
      const reach = new Map<number, number>();
      for (const [x, y, z] of pointsOf(each[i])) {
        const b = Math.round(x * 10);
        reach.set(b, Math.max(reach.get(b) ?? 0, Math.hypot(y - PIVOT_Y, z - c[2])));
      }
      const hit = legs.filter(([x, y, z]) => {
        const r = reach.get(Math.round(x * 10)) ?? 0;
        return Math.hypot(y - PIVOT_Y, z - c[2]) < r - 1e-3;
      });
      expect(hit.slice(0, 3)).toEqual([]);
    });
  });
});

describe('the engines in their yokes', () => {
  /** The most they tilt either way in the two scenes (flight.ts, arrival.ts). */
  const MOST = 0.62;

  it('tilt without going through them', () => {
    const each: number[][] = podFrames().map(() => []);
    pods([], 3, PAINT, each);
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
          return w > 0.1 && Math.abs(h) < 0.16 && Math.hypot(x - c[0], w) > 1.3;
        });
        expect(through.slice(0, 3), `pod ${i} tilted by ${a}`).toEqual([]);
      }
    });
    const arm: number[] = [];
    arms(arm, 3, PAINT);
    expect(arm.every(Number.isFinite)).toBe(true);
  });
});

describe('the legs as it lands and leaves', () => {
  /** The lowest corner of its soles over the ground, `k` of the way out. */
  const lowest = (k: number, high: number, pitch: number, roll: number) => {
    const [r, u, f] = basis(0, pitch, roll);
    let low = Infinity;
    for (const { piece, at } of legPlaces(LEGS.joints, k)) {
      if (piece === 2) {
        for (const x of [-0.48, 0.48]) {
          for (const z of [-0.62, 0.62]) {
            const p = [at[0] + x, at[1] - JOINTS.ankle[1], at[2] + z];
            low = Math.min(low, high + r[1] * p[0] + u[1] * p[1] - f[1] * p[2]);
          }
        }
      }
    }
    return low;
  };

  it('are out in the tactics before it is down, and never through the ground', () => {
    expect(legsAt(FLIGHT.IN, 38)).toBe(0);
    expect(legsAt(FLIGHT.DOWN - 0.35, 0.3)).toBe(1);
    expect(legsAt(FLIGHT.GONE, 60)).toBe(0);
    for (let t = FLIGHT.IN; t < FLIGHT.GONE; t += 0.02) {
      const { up, pitch, roll } = poseAt(t)!;
      expect(lowest(legsAt(t, up), up, pitch, roll), `at ${t.toFixed(2)}`).toBeGreaterThan(-0.03);
    }
  });

  it('are out in the caves before it touches, and never through the ground', () => {
    const { ship } = CAVES_PLACES;
    const check = (s: number, { berth, motion }: ReturnType<typeof arriveAt>) => {
      const high = berth.at[1] - ship.at[1];
      const low = lowest(motion.legs ?? 1, high, berth.pitch ?? 0, berth.roll ?? 0);
      expect(low, `at ${s.toFixed(2)}`).toBeGreaterThan(-0.05);
    };
    expect(arriveAt(ship, LANDS.touch - 0.35, ROLE.MARINE).motion.legs).toBe(1);
    expect(arriveAt(ship, 0.5, ROLE.MARINE).motion.legs).toBe(0);
    for (let s = 0; s < 8; s += 0.02) {
      check(s, arriveAt(ship, s, ROLE.MARINE));
    }
    expect(flightAt(ship, CUES.off).motion.legs).toBe(1);
    expect(flightAt(ship, CUES.over).motion.legs).toBe(0);
    for (let t = 0; t < CUES.end; t += 0.02) {
      check(t, flightAt(ship, t));
    }
  });
});
