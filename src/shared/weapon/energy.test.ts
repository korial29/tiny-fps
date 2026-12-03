import { describe, expect, it } from 'vitest';
import { SWORD, match, swing } from '../../../test/weapon';
import {
  ARC_KNOCK,
  ARC_R,
  ARC_RANGE,
  FLOOR_TICKS,
  CUTS,
  SHOCK_KNOCK,
  SHOCK_TICKS,
} from '../constants/blade';
import { DOWN_TICKS } from '../constants/guns';
import { HP_MAX } from '../constants/health';
import { PLAYER_R, SNAP_EVERY } from '../constants/core';
import { floored } from '../physics';
import { CUT, FLAG, KEY, LIMB, TEAM } from '../types';

const { FORWARD, LEFT, RIGHT, FIRE, JUMP, DASH } = KEY;

describe('the arc of energy', () => {
  const { SPECIAL } = KEY;
  /** Cy, the katana in hand, cuts a special across (`keys`, let go at once: he does not step aside) and waits for its strike; the arc then flies out. */
  const throwArc = (m: ReturnType<typeof match>, keys: number = LEFT) => {
    m.ticks(SNAP_EVERY);
    m.send(m.cy, keys | FIRE | SPECIAL);
    m.ticks(1);
    m.hold(m.cy, CUTS[CUT.ARC_L].strike, 0);
  };

  it('goes out of G (SPECIAL alone) whatever keys are held, from the left with LEFT alone', () => {
    for (const keys of [0, LEFT, RIGHT, FORWARD]) {
      const m = match();
      m.put(m.cy, 0, 0, SWORD);
      m.put(m.bob, 8);
      m.ticks(SNAP_EVERY);
      m.send(m.cy, keys | SPECIAL);
      m.ticks(1);
      m.hold(m.cy, CUTS[CUT.ARC_L].strike, 0);
      expect(m.state(m.cy).cut, `keys ${keys}`).toBe(keys == LEFT ? CUT.ARC_L : CUT.ARC_R);
      m.land();
      expect(m.state(m.bob).hp).toBe(HP_MAX - CUTS[CUT.ARC_L].hp);
    }
  });

  it('goes out of a special cut across, and hits Bob 8 m away: the cut’s hp, and he is floored, thrown along its flight', () => {
    for (const keys of [LEFT, RIGHT]) {
      const m = match();
      m.put(m.cy, 0, 0, SWORD);
      m.put(m.bob, 8);
      throwArc(m, keys);
      expect(m.state(m.cy).cut, `keys ${keys}`).toBe(keys == LEFT ? CUT.ARC_L : CUT.ARC_R);
      m.land();
      const bob = m.state(m.bob);
      expect(bob.hp).toBe(HP_MAX - CUTS[CUT.ARC_L].hp);
      expect([bob.stun, bob.zap, floored(bob)]).toEqual([FLOOR_TICKS, true, true]);
      expect(bob.vx).toBeCloseTo(ARC_KNOCK, 4);
      expect(bob.vz).toBeCloseTo(0, 4);
      expect(m.state(m.cy).hits).toBe(1);
    }
    // The blade alone does not reach him: a plain cut across there does nothing.
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 8);
    swing(m, m.cy, LEFT);
    m.land();
    expect(m.state(m.bob).hp).toBe(HP_MAX);
  });

  it('flies on the wire as a ball with the cut in `arc`, ARC_RANGE metres at most, and stops on a wall', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 50);
    throwArc(m);
    m.ticks(SNAP_EVERY);
    const [b] = m.snap(m.ann).balls!;
    expect([b.by, b.arc, b.burst]).toEqual([2, CUT.ARC_L, false]);
    m.land();
    // Out of range, and behind the wall at x = 30 within range.
    expect(m.state(m.bob).hp).toBe(HP_MAX);
    m.put(m.bob, ARC_RANGE + 2);
    throwArc(m);
    m.land();
    expect(m.state(m.bob).hp).toBe(HP_MAX);
    m.put(m.cy, 22, 0, SWORD);
    m.put(m.bob, 33);
    throwArc(m);
    m.land();
    expect(m.state(m.bob).hp).toBe(HP_MAX);
  });

  it('meets a body off its line, up to ARC_R metres wider than a ball', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 8, PLAYER_R + ARC_R - 0.05);
    throwArc(m);
    m.land();
    expect(m.state(m.bob).hp).toBe(HP_MAX - CUTS[CUT.ARC_L].hp);
    const n = match();
    n.put(n.cy, 0, 0, SWORD);
    n.put(n.bob, 8, PLAYER_R + ARC_R + 0.1);
    throwArc(n);
    n.land();
    expect(n.state(n.bob).hp).toBe(HP_MAX);
  });

  it('makes a carrier drop the flag, and keeps the floored still on his keys until he is up', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 6);
    m.carry(m.bob);
    throwArc(m);
    m.land();
    expect(m.flag(0).state).toBe(FLAG.DROPPED);
    // Stopped where he fell: running and jumping move him no more while floored.
    const bob = Object.assign(m.state(m.bob), { vx: 0, vz: 0 });
    const x = bob.x;
    let k = 0;
    for (; floored(bob); k++) {
      m.hold(m.bob, 1, FORWARD | JUMP);
    }
    expect(k).toBe(FLOOR_TICKS - SHOCK_TICKS);
    expect(bob.x).toBeCloseTo(x, 5);
    expect(bob.y).toBe(1);
  });

  it('puts down one it takes the last health of, with a limb off', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 8, 0, { hp: 2 });
    throwArc(m);
    m.land();
    expect(m.state(m.bob).down).toBeGreaterThan(DOWN_TICKS - 40);
    expect(m.state(m.bob).stun).toBe(0);
    expect(m.state(m.bob).lost).not.toBe(LIMB.NONE);
  });
});

