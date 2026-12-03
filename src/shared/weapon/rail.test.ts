import { describe, expect, it } from 'vitest';
import { GUN, RAILGUN, match } from '../../../test/weapon';
import type { Look, Peer } from '../../../test/weapon';
import {
  AMMO_MAX,
  DOWN_TICKS,
  GUN_COOLDOWN,
  RAIL_MAX,
  RAIL_RANGE,
  RAIL_SPEND,
  RAIL_TICKS,
  SLOW_SPEED,
  BURST,
  HEAT_MAX,
  RAIL_CAP,
  RING_COST,
  RING_R,
} from '../constants/guns';
import { HP_MAX } from '../constants/health';
import { RUN_SPEED, SNAP_EVERY } from '../constants/core';
import { SHOCK_TICKS } from '../constants/blade';
import { speedOf } from '../physics';
import { KEY } from '../types';

const { FORWARD, FIRE, SPRINT, RAIL } = KEY;

describe('the rail gun', () => {
  /**
   * n steps of `c` holding the bolt, one a tick, after two ticks for the history to see the puts;
   * `also` sends a step of each of them with no keys at each tick, so their drain runs.
   */
  const bolt = (
    m: ReturnType<typeof match>,
    c: Peer,
    n = 1,
    also: Peer[] = [],
    look: Look = {},
  ) => {
    m.ticks(SNAP_EVERY);
    for (let k = 0; k < n; k++) {
      m.send(c, RAIL | FIRE, look);
      also.forEach(o => m.send(o, 0));
      m.room.tick();
    }
  };

  it('is taken at its rack on arrival with RAIL_MAX ticks of lightning, and is in hand when wanted', () => {
    const m = match();
    m.put(m.cy, -20, 46);
    m.hold(m.cy, 1, RAIL);
    expect(m.state(m.cy)).toMatchObject({ rail: RAIL_MAX, railed: true, inRail: true, ammo: -1 });
    // With the gun too, the gun is in hand unless the rail gun is wanted.
    m.put(m.cy, 0, 0, { ...GUN, ...RAILGUN });
    m.hold(m.cy, 1, 0);
    expect(m.state(m.cy)).toMatchObject({ railed: false, wield: false });
    m.hold(m.cy, 1, RAIL);
    expect(m.state(m.cy).railed).toBe(true);
  });

  it('spends a tick of lightning each RAIL_SPEND steps held, and goes out when let go or empty', () => {
    const m = match();
    m.put(m.cy, 0, 0, RAILGUN);
    m.hold(m.cy, 30 * RAIL_SPEND, RAIL | FIRE, { yaw: 0 });
    expect(m.state(m.cy)).toMatchObject({ rail: RAIL_MAX - 30, zapping: true, shots: 0 });
    m.hold(m.cy, 1, RAIL, { yaw: 0 });
    expect(m.state(m.cy)).toMatchObject({ rail: RAIL_MAX - 30, zapping: false });
    m.put(m.cy, 0, 0, { rail: 1 });
    m.hold(m.cy, 2, RAIL | FIRE, { yaw: 0 });
    expect(m.state(m.cy)).toMatchObject({ rail: 0, zapping: false });
  });

  it('touches the first enemy on the look: 1 hp and a hit at the first touch, drained and slowed', () => {
    const m = match();
    m.put(m.cy, 0, 0, RAILGUN);
    m.put(m.bob, 10);
    m.put(m.dee, 20);
    bolt(m, m.cy, 5);
    expect(m.state(m.bob)).toMatchObject({ hp: HP_MAX - 1, slow: RAIL_TICKS });
    expect(m.state(m.dee)).toMatchObject({ hp: HP_MAX });
    // One hit for the touch, however long it is held; no ball.
    expect(m.state(m.cy)).toMatchObject({ hits: 1, rail: RAIL_MAX - Math.ceil(5 / RAIL_SPEND) });
    expect(m.room['balls']).toHaveLength(0);
  });

  it('drains 1 hp a second while it holds him, and for 3 s after it lets go', () => {
    const m = match();
    m.put(m.cy, 0, 0, RAILGUN);
    m.put(m.bob, 10);
    const hp = () => m.state(m.bob).hp;
    bolt(m, m.cy, 59, [m.bob]);
    expect(hp()).toBe(HP_MAX - 1);
    bolt(m, m.cy, 1, [m.bob]);
    expect(hp()).toBe(HP_MAX - 2);
    // Let go: 179 ticks of drain left, two more seconds of it.
    m.hold(m.bob, 200, 0);
    expect([hp(), m.state(m.bob).slow]).toEqual([HP_MAX - 4, 0]);
  });

  it('slows him under SLOW_SPEED while drained, and he runs again after', () => {
    const m = match();
    m.put(m.cy, 0, 0, RAILGUN);
    m.put(m.bob, 10, 0, { hp: HP_MAX });
    bolt(m, m.cy);
    m.hold(m.bob, 60, FORWARD | SPRINT, { yaw: Math.PI });
    expect(speedOf(m.state(m.bob))).toBeLessThanOrEqual(SLOW_SPEED + 1e-6);
    m.hold(m.bob, RAIL_TICKS, FORWARD, { yaw: Math.PI });
    expect(speedOf(m.state(m.bob))).toBeCloseTo(RUN_SPEED, 3);
  });

  it('stops at a brush and at RAIL_RANGE, and passes over a teammate to the enemy behind', () => {
    const m = match();
    m.put(m.cy, 25, 0, RAILGUN);
    m.put(m.bob, 35);
    bolt(m, m.cy);
    expect(m.state(m.bob).hp).toBe(HP_MAX);
    m.put(m.cy, -10, 0, RAILGUN);
    m.put(m.bob, -10 + RAIL_RANGE + 1);
    bolt(m, m.cy);
    expect(m.state(m.bob).hp).toBe(HP_MAX);
    m.put(m.cy, 0, 0, RAILGUN);
    m.put(m.ann, 5);
    m.put(m.bob, 10);
    bolt(m, m.cy);
    expect([m.state(m.ann).hp, m.state(m.bob).hp]).toEqual([HP_MAX, HP_MAX - 1]);
  });

  it('disintegrates a foe it puts down: fried, the drain over, his own rail gun gone', () => {
    const m = match();
    m.put(m.cy, 0, 0, RAILGUN);
    m.put(m.bob, 10, 0, { hp: 1, rail: 4, railed: true });
    bolt(m, m.cy);
    expect(m.state(m.bob)).toMatchObject({
      hp: 0,
      down: DOWN_TICKS,
      slow: 0,
      rail: -1,
      fried: true,
    });
    m.ticks(SNAP_EVERY);
    expect(m.snap(m.ann).players.find(p => p.id === 1)).toMatchObject({ fried: true });
    // Back up, he is whole again.
    m.hold(m.bob, DOWN_TICKS + 1, 0);
    expect(m.state(m.bob)).toMatchObject({ down: 0, fried: false });
  });

  it('does not disintegrate one it does not put down', () => {
    const m = match();
    m.put(m.cy, 0, 0, RAILGUN);
    m.put(m.bob, 10, 0, { hp: 3 });
    bolt(m, m.cy);
    expect(m.state(m.bob).fried).toBe(false);
  });
});

