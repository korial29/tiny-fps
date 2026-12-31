import { describe, expect, it, vi } from 'vitest';
import { LEAD_TICKS, RUN_TICKS, bargeOff, bargeSpot } from '../../../shared/assault';
import { SLOTS } from '../../../shared/assault/data';
import { DECK } from '../../../shared/assault/hull';
import { freshLane } from '../../../shared/assault/lanes';
import { BEACHHEAD } from '../../../shared/beachhead/level';
import type { PlayerState } from '../../../shared/types';
import { DECK_SLACK } from '../barge/data';
import { frameOf } from '../barge/draw';
import { barges } from '../barge/motion';
import { createApproach } from '.';
import { SHAKE, SPEECH, WHERE } from './data';
import { burstsOf, rock } from './schedule';

const LANES = BEACHHEAD.assault!.barges;
const FIRST = { start: LEAD_TICKS, off: 0, was: 0 };
const END = LEAD_TICKS + RUN_TICKS;
const TIMES = LANES.map(() => FIRST);
const all = [0, 1].flatMap(holder =>
  LANES.map((lane, k) => ({ lane, k, holder, list: burstsOf(LANES, k, FIRST, holder) })),
);

/** Metres from the hull of the barge on `lane` at the round's tick `t` to (x, z), the lanes along +x. */
const fromHull = (lane: (typeof LANES)[number], t: number, x: number, z: number) => {
  const bow = lane.to[0] + bargeOff(lane, t - LEAD_TICKS)[0];
  const on = Math.max(0, x - bow, bow - DECK.stern - x);
  return Math.hypot(on, Math.max(0, Math.abs(z - lane.to[2]) - DECK.half));
};

