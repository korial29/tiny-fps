// The leader on the round's first barge (the user, 2026-12-31): there in the first crossing alone, for who crossed with him, and
// heard once by who was aboard from the start.
import { describe, expect, it, vi } from 'vitest';
import { LEAD_TICKS, RUN_TICKS, bargeSpot } from '../../../shared/assault';
import type { LaneState } from '../../../shared/assault/lanes';
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { BEACHHEAD } from '../../../../test/assault';
import { WORDS } from '../../voice/leader/words';
import { createCrew } from './crew';
import { HUSH, MOUTH, SPEAKS } from './data';

const DEF = BEACHHEAD.assault!;
const FIRST: LaneState[] = DEF.barges.map(() => ({ start: LEAD_TICKS, off: 0, was: 0 }));
const on = (k: number, t: number, start = LEAD_TICKS): PlayerState => ({
  ...{ ...STILL, id: 1, yaw: 0, pitch: 0, ground: true },
  ...bargeSpot(DEF.barges[k], 2, t - start),
});
const setup = (decoded = true) => {
  const hush = vi.fn();
  const say = vi.fn((_at: number[], _eye: number[]) => (decoded ? hush : undefined));
  const chief = { faction: 'terran' as const, ...WORDS.terran, under: -8, ready: undefined, say };
  const crew = createCrew(DEF);
  const at = (t: number, me: PlayerState | undefined, lanes = FIRST, who?: typeof chief | null) =>
    crew.frame(t, lanes, me, who === null ? undefined : chief, [1, 0, 0], [0, 0, 0]);
  return { hush, say, crew, at };
};

