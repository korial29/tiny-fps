// The ships' legs over the whole of their flights, in the tactics and the caves (the user, 2026-12-29: big legs that
// unfold as it lands; nothing stiff): what they never go through, how they take the ground, and that no two move as one.
import { describe, expect, it } from 'vitest';
import { KINDS, PAINT, inHull, inPods, legsPoints, rampFront } from '../../../test/dropship';
import { legsAt } from '../../../demo/rts/dropship/draw';
import { CAVES_PLACES } from '../../shared/caves/places';
import { FLIGHT } from '../../shared/tactics/dropship/data';
import { poseAt } from '../../shared/tactics/dropship/flight';
import { arriveAt } from '../caves/ship/arrival';
import { LANDS } from '../caves/ship/arrival.data';
import { flightAt } from '../caves/ship/flight';
import { CUES } from '../caves/ship/flight.data';
import { basis } from '../mesh';
import type { Vec3 } from '../mesh';
import { legPlaces, outAt } from './legs';
import type { Gear } from './legs';

const { ship } = CAVES_PLACES;
const drop = (t: number) => {
  const p = poseAt(t)!;
  return { gear: legsAt(t, p), ramp: p.ramp };
};
/** The flights that land and those that leave: when, and when all of it hangs on its engines alone. */
const flights = (role: number) => {
  const caves = (at: typeof arriveAt | typeof flightAt) => (t: number) => {
    const { motion } = at(ship, t, role);
    return { gear: motion.legs!, ramp: motion.ramp };
  };
  return {
    land: [
      { mode: 'caves', at: caves(arriveAt), from: 0, touch: LANDS.touch, to: LANDS.done - 0.01 },
      { mode: 'tactics', at: drop, from: FLIGHT.IN, touch: FLIGHT.DOWN, to: FLIGHT.LIFT },
    ],
    leave: [
      {
        mode: 'caves',
        at: caves(flightAt),
        from: 0,
        off: CUES.light,
        gone: CUES.over,
        to: CUES.end,
      },
      {
        mode: 'tactics',
        at: drop,
        from: 0,
        off: FLIGHT.LIFT,
        gone: FLIGHT.LIFT + 2.5,
        to: FLIGHT.GONE,
      },
    ],
  };
};
const steps = (a: number, b: number, by: number) =>
  Array.from({ length: Math.floor((b - a) / by) }, (_, i) => a + i * by);

