import { campsOf } from '../respawn/camp';
import { RESPAWN_DOWN } from '../respawn/data';
import { describe, expect, it } from 'vitest';
import { ARENA, GUN, chest, match } from '../../../test/weapon';
import { ARMOR_BACK, ARMOR_MAX, HP_MAX } from '../constants/health';
import { DOWN_TICKS, PACK_BACK, PACK_HP, PLASMA_HP } from '../constants/guns';
import { FLAG_LOCK, SNAP_EVERY, TICK_HZ } from '../constants/core';
import { felled } from '../gun';
import { FALL, FLAG, KEY, MODE, TEAM } from '../types';
import type { WorldDef } from '../world';

const { FORWARD, LEFT, FIRE, SPRINT, JUMP } = KEY;

/** The world of a match's room. */
function room(m: ReturnType<typeof match>) {
  return m.room['world'];
}

describe('going down', () => {
  it('takes HP_MAX / PLASMA_HP hits: down for DOWN_TICKS, health 0, the gun gone', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    m.put(m.bob, 10, 0, { ammo: 20, cool: 3 });
    for (let k = 1; k < HP_MAX / PLASMA_HP; k++) {
      m.fire(m.cy, 1, chest(10));
      expect([m.state(m.bob).hp, m.state(m.bob).down], `hit ${k}`).toEqual([
        HP_MAX - k * PLASMA_HP,
        0,
      ]);
    }
    m.fire(m.cy, 1, chest(10));
    // Shot: thrown east, the way the ball went.
    const fell = felled(FALL.SHOT, 1, 0);
    expect(m.state(m.bob)).toMatchObject({ hp: 0, down: DOWN_TICKS, ammo: -1, cool: 0, fell });
    expect(fell & 31).toBe(24);
    expect(m.state(m.cy).hits).toBe(HP_MAX / PLASMA_HP);
    // On the wire: health 0 with `down` running says he is down.
    m.ticks(SNAP_EVERY);
    expect(m.snap(m.dee).players.find(p => p.id === 1)).toMatchObject({
      hp: 0,
      down: DOWN_TICKS,
      ammo: -1,
      fell,
    });
    // One more shot passes through the body: no hit.
    m.fire(m.cy, 1, chest(10));
    expect([m.state(m.cy).hits, m.state(m.bob).hp]).toEqual([HP_MAX / PLASMA_HP, 0]);
  });

  it('cannot move or fire while down, only fall; then he is back at a spawn of his team', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    m.put(m.bob, 10, 0, GUN);
    for (let k = 0; k < HP_MAX / PLASMA_HP; k++) {
      m.fire(m.cy, 1, chest(10));
    }
    const [x, z] = [m.state(m.bob).x, m.state(m.bob).z];
    // He pushes every key, aims at Cy and fires.
    for (let k = 1; k < DOWN_TICKS; k++) {
      m.hold(m.bob, 1, FORWARD | LEFT | FIRE | SPRINT | JUMP, { yaw: (3 * Math.PI) / 2 + 1.5707 });
      expect(m.state(m.bob).down).toBe(DOWN_TICKS - k);
    }
    expect([m.state(m.bob).x, m.state(m.bob).z, m.state(m.bob).y]).toEqual([x, z, 1]);
    expect([m.state(m.bob).shots, m.state(m.cy).hp]).toEqual([0, HP_MAX]);
    // His count sits at 1 until his wait is over, then he is at a point of his camp (respawn/).
    m.hold(m.bob, RESPAWN_DOWN * TICK_HZ - DOWN_TICKS, FORWARD);
    expect([m.state(m.bob).x, m.state(m.bob).z, m.state(m.bob).down]).toEqual([x, z, 1]);
    m.hold(m.bob, 1, FORWARD);
    const { x: ax, y: ay, z: az } = m.state(m.bob);
    const at = { x: ax, y: ay, z: az };
    expect(campsOf(room(m))[TEAM.BLUE]).toContainEqual([ax, ay, az]);
    expect(m.state(m.bob)).toMatchObject({
      x: at.x,
      z: at.z,
      y: at.y,
      hp: HP_MAX,
      ammo: -1,
      cool: 0,
      down: 0,
    });
    // He plays again.
    m.hold(m.bob, 30, FORWARD);
    expect(m.state(m.bob).x).toBeGreaterThan(at.x + 1);
  });

  it('falls on the spot when he went down in the air', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    // 3 m up, hanging in the air for the host: the eye is at 2.6, so the look is up at his chest.
    m.put(m.bob, 10, 0, { y: 4, ground: false, mode: MODE.AIR, coyote: 0 });
    m.fire(m.cy, HP_MAX, { pitch: Math.atan2(4 + 0.9 - 2.6, 10) });
    expect(m.state(m.bob).down).toBe(DOWN_TICKS);
    m.hold(m.bob, 90, FORWARD);
    expect(m.state(m.bob).y).toBe(1);
    expect(m.state(m.bob).x).toBe(10);
    expect(m.state(m.bob).down).toBe(DOWN_TICKS - 90);
  });

  it('drops a carried flag where he fell, with the lock, and a lying body takes none', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    m.put(m.bob, 10);
    m.carry(m.bob);
    for (let k = 0; k < HP_MAX / PLASMA_HP - 1; k++) {
      m.fire(m.cy, 1, chest(10));
    }
    expect(m.flag(TEAM.RED).state).toBe(FLAG.CARRIED);
    m.fire(m.cy, 1, chest(10));
    expect(m.flag(TEAM.RED)).toMatchObject({ state: FLAG.DROPPED, x: 10, y: 1, z: 0 });
    // Past the lock he does not pick it up again: he is lying on it, down.
    m.ticks(FLAG_LOCK * TICK_HZ + 5);
    expect(m.flag(TEAM.RED).state).toBe(FLAG.DROPPED);
    // A red player cannot send it home within the lock (the shooter's team, standing on it)...
    const n = match();
    n.put(n.cy, 0, 0, GUN);
    n.put(n.bob, 10);
    n.carry(n.bob);
    n.fire(n.cy, HP_MAX / PLASMA_HP, chest(10));
    n.put(n.ann, 10, 0);
    n.ticks(FLAG_LOCK * TICK_HZ - 10);
    expect(n.flag(TEAM.RED).state).toBe(FLAG.DROPPED);
    // ...and does once it has lain its time.
    n.ticks(15);
    expect(n.flag(TEAM.RED).state).toBe(FLAG.HOME);
  });

  it('is shot down only by the enemy’s shots: friendly fire changes nothing', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    m.put(m.ann, 10);
    m.fire(m.cy, HP_MAX + 2);
    expect(m.state(m.ann)).toMatchObject({ hp: HP_MAX, down: 0 });
  });
});

