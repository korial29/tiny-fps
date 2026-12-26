import { describe, expect, it } from 'vitest';
import { EAST, SWORD, match, swing } from '../../../test/weapon';
import {
  LOCK_CALM,
  LOCK_GAP,
  LOCK_HP,
  LOCK_KNOCK,
  LOCK_REST,
  LOCK_TICKS,
  CUTS,
} from '../constants/blade';
import { GLORY_DASH, HP_MAX } from '../constants/health';
import { SNAP_EVERY, TICK_HZ } from '../constants/core';
import { CUT, KEY } from '../types';

const { FORWARD, LEFT, RIGHT, BACK, FIRE, SPRINT } = KEY;

describe('a saber lock', () => {
  it('lasts 2 s (the user, 2026-12-11: 5 s → 2 s, #715)', () => {
    expect(LOCK_TICKS / TICK_HZ).toBe(2);
  });

  const WEST = Math.PI / 2;
  /**
   * Cy (red, at 0 facing east) and Bob (blue, 2 m east facing west) both thrust on the same ticks,
   * to the strike: the blades lock. Returns the match.
   */
  const lock = (apart = 2) => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, apart, 0, { ...SWORD, yaw: WEST });
    m.ticks(SNAP_EVERY);
    for (let k = 0; k <= CUTS[CUT.THRUST].strike; k++) {
      m.send(m.cy, k ? FORWARD : FIRE | FORWARD);
      m.send(m.bob, k ? FORWARD : FIRE | FORWARD, { yaw: WEST });
      m.ticks(1);
    }
    return m;
  };
  /** n steps of each, Cy's keys and Bob's. */
  const both = (
    m: ReturnType<typeof match>,
    n: number,
    cy: (k: number) => number,
    bob: (k: number) => number,
  ) => {
    for (let k = 0; k < n; k++) {
      m.send(m.cy, cy(k));
      m.send(m.bob, bob(k), { yaw: WEST });
      m.ticks(1);
    }
  };

  it('locks the blades when two foes face to face strike at the same time: no cut lands', () => {
    const m = lock();
    for (const [c, foe] of [
      [m.cy, 1],
      [m.bob, 2],
    ] as const) {
      expect(m.state(c)).toMatchObject({ foe, hp: HP_MAX, swing: 0, wield: true });
      expect(m.state(c).lock).toBeGreaterThan(LOCK_TICKS - 5);
    }
    expect([m.state(m.cy).hits, m.state(m.bob).hits]).toEqual([0, 0]);
    // It is in the snapshot.
    m.ticks(SNAP_EVERY);
    expect(m.snap(m.ann).players.find(p => p.id === 2)).toMatchObject({ foe: 1 });
  });

  it('brings the two chest to chest, LOCK_GAP apart, each half the way', () => {
    const m = lock(3);
    // Both cuts step in (stepIn()), so they lock nearer than they started.
    expect(m.state(m.bob).x - m.state(m.cy).x).toBeGreaterThan(LOCK_GAP + 0.2);
    const mid = (m.state(m.cy).x + m.state(m.bob).x) / 2;
    both(
      m,
      GLORY_DASH + 2,
      () => 0,
      () => 0,
    );
    const [a, b] = [m.state(m.cy), m.state(m.bob)];
    expect(b.x - a.x).toBeCloseTo(LOCK_GAP, 1);
    expect((a.x + b.x) / 2).toBeCloseTo(mid, 1);
    expect([a.vx, a.vz, b.vx, b.vz]).toEqual([0, 0, 0, 0]);
  });

  it('holds both where they stand: the keys do not move them', () => {
    const m = lock();
    both(
      m,
      GLORY_DASH + 2,
      () => 0,
      () => 0,
    );
    const [x, z] = [m.state(m.cy).x, m.state(m.cy).z];
    both(
      m,
      20,
      () => FORWARD | SPRINT,
      () => FORWARD,
    );
    expect([m.state(m.cy).x, m.state(m.cy).z]).toEqual([x, z]);
  });

  it('is won by the faster clicker once LOCK_TICKS are up: the other takes LOCK_HP and the shock', () => {
    const m = lock();
    // Cy taps every other step, Bob every fourth: far ahead, he still has to last it out.
    const tap = (n: number) =>
      both(
        m,
        n,
        k => (k % 2 ? 0 : FIRE),
        k => (k % 4 ? 0 : FIRE),
      );
    tap(LOCK_TICKS - 10);
    expect([m.state(m.cy).lock, m.state(m.bob).lock]).not.toContain(0);
    expect(m.state(m.bob).hp).toBe(HP_MAX);
    tap(12);
    expect(m.state(m.cy)).toMatchObject({ lock: 0, hp: HP_MAX, hits: 1 });
    expect(m.state(m.bob)).toMatchObject({ lock: 0, hp: HP_MAX - LOCK_HP, zap: true });
    expect(m.state(m.bob).stun).toBeGreaterThan(0);
    // Thrown back along Cy's look, east.
    expect(m.state(m.bob).vx).toBeGreaterThan(0);
  });

  it('kills a loser too weak for LOCK_HP', () => {
    const m = lock();
    m.state(m.bob).hp = LOCK_HP;
    both(
      m,
      LOCK_TICKS,
      k => (k % 2 ? 0 : FIRE),
      () => 0,
    );
    expect(m.state(m.bob).down).toBeGreaterThan(0);
  });

  it('counts a press, not a held button: holding FIRE wins nothing', () => {
    const m = lock();
    both(
      m,
      LOCK_TICKS,
      () => FIRE,
      k => (k % 2 ? 0 : FIRE),
    );
    expect([m.state(m.cy).hp, m.state(m.bob).hp]).toEqual([HP_MAX - LOCK_HP, HP_MAX]);
  });

  it('lets no one step out, whatever the keys', () => {
    for (const key of [LEFT, RIGHT, BACK, KEY.DASH, KEY.JUMP, KEY.SPECIAL]) {
      const m = lock();
      both(
        m,
        GLORY_DASH + 2,
        () => key,
        () => 0,
      );
      const { x, z } = m.state(m.cy);
      both(
        m,
        60,
        () => key,
        () => 0,
      );
      expect(m.state(m.cy)).toMatchObject({ x, z });
      expect(m.state(m.cy).lock).toBeGreaterThan(0);
      expect(m.state(m.bob).lock).toBeGreaterThan(0);
    }
  });

  it('throws them violently apart, unharmed, when they clicked as many times', () => {
    const m = lock();
    both(
      m,
      LOCK_TICKS,
      k => (k % 8 == 4 ? FIRE : 0),
      k => (k % 8 == 4 ? FIRE : 0),
    );
    expect([m.state(m.cy).lock, m.state(m.bob).lock]).toEqual([0, 0]);
    expect([m.state(m.cy).hp, m.state(m.bob).hp]).toEqual([HP_MAX, HP_MAX]);
    expect(m.state(m.cy).vx).toBeLessThan(-LOCK_KNOCK / 2);
    expect(m.state(m.bob).vx).toBeGreaterThan(LOCK_KNOCK / 2);
  });

  it('does not lock a cut on a foe who is not cutting, nor on one who is not facing him', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 2, 0, { ...SWORD, yaw: WEST });
    swing(m, m.cy, FORWARD);
    expect([m.state(m.cy).lock ?? 0, m.state(m.bob).hp]).toEqual([0, HP_MAX - CUTS[CUT.THRUST].hp]);
    // Bob cuts at the same time but faces away.
    const n = match();
    n.put(n.cy, 0, 0, SWORD);
    n.put(n.bob, 2, 0, { ...SWORD, yaw: EAST });
    n.ticks(SNAP_EVERY);
    for (let k = 0; k <= CUTS[CUT.THRUST].strike; k++) {
      n.send(n.cy, k ? FORWARD : FIRE | FORWARD);
      n.send(n.bob, k ? FORWARD : FIRE | FORWARD);
      n.ticks(1);
    }
    expect(n.state(n.cy).lock ?? 0).toBe(0);
    expect(n.state(n.bob).hp).toBe(HP_MAX - CUTS[CUT.THRUST].hp);
  });

  it('ends when the other goes down or leaves', () => {
    const m = lock();
    m.room.disconnect(m.bob);
    both(
      m,
      1,
      () => 0,
      () => 0,
    );
    expect(m.state(m.cy).lock).toBe(0);
  });
  describe('then a rest (the user, 2026-12-18: locks in a loop, a blow at once at their end)', () => {
    /** A lock settled as a tie: both thrown apart, both resting. */
    const settled = () => {
      const m = lock();
      both(
        m,
        LOCK_TICKS,
        () => 0,
        () => 0,
      );
      expect([m.state(m.cy).lock, m.state(m.bob).lock]).toEqual([0, 0]);
      return m;
    };
    /** Stands them face to face again, 2 m apart, at rest, and has both thrust on the same ticks. */
    const thrust = (m: ReturnType<typeof match>) => {
      Object.assign(m.state(m.cy), { x: 0, z: 0, vx: 0, vz: 0, stun: 0, yaw: EAST });
      Object.assign(m.state(m.bob), { x: 2, z: 0, vx: 0, vz: 0, stun: 0, yaw: WEST });
      m.ticks(SNAP_EVERY);
      for (let k = 0; k <= CUTS[CUT.THRUST].strike; k++) {
        m.send(m.cy, k ? FORWARD : FIRE | FORWARD);
        m.send(m.bob, k ? FORWARD : FIRE | FORWARD, { yaw: WEST });
        m.ticks(1);
      }
    };

    it('lasts 4 s, its first 2 s without a blow', () => {
      expect([LOCK_REST / TICK_HZ, LOCK_CALM / TICK_HZ]).toEqual([4, 2]);
    });

    it('gives both sides LOCK_REST, winner and loser alike, and the snapshot carries it', () => {
      const m = lock();
      both(
        m,
        LOCK_TICKS + 1,
        k => (k % 2 ? 0 : FIRE),
        () => 0,
      );
      expect(m.state(m.cy).rest).toBeGreaterThan(LOCK_REST - 5);
      expect(m.state(m.bob).rest).toBeGreaterThan(LOCK_REST - 5);
      m.ticks(SNAP_EVERY);
      const rest = m.snap(m.ann).players.find(p => p.id === 1)?.rest ?? 0;
      expect(rest).toBeGreaterThan(LOCK_REST - 10);
    });

    it('stops the hands for LOCK_CALM ticks: FIRE held starts no cut until then', () => {
      const m = settled();
      const calm = LOCK_REST - LOCK_CALM;
      // Each side's own rest: Bob's steps come one tick after Cy's.
      while ([m.cy, m.bob].some(c => (m.state(c).rest ?? 0) >= calm)) {
        const rests = [m.cy, m.bob].map(c => m.state(c).rest ?? 0);
        both(
          m,
          1,
          () => FIRE,
          () => FIRE,
        );
        [m.cy, m.bob].forEach((c, k) => {
          if (rests[k] > calm + 1) {
            expect(m.state(c).swing).toBe(0);
          }
        });
      }
      expect([m.state(m.cy).swing, m.state(m.bob).swing].every(s => (s ?? 0) > 0)).toBe(true);
    });

    it('locks no blades again until it is over: the crossing cuts hit', () => {
      const m = settled();
      both(
        m,
        LOCK_CALM,
        () => 0,
        () => 0,
      );
      thrust(m);
      expect([m.state(m.cy).lock, m.state(m.bob).lock]).toEqual([0, 0]);
      expect(m.state(m.bob).hp).toBe(HP_MAX - CUTS[CUT.THRUST].hp);
      // Once it is over, two crossing cuts lock again.
      const n = settled();
      both(
        n,
        LOCK_REST,
        () => 0,
        () => 0,
      );
      thrust(n);
      expect(n.state(n.cy).lock).toBeGreaterThan(0);
    });
  });
});