describe('the rail gun’s ring', () => {
  const { SPECIAL } = KEY;
  /** One G of `c` with the rail gun in hand, after two ticks for the history to see the puts. */
  const ring = (m: ReturnType<typeof match>, c: Peer) => {
    m.ticks(SNAP_EVERY);
    m.send(c, RAIL | SPECIAL);
    m.room.tick();
  };

  it('shocks and drains every enemy within RING_R, thrown out of it, and overheats the gun', () => {
    const m = match();
    m.put(m.cy, 0, 0, RAILGUN);
    m.put(m.bob, 2, 2.5);
    m.put(m.dee, 0, -RING_R - 1);
    m.put(m.ann, 2, 0);
    ring(m, m.cy);
    const bob = m.state(m.bob);
    expect(bob).toMatchObject({ hp: HP_MAX - 1, slow: RAIL_TICKS, stun: SHOCK_TICKS, zap: true });
    expect([Math.sign(bob.vx), Math.sign(bob.vz)]).toEqual([1, 1]);
    expect(m.state(m.dee)).toMatchObject({ hp: HP_MAX, slow: 0, stun: 0 });
    expect(m.state(m.ann)).toMatchObject({ hp: HP_MAX, stun: 0 });
    expect(m.state(m.cy)).toMatchObject({
      rail: RAIL_MAX - RING_COST,
      cap: RAIL_CAP - RING_COST,
      heat: HEAT_MAX,
      hot: true,
      hits: 1,
      shots: 1,
    });
    // He is drained on as by the bolt: 1 hp more a second.
    m.hold(m.bob, 60, 0);
    expect(m.state(m.bob).hp).toBe(HP_MAX - 2);
  });

  it('does not go through a wall, nor fire again before the gun has cooled', () => {
    const m = match();
    m.put(m.cy, 27, 0, RAILGUN);
    m.put(m.bob, 31);
    ring(m, m.cy);
    expect(m.state(m.bob)).toMatchObject({ hp: HP_MAX, slow: 0 });
    m.put(m.bob, 24);
    ring(m, m.cy);
    expect(m.state(m.bob).hp).toBe(HP_MAX);
    expect(m.state(m.cy).rail).toBe(RAIL_MAX - RING_COST);
    // Cooled after HEAT_MAX steps, it rings again.
    m.hold(m.cy, HEAT_MAX, RAIL);
    ring(m, m.cy);
    expect(m.state(m.bob).hp).toBe(HP_MAX - 1);
  });

  it('needs RING_COST in the capsule', () => {
    const m = match();
    m.put(m.cy, 0, 0, { ...RAILGUN, cap: RING_COST - 1 });
    m.put(m.bob, 3);
    ring(m, m.cy);
    expect(m.state(m.bob).hp).toBe(HP_MAX);
    expect(m.state(m.cy).hot).toBe(false);
  });
});

