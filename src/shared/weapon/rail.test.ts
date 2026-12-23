import { RESPAWN_DOWN } from '../respawn/data';
import { describe, expect, it } from 'vitest';
import { GUN, RAILGUN, chest, match } from '../../../test/weapon';
import type { Look, Peer } from '../../../test/weapon';
import {
  AMMO_MAX,
  DOWN_TICKS,
  GUN_COOLDOWN,
  RAIL_MAX,
  RAIL_RANGE,
  RAIL_SPEND,
  RAIL_TICKS,
  BURST,
  BURST_GAP,
  HEAT_MAX,
  RAIL_CAP,
  RING_COST,
  RING_R,
  PLASMA_HP,
} from '../constants/guns';
import { HP_MAX } from '../constants/health';
import { PLAYER_R, SNAP_EVERY, TICK_HZ } from '../constants/core';
import { SHOCK_TICKS } from '../constants/blade';
import { LINK_GRACE } from '../tesla/link';
import { KEY, TEX } from '../types';
import { EAST, at, yard } from '../../../test/yard';
import { beam } from '../rail';
import { build } from '../world';
import type { Brush } from '../world';

const { FIRE, RAIL } = KEY;

describe('the rail gun’s seeking bolt (the user, 2026-12-12)', () => {
  /** The yard's ground and, with `wall`, a wall x 18 to 18.2 whose edge is z 0.4, beside the look. */
  const ground = (wall = false) =>
    build({
      ...yard.def,
      brushes: [
        yard.def.brushes[0],
        ...(wall
          ? [{ min: [18, 0, 0.4], max: [18.2, 4, 5], top: TEX.STEEL, side: TEX.STEEL } as Brush]
          : []),
      ],
    });
  /** The shooter at the origin looking east (+x), level, and a foe at (x, z). */
  const shoot = (w: ReturnType<typeof ground>, ...foes: [number, number][]) =>
    beam(
      w,
      at(0, 0, EAST, 0, w).p,
      foes.map(([x, z], i) => ({ ...at(x, z, EAST, 0, w).p, id: 10 + i })),
    );

  it('holds a foe 0.5 m beside the look at 20 m, ending on his body', () => {
    const b = shoot(ground(), [20, PLAYER_R + 0.5]);
    expect(b.hit?.id).toBe(10);
    expect(b.t).toBeCloseTo(20, 1);
    expect(b.at![2]).toBeCloseTo(0.5, 5);
  });

  it('misses the same foe at 2 m, where the margin is smaller', () => {
    expect(shoot(ground(), [2, PLAYER_R + 0.5]).hit).toBeUndefined();
  });

  it('does not hold a foe in the margin behind a wall’s edge', () => {
    const b = shoot(ground(true), [20, PLAYER_R + 0.5]);
    expect(b.hit).toBeUndefined();
    expect(b.t).toBe(RAIL_RANGE);
  });

  it('prefers a foe the look enters to a nearer one only near it', () => {
    expect(shoot(ground(), [10, PLAYER_R + 0.35]).hit?.id).toBe(10);
    expect(shoot(ground(), [10, PLAYER_R + 0.35], [20, 0]).hit?.id).toBe(11);
  });

  it('keeps the thin look without seeking', () => {
    const w = ground();
    const foe = { ...at(20, PLAYER_R + 0.5, EAST, 0, w).p, id: 10 };
    expect(beam(w, at(0, 0, EAST, 0, w).p, [foe], RAIL_RANGE, [0, 0], false).hit).toBeUndefined();
  });
});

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

  it('hurts the first enemy on the look the faster the longer it holds him, with no shock nor slow', () => {
    const m = match();
    m.put(m.cy, 0, 0, RAILGUN);
    m.put(m.bob, 10);
    m.put(m.dee, 20);
    const at: number[] = [];
    for (let k = 1; k <= HEAT_MAX && !m.state(m.bob).down; k++) {
      const was = m.state(m.bob).hp;
      bolt(m, m.cy, 1, [], chest(10));
      const now = m.state(m.bob);
      if (now.hp < was) {
        at.push(k);
      }
      expect(now).toMatchObject({ slow: 0, stun: 0 });
    }
    // Down before the gun overheats, each hp sooner after the last than the one before.
    expect(at).toHaveLength(HP_MAX);
    expect(at[7] - at[6]).toBeLessThan(at[1] - at[0]);
    expect(at[7]).toBeLessThan(HEAT_MAX);
    expect(at[7]).toBeGreaterThan(45);
    expect(m.state(m.dee).hp).toBe(HP_MAX);
    expect(m.state(m.cy).hits).toBe(HP_MAX);
  });

  it('hurts him no more once it lets go, and starts weak again', () => {
    const m = match();
    m.put(m.cy, 0, 0, RAILGUN);
    m.put(m.bob, 10);
    bolt(m, m.cy, 40, [], chest(10));
    const hp = m.state(m.bob).hp;
    m.hold(m.bob, 200, 0);
    m.ticks(LINK_GRACE + 1);
    expect(m.state(m.bob).hp).toBe(hp);
    bolt(m, m.cy, 8, [], chest(10));
    expect(m.state(m.bob).hp).toBe(hp);
  });

  it('stops at a brush and at RAIL_RANGE, and passes over a teammate to the enemy behind', () => {
    const m = match();
    m.put(m.cy, 25, 0, RAILGUN);
    m.put(m.bob, 35);
    bolt(m, m.cy, 30);
    expect(m.state(m.bob).hp).toBe(HP_MAX);
    m.put(m.cy, -10, 0, RAILGUN);
    m.put(m.bob, -10 + RAIL_RANGE + 1);
    bolt(m, m.cy, 30);
    expect(m.state(m.bob).hp).toBe(HP_MAX);
    m.put(m.cy, 0, 0, RAILGUN);
    m.put(m.ann, 5);
    m.put(m.bob, 10);
    bolt(m, m.cy, 15, [], chest(10));
    expect([m.state(m.ann).hp, m.state(m.bob).hp]).toEqual([HP_MAX, HP_MAX - 1]);
  });

  it('disintegrates a foe it puts down: fried, the drain over, his own rail gun gone', () => {
    const m = match();
    m.put(m.cy, 0, 0, RAILGUN);
    m.put(m.bob, 10, 0, { hp: 1, rail: 4, railed: true });
    bolt(m, m.cy, 30);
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
    m.hold(m.bob, RESPAWN_DOWN * TICK_HZ + 1, 0);
    expect(m.state(m.bob)).toMatchObject({ down: 0, fried: false });
  });

  it('does not disintegrate one it does not put down', () => {
    const m = match();
    m.put(m.cy, 0, 0, RAILGUN);
    m.put(m.bob, 10, 0, { hp: 3 });
    bolt(m, m.cy, 20, [], chest(10));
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
    // He is electrocuted on: 1 hp more a second.
    m.hold(m.bob, 60, 0);
    expect(m.state(m.bob).hp).toBe(HP_MAX - 2);
    // Thrown over a metre, the slowing not holding him back.
    const now = m.state(m.bob);
    expect(Math.hypot(now.x - 2, now.z - 2.5)).toBeGreaterThan(1);
  });

  it('reaches an enemy at 5.5 m, as RING_R is 6 m', () => {
    const m = match();
    m.put(m.cy, 0, 0, RAILGUN);
    m.put(m.bob, 0, -5.5);
    ring(m, m.cy);
    expect(m.state(m.bob)).toMatchObject({ slow: RAIL_TICKS, zap: true });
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
  const shots = (
    m: ReturnType<typeof match>,
    c: Peer,
    n: number,
    keys: (k: number) => number,
    look: Look = {},
  ) => {
    const at: number[] = [];
    for (let k = 0; k < n; k++) {
      const s = m.state(c).shots;
      m.hold(c, 1, keys(k), look);
      if (m.state(c).shots !== s) {
        at.push(k);
      }
    }
    return at;
  };

  it('fires BURST plain shots on one G, BURST_GAP ticks apart, then waits twice the cooldown (15 at most)', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    // Armour, so that the four balls leave him up.
    m.put(m.bob, 10, 0, { armor: 3 });
    m.ticks(SNAP_EVERY);
    const gap = BURST_GAP;
    // `cool` has 4 bits on the wire: since GUN_COOLDOWN is 15 (the user, 2026-12-10), the wait
    // after a burst is 15, not twice the cooldown.
    const wait = Math.min(15, 2 * GUN_COOLDOWN);
    expect(wait).toBe(15);
    // G again on every step: a new burst only once the last one's cooldown has run.
    const at = shots(m, m.cy, 2 * gap + wait + 2, () => SPECIAL, chest(10));
    expect(at).toEqual([0, gap, 2 * gap, 2 * gap + wait]);
    expect(BURST).toBe(3);
    expect(m.state(m.cy)).toMatchObject({ ammo: AMMO_MAX - 4, burst: BURST - 1 });
    m.land();
    // Each ball is a plain one: PLASMA_HP apiece, the armour's 3 first.
    expect(m.state(m.bob).hp).toBe(HP_MAX + 3 - 4 * PLASMA_HP);
  });

  it('runs out with the battery, and does not start during a charge', () => {
    const m = match();
    m.put(m.cy, 0, 0, { ...GUN, mag: 2 });
    expect(shots(m, m.cy, 12, k => (k ? 0 : SPECIAL))).toEqual([0, BURST_GAP]);
    expect(m.state(m.cy)).toMatchObject({ mag: 0, burst: 0 });
    m.put(m.cy, 0, 0, GUN);
    // FIRE held charges; G meanwhile fires nothing, the press has fired a plain shot and the
    // release, short of a charge of two, fires nothing more.
    expect(shots(m, m.cy, 20, k => (k < 19 ? FIRE | (k == 10 ? SPECIAL : 0) : 0))).toEqual([0]);
  });

  it('is the pistol’s alone: G with the katana or bare hands fires no ball', () => {
    const m = match();
    m.put(m.cy, 0, 0, { ammo: -1 });
    expect(shots(m, m.cy, 10, k => (k ? 0 : SPECIAL))).toEqual([]);
  });
});
