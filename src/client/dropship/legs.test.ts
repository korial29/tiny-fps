// The ships' moving parts among their still ones (the user, 2026-12-29: four big legs that unfold as it lands), in
// both modes.
import { describe, expect, it } from 'vitest';
import { CAVES_PLACES } from '../../shared/caves/places';
import { FLIGHT, HULL, RAMP_Y, RAMP_Z } from '../../shared/tactics/dropship/data';
import { poseAt } from '../../shared/tactics/dropship/flight';
import { ROLE } from '../../shared/kit';
import { legsAt } from '../../../demo/rts/dropship/draw';
import { arriveAt } from '../caves/ship/arrival';
import { LANDS } from '../caves/ship/arrival.data';
import { flightAt } from '../caves/ship/flight';
import { CUES } from '../caves/ship/flight.data';
import { STRIDE, basis, place } from '../mesh';
import type { Vec3 } from '../mesh';
import { housings } from './leg';
import { HULL as HYOKO_HULL, LEG as HYOKO_LEG, POD as HYOKO_POD, WING } from './hyoko/data';
import { housings as hyokoHousings } from './hyoko/leg';
import { HYOKO } from './hyoko/model';
import { HULL as KRIGARE_HULL, LEG as KRIGARE_LEG } from './krigare/data';
import { housings as krigareHousings } from './krigare/leg';
import { KRIGARE } from './krigare/model';
import { legPlaces } from './legs';
import { TERRAN } from './model';
import { PIVOT_Y, podFrames } from './pods';
import { rampAxes } from './ramp';

const PAINT = [0, 0, 1];
const KINDS = [
  {
    name: 'Terran',
    role: ROLE.MARINE,
    kind: TERRAN,
    hull: HULL,
    housings,
    /** What a thigh turns through: how far from the hip's middle (z), how far round it. */
    slot: { z: [0.27, 0.45], r: [0.14, 0.2] },
    /** Past the yoke's inner edge, `x` across and `w` toward the arm from the pivot. */
    yoke: (x: number, w: number) => Math.hypot(x, w) > 1.3,
  },
  {
    name: 'Krigare',
    role: ROLE.HUNTER,
    kind: KRIGARE,
    hull: KRIGARE_HULL,
    housings: krigareHousings,
    slot: { z: [0, KRIGARE_LEG.thigh.w[0] + 0.02], r: [0, 0.27] },
    yoke: (x: number, w: number) =>
      Math.max(Math.abs(x), w, (Math.abs(x) + w) / Math.SQRT2) > 1.415,
  },
  {
    name: 'Hyoko',
    role: ROLE.NINJA,
    kind: HYOKO,
    hull: HYOKO_HULL,
    housings: hyokoHousings,
    slot: { z: [0, HYOKO_LEG.thigh.w[0] + 0.02], r: [0, 0.22] },
    /** No yoke: a blade and the hull each side of it, the beam that holds the blade past it. */
    yoke: (x: number, w: number) => Math.abs(x) > HYOKO_POD.reach + 0.005 || w > 1.55,
  },
];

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
const STEPS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.08];

describe.each(KINDS)('the $name ship', ({ role, kind, hull, housings: still_, slot, yoke }) => {
  const LEGS = kind.legs(3, PAINT);
  /** What its foot stands on, about its ankle. */
  const SOLE = pointsOf(LEGS.pieces[2]).filter(p => p[1] < 0.01 - LEGS.joints.ankle[1]);
  /** The legs' points `k` of the way out, in the ship's space, by piece. */
  const legsPoints = (k: number) =>
    legPlaces(LEGS.joints, k).map(({ piece, at, axes: [x, y, z] }) => {
      const out: number[] = [];
      place(out, LEGS.pieces[piece], at, [x, y, z.map(v => -v) as Vec3], [0, 0, 0], 1);
      return { piece, points: pointsOf(out) };
    });

  /** Inside the hull's section round z -1.95 and 1.95, all one from its rear to past the front legs. */
  const inHull = ([x, y]: Vec3) => {
    const [, ...at] = hull[0];
    const half = Array.from({ length: at.length / 2 }, (_, i) => [at[2 * i], at[2 * i + 1]]);
    const top = half.length - 1;
    const u = Math.abs(x);
    if (y <= half[0][1] || y >= half[top][1]) {
      return false;
    }
    const i = half.findIndex((_, k) => k < top && y >= half[k][1] && y < half[k + 1][1]);
    const [[a, b], [c, d]] = [half[i], half[i + 1]];
    return u < a + ((c - a) * (y - b)) / (d - b) - 0.02;
  };

  describe('its legs', () => {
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
        expect(Math.min(...points.map(p => p[1]))).toBeGreaterThan(0.12);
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
      still_(still, 3);
      const {
        hip: [x, y],
        z: at,
      } = LEGS.joints;
      // All a thigh's root sweeps.
      const swept = pointsOf(still).filter(p => {
        const [d, z] = [Math.hypot(Math.abs(p[0]) - x, p[1] - y), Math.abs(Math.abs(p[2]) - at)];
        return z > slot.z[0] && z < slot.z[1] && d > slot.r[0] && d < slot.r[1];
      });
      expect(swept).toEqual([]);
    });

    it('stand far ahead of the ramp, wherever it is on its way', () => {
      const ramp: number[] = [];
      kind.ramp(ramp, 3, PAINT);
      const back = STEPS.flatMap(k => legsPoints(k).flatMap(l => l.points)).reduce(
        (m, p) => Math.max(m, p[2]),
        -Infinity,
      );
      for (const k of STEPS.filter(v => v <= 1)) {
        const [y, z] = rampAxes(k);
        const out: number[] = [];
        place(out, ramp, [0, RAMP_Y, RAMP_Z], [[1, 0, 0], y, z.map(v => -v) as Vec3], [0, 0, 0], 1);
        expect(
          pointsOf(out).reduce((m, p) => Math.min(m, p[2]), Infinity),
          `ramp ${k}`,
        ).toBeGreaterThan(back + 0.5);
      }
    });

    it('stay clear of the engines, whatever these tilt to', () => {
      const each: number[][] = podFrames().map(() => []);
      kind.pods([], 3, PAINT, each);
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

  describe('the legs as it lands and leaves', () => {
    /** The lowest corner of its soles over the ground, `k` of the way out. */
    const lowest = (k: number, high: number, pitch: number, roll: number) => {
      const [r, u, f] = basis(0, pitch, roll);
      let low = Infinity;
      for (const { piece, at } of legPlaces(LEGS.joints, k)) {
        if (piece === 2) {
          for (const [x, y, z] of SOLE) {
            const p = [at[0] + x, at[1] + y, at[2] + z];
            low = Math.min(low, high + r[1] * p[0] + u[1] * p[1] - f[1] * p[2]);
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
      expect(arriveAt(ship, LANDS.touch - 0.35, role).motion.legs).toBe(1);
      expect(arriveAt(ship, 0.5, role).motion.legs).toBe(0);
      for (let s = 0; s < 8; s += 0.02) {
        check(s, arriveAt(ship, s, role));
      }
      expect(flightAt(ship, CUES.off, role).motion.legs).toBe(1);
      expect(flightAt(ship, CUES.over, role).motion.legs).toBe(0);
      for (let t = 0; t < CUES.end; t += 0.02) {
        check(t, flightAt(ship, t, role));
      }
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