describe.each(KINDS)('the $name ship’s legs', ({ role, kind, hull }) => {
  const LEGS = kind.legs(3, PAINT);
  const { joints, temper } = LEGS;
  const { land, leave } = flights(role);
  const all = [...land, ...leave];
  const SOLE = legsPoints(LEGS, [
    {
      piece: 2,
      at: [0, 0, 0],
      axes: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
    },
  ])[0].points.filter(p => p[1] < 0.01 - joints.ankle[1]);

  /** A point of the ship's space over the ground, by the hull of `gear`. */
  const world = ({ hull: { at, yaw, pitch, roll } }: Gear, [x, y, z]: readonly number[]) => {
    const [r, u, f] = basis(yaw, pitch, roll);
    return [0, 1, 2].map(k => at[k] + r[k] * x + u[k] * y - f[k] * z) as Vec3;
  };
  /** Each foot over the ground: its ankle and its sole's lowest corner. */
  const feet = (gear: Gear) =>
    legPlaces(joints, temper, gear)
      .filter(p => p.piece === 2)
      .map(({ at, axes: [x, y, z] }) => ({
        at: world(gear, at),
        low: SOLE.reduce(
          (m, p) =>
            Math.min(
              m,
              world(
                gear,
                [0, 1, 2].map(k => at[k] + p[0] * x[k] + p[1] * y[k] + p[2] * z[k]),
              )[1],
            ),
          Infinity,
        ),
      }));

  it.each(all)('never go through the hull, the engines, the ramp, each other: $mode', f => {
    const [hulled, podded] = [inHull(hull), inPods(kind)];
    for (const t of steps(f.from, f.to, 0.06)) {
      const { gear, ramp } = f.at(t);
      let back = -Infinity;
      legsPoints(LEGS, legPlaces(joints, temper, gear)).forEach(({ points, piece }, i) => {
        const side = i < 6 ? 1 : -1;
        const hit = points.filter(
          p => hulled(p) || p[0] * side < 0.01 || podded([Math.abs(p[0]), p[1], p[2]]),
        );
        expect(hit.slice(0, 2), `piece ${piece} of leg ${Math.floor(i / 3)} at ${t}`).toEqual([]);
        back = points.reduce((m, p) => Math.max(m, p[2]), back);
      });
      if (ramp > 0) {
        expect(rampFront(kind, ramp), `ramp at ${t}`).toBeGreaterThan(back + 0.5);
      }
    }
  });

  it.each(all)('hold together, and never go through the ground: $mode', f => {
    const [thigh, shin] = [
      [joints.hip, joints.knee],
      [joints.knee, joints.ankle],
    ].map(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]));
    for (const t of steps(f.from, f.to, 0.02)) {
      const { gear } = f.at(t);
      const places = legPlaces(joints, temper, gear);
      for (let i = 0; i < 12; i += 3) {
        const [h, k, a] = places.slice(i, i + 3).map(p => p.at);
        expect(Math.hypot(...h.map((v, d) => v - k[d]))).toBeCloseTo(thigh, 6);
        expect(Math.hypot(...k.map((v, d) => v - a[d]))).toBeCloseTo(shin, 6);
        // Each piece's far end where the next one starts.
        const [x, y, z] = places[i + 1].axes;
        const down = [joints.ankle[0] - joints.knee[0], joints.ankle[1] - joints.knee[1], 0];
        for (const d of [0, 1, 2]) {
          expect(k[d] + down[0] * x[d] + down[1] * y[d] + down[2] * z[d], `at ${t}`).toBeCloseTo(
            a[d],
            5,
          );
        }
      }
      for (const { low } of feet(gear)) {
        expect(low, `at ${t}`).toBeGreaterThan(-0.03);
      }
    }
  });

  it.each(land)(
    'are out before the ground, come to it one by one, and stay where they stand: $mode',
    f => {
      const ready = f.at(f.touch - (f.mode === 'caves' ? 0.36 : 0.45)).gear;
      for (const i of [0, 1, 2, 3]) {
        outAt(temper, i, ready).forEach(k => expect(k).toBeCloseTo(1, 4));
      }
      const down = [0, 1, 2, 3].map(i =>
        steps(f.touch - 0.4, f.touch + 0.4, 0.002).find(t => feet(f.at(t).gear)[i].low < 1e-4)!,
      );
      process.stderr.write(
        `${kind === KINDS[0].kind ? '\n' : ''}${f.mode} down ${down.map(t => (t - f.touch).toFixed(3))}\n`,
      );
      expect(Math.max(...down) - Math.min(...down)).toBeGreaterThan(0.015);
      expect(new Set(down).size).toBeGreaterThan(2);
      down.forEach(t => expect(Math.abs(t - f.touch)).toBeLessThan(0.25));
      const slid: string[] = [];
      for (const t of steps(f.touch - 0.2, f.to, 0.02)) {
        feet(f.at(t).gear).forEach(({ at, low }, i) => {
          const off = Math.hypot(Math.abs(at[0]) - joints.ankle[0], Math.abs(at[2]) - joints.z);
          if (low < 1e-4 && off > 1e-3) {
            slid.push(`${i} by ${off} at ${t}`);
          }
          if (t > f.touch + 0.25 && low > 2e-3) {
            slid.push(`${i} up ${low} at ${t}`);
          }
        });
      }
      expect(slid).toEqual([]);
    },
  );

  it.each(leave)('leave the ground one by one, the feet on it still, and fold away: $mode', f => {
    const up = [0, 1, 2, 3].map(i =>
      steps(f.off - 0.3, f.off + 1, 0.002).find(t => feet(f.at(t).gear)[i].low > 1e-3)!,
    );
    process.stderr.write(`${f.mode} up ${up.map(t => (t - f.off).toFixed(3))}\n`);
    expect(new Set(up).size).toBeGreaterThan(2);
    for (const t of steps(f.from, f.off + 0.5, 0.02)) {
      feet(f.at(t).gear).forEach(({ at, low }, i) => {
        const off = Math.hypot(Math.abs(at[0]) - joints.ankle[0], Math.abs(at[2]) - joints.z);
        expect(low < 1e-4 ? off : 0, `leg ${i} at ${t}`).toBeLessThan(1e-3);
      });
    }
    for (const i of [0, 1, 2, 3]) {
      expect(outAt(temper, i, f.at(f.off + 0.3).gear)).toEqual([1, 1]);
      expect(outAt(temper, i, f.at(f.gone).gear)).toEqual([0, 0]);
    }
  });

  it.each(all)('move without a jump: $mode', f => {
    const H = 1 / 60;
    let most = 0;
    const places = (t: number) => legPlaces(joints, temper, f.at(t).gear);
    for (const t of steps(f.from, f.to - H, H)) {
      const [a, b] = [places(t), places(t + H)];
      a.forEach((p, i) => {
        most = Math.max(most, Math.hypot(...p.at.map((v, k) => b[i].at[k] - v)) / H);
      });
    }
    process.stderr.write(`${f.mode} fastest joint ${most.toFixed(2)} m/s\n`);
    expect(most).toBeLessThan(8);
  });

  it('move each in its own time, a joint after the other, and lock past their stops', () => {
    const gear = (k: 'out' | 'fold', u: number): Gear => ({
      out: 1,
      fold: 0,
      bears: 0,
      hull: { at: [0, 30, 0], yaw: 0, pitch: 0, roll: 0 },
      [k]: u,
    });
    const half = (k: 'out' | 'fold', i: number, j: 0 | 1) =>
      steps(0.001, 1, 0.001).find(u => outAt(temper, i, gear(k, u))[j] > 0.5 === (k === 'out'))!;
    for (const k of ['out', 'fold'] as const) {
      const at = [0, 1, 2, 3].map(i => [half(k, i, 0), half(k, i, 1)]);
      const lead = at.map(([a, b]) => (k === 'out' ? b - a : a - b));
      lead.forEach(d => expect(d).toBeGreaterThan(0.03));
      const order = at.map(([a]) => a).sort((a, b) => a - b);
      order.slice(1).forEach((v, i) => expect(v - order[i], k).toBeGreaterThan(0.03));
      expect(order[2] - order[1]).not.toBeCloseTo(order[1] - order[0], 3);
    }
    for (const i of [0, 1, 2, 3]) {
      const most = [0, 1].map(j =>
        Math.max(...steps(0, 1, 0.005).map(u => outAt(temper, i, gear('out', u))[j])),
      );
      most.forEach(k => expect(k).toBeGreaterThan(1.01));
      most.forEach(k => expect(k).toBeLessThan(1.1));
    }
  });
});
