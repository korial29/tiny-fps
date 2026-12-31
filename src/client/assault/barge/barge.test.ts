import { describe, expect, it } from 'vitest';
import { LEAD_TICKS, RUN_TICKS, WAVE_TICKS, bargeSpot } from '../../../shared/assault';
import { SLOTS } from '../../../shared/assault/data';
import { BEACHHEAD } from '../../../shared/beachhead/level';
import { STRIDE } from '../../mesh';
import { IDLE } from '../../../shared/assault/lanes';
import type { LaneState } from '../../../shared/assault/lanes';
import { COMING, DECK_SLACK, HULL, PIVOT } from './data';
import { frameOf, kitOf } from './draw';
import { barges } from './motion';
import type { BargePose } from './motion';

const LANES = BEACHHEAD.assault!.barges;

/** The corners of a barge's footprint on the water, inflated by `m` metres. */
const footprint = (p: BargePose, m: number) => {
  const { world } = frameOf({ ...p, pitch: 0, roll: 0 });
  return [
    [-2 - m, -m],
    [2 + m, -m],
    [2 + m, HULL.stern + m],
    [-2 - m, HULL.stern + m],
  ].map(([x, z]) => world([x, 0, z]));
};

/** Two convex footprints overlap (separating axes on their edges). */
const overlap = (a: number[][], b: number[][]) =>
  [a, b].every(poly =>
    poly.every((p, i) => {
      const q = poly[(i + 1) % poly.length];
      const [nx, nz] = [q[2] - p[2], p[0] - q[0]];
      const span = (s: number[][]) => s.map(v => v[0] * nx + v[2] * nz);
      const [sa, sb] = [span(a), span(b)];
      return Math.max(...sa) >= Math.min(...sb) && Math.max(...sb) >= Math.min(...sa);
    }),
  );

