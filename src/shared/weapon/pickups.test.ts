import { describe, expect, it } from 'vitest';
import { ARENA, match } from '../../../test/weapon';
import { AMMO_MAX, AMMO_PACK, AMMO_BACK, RAIL_CELL, RAIL_MAX } from '../constants/guns';
import { END_SCREEN, SNAP_EVERY, TICK_HZ } from '../constants/core';
import { HP_MAX } from '../constants/health';
import { MODE } from '../types';
import type { WorldDef } from '../world';

describe('rail cells', () => {
  /** The arena with two rail cells, after its two health packs and two ammo packs. */
  const CELLED: WorldDef = {
    ...ARENA,
    cells: [
      [0, 1, -30],
      [10, 1, -30],
    ],
  };
  const bits = (m: ReturnType<typeof match>) => {
    m.ticks(SNAP_EVERY);
    return m.snap(m.ann).packs;
  };

  it('come after the ammo packs in the snapshot, and give RAIL_CELL of lightning up to RAIL_MAX', () => {
    const m = match({}, CELLED);
    expect(bits(m)).toBe(0b111111);
    m.put(m.cy, 0, -30, { rail: 10, railed: true });
    m.ticks(1);
    expect(m.state(m.cy).rail).toBe(10 + RAIL_CELL);
    expect(bits(m)).toBe(0b101111);
    m.put(m.cy, 10, -30, { rail: RAIL_MAX - 5 });
    m.ticks(1);
    expect(m.state(m.cy).rail).toBe(RAIL_MAX);
    expect(bits(m)).toBe(0b001111);
  });

  it('are not taken without the rail gun, nor with a full one, nor by a gun or a hurt player', () => {
    const m = match({}, CELLED);
    m.put(m.cy, 0, -30, { ammo: 5, hp: 2 });
    m.put(m.dee, 10, -30, { rail: RAIL_MAX });
    m.ticks(SNAP_EVERY * 2);
    expect([m.state(m.cy).ammo, m.state(m.cy).hp, m.state(m.dee).rail]).toEqual([5, 2, RAIL_MAX]);
    expect(bits(m)).toBe(0b111111);
  });
});

describe('ammo packs', () => {
  const bits = (m: ReturnType<typeof match>) => {
    m.ticks(SNAP_EVERY);
    return m.snap(m.ann).packs;
  };

  it('come after the health packs in the snapshot, all there at the start', () => {
    const m = match();
    expect(bits(m)).toBe(0b1111);
    // A health pack taken clears bit 0; an ammo pack bit 2 (health packs: 2).
    m.put(m.bob, 20, 20, { hp: 1 });
    m.put(m.dee, -20, -20, { ammo: 5 });
    m.ticks(1);
    expect(bits(m)).toBe(0b0110);
  });

  it('give AMMO_PACK shots up to AMMO_MAX, and are gone AMMO_BACK seconds', () => {
    const m = match();
    m.put(m.cy, 20, -20, { ammo: 10 });
    m.ticks(1);
    expect(m.state(m.cy).ammo).toBe(10 + AMMO_PACK);
    expect(AMMO_PACK).toBe(20);
    expect(bits(m)! & 0b0100).toBe(0);
    // A second player with a gun gets nothing from the gone pack...
    m.put(m.ann, 20, -20, { ammo: 10 });
    m.ticks(SNAP_EVERY * 2);
    expect(m.state(m.ann).ammo).toBe(10);
    // ...until it is back, after AMMO_BACK (10) s from the pick-up.
    expect(AMMO_BACK).toBe(10);
    m.ticks(AMMO_BACK * TICK_HZ - SNAP_EVERY * 4 - 5);
    expect(m.state(m.ann).ammo).toBe(10);
    m.ticks(10);
    expect(m.state(m.ann).ammo).toBe(10 + AMMO_PACK);
  });

  it('stops at AMMO_MAX, and is not taken with a full gun', () => {
    const m = match();
    m.put(m.cy, 20, -20, { ammo: AMMO_MAX - 5 });
    m.ticks(1);
    expect(m.state(m.cy).ammo).toBe(AMMO_MAX);
    const n = match();
    n.put(n.cy, -20, -20, { ammo: AMMO_MAX });
    n.ticks(SNAP_EVERY * 3);
    expect(n.snap(n.ann).packs).toBe(0b1111);
  });

  it('are not taken without the gun, nor by a player who lies down, nor from out of reach', () => {
    const m = match();
    m.put(m.cy, 20, -20);
    m.put(m.bob, -20, -20, { ammo: 3, hp: 0, down: 30 });
    // 1 m off, past PACK_R, and 3 m above the pack.
    m.put(m.dee, 21, -20, { ammo: 3 });
    m.put(m.ann, 20, -20, { ammo: 3, y: 4, ground: false, mode: MODE.AIR });
    m.ticks(SNAP_EVERY * 2);
    expect([
      m.state(m.cy).ammo,
      m.state(m.bob).ammo,
      m.state(m.dee).ammo,
      m.state(m.ann).ammo,
    ]).toEqual([-1, 3, 3, 3]);
    expect(bits(m)).toBe(0b1111);
    // An empty gun (0 shots) is a gun: it takes it.
    m.put(m.cy, 20, -20, { ammo: 0 });
    m.ticks(1);
    expect(m.state(m.cy).ammo).toBe(AMMO_PACK);
  });

  it('are back for a new match, which also takes the guns', () => {
    const m = match({ timeLimit: 1 });
    m.put(m.cy, 20, -20, { ammo: 10 });
    m.ticks(1);
    expect(m.room['gone'][2]).toBeGreaterThan(0);
    m.ticks(TICK_HZ + END_SCREEN * TICK_HZ + 2);
    expect(m.snap(m.ann).packs).toBe(0b1111);
    expect(m.state(m.cy).ammo).toBe(-1);
  });
});