describe('the shock', () => {
  it('stumbles him for SHOCK_TICKS, thrown SHOCK_KNOCK m/s along the look for a thrust and a slash', () => {
    // A slash with no key held: the cutter stands where he is.
    for (const keys of [FORWARD, 0]) {
      const m = match();
      m.put(m.cy, 0, 0, SWORD);
      m.put(m.bob, 1.8);
      swing(m, m.cy, keys);
      const bob = m.state(m.bob);
      expect([bob.stun, bob.zap, bob.vx], `keys ${keys}`).toEqual([
        SHOCK_TICKS,
        true,
        Math.fround(SHOCK_KNOCK),
      ]);
      expect(bob.vz).toBeCloseTo(0, 5);
    }
    expect(SHOCK_TICKS).toBe(24);
    expect(SHOCK_KNOCK).toBe(4);
  });

  it('throws a cut from the left to the cutter’s right and one from the right to his left', () => {
    // Looking east, his right is +z.
    for (const [keys, way] of [
      [LEFT, 1],
      [RIGHT, -1],
    ]) {
      const m = match();
      m.put(m.cy, 0, 0, SWORD);
      m.put(m.bob, 1.5);
      swing(m, m.cy, keys);
      const bob = m.state(m.bob);
      expect(bob.vz, `keys ${keys}`).toBeCloseTo(way * SHOCK_KNOCK, 4);
      expect(bob.vx, `keys ${keys}`).toBeCloseTo(0, 4);
      expect([bob.stun, bob.zap]).toEqual([SHOCK_TICKS, true]);
    }
    // And along a look to the north: a thrust goes north.
    const n = match();
    n.put(n.cy, 0, 0, SWORD);
    n.put(n.bob, 0, -1.8);
    swing(n, n.cy, FORWARD, { yaw: 0 });
    expect(n.state(n.bob).vz).toBeCloseTo(-SHOCK_KNOCK, 4);
    expect(n.state(n.bob).vx).toBeCloseTo(0, 4);
  });

  it('runs out: the stumble counts down on his own steps, and zap goes with it', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 2);
    swing(m, m.cy, FORWARD);
    for (let k = 1; k < SHOCK_TICKS; k++) {
      m.hold(m.bob, 1, 0);
      expect([m.state(m.bob).stun, m.state(m.bob).zap], `step ${k}`).toEqual([
        SHOCK_TICKS - k,
        true,
      ]);
    }
    m.hold(m.bob, 1, 0);
    expect([m.state(m.bob).stun, m.state(m.bob).zap]).toEqual([0, false]);
    m.ticks(SNAP_EVERY);
    expect(m.snap(m.ann).players.find(p => p.id === 1)).toMatchObject({
      stun: 0,
      zap: false,
      by: 0,
    });
  });

  it('keeps a carried flag: only going down drops it', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 1.8);
    m.carry(m.bob);
    swing(m, m.cy, FORWARD);
    expect(m.state(m.bob).hp).toBe(HP_MAX - 2);
    expect(m.flag(TEAM.RED)).toMatchObject({ state: FLAG.CARRIED, by: 1 });
    // The next cut, 3 hp: he is down, and the flag lies where he fell.
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 1.8, 0, { hp: 3 });
    m.carry(m.bob);
    swing(m, m.cy, 0);
    expect(m.state(m.bob).down).toBe(DOWN_TICKS);
    expect(m.flag(TEAM.RED).state).toBe(FLAG.DROPPED);
  });

  it('is not a tackle: a tackle’s stumble is not a zap, and a shock after a tackle is one', () => {
    const m = match();
    m.put(m.cy, 0);
    m.put(m.bob, 2, 0, { zap: true, stun: 10 });
    m.carry(m.bob);
    m.ticks(SNAP_EVERY);
    for (let k = 0; k < 20 && m.flag(TEAM.RED).state !== FLAG.DROPPED; k++) {
      m.send(m.cy, FORWARD | DASH);
    }
    expect(m.flag(TEAM.RED).state).toBe(FLAG.DROPPED);
    expect(m.state(m.bob)).toMatchObject({ stun: 48, zap: false });
    // A cut on a stumbling player shocks him: the stumble becomes a zap of SHOCK_TICKS.
    const n = match();
    n.put(n.cy, 0, 0, SWORD);
    n.put(n.bob, 1.8, 0, { stun: 40, zap: false });
    swing(n, n.cy, FORWARD);
    expect(n.state(n.bob)).toMatchObject({ stun: SHOCK_TICKS, zap: true });
  });
});