describe('the landing barges', () => {
  it('draws the deck under the carried feet all the run, within DECK_SLACK', () => {
    let most = 0;
    for (let t = 0; t <= RUN_TICKS; t += 0.25) {
      const running = barges(LANES, t).filter(p => p.running || t >= RUN_TICKS);
      LANES.forEach((lane, k) => {
        const p = running.find(q => q.lane === k)!;
        const { world } = frameOf(p);
        SLOTS.forEach(([across, back], s) => {
          const feet = bargeSpot(lane, s, t);
          const deck = world([across, 0, back]);
          most = Math.max(
            most,
            Math.abs(deck[1] - feet.y),
            Math.hypot(deck[0] - feet.x, deck[2] - feet.z),
          );
        });
      });
    }
    expect(most).toBeLessThanOrEqual(DECK_SLACK);
  });

  it('draws the round’s first from its tick 0 under its riders, with no jump as the run starts', () => {
    const idle = { start: IDLE, off: 0, was: 0 };
    const times = [{ start: LEAD_TICKS, off: 0, was: 0 }, idle, idle];
    const steps: number[] = [];
    let most = 0;
    let last: number | undefined;
    for (let t = 0; t <= LEAD_TICKS + RUN_TICKS; t++) {
      const all = barges(LANES, t, times);
      expect(all).toHaveLength(1);
      const { world } = frameOf(all[0]);
      SLOTS.forEach(([across, back], s) => {
        const feet = bargeSpot(LANES[0], s, t - LEAD_TICKS);
        const deck = world([across, 0, back]);
        most = Math.max(most, Math.hypot(deck[0] - feet.x, deck[2] - feet.z));
      });
      if (last !== undefined) {
        steps.push(all[0].at[0] - last);
      }
      last = all[0].at[0];
    }
    expect(most).toBeLessThanOrEqual(DECK_SLACK);
    // The same way each tick, but for the last before the sand.
    const pace = (LANES[0].to[0] - LANES[0].from[0]) / RUN_TICKS;
    steps.slice(0, -1).forEach(d => expect(d).toBeCloseTo(pace, 2));
  });

  it('puts the deck at the carry floor and the bow at the lane point at the grounding', () => {
    const p = barges(LANES, RUN_TICKS).find(q => q.lane === 1)!;
    const bow = frameOf({ ...p, pitch: 0, roll: 0 }).world([0, 0, 0]);
    expect(bow[0]).toBeCloseTo(LANES[1].to[0], 5);
    expect(bow[1]).toBeCloseTo(LANES[1].to[1], 5);
    expect(PIVOT).toBeGreaterThan(SLOTS[0][1]);
  });

  it('sails off to sea and is gone out there, turning back for no one', () => {
    let last = Infinity;
    let gone = 0;
    for (let t = 1000; t < 1000 + 40 * 60; t += 5) {
      const all = barges(LANES, t, [{ start: 0, off: 1000, was: 0 }]);
      expect(all.length).toBeLessThanOrEqual(1);
      if (!all.length) {
        gone ||= t;
        continue;
      }
      expect(gone).toBe(0);
      if (t > 1600) {
        expect(all[0].at[0]).toBeLessThan(last);
      }
      last = all[0].at[0];
    }
    expect(last).toBeLessThan(LANES[0].to[0] - 300);
  });

  it('is seen coming before it sets out, then runs in with no jump', () => {
    const waiting = { start: IDLE, off: 0, was: 0, next: WAVE_TICKS };
    const at = (t: number, l: LaneState) => barges(LANES, t, [l]);
    expect(at(WAVE_TICKS - COMING * 60 - 1, waiting)).toEqual([]);
    const [a] = at(WAVE_TICKS - 1e-3, waiting);
    const [b] = at(WAVE_TICKS, { start: WAVE_TICKS, off: 0, was: 0 });
    expect(Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2])).toBeLessThan(0.05);
    expect(Math.abs(a.roll - b.roll) + Math.abs(a.pitch - b.pitch)).toBeLessThan(2e-3);
    const [far] = at(WAVE_TICKS - COMING * 60, waiting);
    expect(far.at[0]).toBeLessThan(LANES[0].from[0] - 100);
  });

  it('keeps the barge backing off clear of the one running in, and of the other lanes', () => {
    for (let t = WAVE_TICKS; t < 2 * WAVE_TICKS; t += 2) {
      const all = barges(LANES, t);
      for (let i = 0; i < all.length; i++) {
        for (let j = i + 1; j < all.length; j++) {
          expect(overlap(footprint(all[i], 0.5), footprint(all[j], 0.5)), `tick ${t}`).toBe(false);
        }
      }
    }
  });

  it('keeps a barge held late clear of the next on its lane, and of those of the other lanes', () => {
    const none = { start: Infinity, off: 0, was: 0 };
    const clash: number[][] = [];
    // The barge on lane 1 backs off at tick `off`; another sets out on lane k `after` ticks later.
    const off = 3000;
    for (let k = 0; k < LANES.length; k++) {
      for (let after = k === 1 ? 0 : -900; after <= 600; after += 20) {
        const times = LANES.map(() => ({ ...none }));
        times[1] = { start: 600, off, was: 0 };
        times[k] = { start: off + after, off: 0, was: k === 1 ? off : 0 };
        for (let t = off; t < off + 700; t += 10) {
          const all = barges(LANES, t, times);
          if (all.length > 1 && overlap(footprint(all[0], 0), footprint(all[1], 0))) {
            clash.push([k, after, t - off]);
          }
        }
      }
    }
    expect(clash).toEqual([]);
  });

  it('keeps a held barge aground with its ramp down, and raises it as it goes', () => {
    const at = (t: number, off: number) =>
      barges(LANES, t, [{ start: 0, off, was: 0 }]).find(p => p.lane === 0);
    const held = at(1400, 0)!;
    expect(held.at[0]).toBeCloseTo(at(RUN_TICKS + 120, 0)!.at[0], 5);
    expect(held.ramp).toBeCloseTo(at(RUN_TICKS + 120, 0)!.ramp, 5);
    expect(at(1488, 1500)!.ramp).not.toBeCloseTo(held.ramp, 1);
    expect(at(1500 + 300, 1500)!.at[0]).toBeLessThan(held.at[0] - 5);
    expect(at(1500 + 1600, 1500)).toBeUndefined();
  });

  it('builds fewer vertices far than near', () => {
    const counts = ([0, 1, 2] as const).map(l => {
      const k = kitOf(l);
      return (k.hull.length + k.ramp.length + 2 * k.turret.length) / STRIDE;
    });
    expect(counts[0]).toBeLessThan(counts[1]);
    expect(counts[1]).toBeLessThan(counts[2]);
    expect(counts[2]).toBeLessThan(40000);
  });
});
