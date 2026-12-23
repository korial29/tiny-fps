import { RESPAWN_DOWN } from '../respawn/data';
import { describe, expect, it } from 'vitest';
import { GUN, SWORD, match, swing } from '../../../test/weapon';
import { cutOf } from '../blade';
import { CUTS } from '../constants/blade';
import { DOWN_TICKS } from '../constants/guns';
import { END_SCREEN, SNAP_EVERY, TICK_HZ, PLAYER_H } from '../constants/core';
import { HP_MAX } from '../constants/health';
import { felled } from '../gun';
import { CUT, FALL, KEY, LIMB } from '../types';

const { FORWARD, LEFT, RIGHT, BLADE } = KEY;

describe('a cut, down', () => {
  it('goes down on the cut that takes the last hp: 2 from 2, 3 from 3, and not 2 from 3', () => {
    for (const [keys, hp, down] of [
      [FORWARD, 2, true],
      [FORWARD, 3, false],
      [0, 3, true],
      [0, 4, false],
      [LEFT, 1, true],
    ] as const) {
      const m = match();
      m.put(m.cy, 0, 0, SWORD);
      m.put(m.bob, 1.5, 0, { hp });
      swing(m, m.cy, keys);
      expect(m.state(m.bob).down > 0, `keys ${keys} hp ${hp}`).toBe(down);
      expect(m.state(m.bob).hp, `keys ${keys} hp ${hp}`).toBe(down ? 0 : hp - CUTS[cutOf(keys)].hp);
    }
  });

  it('lies down like after a laser: DOWN_TICKS, health 0, and the gun, the katana and the swing gone', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 1.8, 0, {
      hp: 2,
      ammo: 20,
      cool: 3,
      blade: true,
      wield: true,
      swing: 9,
      cut: CUT.LEFT,
    });
    swing(m, m.cy, FORWARD);
    expect(m.state(m.bob)).toMatchObject({
      hp: 0,
      down: DOWN_TICKS,
      ammo: -1,
      cool: 0,
      blade: false,
      wield: false,
      swing: 0,
    });
    expect(m.state(m.cy).hits).toBe(1);
    // A body that is down takes no shock, and no more cuts.
    expect(m.state(m.bob).zap).toBe(false);
    m.cut(m.cy, CUTS[CUT.THRUST].ticks, FORWARD);
    expect(m.state(m.cy).hits).toBe(1);
    // He is back at a spawn with neither weapon.
    m.hold(m.bob, RESPAWN_DOWN * TICK_HZ, 0);
    expect(m.state(m.bob)).toMatchObject({ down: 0, hp: HP_MAX, ammo: -1, blade: false, swing: 0 });
  });

  it('loses the katana to a laser too', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    m.put(m.bob, 10, 0, { hp: 1, blade: true, wield: true, swing: 5 });
    m.fire(m.cy);
    expect(m.state(m.bob)).toMatchObject({ hp: 0, blade: false, wield: false, swing: 0 });
  });

  it('is not made by a cutter who went down in mid swing: the swing went with him', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 2);
    m.ticks(SNAP_EVERY);
    m.cut(m.cy, 4, FORWARD);
    expect(m.state(m.cy).swing).toBeGreaterThan(0);
    // A laser from Dee takes the last hp.
    m.put(m.dee, 10, 0, GUN);
    Object.assign(m.state(m.cy), { hp: 1, x: 0, z: 0 });
    m.state(m.dee).yaw = (Math.PI * 1) / 2;
    m.fire(m.dee, 1, { yaw: Math.PI / 2 });
    expect(m.state(m.cy).down).toBeGreaterThan(0);
    expect(m.state(m.cy).swing).toBe(0);
    m.cut(m.cy, 12, FORWARD);
    expect([m.state(m.bob).hp, m.state(m.cy).hits]).toEqual([HP_MAX, 0]);
  });
});