describe('who sees and hears the leader', () => {
  it('is whoever crosses on the first barge, once, on his own lane', () => {
    for (const k of [0, 1, 2]) {
      const { say, at, hush } = setup();
      for (let t = 1; t < LEAD_TICKS + RUN_TICKS; t++) {
        const seen = at(t, on(k, t));
        expect(seen?.lane).toBe(k);
        expect(seen?.from).toBe(t < SPEAKS.from ? undefined : SPEAKS.from);
      }
      expect(say).toHaveBeenCalledTimes(1);
      expect(hush).not.toHaveBeenCalled();
      // From his mouth, by the bow of the hull as it is then.
      const [x, y, z] = say.mock.calls[0][0];
      const me = on(k, SPEAKS.from);
      expect(Math.hypot(x - me.x, z - me.z)).toBeLessThan(5);
      expect(y - me.y).toBeCloseTo(MOUTH, 5);
      // Ashore he is still at his place, unmoved and uncut.
      const after = at(LEAD_TICKS + RUN_TICKS + 60, { ...on(k, 0), x: 0, y: 5, z: 0 });
      expect([after?.lane, after?.cut]).toEqual([k, undefined]);
    }
  });

  it('is nobody on a barge that brings back the fallen, nor on foot', () => {
    const { say, at } = setup();
    const start = 1500;
    const later = FIRST.map(() => ({ start, off: 0, was: 1100 }));
    for (let t = start; t < start + RUN_TICKS; t += 5) {
      expect(at(t, on(1, t, start), later)).toBeUndefined();
    }
    expect(at(200, { ...on(1, 200), x: 0, z: 0 })).toBeUndefined();
    expect(say).not.toHaveBeenCalled();
  });

  it('is nobody for a xeno, whom no faction sends', () => {
    const { at } = setup();
    expect(at(100, on(1, 100), FIRST, null)).toBeUndefined();
  });

  it('speaks to one who comes in under way, when there is time for all of it', () => {
    const { say, at } = setup();
    for (let t = 250; t < 800; t++) {
      expect(at(t, on(1, t))?.from).toBe(250);
    }
    expect(say).toHaveBeenCalledTimes(1);
  });

  it('says nothing to one who joins too late for it', () => {
    const { say, at } = setup();
    for (let t = SPEAKS.by - Math.floor(WORDS.terran.secs * 60) + 1; t < 800; t++) {
      expect(at(t, on(1, t))?.from).toBeUndefined();
    }
    expect(say).not.toHaveBeenCalled();
  });

  it('is cut short when the rider dies or leaves the barge', () => {
    for (const gone of [{ down: 1 }, { x: 0, y: 0, z: 0 }]) {
      const { hush, at, say } = setup();
      at(1, on(1, 1));
      at(SPEAKS.from, on(1, SPEAKS.from));
      const seen = at(200, { ...on(1, 200), ...gone });
      expect(hush).toHaveBeenCalledTimes(1);
      expect(seen?.cut).toBe(200);
      at(220, on(1, 220));
      expect(say).toHaveBeenCalledTimes(1);
    }
  });

  it('shouts all the same when his words are not decoded in time, and is done before the ramp', () => {
    const { at } = setup(false);
    let from: number | undefined;
    for (let t = 1; t < 800; t++) {
      from = at(t, on(1, t))?.from;
    }
    expect(from! + WORDS.terran.secs * 60).toBeLessThanOrEqual(SPEAKS.by + 1);
  });

  describe('has the storm and the engines make way for him', () => {
    const LOW = 10 ** (-8 / 20);
    /** The rounds' ticks `from` to `to`, a frame each: what duck() gives, the clock going on at `ms`. */
    const playing = (decoded = true) => {
      const { crew, at } = setup(decoded);
      let ms = 0;
      const go = (from: number, to: number, me = (t: number) => on(1, t)) => {
        const all: number[] = [];
        for (let t = from; t <= to; t++) {
          at(t, me(t));
          all.push(crew.duck((ms += 1000 / 60)));
        }
        return all;
      };
      return { crew, go, idle: (secs: number) => crew.duck((ms += 1000 * secs)) };
    };
    const end = SPEAKS.from + Math.ceil(WORDS.terran.secs * 60);

    it('8 dB down while he speaks, eased, and back as he ends', () => {
      const { go } = playing();
      expect(new Set(go(1, SPEAKS.from - 1))).toEqual(new Set([1]));
      const said = go(SPEAKS.from, end - 1);
      said.forEach((v, i) => i && expect(v).toBeLessThanOrEqual(said[i - 1]));
      expect(said[Math.floor(HUSH.down * 30)]).toBeGreaterThan(LOW + 0.1);
      expect(said[Math.ceil(HUSH.down * 60) + 1]).toBeCloseTo(LOW, 6);
      expect(said.at(-1)).toBeCloseTo(LOW, 6);
      const after = go(end, end + 60);
      after.forEach((v, i) => i && expect(v).toBeGreaterThanOrEqual(after[i - 1]));
      expect(after[Math.floor(HUSH.up * 30)]).toBeLessThan(0.9);
      expect(after[Math.ceil(HUSH.up * 60) + 1]).toBe(1);
    });

    it('back too when he is cut: a death, the barge left, a new round, the match left', () => {
      const cuts: ((p: ReturnType<typeof playing>) => unknown)[] = [
        ({ go }) => go(201, 201, t => ({ ...on(1, t), down: 1 })),
        ({ go }) => go(201, 201, t => ({ ...on(1, t), x: 0, y: 0, z: 0 })),
        ({ go }) => go(1, 1),
        ({ crew }) => crew.stop(),
      ];
      for (const cut of cuts) {
        const p = playing();
        expect(p.go(1, 200).at(-1)).toBeCloseTo(LOW, 6);
        cut(p);
        p.idle(HUSH.up);
        expect(p.idle(0.1)).toBe(1);
      }
    });

    it('not at all when his words are not heard', () => {
      expect(new Set(playing(false).go(1, 800))).toEqual(new Set([1]));
    });
  });

  it('speaks again in the next round, and no more once the match is left', () => {
    const { at, say, hush, crew } = setup();
    for (let round = 0; round < 2; round++) {
      at(1, on(1, 1));
      at(SPEAKS.from, on(1, SPEAKS.from));
      at(5000, undefined);
    }
    expect(say).toHaveBeenCalledTimes(2);
    crew.stop();
    expect(hush).toHaveBeenCalled();
  });

  it('ducks from the side a shell falls on, and has it played down while he speaks alone', () => {
    const { crew, at } = setup();
    const k = 1;
    const { from, to } = DEF.barges[k];
    at(1, on(k, 1));
    const me = on(k, 10);
    // Starboard of a hull that runs along z, then along x.
    const [hx, hz] = [Math.sign(to[0] - from[0]), Math.sign(to[2] - from[2])];
    const beside = (side: number): [number, number, number] => [
      me.x - hz * side * 9,
      0,
      me.z + hx * side * 9,
    ];
    expect(crew.burst(beside(1), true)).toBe(0);
    for (let t = 2; t <= SPEAKS.from + 10; t++) {
      at(t, on(k, t));
    }
    expect(crew.burst(beside(-1), true)).toBe(-8);
    // Another barge's: heard down too, but not ducked from.
    expect(crew.burst(beside(1), false)).toBe(-8);
    const after = SPEAKS.from + Math.ceil(WORDS.terran.secs * 60) + 5;
    for (let t = SPEAKS.from + 11; t <= after; t++) {
      at(t, on(k, t));
    }
    expect(at(after + 1, on(k, after + 1))?.bursts?.map(b => b.side)).toEqual([1, -1]);
    expect(crew.burst(beside(1), true)).toBe(0);
  });
});
