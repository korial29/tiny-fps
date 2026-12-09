import { describe, expect, it } from 'vitest';
import { EAST, GUN, chest, match } from '../../../test/weapon';
import {
  AMMO_MAX,
  CHARGE_MAX,
  CHARGE_TICKS,
  GUN_RANGE,
  HEADSHOT,
  PLASMA_HP,
  PLASMA_MAX,
  PLASMA_R,
} from '../constants/guns';
import { HP_MAX } from '../constants/health';
import { PLAYER_R, SNAP_EVERY } from '../constants/core';
import { PLASMA_LAG, PLASMA_STEP, launch } from '../plasma';
import { KEY, MODE } from '../types';
import type { Snapshot } from '../types';

const { FIRE } = KEY;

describe('a shot', () => {
  it('hits the enemy in front: he loses PLASMA_HP and the shooter counts a hit', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    m.put(m.bob, 10);
    m.fire(m.cy, 1, chest(10));
    expect(m.state(m.bob).hp).toBe(HP_MAX - PLASMA_HP);
    expect(m.state(m.bob).down).toBe(0);
    expect([m.state(m.cy).shots, m.state(m.cy).hits, m.state(m.cy).ammo]).toEqual([
      1,
      1,
      AMMO_MAX - 1,
    ]);
    // Nobody else paid for it.
    expect([m.state(m.ann).hp, m.state(m.dee).hp, m.state(m.cy).hp]).toEqual([
      HP_MAX,
      HP_MAX,
      HP_MAX,
    ]);
    // The snapshot shows all of it.
    m.ticks(SNAP_EVERY);
    const players = m.snap(m.ann).players;
    expect(players.find(p => p.id === 1)).toMatchObject({ hp: HP_MAX - PLASMA_HP, down: 0 });
    expect(players.find(p => p.id === 2)).toMatchObject({ shots: 1, hits: 1, ammo: AMMO_MAX - 1 });
  });

  it('fires with no hit when nobody is there, and counts a shot but no hit', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    m.put(m.bob, 10, 5);
    m.fire(m.cy, 2);
    expect([m.state(m.cy).shots, m.state(m.cy).hits]).toEqual([2, 0]);
    expect(m.state(m.bob).hp).toBe(HP_MAX);
  });

  it('does not hit a teammate, and goes through him to the enemy behind', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    m.put(m.ann, 5);
    m.fire(m.cy);
    expect([m.state(m.ann).hp, m.state(m.cy).hits]).toEqual([HP_MAX, 0]);
    m.put(m.bob, 10);
    m.fire(m.cy, 1, chest(10));
    expect([m.state(m.ann).hp, m.state(m.bob).hp, m.state(m.cy).hits]).toEqual([
      HP_MAX,
      HP_MAX - PLASMA_HP,
      1,
    ]);
  });

  it('hits the nearest of two enemies in line', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    m.put(m.dee, 14);
    m.put(m.bob, 8);
    m.fire(m.cy, 1, chest(8));
    expect([m.state(m.bob).hp, m.state(m.dee).hp]).toEqual([HP_MAX - PLASMA_HP, HP_MAX]);
  });

  it('goes where the look goes: the yaw and the pitch of the input', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    m.put(m.bob, 10);
    // Up over his head, away to the side.
    m.fire(m.cy, 1, { pitch: 0.2 });
    m.fire(m.cy, 1, { yaw: EAST + 0.2 });
    expect(m.state(m.bob).hp).toBe(HP_MAX);
    // A little low, at his chest.
    m.fire(m.cy, 1, { pitch: -0.03 });
    expect(m.state(m.bob).hp).toBe(HP_MAX - PLASMA_HP);
    expect(m.state(m.cy).shots).toBe(3);
  });

  it('does not go through a brush, and does hit one in front of the wall', () => {
    const m = match();
    // The wall at x = 30 spans z from -10 to 10.
    m.put(m.cy, 20, 0, GUN);
    m.put(m.bob, 40);
    m.fire(m.cy);
    expect(m.state(m.bob).hp).toBe(HP_MAX);
    m.put(m.bob, 26);
    m.fire(m.cy, 1, chest(6));
    expect(m.state(m.bob).hp).toBe(HP_MAX - PLASMA_HP);
    // Round the end of the wall, it does not stop him.
    m.put(m.cy, 20, 12, { ...GUN, cool: 0 });
    m.put(m.bob, 40, 12);
    m.fire(m.cy, 1, chest(20));
    expect(m.state(m.bob).hp).toBe(HP_MAX - PLASMA_HP);
  });

  it('does not reach past GUN_RANGE, 200 m (the user, 2026-12-10)', () => {
    expect(GUN_RANGE).toBe(200);
    const m = match();
    // Along the slab's diagonal, north-east from its south-west corner, clear of the wall and of Dee.
    const look = { yaw: (-3 * Math.PI) / 4 };
    const at = (d: number) => -95 + d / Math.SQRT2;
    m.put(m.cy, -95, -95, GUN);
    m.put(m.dee, 0, -60);
    m.put(m.bob, at(GUN_RANGE + 5), at(GUN_RANGE + 5));
    m.fire(m.cy, 1, chest(GUN_RANGE + 5, look));
    expect(m.state(m.bob).hp).toBe(HP_MAX);
    m.put(m.bob, at(GUN_RANGE - 10), at(GUN_RANGE - 10));
    m.fire(m.cy, 1, chest(GUN_RANGE - 10, look));
    expect(m.state(m.bob).hp).toBe(HP_MAX - PLASMA_HP);
  });

  it('hits a low target only below the standing eye: a crouched one is passed over', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    m.put(m.bob, 10);
    m.send(m.bob, KEY.CROUCH);
    m.ticks(SNAP_EVERY * 2);
    m.fire(m.cy);
    expect(m.state(m.bob).mode).toBe(MODE.CROUCH);
    expect(m.state(m.bob).hp).toBe(HP_MAX);
  });

  it('counts the hits modulo 256', () => {
    const m = match();
    m.put(m.cy, 0, 0, { ...GUN, hits: 255 });
    m.put(m.bob, 10);
    m.fire(m.cy);
    expect(m.state(m.cy).hits).toBe(0);
  });
});

