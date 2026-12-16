import { describe, expect, it } from 'vitest';
import { GUN, match } from '../../../test/weapon';
import { END_SCREEN, TICK_HZ } from '../constants/core';
import { AMMO_MAX, GUN_COOLDOWN, PACK_HP } from '../constants/guns';
import { HP_MAX } from '../constants/health';

describe('a match', () => {
  it('does not let anyone fire while the end screen shows', () => {
    const m = match({ timeLimit: 1 });
    m.put(m.cy, 0, 0, GUN);
    m.put(m.bob, 10);
    m.ticks(TICK_HZ + 1);
    expect(m.snap(m.ann).over).toBe(true);
    m.taps(m.cy, GUN_COOLDOWN * 4);
    expect([m.state(m.cy).shots, m.state(m.bob).hp, m.state(m.cy).ammo]).toEqual([0, HP_MAX, 60]);
    m.put(m.ann, -20, 40);
    m.hold(m.ann, 3, 0);
    expect(m.state(m.ann).ammo).toBe(-1);
  });

  it('starts again with full health, the rank’s pistol alone, every pack there and the counters going on', () => {
    const m = match({ timeLimit: 1 });
    m.put(m.cy, 0, 0, { ...GUN, shots: 40, hits: 30 });
    m.put(m.bob, 10, 0, { hp: 2, ammo: 9 });
    m.put(m.dee, 20, 20, { hp: 1 });
    m.put(m.ann, 0, 30, { hp: 0, down: 90 });
    m.ticks(2);
    expect(m.state(m.dee).hp).toBe(1 + PACK_HP);
    m.ticks(TICK_HZ + END_SCREEN * TICK_HZ + 2);
    expect(m.snap(m.ann).over).toBe(false);
    for (const c of [m.ann, m.bob, m.cy, m.dee]) {
      expect(m.state(c), `player ${m.state(c).id}`).toMatchObject({
        hp: HP_MAX,
        ammo: AMMO_MAX,
        rifle: -1,
        cool: 0,
        down: 0,
      });
    }
    expect([m.state(m.cy).shots, m.state(m.cy).hits]).toEqual([40, 30]);
    expect(m.snap(m.ann).packs).toBe(0b1111);
  });

  it('resets the packs when the room empties', () => {
    const m = match();
    m.put(m.bob, 20, 20, { hp: 1 });
    m.ticks(1);
    expect(m.room['gone'][0]).toBeGreaterThan(0);
    for (const c of [m.ann, m.bob, m.cy, m.dee]) {
      m.room.disconnect(c);
    }
    expect(m.room['gone']).toEqual([0, 0, 0, 0]);
  });
});