describe('the shells round the first barges', () => {
  it('has 6 to 8 a barge, from 1.5 s in to a second before the sand, on both sides', () => {
    for (const { list } of all) {
      expect(list.length).toBeGreaterThanOrEqual(6);
      expect(list.length).toBeLessThanOrEqual(8);
      expect(list[0].at).toBeGreaterThanOrEqual(90);
      expect(list[list.length - 1].at).toBeLessThanOrEqual(END - 60);
      expect(new Set(list.map(b => b.side)).size).toBe(2);
      // Uneven, and never two at once.
      const gaps = list.slice(1).map((b, i) => b.at - list[i].at);
      expect(Math.min(...gaps)).toBeGreaterThan(24);
      expect(Math.max(...gaps) - Math.min(...gaps)).toBeGreaterThan(24);
    }
  });

  it('keeps them 5 to 14 m off the hull as they burst, in the water, and clear of every hull after', () => {
    for (const { lane, list } of all) {
      for (const b of list) {
        const d = fromHull(lane, b.at, b.x, b.z);
        expect(d).toBeCloseTo(b.off, 4);
        expect(d).toBeGreaterThanOrEqual(WHERE.least - 1e-9);
        expect(d).toBeLessThanOrEqual(WHERE.most + 1e-9);
        expect(b.x).toBeLessThan(lane.to[0]);
        for (const other of LANES) {
          for (let t = b.at; t <= END; t += 5) {
            expect(fromHull(other, t, b.x, b.z)).toBeGreaterThan(3.5);
          }
        }
      }
    }
  });

  it('leaves the leader his words: 2 or 3 while he speaks, 12 m off or more, the close ones after', () => {
    for (const { list } of all) {
      const during = list.filter(b => b.at < SPEECH[1] * 60);
      expect([2, 3]).toContain(during.length);
      expect(Math.min(...during.map(b => b.off))).toBeGreaterThanOrEqual(12);
      expect(Math.max(...list.slice(during.length).map(b => b.off))).toBeLessThan(11);
      // Another barge's are no closer to him.
      for (const b of during) {
        for (const other of LANES) {
          expect(fromHull(other, b.at, b.x, b.z)).toBeGreaterThanOrEqual(11.5);
        }
      }
    }
  });

  it('comes closer and faster toward the shore', () => {
    const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
    const half = (list: (typeof all)[number]['list'], late: boolean) =>
      list.filter(b => b.at > 480 === late);
    expect(mean(all.flatMap(a => half(a.list, true).map(b => b.off)))).toBeLessThan(
      mean(all.flatMap(a => half(a.list, false).map(b => b.off))),
    );
    expect(all.flatMap(a => half(a.list, true)).length).toBeGreaterThan(
      all.flatMap(a => half(a.list, false)).length,
    );
  });

  it('is the same at each call, another in the other round, none for a later barge', () => {
    expect(burstsOf(LANES, 0, FIRST, 1)).toBe(burstsOf(LANES, 0, { ...FIRST, off: 1300 }, 1));
    expect(burstsOf(LANES, 0, FIRST, 0)).not.toEqual(burstsOf(LANES, 0, FIRST, 1));
    expect(burstsOf(LANES, 0, { start: 600, off: 0, was: 0 })).toHaveLength(0);
    expect(burstsOf(LANES, 0, freshLane())).toHaveLength(0);
    expect(burstsOf(LANES, 0, undefined)).toHaveLength(0);
  });

  it('knocks the hull within DECK_SLACK of the carried feet, and for 0.4 s', () => {
    let most = 0;
    for (const holder of [0, 1]) {
      for (let t = 0; t < END; t += 0.5) {
        for (const p of barges(LANES, t, TIMES, holder)) {
          const { world } = frameOf(p);
          SLOTS.forEach(([across, back], s) => {
            const feet = bargeSpot(LANES[p.lane], s, t - LEAD_TICKS);
            most = Math.max(most, Math.abs(world([across, 0, back])[1] - feet.y));
          });
        }
      }
    }
    expect(most).toBeLessThanOrEqual(DECK_SLACK);
    const [b] = burstsOf(LANES, 0, FIRST, 1);
    expect(Math.abs(rock([b], b.at + 4)[0])).toBeGreaterThan(0.015);
    expect(rock([b], b.at)).toEqual([0, 0, 1]);
    expect(rock([b], b.at + 24)).toEqual([0, 0, 1]);
  });

  const play = (from: number, x?: number) => {
    const quake = vi.fn();
    const told = vi.fn();
    const a = createApproach({ def: BEACHHEAD } as never, { quake }, told);
    for (let t = from; t < END; t += 1.3) {
      const me =
        x === undefined
          ? { ...bargeSpot(LANES[1], 0, t - LEAD_TICKS), down: 0 }
          : { x, y: 30, z: 60, down: 0 };
      a.frame(t, TIMES, 1, me as unknown as PlayerState, [me.x, me.y + 1.6, me.z]);
    }
    return { quake, told };
  };
  const count = (from: number) =>
    LANES.map((_, k) => burstsOf(LANES, k, FIRST, 1).filter(b => b.at > from).length);

  it('tells each once, and shakes who is aboard the barge it falls by alone', () => {
    const { quake, told } = play(0);
    const each = count(0);
    expect(told).toHaveBeenCalledTimes(each[0] + each[1] + each[2]);
    expect(told.mock.calls.filter(c => c[2])).toHaveLength(each[1]);
    expect(quake).toHaveBeenCalledTimes(each[1]);
    for (const [k] of quake.mock.calls) {
      expect(k).toBeGreaterThanOrEqual(SHAKE[1]);
      expect(k).toBeLessThanOrEqual(SHAKE[0]);
    }
    const hill = play(0, 104);
    expect(hill.told).toHaveBeenCalledTimes(each[0] + each[1] + each[2]);
    expect(hill.quake).not.toHaveBeenCalled();
  });

  it('gives who joins on the way those left alone', () => {
    const each = count(500);
    expect(play(500).told).toHaveBeenCalledTimes(each[0] + each[1] + each[2]);
  });
});