describe('a charged shot', () => {
  /** Cy holds FIRE `n` steps at Bob, 10 m east, then lets go; then the ball lands. */
  const charged = (n: number) => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    m.put(m.bob, 10);
    m.ticks(SNAP_EVERY);
    // The press's plain shot lands on nobody: only the charged ball is under test.
    m.put(m.bob, 10, 40);
    m.hold(m.cy, 1, FIRE, chest(10));
    m.land();
    m.put(m.bob, 10);
    m.ticks(SNAP_EVERY);
    m.hold(m.cy, n - 1, FIRE, chest(10));
    const held = { ...m.state(m.cy) };
    m.hold(m.cy, 1, 0, chest(10));
    const { power } = m.state(m.cy);
    m.land();
    return { m, held, power };
  };

  it('takes CHARGE_MAX at the full charge, spending CHARGE_MAX shots on one ball', () => {
    const { m, held, power } = charged(CHARGE_TICKS + 20);
    expect([held.charge, held.shots, held.ammo]).toEqual([CHARGE_TICKS, 1, AMMO_MAX - 1]);
    expect(power).toBe(CHARGE_MAX);
    expect(m.state(m.cy)).toMatchObject({ shots: 2, hits: 1, ammo: AMMO_MAX - 1 - CHARGE_MAX });
    // CHARGE_MAX * PLASMA_HP is past HP_MAX: a full charge puts a foe with no armour down.
    expect(CHARGE_MAX * PLASMA_HP).toBeGreaterThanOrEqual(HP_MAX);
    expect(m.state(m.bob).hp).toBe(0);
    expect(m.state(m.bob).down).toBeGreaterThan(0);
  });

  it('takes PLASMA_HP for each of its strength: half a charge is 3, 6 health', () => {
    const { m, power } = charged(35);
    expect(power).toBe(3);
    expect(m.state(m.bob).hp).toBe(HP_MAX - 3 * PLASMA_HP);
    expect(m.state(m.cy).ammo).toBe(AMMO_MAX - 4);
  });

  it('shows the charge and the ball’s strength in the snapshot', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    m.hold(m.cy, 40, FIRE);
    m.ticks(SNAP_EVERY);
    expect(m.snap(m.ann).players.find(p => p.id === 2)!.charge).toBe(40);
    m.send(m.cy, 0);
    m.ticks(SNAP_EVERY);
    expect(m.snap(m.ann).balls?.[0]).toMatchObject({ by: 2, power: 3 });
  });
});