describe('the pistol’s burst', () => {
  const { SPECIAL } = KEY;
  /** The step indices, of n inputs of `c` one a tick, that fired a shot; `keys(k)` is the k-th input's keys. */
  const shots = (m: ReturnType<typeof match>, c: Peer, n: number, keys: (k: number) => number) => {
    const at: number[] = [];
    for (let k = 0; k < n; k++) {
      const s = m.state(c).shots;
      m.hold(c, 1, keys(k));
      if (m.state(c).shots !== s) {
        at.push(k);
      }
    }
    return at;
  };

  it('fires BURST plain shots on one G, half the cooldown apart, then waits twice the cooldown', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    m.put(m.bob, 10);
    m.ticks(SNAP_EVERY);
    const gap = Math.ceil(GUN_COOLDOWN / 2);
    // G again on every step: a new burst only once the last one's cooldown has run.
    const at = shots(m, m.cy, 2 * gap + 2 * GUN_COOLDOWN + 2, () => SPECIAL);
    expect(at).toEqual([0, gap, 2 * gap, 2 * gap + 2 * GUN_COOLDOWN]);
    expect(BURST).toBe(3);
    expect(m.state(m.cy)).toMatchObject({ ammo: AMMO_MAX - 4, burst: BURST - 1 });
    m.land();
    // Each ball is a plain one: 1 hp apiece.
    expect(m.state(m.bob).hp).toBe(HP_MAX - 4);
  });

  it('runs out with the battery, and does not start during a charge', () => {
    const m = match();
    m.put(m.cy, 0, 0, { ...GUN, mag: 2 });
    expect(shots(m, m.cy, 12, k => (k ? 0 : SPECIAL))).toEqual([0, Math.ceil(GUN_COOLDOWN / 2)]);
    expect(m.state(m.cy)).toMatchObject({ mag: 0, burst: 0 });
    m.put(m.cy, 0, 0, GUN);
    // FIRE held charges; G meanwhile fires nothing, and the release fires the charged ball.
    expect(shots(m, m.cy, 20, k => (k < 19 ? FIRE | (k == 10 ? SPECIAL : 0) : 0))).toEqual([19]);
  });

  it('is the pistol’s alone: G with the katana or bare hands fires no ball', () => {
    const m = match();
    m.put(m.cy, 0, 0, { ammo: -1 });
    expect(shots(m, m.cy, 10, k => (k ? 0 : SPECIAL))).toEqual([]);
  });
});