describe('a cut, the limb', () => {
  /** The pitch that puts the blade's line, from the chest, at a share of a standing foe's height, 1.5 m ahead. */
  const aim = (share: number) => Math.atan(((share - 0.7) * PLAYER_H) / 1.5);

  it('takes off the limb the blade crosses when the cut puts him down, and shows it in the snapshot', () => {
    // Bob has his back to Cy (both face east), 1.5 m ahead.
    for (const [keys, pitch, z, hp, lost] of [
      [LEFT, aim(0.6), 0, 2, LIMB.ARM_L],
      [RIGHT, aim(0.6), 0, 2, LIMB.ARM_R],
      [RIGHT, aim(0.25), 0, 2, LIMB.LEG_R],
      // The thrust carries Cy about 0.8 m closer: a steep look up.
      [FORWARD, 0.8, 0, 2, LIMB.HEAD],
      [FORWARD, aim(0.6), 0, 2, LIMB.NONE],
      [FORWARD, aim(0.6), 0.3, 2, LIMB.ARM_L],
      [0, aim(0.25), 0, 3, LIMB.HEAD],
      [0, 0, -0.3, 3, LIMB.ARM_R],
    ] as const) {
      const label = `keys ${keys} pitch ${pitch} z ${z}`;
      const m = match();
      m.put(m.cy, 0, 0, SWORD);
      m.put(m.bob, 1.5, z, { hp });
      swing(m, m.cy, keys, { pitch });
      expect(m.state(m.bob).down, label).toBe(DOWN_TICKS);
      expect(m.state(m.bob).lost, label).toBe(lost);
      m.ticks(SNAP_EVERY);
      expect(m.snap(m.ann).players.find(p => p.id === 1)?.lost, label).toBe(lost);
    }
  });

  it('takes none on a cut that does not put him down: a shock', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 1.5, 0, { hp: 3 });
    swing(m, m.cy, LEFT, { pitch: aim(0.6) });
    expect(m.state(m.bob)).toMatchObject({ hp: 1, down: 0, zap: true, lost: LIMB.NONE });
  });

  it('is back on when he is back up', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 1.5, 0, { hp: 2 });
    swing(m, m.cy, LEFT, { pitch: aim(0.6) });
    expect(m.state(m.bob).lost).toBe(LIMB.ARM_L);
    // Struck by a blade: on his knees, then over the way the cut throws (knock(): +z here).
    expect(m.state(m.bob).fell).toBe(felled(FALL.STRUCK, 0, 1));
    m.hold(m.bob, RESPAWN_DOWN * TICK_HZ - 1, 0);
    expect(m.state(m.bob)).toMatchObject({ down: 1, lost: LIMB.ARM_L });
    m.hold(m.bob, 1, 0);
    expect(m.state(m.bob)).toMatchObject({ down: 0, hp: HP_MAX, lost: LIMB.NONE });
    m.ticks(SNAP_EVERY);
    expect(m.snap(m.ann).players.find(p => p.id === 1)?.lost).toBe(LIMB.NONE);
  });

  it('is never taken by a shot, whatever was left on the state', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    m.put(m.bob, 10, 0, { hp: 1, lost: LIMB.HEAD });
    m.fire(m.cy);
    expect(m.state(m.bob)).toMatchObject({ hp: 0, down: DOWN_TICKS, lost: LIMB.NONE });
  });

  it('is taken from the foe as the cutter saw him', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 1.5, 0.3, { hp: 2 });
    const seen = m.even();
    // He has stepped to the other side of the line since: on the host, the line passes his left.
    m.put(m.bob, 1.5, -0.3, { hp: 2 });
    m.ticks(SNAP_EVERY * 2);
    m.cut(m.cy, CUTS[CUT.THRUST].strike + 1, FORWARD, { view: seen, pitch: aim(0.6) });
    expect(m.state(m.bob)).toMatchObject({ down: DOWN_TICKS, lost: LIMB.ARM_L });
  });
});

