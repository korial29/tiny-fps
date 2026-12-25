// The balls of energy (boss/orbs.ts) and the attacks they come in (boss/attack.ts): the same on both
// sides of the wire at any age, whole gaps to stand in at 8 m, none left once he gathers; and the
// stones of the shell (boss/stones.ts).
import { describe, expect, it } from 'vitest';
import { PLAYER_R, TICK_HZ } from '../constants/core';
import { decodeSnapshot } from '../protocol/decode';
import { encodeSnapshot } from '../protocol/encode';
import type { BossState, Burst } from '../types';
import { IDLE } from '../../../test/teams';
import { player } from '../../../test/snapshot';
import { DIE_OUT, ORB_R, SEQUENCE, SEQUENCE_LOW } from './acts';
import { attack, barrage, patternsOf, thrown } from './attack';
import { ACT, PHASE } from './data';
import { BURST, bornAt, burst, lifeOf, orbsOf } from './orbs';
import { STONES, WHOLE, stoneAt, struckStone } from './stones';

const O = [0, 0, -3] as const;
const KINDS = [BURST.SPIRAL, BURST.RING, BURST.FAN, BURST.WAVE];

/** A snapshot of `tick` with these bursts, sent and read back. */
const sent = (tick: number, bursts: Burst[]): Burst[] => {
  const boss: BossState = {
    phase: PHASE.SHELL,
    wave: 3,
    left: 0,
    hp: 100,
    act: ACT.ORBS,
    t: 60,
    foe: 0,
    strikes: [],
    stones: WHOLE,
    bursts,
  };
  return decodeSnapshot(encodeSnapshot({ tick, players: [player(0)], ...IDLE, boss }))!.boss!
    .bursts;
};

describe('orbsOf', () => {
  it('has no state, whatever it writes into', () => {
    for (const kind of KINDS) {
      const b = burst(kind, 1.234, 0.05, 77);
      const first = orbsOf(b, 71.5, O);
      const out = orbsOf(b, 20, O);
      orbsOf(b, 71.5, O, out);
      expect(out).toEqual(first);
    }
  });

  it('gives the client the room’s balls, bit for bit, and one birth in every snapshot', () => {
    for (const kind of KINDS) {
      const b = burst(kind, -2.71, 0.0731, 200 + kind);
      const born = 65530;
      for (const age of [0, 1, 37, 150]) {
        const tick = (born + age) & 0xffff;
        const [back] = sent(tick, [{ ...b, t: age }]);
        expect(bornAt(tick, back)).toBe(born);
        expect(orbsOf(back, back.t, O)).toEqual(orbsOf(b, age, O));
      }
    }
  });

  it('moves each ball evenly, at a speed a runner reads', () => {
    for (const kind of KINDS) {
      const b = burst(kind, 0, 0, 1);
      for (let t = 40; t < lifeOf(kind) - 1; t += 7) {
        const [p, q] = [orbsOf(b, t, O), orbsOf(b, t + 1, O)];
        p.forEach((o, i) => {
          if (o.s >= 1 && q[i].s >= 1) {
            const v = Math.hypot(q[i].x - o.x, q[i].z - o.z) * TICK_HZ;
            expect(v).toBeLessThan(9);
          }
        });
      }
    }
  });
});

describe('the patterns', () => {
  /** The widest free arc, in metres, between the balls as they cross 8 m, at any tick. */
  const gapAt8 = (b: Burst, t: number): number => {
    const near = orbsOf(b, t, O)
      .filter(o => o.s >= 1 && Math.abs(Math.hypot(o.x - O[0], o.z - O[2]) - 8) < ORB_R + PLAYER_R)
      .map(o => Math.atan2(o.x - O[0], o.z - O[2]))
      .sort((a, c) => a - c);
    const all = near.map((a, i) => (i ? a - near[i - 1] : a + 2 * Math.PI - near.at(-1)!));
    return near.length ? Math.max(...all) * 8 - 2 * ORB_R : Infinity;
  };

  it.each([BURST.SPIRAL, BURST.RING, BURST.FAN])(
    'leave a gap of 2.4 m or more at 8 m, all the way: kind %i',
    kind => {
      const b = burst(kind, 0.4, 0, 3);
      for (let t = 0; t < lifeOf(kind); t++) {
        expect(gapAt8(b, t)).toBeGreaterThanOrEqual(2.4);
      }
    },
  );

  it('leaves the waves no gap but over them: under a jump', () => {
    for (const o of orbsOf(burst(BURST.WAVE, 0, 0, 0), 80, O)) {
      expect(o.y - O[1] + ORB_R).toBeLessThan(0.9);
    }
  });

  it('never start twice alike, and hold the fans when a red is out of the others’ reach', () => {
    let last = -1;
    for (let a = 0; a < 60; a++) {
      const n = a % 2 ? SEQUENCE : SEQUENCE_LOW;
      const p = patternsOf(9, a, n, last, true);
      expect(new Set(p).size).toBe(n);
      expect(p[0]).not.toBe(last);
      expect(p).toContain(BURST.FAN);
      [last] = p;
    }
  });

  it('are all gone DIE_OUT after the attack', () => {
    const s = barrage();
    for (let a = 0; a < 40; a++) {
      const long = attack(s, 5, a % 2 ? SEQUENCE : SEQUENCE_LOW, false);
      const last = Math.max(...s.shots.map(shot => shot.at + lifeOf(shot.kind)));
      expect(last).toBeLessThanOrEqual(long + DIE_OUT);
      expect(long / TICK_HZ).toBeLessThan(16);
    }
  });

  it('come at a red up on a gallery at his chest', () => {
    const q = { x: 21, y: 2.2, z: 4 };
    const b = thrown(barrage(), { at: 0, kind: BURST.FAN, k: 0, seed: 1, off: 0 }, O, q);
    let least = Infinity;
    for (let t = 30; t < lifeOf(BURST.FAN); t++) {
      for (const o of orbsOf(b, t, O)) {
        least = Math.min(least, Math.hypot(o.x - q.x, o.y - q.y - 1.1, o.z - q.z));
      }
    }
    expect(least).toBeLessThan(0.2);
  });
});

describe('the stones', () => {
  it('are 24, apart, and turn without a jump as the snapshots’ tick wraps', () => {
    expect(STONES).toBe(24);
    expect(WHOLE).toBe(0xffffff);
    for (let k = 0; k < STONES; k++) {
      const [a, b] = [stoneAt(k, 65536), stoneAt(k, 0)];
      expect(Math.cos(a.yaw - b.yaw)).toBeCloseTo(1, 9);
    }
  });

  it('break on the side of the shot, one after the other', () => {
    let stones = WHOLE;
    for (let n = 0; n < 5; n++) {
      const k = struckStone(stones, 1, 500);
      expect(Math.cos(stoneAt(k, 500).yaw - 1)).toBeGreaterThan(0.7);
      stones &= ~(1 << k);
    }
    expect(struckStone(0, 1, 500)).toBe(-1);
  });
});