describe('the rack through the room', () => {
  it('gives the gun at a rack to either team (the user, 2026-11-24: no rack is a team’s own)', () => {
    const m = match();
    m.put(m.cy, -20, 40);
    m.put(m.bob, -20, 40);
    m.hold(m.cy, 1, 0);
    m.hold(m.bob, 1, 0);
    expect([m.state(m.cy).ammo, m.state(m.bob).ammo]).toEqual([AMMO_MAX, AMMO_MAX]);
    // Down, he has none and takes none.
    m.put(m.ann, -20, 40, { hp: 0, down: 20 });
    m.hold(m.ann, 1, 0);
    expect(m.state(m.ann).ammo).toBe(-1);
  });
});

describe('the rack, arrival only', () => {
  it('fills on arrival, lets him stay and fire to the end of the gun, shows the bit in the snapshot', () => {
    const m = match();
    m.put(m.cy, -30, 40);
    m.hold(m.cy, 1, 0);
    expect(m.state(m.cy)).toMatchObject({ ammo: -1, rack: false });
    m.state(m.cy).x = -20;
    m.hold(m.cy, 1, 0);
    expect(m.state(m.cy)).toMatchObject({ ammo: AMMO_MAX, rack: true });
    // On the rack, FIRE tapped for 100 steps: 7 shots (one each GUN_COOLDOWN + 1 = 16 steps, the
    // user 2026-12-10), no refill.
    m.taps(m.cy, 100);
    expect([m.state(m.cy).shots, m.state(m.cy).ammo]).toEqual([7, AMMO_MAX - 7]);
    m.ticks(SNAP_EVERY);
    expect(m.snap(m.ann).players.find(p => p.id === 2)).toMatchObject({
      rack: true,
      ammo: AMMO_MAX - 7,
    });
    // He leaves the circle and comes back: filled again.
    m.state(m.cy).x = -10;
    m.hold(m.cy, 1, 0);
    expect(m.state(m.cy).rack).toBe(false);
    m.state(m.cy).x = -20;
    m.hold(m.cy, 1, 0);
    expect(m.state(m.cy).ammo).toBe(AMMO_MAX);
  });

  it('does not count a respawn at a far spawn as being on the rack', () => {
    const m = match();
    m.put(m.cy, -20, 40, { hp: 0, down: 1, rack: true });
    m.hold(m.cy, 1, 0);
    expect(m.state(m.cy)).toMatchObject({ rack: false, ammo: -1, hp: HP_MAX });
  });
});