describe('a cut as the cutter saw it', () => {
  it('hits where the target was on the cutter’s screen, though he has moved on', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 2);
    const seen = m.even();
    m.put(m.bob, 2, 8);
    m.ticks(SNAP_EVERY * 2);
    m.cut(m.cy, CUTS[CUT.THRUST].strike + 1, FORWARD, { view: seen });
    expect(m.state(m.bob).hp).toBe(HP_MAX - 2);
    expect(m.state(m.bob).z).toBe(8);
  });

  it('misses one who was out of reach on the cutter’s screen, though he is in it now', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 2, 8);
    const seen = m.even();
    m.put(m.bob, 2);
    m.ticks(SNAP_EVERY * 2);
    m.cut(m.cy, CUTS[CUT.THRUST].strike + 1, FORWARD, { view: seen });
    expect([m.state(m.bob).hp, m.state(m.cy).hits]).toEqual([HP_MAX, 0]);
  });

  it('cannot hit one who lies down now, nor one who was down then', () => {
    const m = match();
    m.put(m.cy, 0, 0, SWORD);
    m.put(m.bob, 2, 0, { hp: 0, down: 50 });
    swing(m, m.cy, FORWARD);
    expect([m.state(m.bob).hp, m.state(m.cy).hits]).toEqual([0, 0]);
    const n = match();
    n.put(n.cy, 0, 0, SWORD);
    n.put(n.bob, 2, 0, { hp: 0, down: 50 });
    const seen = n.even();
    n.ticks(SNAP_EVERY);
    n.put(n.bob, 2);
    n.ticks(SNAP_EVERY * 2);
    n.cut(n.cy, CUTS[CUT.THRUST].strike + 1, FORWARD, { view: seen });
    expect([n.state(n.cy).hits, n.state(n.bob).hp]).toEqual([0, HP_MAX]);
  });
});

describe('the katana rack through the room', () => {
  it('gives the katana at a rack to either team, and shows it in the snapshot', () => {
    const m = match();
    m.put(m.cy, -20, 43);
    m.put(m.bob, -20, 43);
    m.hold(m.cy, 1, 0);
    m.hold(m.bob, 1, 0);
    expect([m.state(m.cy).blade, m.state(m.bob).blade]).toEqual([true, true]);
    // No gun, so it is in hand.
    expect([m.state(m.cy).wield, m.state(m.bob).wield]).toEqual([true, true]);
    m.ticks(SNAP_EVERY);
    expect(m.snap(m.ann).players.find(p => p.id === 2)).toMatchObject({ blade: true, wield: true });
    // Down, he has none and takes none.
    m.put(m.ann, -20, 43, { hp: 0, down: 20 });
    m.hold(m.ann, 1, 0);
    expect(m.state(m.ann).blade).toBe(false);
  });

  it('is kept on the move, and a player with the gun swaps with BLADE', () => {
    const m = match();
    m.put(m.cy, -20, 43, GUN);
    m.hold(m.cy, 1, 0);
    expect([m.state(m.cy).blade, m.state(m.cy).wield]).toEqual([true, false]);
    m.hold(m.cy, 1, BLADE);
    expect(m.state(m.cy).wield).toBe(true);
    // Far from the rack, the gun is the one that fires with BLADE let go.
    m.state(m.cy).x = 0;
    m.state(m.cy).z = 0;
    m.taps(m.cy, 20, FORWARD);
    expect([m.state(m.cy).blade, m.state(m.cy).shots]).toEqual([true, 10]);
  });

  it('is not taken while the end screen shows, and a new match takes it with the rest', () => {
    const m = match({ timeLimit: 1 });
    m.put(m.cy, 0, 0, { ...SWORD, swing: 10, wield: true });
    m.put(m.ann, -20, 43);
    m.ticks(TICK_HZ + 1);
    m.hold(m.ann, 3, 0);
    expect(m.state(m.ann).blade).toBe(false);
    m.ticks(TICK_HZ + END_SCREEN * TICK_HZ + 2);
    expect(m.state(m.cy)).toMatchObject({ blade: false, wield: false, swing: 0 });
  });
});