describe('a ball and the shooter’s lag', () => {
  /** Where the ball of Cy's next shot starts: the eye, flown on by his lag (`back` ticks). */
  const [X0, Z0] = [-90, 60];
  const start = (back: number, view?: number) => {
    const m = match();
    // Far west and north: the lag clamp (PLASMA_LAG * PLASMA_STEP = 200 m) must not reach the wall at x = 30.
    m.put(m.cy, X0, Z0, GUN);
    m.ticks(40);
    m.tap(m.cy, { view: view ?? m.room['ticks'] - back });
    return m.room['balls'][0];
  };

  it('starts where the shooter saw it start: flown on by the ticks from his view to now', () => {
    expect(start(0).x).toBe(X0);
    expect(start(6).x).toBeCloseTo(X0 + 6 * PLASMA_STEP, 9);
    expect(start(2.5).x).toBeCloseTo(X0 + 2.5 * PLASMA_STEP, 9);
    // At most PLASMA_LAG ticks, and none for a view ahead of now.
    expect(PLASMA_LAG).toBe(12);
    expect(start(30).x).toBeCloseTo(X0 + PLASMA_LAG * PLASMA_STEP, 9);
    expect(start(-3).x).toBe(X0);
    // An input with no view (it saw no snapshot) reads 0: far back, the most.
    expect(start(0, 0).x).toBeCloseTo(X0 + PLASMA_LAG * PLASMA_STEP, 9);
  });

  it('hits on that stretch an enemy who is on it now, and bursts on a brush there', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    m.put(m.bob, 4);
    m.ticks(SNAP_EVERY);
    m.tap(m.cy, chest(4, { view: m.room['ticks'] - 6 }));
    // At once, with the input: no tick has run.
    expect([m.state(m.bob).hp, m.state(m.cy).hits]).toEqual([HP_MAX - PLASMA_HP, 1]);
    expect(m.room['balls'][0]).toMatchObject({
      burst: true,
      x: expect.closeTo(4 - PLAYER_R - PLASMA_R, 6),
    });
    const n = match();
    // The wall at x = 30.
    n.put(n.cy, 25, 0, GUN);
    n.ticks(SNAP_EVERY);
    n.tap(n.cy, { view: n.room['ticks'] - 8 });
    expect(n.room['balls'][0]).toMatchObject({ burst: true, x: expect.closeTo(30 - PLASMA_R, 6) });
  });

  it('can be dodged: a target that steps off the line before the ball arrives is not hit', () => {
    const m = match();
    // North of the wall.
    m.put(m.cy, 0, 20, GUN);
    m.put(m.bob, 80, 20);
    m.ticks(SNAP_EVERY);
    m.tap(m.cy, chest(80));
    // The ball takes 80 / PLASMA_STEP = 4.8 ticks to come 80 m; after 2 he steps a metre aside.
    m.ticks(2);
    expect(m.room['balls'][0].x).toBeCloseTo(2 * PLASMA_STEP * Math.cos(chest(80).pitch!), 4);
    m.put(m.bob, 80, 21);
    m.land();
    expect([m.state(m.bob).hp, m.state(m.cy).hits]).toEqual([HP_MAX, 0]);
    // One who steps into its way is hit.
    m.put(m.cy, 0, 20, GUN);
    m.put(m.bob, 80, 23);
    m.ticks(SNAP_EVERY);
    m.tap(m.cy, chest(80));
    m.ticks(2);
    m.put(m.bob, 80, 20);
    m.land();
    expect([m.state(m.bob).hp, m.state(m.cy).hits]).toEqual([HP_MAX - PLASMA_HP, 1]);
  });

  it('passes through one who lies down, to the next one', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    m.put(m.bob, 10, 0, { hp: 0, down: 80 });
    m.fire(m.cy);
    expect([m.state(m.bob).hp, m.state(m.cy).hits]).toEqual([0, 0]);
    m.put(m.dee, 14);
    m.fire(m.cy, 1, chest(14));
    expect([m.state(m.dee).hp, m.state(m.cy).hits]).toEqual([HP_MAX - PLASMA_HP, 1]);
  });
});