describe('health packs', () => {
  const PACKS = 0b11;
  const packs = (m: ReturnType<typeof match>) => {
    m.ticks(SNAP_EVERY);
    // The health packs' bits only: the ammo packs follow them.
    return m.snap(m.ann).packs! & 0b11;
  };

  it('are all there at the start, and show in the snapshot', () => {
    const m = match();
    expect(packs(m)).toBe(PACKS);
  });

  it('heal a hurt player by PACK_HP, and are gone PACK_BACK seconds', () => {
    const m = match();
    m.put(m.bob, 20, 20, { hp: 1 });
    m.ticks(1);
    expect(m.state(m.bob).hp).toBe(1 + PACK_HP);
    expect(PACK_HP).toBe(2);
    // The first pack is gone for everyone: the snapshot says so.
    expect(packs(m)).toBe(0b10);
    // A second hurt player standing there gets nothing (the first one walks off).
    m.state(m.bob).x = 50;
    m.put(m.dee, 20, 20, { hp: 1 });
    m.ticks(SNAP_EVERY * 2);
    expect(m.state(m.dee).hp).toBe(1);
    // It is back after PACK_BACK s (from the tick it was taken), and then it heals the one waiting.
    m.ticks(PACK_BACK * TICK_HZ - 2 * SNAP_EVERY - 5);
    expect(m.state(m.dee).hp).toBe(1);
    expect(packs(m)).toBe(0b10);
    m.ticks(10);
    expect(m.state(m.dee).hp).toBe(1 + PACK_HP);
    expect(packs(m)).toBe(0b10);
    // The other pack was there all along.
    m.put(m.cy, -20, 20, { hp: HP_MAX - 1 });
    m.ticks(1);
    expect(m.state(m.cy).hp).toBe(HP_MAX);
    expect(packs(m)).toBe(0);
  });

  it('give up to HP_MAX, and are not taken at full health', () => {
    const m = match();
    m.put(m.bob, 20, 20);
    m.ticks(SNAP_EVERY * 5);
    expect(m.state(m.bob).hp).toBe(HP_MAX);
    expect(packs(m)).toBe(PACKS);
    m.state(m.bob).hp = HP_MAX - 1;
    m.ticks(1);
    expect(m.state(m.bob).hp).toBe(HP_MAX);
    expect(packs(m)).toBe(0b10);
  });

  it('need the feet within PACK_R and about a metre of the pack’s height, and nobody who lies down', () => {
    const m = match();
    // 1 m off, past PACK_R (0.9).
    m.put(m.bob, 21, 20, { hp: 2 });
    // On the pack's spot, 3 m above it.
    m.put(m.dee, 20, 20, { hp: 2, y: 4, ground: false, mode: MODE.AIR });
    // And one lying on it.
    m.put(m.cy, -20, 20, { hp: 0, down: 40 });
    m.ticks(1);
    expect([m.state(m.bob).hp, m.state(m.dee).hp, m.state(m.cy).hp]).toEqual([2, 2, 0]);
    expect(packs(m)).toBe(PACKS);
    // Close enough, 0.8 m, takes it.
    m.state(m.bob).x = 20.8;
    m.ticks(1);
    expect(m.state(m.bob).hp).toBe(4);
  });

  it('are for every team', () => {
    const m = match();
    m.put(m.ann, -20, 20, { hp: 3 });
    m.ticks(1);
    expect(m.state(m.ann).hp).toBe(5);
  });
});

