import { describe, expect, it } from 'vitest';
import { SWORD, match, swing } from '../../../test/weapon';
import { swingOf } from '../blade';
import { CUTS, HEAVY_HP, HEAVY_TAP, SHOCK_KNOCK, SHOCK_TICKS } from '../constants/blade';
import { HP_MAX } from '../constants/health';
import { PLAYER_R, SNAP_EVERY, TICK_HZ } from '../constants/core';
import { CUT, KEY } from '../types';

const { FORWARD, LEFT, RIGHT, FIRE } = KEY;

describe('a cut', () => {
  it('thrusts into the enemy in front: he loses 2 hp, the cutter counts one hit and no shot', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 2);
    swing(m, m.cy, FORWARD);
    expect(m.state(m.bob).hp).toBe(HP_MAX - CUTS[CUT.THRUST].hp);
    expect(m.state(m.bob).down).toBe(0);
    expect([m.state(m.cy).hits, m.state(m.cy).shots, m.state(m.cy).ammo]).toEqual([1, 0, -1]);
    // Nobody else paid for it.
    expect([m.state(m.ann).hp, m.state(m.dee).hp, m.state(m.cy).hp]).toEqual([
      HP_MAX,
      HP_MAX,
      HP_MAX,
    ]);
    // The snapshot shows the hit, the swing under way and the shock.
    m.ticks(SNAP_EVERY);
    const players = m.snap(m.ann).players;
    expect(players.find(p => p.id === 2)).toMatchObject({
      hits: 1,
      blade: true,
      wield: true,
      cut: CUT.THRUST,
      swing: CUTS[CUT.THRUST].ticks - CUTS[CUT.THRUST].strike,
    });
    expect(players.find(p => p.id === 1)).toMatchObject({
      hp: HP_MAX - 2,
      zap: true,
      stun: SHOCK_TICKS,
      by: 2,
    });
  });

  it('slashes for 3 hp, and cuts across for 2', () => {
    for (const [keys, hp] of [
      [0, CUTS[CUT.SLASH].hp],
      [LEFT, CUTS[CUT.LEFT].hp],
      [RIGHT, CUTS[CUT.RIGHT].hp],
    ]) {
      const m = match();
      m.put(m.cy, 0, 0, SWORD);
      m.put(m.bob, 1.5);
      swing(m, m.cy, keys);
      expect(m.state(m.bob).hp, `keys ${keys}`).toBe(HP_MAX - hp);
      expect(m.state(m.cy).hits, `keys ${keys}`).toBe(1);
    }
    expect([CUTS[CUT.SLASH].hp, CUTS[CUT.LEFT].hp]).toEqual([3, 2]);
  });

  it('does nothing before the strike tick, and strikes exactly once per swing', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 2);
    m.ticks(SNAP_EVERY);
    const { strike, ticks } = CUTS[CUT.THRUST];
    m.cut(m.cy, strike, FORWARD);
    expect([m.state(m.bob).hp, m.state(m.cy).hits]).toEqual([HP_MAX, 0]);
    expect(m.state(m.cy).swing).toBe(ticks - strike + 1);
    m.hold(m.cy, 1, FORWARD);
    expect([m.state(m.bob).hp, m.state(m.cy).hits]).toEqual([HP_MAX - 2, 1]);
    // The rest of the swing hits nothing more, he is only out of reach by then or not: one strike.
    m.put(m.bob, 4);
    m.hold(m.cy, ticks - strike, 0);
    expect([m.state(m.bob).hp, m.state(m.cy).hits, m.state(m.cy).swing]).toEqual([HP_MAX, 1, 0]);
  });

  it('hits nobody out of reach, off the line, behind, or a teammate: a swing, no hit', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    // Out of reach once FORWARD has carried Cy 0.8 m on to the strike.
    m.put(m.bob, 4);
    m.put(m.dee, 1.5, 3);
    m.put(m.ann, 1.5);
    swing(m, m.cy, FORWARD);
    expect([m.state(m.bob).hp, m.state(m.dee).hp, m.state(m.ann).hp]).toEqual([
      HP_MAX,
      HP_MAX,
      HP_MAX,
    ]);
    expect([m.state(m.cy).hits, m.state(m.cy).swing]).toEqual([
      0,
      CUTS[CUT.THRUST].ticks - CUTS[CUT.THRUST].strike,
    ]);
    expect(m.state(m.bob).stun).toBe(0);
    // Behind him.
    const n = match();
    n.put(n.cy, 0, 0, SWORD);
    n.put(n.bob, -1.5);
    swing(n, n.cy, 0);
    expect(n.state(n.bob).hp).toBe(HP_MAX);
  });

  it('hits every enemy in the arc at once, and counts a single hit', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 1.5, 0.6);
    m.put(m.dee, 1.5, -0.6);
    m.put(m.ann, 1.5);
    swing(m, m.cy, LEFT);
    expect([m.state(m.bob).hp, m.state(m.dee).hp]).toEqual([HP_MAX - 2, HP_MAX - 2]);
    expect(m.state(m.ann).hp).toBe(HP_MAX);
    expect(m.state(m.cy).hits).toBe(1);
    expect([m.state(m.bob).zap, m.state(m.dee).zap]).toEqual([true, true]);
    // Both are shocked by the cutter.
    expect([m.room['peers'].get(m.bob)!.by, m.room['peers'].get(m.dee)!.by]).toEqual([2, 2]);
  });

  it('does not cut through a wall', () => {
    const m = match();
    // The wall of the arena, x 30 to 30.5, 6 m high.
    m.put(m.cy, 28.2, 0, SWORD);
    m.put(m.bob, 31.2);
    swing(m, m.cy, FORWARD);
    expect([m.state(m.bob).hp, m.state(m.cy).hits]).toEqual([HP_MAX, 0]);
    // The same two without the wall between them.
    const n = match();
    n.put(n.cy, 22, 0, SWORD);
    n.put(n.bob, 24.8);
    swing(n, n.cy, FORWARD);
    expect(n.state(n.bob).hp).toBe(HP_MAX - 2);
  });

  it('counts the hits modulo 256, and the same counter as the laser', () => {
    const m = match();
    m.put(m.cy, 0, 0, { ...SWORD, hits: 255 });
    m.put(m.bob, 2);
    swing(m, m.cy, FORWARD);
    expect(m.state(m.cy).hits).toBe(0);
  });

  it('is not made by a player whose hands are busy, who is down, or while the match is over', () => {
    const m = match();
    m.put(m.cy, 0, 0, { ...SWORD, hp: 0, down: 50 });
    m.put(m.bob, 2);
    m.cut(m.cy, 40, FORWARD);
    expect([m.state(m.bob).hp, m.state(m.cy).hits, m.state(m.cy).swing]).toEqual([HP_MAX, 0, 0]);
    const n = match({ timeLimit: 1 });
    n.put(n.cy, 0, 0, SWORD);
    n.put(n.bob, 2);
    n.ticks(TICK_HZ + 1);
    expect(n.snap(n.ann).over).toBe(true);
    n.cut(n.cy, 40, FORWARD);
    expect([n.state(n.bob).hp, n.state(n.cy).swing]).toEqual([HP_MAX, 0]);
  });
});