describe('the balls on the wire', () => {
  it('go in every snapshot while they fly, named by the shooter’s shots, and once more where they burst', () => {
    const m = match();
    // 190 m away, north of the wall, almost GUN_RANGE: the ball flies about 12 ticks, the longest a
    // pistol ball can.
    m.put(m.cy, -95, 20, { ...GUN, shots: 41 });
    m.put(m.bob, 95, 20);
    m.even();
    m.tap(m.cy);
    const seen: Snapshot[] = [];
    for (let k = 0; k < 40; k++) {
      m.room.tick();
      if (m.room['ticks'] % SNAP_EVERY === 0) {
        seen.push(m.snap(m.ann));
      }
    }
    const flying = seen.filter(s => s.balls?.some(b => !b.burst));
    const burst = seen.filter(s => s.balls?.some(b => b.burst));
    expect(flying.length).toBeGreaterThanOrEqual(4);
    expect(burst).toHaveLength(1);
    expect(seen.at(-1)!.balls).toBeUndefined();
    const [b] = flying[0].balls!;
    expect(b).toMatchObject({ id: 42, by: 2, burst: false, y: 2.59375, z: 20 });
    expect([b.dx, b.dy, b.dz]).toEqual([
      expect.closeTo(1, 9),
      expect.closeTo(0, 9),
      expect.closeTo(0, 9),
    ]);
    // Each snapshot 2 ticks further on, to 1/32 m.
    const x = flying.map(s => s.balls![0].x);
    x.slice(1).forEach((v, k) => expect(v - x[k]).toBeCloseTo(2 * PLASMA_STEP, 1));
    // It burst in front of Bob's head, a level look from the eye, who lost HEADSHOT shots.
    expect(burst[0].balls![0].x).toBeCloseTo(95 - PLAYER_R - PLASMA_R, 1);
    expect(m.state(m.bob).hp).toBe(HP_MAX - HEADSHOT * PLASMA_HP);
  });

  it('are gone without a burst when they have flown GUN_RANGE', () => {
    const m = match();
    m.put(m.cy, -50, 50, { ...GUN, yaw: EAST });
    m.tap(m.cy);
    let last: Snapshot | undefined;
    for (let k = 0; k < 130; k++) {
      const flies = m.room['balls'].length > 0;
      m.room.tick();
      if (flies && m.room['ticks'] % SNAP_EVERY === 0) {
        last = m.snap(m.ann);
      }
    }
    expect(m.room['balls']).toHaveLength(0);
    expect(last!.balls!.every(b => !b.burst)).toBe(true);
    expect(last!.balls![0].x).toBeCloseTo(-50 + GUN_RANGE, 0);
  });

  it('are PLASMA_MAX in flight at most: past it, the oldest bursts', () => {
    const m = match();
    m.put(m.cy, 0, -50, GUN);
    const many = Array.from({ length: PLASMA_MAX }, (_, k) =>
      Object.assign(launch(m.state(m.cy)), { id: k, x: k, z: 60 }),
    );
    m.room['balls'].push(...many);
    m.tap(m.cy);
    expect(m.room['balls']).toHaveLength(PLASMA_MAX + 1);
    expect(m.room['balls'].filter(b => b.burst).map(b => b.id)).toEqual([0]);
    m.even();
    const { balls } = m.snap(m.ann);
    expect(balls).toHaveLength(PLASMA_MAX + 1);
    expect(balls!.filter(b => b.burst).map(b => b.id)).toEqual([0]);
    expect(m.room['balls']).toHaveLength(PLASMA_MAX);
  });

  it('are dropped with the last player', () => {
    const m = match();
    m.put(m.cy, 0, 0, GUN);
    m.tap(m.cy);
    for (const c of [m.ann, m.bob, m.cy, m.dee]) {
      m.room.disconnect(c);
    }
    m.room.tick();
    expect(m.room['balls']).toHaveLength(0);
  });
});
