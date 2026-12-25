// The storm as the client tells it from the snapshots (track.ts), against the room's own Throne where
// it can: each bolt told falls once, one taken back never does, his rise sends one shock wave.
import { describe, expect, it } from 'vitest';
import { RISE, RISE_SHOCK, WARN } from '../../../shared/boss/acts';
import { ACT, PHASE } from '../../../shared/boss/data';
import { WHOLE } from '../../../shared/boss/stones';
import type { BossState, Strike } from '../../../shared/types';
import { FALLS_MAX } from './data';
import { createTrack, ran } from './track';

const HIM = 7;
const boss = (o: Partial<BossState> = {}): BossState => ({
  phase: PHASE.STORM,
  wave: 3,
  left: 0,
  hp: 200,
  act: ACT.CAST,
  t: 0,
  foe: -1,
  strikes: [],
  stones: WHOLE,
  bursts: [],
  ...o,
});
const snap = (tick: number, b: BossState | undefined, over = false) => ({
  tick: tick & 0xffff,
  over,
  boss: b,
  players: [{ id: HIM, x: 1, y: 0, z: -3 }],
});
const at = (x: number, t: number): Strike => ({ x, y: 0, z: 8, t });

/** Plays bolts `[x, the tick it falls at]` in snapshots each `every` ticks from `from`, 4 frames a snapshot. */
const play = (
  track: ReturnType<typeof createTrack>,
  bolts: [number, number][],
  every = 2,
  from = 0,
) => {
  for (let k = 0; k <= 160; k += every) {
    const strikes = bolts.filter(b => b[1] > k && b[1] - k <= WARN).map(([x, f]) => at(x, f - k));
    const s = snap(from + k, boss({ strikes }));
    for (let f = 0; f < 4; f++) {
      track.see(s, HIM, 10 + k / 60 + f / 240);
    }
  }
};

describe('the storm told by the snapshots', () => {
  it.each([2, 6, 20])(
    'lets each bolt fall once, where it was told, a snapshot each %i ticks',
    every => {
      const track = createTrack();
      // Two at once, one more, and two on one spot half a second apart (the hunting bolts).
      play(
        track,
        [
          [1, 70],
          [2, 70],
          [3, 91],
          [4, 80],
          [4, 110],
        ],
        every,
      );
      expect(track.falls.map(f => f.x).sort()).toEqual([1, 2, 3, 4, 4]);
      expect(track.marks()).toEqual([]);
      expect(new Set(track.falls.map(f => f.n)).size).toBe(5);
    },
  );

  it('counts the ticks over the wrap of the u16', () => {
    const track = createTrack();
    play(track, [[1, 70]], 2, 0xffff - 41);
    expect(track.falls).toHaveLength(1);
  });

  it('drops without a bolt those that go before their time, the match over, or the fight gone', () => {
    const track = createTrack();
    track.see(snap(0, boss({ strikes: [at(1, 40)] })), HIM, 0);
    expect(track.marks()).toHaveLength(1);
    // A new match took it back.
    track.see(snap(2, boss({ phase: PHASE.THRONE })), HIM, 0.03);
    expect(track.marks()).toEqual([]);
    track.see(snap(4, boss({ strikes: [at(1, 1)] })), HIM, 0.06);
    track.see(snap(6, boss({ strikes: [at(1, 1)] }), true), HIM, 0.1);
    expect(track.marks()).toEqual([]);
    track.see(snap(8, boss({ strikes: [at(1, 1)] })), HIM, 0.13);
    track.see(undefined, HIM, 0.16);
    expect(track.marks()).toEqual([]);
    expect(track.falls).toEqual([]);
  });

  it('lets the bolts told fall in the phase after, as the room does', () => {
    const track = createTrack();
    track.see(snap(0, boss({ strikes: [at(1, 2)] })), HIM, 0);
    track.see(snap(2, boss({ phase: PHASE.SHELL, act: ACT.RISE, t: RISE })), HIM, 0.03);
    expect(track.falls).toHaveLength(1);
  });

  it('runs a mark from 0 as it is told to 1 as it falls', () => {
    const track = createTrack();
    track.see(snap(0, boss({ strikes: [at(1, WARN)] })), HIM, 5);
    const [m] = track.marks();
    expect(ran(m, 5)).toBeCloseTo(0);
    expect(ran(m, 5 + WARN / 120)).toBeCloseTo(0.5);
    expect(ran(m, 5 + WARN / 60)).toBeCloseTo(1);
    expect(ran(m, 9)).toBe(1);
  });

  it('keeps the last FALLS_MAX falls', () => {
    const track = createTrack();
    for (let k = 0; k < FALLS_MAX + 5; k++) {
      track.see(snap(4 * k, boss({ strikes: [at(k, 1)] })), HIM, k);
      track.see(snap(4 * k + 2, boss()), HIM, k + 0.5);
    }
    expect(track.falls).toHaveLength(FALLS_MAX);
  });
});

describe('the shock wave of his rise', () => {
  it.each([
    [PHASE.SABER, RISE, RISE_SHOCK],
    [PHASE.SHELL, RISE, RISE_SHOCK],
  ])(
    'leaves once in phase %i, within 3 ticks of the rule, from where he stands',
    (phase, all, due) => {
      const track = createTrack();
      const left: number[] = [];
      let last = track.wave.at;
      for (let t = all; t > 0; t -= 2) {
        // The wire's time, rounded up to 4 ticks (protocol/boss.ts).
        const b = boss({ phase, act: ACT.RISE, t: 4 * Math.ceil(t / 4) });
        track.see(snap(all - t, b), HIM, 100 - t / 60);
        if (track.wave.at !== last) {
          last = track.wave.at;
          left.push(t);
        }
      }
      expect(left).toHaveLength(1);
      expect(Math.abs(left[0] - due)).toBeLessThanOrEqual(3);
      expect(track.wave).toMatchObject({ x: 1, y: 0, z: -3 });
    },
  );
});