describe('a charged cut', () => {
  it('reaches HEAVY_REACH further and takes HEAVY_HP more, where a plain cut misses', () => {
    const { reach, hp, hold } = CUTS[CUT.LEFT];
    const far = PLAYER_R + reach + 0.3;
    const plain = match();
    plain.put(plain.cy, 0, 0, SWORD);
    plain.put(plain.bob, far);
    // The side key only picks the cut: he stands still after it.
    plain.ticks(SNAP_EVERY);
    plain.hold(plain.cy, 1, FIRE | LEFT);
    plain.hold(plain.cy, CUTS[CUT.LEFT].strike, 0);
    expect(plain.state(plain.bob).hp).toBe(HP_MAX);
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, far);
    m.ticks(SNAP_EVERY);
    // Held at the top past HEAVY_TAP, then let go: the heavy release strikes at its own tick.
    m.hold(m.cy, 1, FIRE | LEFT);
    m.hold(m.cy, hold + HEAVY_TAP, FIRE);
    expect(m.state(m.cy).charge).toBe(HEAVY_TAP);
    const heavy = swingOf({ cut: CUT.LEFT, heavy: true });
    m.hold(m.cy, heavy.strike + 1, 0);
    expect(m.state(m.cy).heavy).toBe(true);
    expect(m.state(m.bob).hp).toBe(HP_MAX - hp - HEAVY_HP);
    // Not down: the shock throws him, harder than a plain cut's.
    expect(m.state(m.bob).stun).toBeGreaterThan(0);
    expect(Math.hypot(m.state(m.bob).vx, m.state(m.bob).vz)).toBeGreaterThan(SHOCK_KNOCK * 1.3);
    m.ticks(SNAP_EVERY);
    expect(m.snap(m.ann).players.find(p => p.id === 2)).toMatchObject({ heavy: true });
  });
});