describe('armour (the user, 2026-11-14)', () => {
  const ARMOURED: WorldDef = { ...ARENA, vests: [[0, 1, 30]] };
  /** The armour's bit: after the two health packs and the two ammo packs. */
  const there = (m: ReturnType<typeof match>) => {
    m.ticks(SNAP_EVERY);
    return Math.floor(m.snap(m.ann).packs! / 2 ** 4) % 2 === 1;
  };

  it('gives HP_MAX health, and nothing of armour, at a spawn', () => {
    const m = match({}, ARMOURED);
    expect(HP_MAX).toBe(8);
    expect(ARMOR_MAX).toBe(3);
    expect(m.state(m.bob)).toMatchObject({ hp: HP_MAX, armor: 0 });
  });

  it('fills to ARMOR_MAX who walks on it, and is gone ARMOR_BACK seconds', () => {
    const m = match({}, ARMOURED);
    expect(there(m)).toBe(true);
    m.put(m.bob, 0, 30, { armor: 1 });
    m.ticks(1);
    expect(m.state(m.bob).armor).toBe(ARMOR_MAX);
    expect(there(m)).toBe(false);
    m.state(m.bob).x = 50;
    m.put(m.dee, 0, 30);
    m.ticks(ARMOR_BACK * TICK_HZ - SNAP_EVERY - 5);
    expect(m.state(m.dee).armor).toBe(0);
    m.ticks(10);
    expect(m.state(m.dee).armor).toBe(ARMOR_MAX);
    expect(ARMOR_BACK).toBe(10);
  });

  it('is not taken at full armour, nor by who lies down', () => {
    const m = match({}, ARMOURED);
    m.put(m.bob, 0, 30, { armor: ARMOR_MAX });
    m.put(m.dee, 0.3, 30, { hp: 0, down: 40 });
    m.ticks(1);
    expect(m.state(m.dee).armor).toBe(0);
    expect(there(m)).toBe(true);
  });

  it('takes the hits before the health, then goes with the player who goes down', () => {
    const m = match({}, ARMOURED);
    m.put(m.cy, 0, 0, GUN);
    m.put(m.bob, 10, 0, { armor: ARMOR_MAX });
    // PLASMA_HP a shot: 2 of the 3 points of armour, then the last and 1 of health.
    m.fire(m.cy, 1, chest(10));
    expect(m.state(m.bob)).toMatchObject({ hp: HP_MAX, armor: ARMOR_MAX - PLASMA_HP });
    m.fire(m.cy, 1, chest(10));
    expect(m.state(m.bob)).toMatchObject({ hp: HP_MAX - 1, armor: 0 });
    m.state(m.bob).armor = ARMOR_MAX;
    // 6: the 3 of armour, 3 of health; then 2 more.
    m.fire(m.cy, 4, chest(10));
    expect(m.state(m.bob)).toMatchObject({ hp: 2, armor: 0, down: 0 });
    m.fire(m.cy, 1, chest(10));
    expect(m.state(m.bob)).toMatchObject({ hp: 0, armor: 0 });
    expect(m.state(m.bob).down).toBeGreaterThan(0);
  });

  it('shows in the snapshot, with the full health', () => {
    const m = match({}, ARMOURED);
    m.put(m.bob, 50, 0, { armor: 2 });
    m.ticks(SNAP_EVERY);
    expect(m.snap(m.ann).players.find(p => p.id === 1)).toMatchObject({ hp: HP_MAX, armor: 2 });
  });
});
