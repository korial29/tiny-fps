import { describe, expect, it } from 'vitest';
import {
  BOLT,
  GUN_RANGE,
  NADE,
  NADE_COOL,
  PLASMA_R,
  PLASMA_SPEED,
} from '../../shared/constants/guns';
import { EYE, GRAVITY, INTERP_DELAY, TICK_HZ } from '../../shared/constants/core';
import { FLAK_PELLETS, FLAK_SHARDS, FLAK_SPEED } from '../../shared/flak/constants';
import { ricochet } from '../../shared/flak/bounce';
import { shards } from '../../shared/flak/shells';
import { SMOKE } from '../../shared/ninja/constants';
import { STILL } from '../../shared/physics';
import { fly, launch, lob, toss } from '../../shared/plasma';
import type { Ball, PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import { CATCH, TRAIL, createBalls, onBody } from './balls';
import type { Vec3 } from '../mesh';

/** A roof, and a wall across z = -wall. */
const walled = (wall: number) =>
  build({
    brushes: [
      { min: [-100, -30, -100], max: [100, 0, 100], top: 0, side: 0 },
      { min: [-100, 0, -wall - 1], max: [100, 8, -wall], top: 0, side: 0 },
    ],
    teams: [
      { base: [0, 0, 0], spawns: [[0, 0, 0, 0]] },
      { base: [0, 0, 0], spawns: [[0, 0, 0, 0]] },
    ],
    floor: -25,
    sun: { dir: [0, 1, 0], color: [1, 1, 1] },
    sky: [
      [0, 0, 1],
      [1, 1, 1],
    ],
  });
/** The wall 20 m ahead: grenades and shots on a body meet it. */
const WALL = 20;
const WORLD = walled(WALL);
/** The wall short of GUN_RANGE, far enough for a pistol ball at PLASMA_SPEED to be seen flying (the user, 2026-12-01: as fast as the rifle's). */
const FAR = 75;
const OPEN = walled(FAR);

/** The own player (id 1) at the origin looking along -z, after a step that fired his shot `shots`. */
const me = (o: Partial<PlayerState> = {}): PlayerState => ({
  id: 1,
  x: 0,
  y: 0,
  z: 0,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
  shots: 7,
  ...o,
});
const MUZZLE: Vec3 = [0.2, 1.4, -0.5];
const muzzle = () => MUZZLE;
/** Metres a ball flies in `ms`. */
const flown = (ms: number) => (PLASMA_SPEED * ms) / 1000;
const near = (a: Vec3, b: Vec3, d = 1e-6) => Math.hypot(...a.map((v, i) => v - b[i])) < d;

describe('an own ball', () => {
  it('is drawn at once out of the muzzle, and joins the line from the eye in CATCH seconds', () => {
    const b = createBalls(OPEN);
    // Away from the wall (+z): at PLASMA_SPEED it flies 170 m in the catch and 50 ms more.
    b.fire(me({ yaw: Math.PI }), 1000);
    const first = b.frame(1000, muzzle);
    expect(first.orbs).toHaveLength(1);
    expect(first.orbs[0].p).toEqual(MUZZLE);
    expect(first.orbs[0].d).toEqual([expect.closeTo(0, 9), 0, expect.closeTo(1, 9)]);
    expect(first.orbs[0].tail).toBe(0);
    // Half way through the catch it is between the muzzle and the line.
    const mid = b.frame(1000 + (CATCH * 1000) / 2, muzzle).orbs[0].p;
    expect(mid[0]).toBeGreaterThan(0);
    expect(mid[0]).toBeLessThan(MUZZLE[0]);
    // Then on the line, PLASMA_SPEED out, with its trail.
    const t = 1000 + CATCH * 1000 + 50;
    const [o] = b.frame(t, muzzle).orbs;
    expect(o.p).toEqual([
      expect.closeTo(0, 9),
      expect.closeTo(EYE, 9),
      expect.closeTo(flown(t - 1000), 6),
    ]);
    expect(o.tail).toBe(TRAIL);
  });

  it('is the Hunter’s pistol’s, yellow, to its burst, when `gold` says so of its shooter', () => {
    const b = createBalls(OPEN);
    b.fire(me(), 0);
    const gold = (id: number) => id == 1;
    expect(b.frame(10, muzzle, undefined, gold).orbs[0].gold).toBe(true);
    const wall = (FAR - PLASMA_R) / PLASMA_SPEED;
    expect(b.frame(wall * 1000 + 5, muzzle, undefined, gold).bursts[0][4]).toBe(true);
    const c = createBalls(OPEN);
    c.fire(me(), 0);
    expect(c.frame(10, muzzle).orbs[0].gold).toBe(false);
  });

  it('bursts on the wall where the host’s ball does, once, and is then gone', () => {
    const b = createBalls(OPEN);
    b.fire(me(), 0);
    const host = launch(me());
    fly(OPEN, host, GUN_RANGE, []);
    expect(host.burst).toBe(true);
    // Just short of the wall: still flying.
    const wall = (FAR - PLASMA_R) / PLASMA_SPEED;
    expect(b.frame(wall * 1000 - 5, muzzle)).toMatchObject({ bursts: [] });
    const { orbs, bursts } = b.frame(wall * 1000 + 5, muzzle);
    expect(orbs).toEqual([]);
    expect(bursts).toHaveLength(1);
    expect(near(bursts[0][0], [host.x, host.y, host.z])).toBe(true);
    expect(b.frame(2000, muzzle)).toEqual({ orbs: [], bursts: [] });
  });

  it('goes out of sight at GUN_RANGE with no burst in the open', () => {
    const b = createBalls(OPEN);
    b.fire(me({ yaw: Math.PI }), 0);
    const end = (GUN_RANGE / PLASMA_SPEED) * 1000;
    expect(b.frame(end / 2, muzzle).orbs).toHaveLength(1);
    expect(b.frame(end + 1, muzzle)).toEqual({ orbs: [], bursts: [] });
  });

  it('takes from the host only where it burst: its flight is the own one', () => {
    const b = createBalls(OPEN);
    b.fire(me(), 0);
    const ball = (z: number, burst = false): Ball => ({
      id: 7,
      by: 1,
      x: 0,
      y: EYE,
      z,
      dx: 0,
      dy: 0,
      dz: -1,
      burst,
    });
    // The host's copy is ahead (the lag): it is not drawn.
    b.snapshot([ball(-12)], 1, 20);
    expect(b.frame(40, muzzle).orbs).toHaveLength(1);
    // It burst on a body at 16 m: the own ball bursts there when it gets there.
    b.snapshot([ball(-16, true)], 1, 48);
    const at = (16 / PLASMA_SPEED) * 1000;
    expect(b.frame(at - 5, muzzle).bursts).toEqual([]);
    expect(b.frame(at + 5, muzzle).bursts).toEqual([[[0, EYE, -16], 1, undefined, [-0, 0, -1]]]);
    // A burst behind it ends it at once.
    b.fire(me({ shots: 8 }), 1000);
    b.frame(1060, muzzle);
    b.snapshot([{ ...ball(-2, true), id: 8 }], 1, 1064);
    expect(b.frame(1068, muzzle)).toEqual({
      orbs: [],
      bursts: [[[0, EYE, -2], 1, undefined, [-0, 0, -1]]],
    });
  });

  it('is not burst twice: the host’s word of a burst it already had changes nothing', () => {
    const b = createBalls(OPEN);
    b.fire(me(), 0);
    expect(b.frame(1000, muzzle).bursts).toHaveLength(1);
    const late: Ball = { id: 7, by: 1, x: 0, y: EYE, z: -19.88, dx: 0, dy: 0, dz: -1, burst: true };
    b.snapshot([{ ...late, burst: false }], 1, 1010);
    b.snapshot([late], 1, 1050);
    for (const t of [1100, 1200, 1300]) {
      expect(b.frame(t, muzzle)).toEqual({ orbs: [], bursts: [] });
    }
  });
});

describe('the others’ balls', () => {
  const ball = (o: Partial<Ball> = {}): Ball => ({
    id: 3,
    by: 2,
    x: 10,
    y: 1.6,
    z: 0,
    dx: -1,
    dy: 0,
    dz: 0,
    burst: false,
    ...o,
  });

  it('are drawn INTERP_DELAY late, from the shooter’s muzzle, then flying on from the last place sent', () => {
    const b = createBalls(WORLD);
    const gun: Vec3 = [10.3, 1.4, 0.2];
    const where = (id: number) => (id == 2 ? gun : undefined);
    b.snapshot([ball()], 1, 1000);
    expect(b.frame(1000 + INTERP_DELAY - 1, where).orbs).toEqual([]);
    expect(b.frame(1000 + INTERP_DELAY, where).orbs[0].p).toEqual(gun);
    // On its line once caught, at the speed, from where the snapshot put it then.
    const t = 1000 + INTERP_DELAY + CATCH * 1000 + 20;
    const p = b.frame(t, where).orbs[0].p;
    expect(p).toEqual([expect.closeTo(10 - flown(t - INTERP_DELAY - 1000), 9), 1.6, 0]);
    // A new snapshot puts it right: the line goes on from there.
    b.snapshot([ball({ x: 8, z: 0.1 })], 1, 1050);
    const q = b.frame(t, where).orbs[0].p;
    expect(q[0]).toBeCloseTo(8 - flown(t - INTERP_DELAY - 1050), 9);
    expect(q[2]).toBeCloseTo(0.1, 9);
  });

  it('burst where the host says, when they get there as drawn, and at the latest at its time', () => {
    const b = createBalls(WORLD);
    b.snapshot([ball()], 1, 1000);
    b.snapshot([ball({ x: 9, burst: true })], 1, 1033);
    // As drawn, it reaches x = 9 a metre's flight after it was at 10.
    const at = 1000 + INTERP_DELAY + 1000 / PLASMA_SPEED;
    expect(b.frame(at - 2, muzzle).bursts).toEqual([]);
    expect(b.frame(at + 2, muzzle)).toEqual({
      orbs: [],
      bursts: [[[9, 1.6, 0], 1, undefined, [-1, 0, 0]]],
    });
    // One first seen burst (fired and burst between two snapshots) bursts once, at its time.
    b.snapshot([ball({ id: 4, x: 3, burst: true })], 1, 2000);
    expect(b.frame(2000 + INTERP_DELAY - 1, muzzle)).toEqual({ orbs: [], bursts: [] });
    expect(b.frame(2000 + INTERP_DELAY, muzzle)).toEqual({
      orbs: [],
      bursts: [[[3, 1.6, 0], 1, undefined, [0, 0, 0]]],
    });
    expect(b.frame(2200, muzzle)).toEqual({ orbs: [], bursts: [] });
  });

  it('are gone with no burst when the host stops sending them', () => {
    const b = createBalls(WORLD);
    b.snapshot([ball()], 1, 1000);
    b.snapshot([], 1, 1033);
    expect(b.frame(1033 + INTERP_DELAY - 1, muzzle).orbs).toHaveLength(1);
    expect(b.frame(1033 + INTERP_DELAY, muzzle)).toEqual({ orbs: [], bursts: [] });
  });

  it('take a ball of the own id the client does not know as anyone’s: after a reload, say', () => {
    const b = createBalls(WORLD);
    b.snapshot([ball({ by: 1 })], 1, 1000);
    expect(b.frame(1000 + INTERP_DELAY, muzzle).orbs).toHaveLength(1);
  });
});

describe('a grenade', () => {
  /** The own player after the step that launched a grenade, looking up a little. */
  const lobber = (o: Partial<PlayerState> = {}) =>
    me({ rifled: true, rifle: 100, lob: NADE_COOL, pitch: 0.3, ...o });
  const TICK = 1000 / TICK_HZ;

  it('of the own player flies the ticks the host’s toss() gives it, and bursts where the host’s does', () => {
    const b = createBalls(WORLD);
    b.fire(lobber(), 0);
    const host = lob(lobber());
    const path: Vec3[] = [];
    while (!host.burst) {
      toss(WORLD, host, []);
      path.push([host.x, host.y, host.z]);
    }
    // On the wall, a ball's radius off it.
    expect(path.at(-1)![2]).toBeGreaterThanOrEqual(-WALL);
    expect(path.at(-1)![2]).toBeLessThan(-WALL + PLASMA_R + 1e-3);
    expect(b.frame(0, muzzle).orbs[0].p).toEqual(MUZZLE);
    for (const k of [10, 17, 25]) {
      const [o] = b.frame(k * TICK, muzzle).orbs;
      expect(o.power).toBe(NADE);
      expect(near(o.p, path[k - 1], 1e-3), `tick ${k}`).toBe(true);
    }
    // It falls: its direction dips from one tick to a later one.
    const dy = [10, 25].map(k => b.frame(k * TICK + 1, muzzle).orbs[0].d[1]);
    expect(dy[1]).toBeLessThan(dy[0]);
    const { orbs, bursts } = b.frame(path.length * TICK + 1, muzzle);
    expect(orbs).toEqual([]);
    expect(bursts).toEqual([[path.at(-1), NADE]]);
    // Once: the host's word of the burst does not burst it again.
    b.snapshot([{ ...host, burst: true }], 1, path.length * TICK + 20);
    expect(b.frame(path.length * TICK + 200, muzzle)).toEqual({ orbs: [], bursts: [] });
  });

  it('of the own player bursts short, where the host says it met a body', () => {
    const b = createBalls(WORLD);
    b.fire(lobber(), 0);
    const host = lob(lobber());
    for (let k = 0; k < 12; k++) {
      toss(WORLD, host, []);
    }
    const at: Vec3 = [host.x, host.y, host.z];
    b.snapshot([{ ...host, burst: true }], 1, 5 * TICK);
    expect(b.frame(10 * TICK, muzzle).bursts).toEqual([]);
    const { orbs, bursts } = b.frame(14 * TICK, muzzle);
    expect(orbs).toEqual([]);
    expect(bursts).toEqual([[at, NADE]]);
  });

  it('of another player arcs on from the last snapshot under gravity, and bursts where the host says', () => {
    const b = createBalls(WORLD);
    const d: Vec3 = [0, 0.6, -0.8];
    const ball: Ball = {
      id: 3,
      by: 2,
      x: 1,
      y: 2,
      z: -3,
      dx: d[0],
      dy: d[1],
      dz: d[2],
      burst: false,
      power: NADE,
      v: 30,
    };
    b.snapshot([ball], 1, 1000);
    // Drawn INTERP_DELAY late: 0.2 s after the place of the snapshot.
    expect(b.frame(1000 + INTERP_DELAY, muzzle).orbs).toHaveLength(1);
    const [o] = b.frame(1000 + INTERP_DELAY + 200 + CATCH * 1000, muzzle).orbs;
    const t = 0.2 + CATCH;
    expect(o.power).toBe(NADE);
    expect(near(o.p, [1, 2 + 18 * t - 0.5 * GRAVITY * t * t, -3 - 24 * t], 1e-6)).toBe(true);
    expect(o.d[1]).toBeLessThan(d[1]);
    const at: Vec3 = [1, 0.12, -12];
    b.snapshot([{ ...ball, x: at[0], y: at[1], z: at[2], burst: true }], 1, 1500);
    expect(b.frame(1500 + INTERP_DELAY - 1, muzzle).bursts).toEqual([]);
    expect(b.frame(1500 + INTERP_DELAY, muzzle)).toEqual({ orbs: [], bursts: [[at, NADE]] });
  });

  it('of a ninja is the explosive bomb or the smoke bomb he threw, on the host’s arc, whoever sees it', () => {
    const bomb = me({ rifled: true, pitch: 0.3, power: NADE });
    const smoke = me({ rifled: true, pitch: 0.3, power: SMOKE, lob: NADE_COOL });
    for (const [p, cloud] of [
      [bomb, false],
      [smoke, true],
    ] as const) {
      const host = lob(p);
      const [own, other] = [createBalls(WORLD), createBalls(WORLD)];
      own.fire(p, 0);
      other.snapshot([{ ...host }], 2, 0);
      const [orb] = other.frame(INTERP_DELAY, muzzle, undefined, undefined, () => true).orbs;
      expect([orb.smoke, !!orb.bomb]).toEqual([cloud, !cloud]);
      let n = 0;
      for (; !host.burst; n++) {
        toss(WORLD, host, []);
      }
      other.snapshot([{ ...host }], 2, n * TICK);
      const at: Vec3 = [host.x, host.y, host.z];
      const burst = cloud ? [at, NADE, undefined, undefined, false, true] : [at, NADE];
      expect(own.frame(n * TICK + 1, muzzle).bursts).toEqual([burst]);
      expect(other.frame(n * TICK + INTERP_DELAY, muzzle).bursts).toEqual([burst]);
    }
  });
});

describe('a vehicle’s bolt fired by the own player', () => {
  /** A bolt of the own driver (id 1), named `id` by his bolt count, as the host sends it. */
  const bolt = (id: number, o: Partial<Ball> = {}): Ball => ({
    id,
    by: 1,
    x: 0,
    y: 2,
    z: -3,
    dx: 0,
    dy: 0,
    dz: -1,
    burst: false,
    power: BOLT,
    ...o,
  });

  it('is drawn though an own shot of the same number went out of range unburst', () => {
    // Shots in the open end at GUN_RANGE with no word of a burst from the host.
    const b = createBalls(WORLD);
    b.fire(me({ yaw: Math.PI }), 0);
    b.frame((GUN_RANGE / PLASMA_SPEED) * 1000 + 1, muzzle);
    // Then he takes a vehicle: its bolt count starts low and meets the shot's number.
    b.snapshot([bolt(7)], 1, 5000);
    expect(b.frame(5000 + INTERP_DELAY, muzzle).orbs).toHaveLength(1);
  });

  it('is drawn beside an own shot of the same number still in flight', () => {
    const b = createBalls(WORLD);
    b.fire(me({ yaw: Math.PI }), 0);
    b.snapshot([bolt(7)], 1, 10);
    expect(b.frame(10 + INTERP_DELAY, muzzle).orbs).toHaveLength(2);
  });

  it('is drawn for a ship’s missile too', () => {
    const b = createBalls(WORLD);
    b.fire(me({ yaw: Math.PI }), 0);
    b.frame((GUN_RANGE / PLASMA_SPEED) * 1000 + 1, muzzle);
    b.snapshot([bolt(7, { power: NADE, v: 40, missile: true })], 1, 5000);
    expect(b.frame(5000 + INTERP_DELAY, muzzle).orbs).toHaveLength(1);
  });
});

describe('a ball on the own body', () => {
  /** A foe 10 m ahead of the own player, who shoots at him at `pitch`, flown as the host does. */
  const shot = (pitch: number, over: Partial<PlayerState> = {}): Ball & { hit: boolean } => {
    const foe = me({ id: 2, z: -10, ...over });
    const b = launch(me({ pitch }));
    let hit = false;
    while (!b.burst) {
      hit ||= !!fly(WORLD, b, PLASMA_SPEED / TICK_HZ, [foe]);
    }
    return { ...b, hit };
  };

  it('is told from where the host’s ball burst, from his knees to his head', () => {
    for (const pitch of [-0.12, -0.05, 0, 0.015]) {
      const b = shot(pitch);
      expect(b.hit).toBe(true);
      expect(onBody(b, me({ id: 2, z: -10 }))).toBe(true);
    }
  });

  it('is not one that burst on the wall behind him, nor on the roof at his feet a step off', () => {
    // Over his head: on to the wall at z = -WALL.
    const high = shot(0.3);
    expect(high.hit).toBe(false);
    expect(onBody(high, me({ id: 2, z: -10 }))).toBe(false);
    // Into the roof a metre and a half short of him.
    const low = { ...shot(-0.4), burst: true };
    expect(onBody(low, me({ id: 2, z: -10 }))).toBe(false);
  });

  it('is only a burst ball: one still flying through his place is not a hit yet', () => {
    const at = me({ id: 2, z: -10 });
    const ball: Ball = { id: 1, by: 1, x: 0, y: 1, z: -10, dx: 0, dy: 0, dz: -1, burst: false };
    expect(onBody(ball, at)).toBe(false);
    expect(onBody({ ...ball, burst: true }, at)).toBe(true);
  });
});

describe('the own flak shotgun (the user, 2026-12-01)', () => {
  const p = () => me({ flaked: true, shots: 8, power: 1, shells: 1, flak: 23 });

  it('flies one barrel of shards as the host does, off the wall they bounce on, with a spark at each bounce', () => {
    const balls = createBalls(WORLD);
    balls.flak(p(), 0, false);
    // Each shard the host's: the same path, tick by tick, off the wall at z = -20.
    const host = shards(p());
    expect(balls.frame(0, muzzle).orbs).toHaveLength(FLAK_SHARDS);
    const bursts: Vec3[] = [];
    let bounces = 0;
    for (let t = 16; t < 2000; t += 16) {
      bursts.push(...balls.frame(t, muzzle).bursts.map(b => b[0]));
      bounces += balls.bounced().length;
    }
    for (const b of host) {
      while (!b.burst) {
        ricochet(WORLD, b, FLAK_SPEED / TICK_HZ, []);
      }
    }
    expect(bounces).toBeGreaterThanOrEqual(FLAK_SHARDS);
    expect(bursts).toHaveLength(FLAK_SHARDS);
    host.forEach((b, i) => expect(near(bursts[i], [b.x, b.y, b.z], 1e-5)).toBe(true));
  });

  it('flies both barrels of pellets straight to the wall', () => {
    const balls = createBalls(WORLD);
    balls.flak({ ...p(), shells: 0, power: 2, shots: 14 }, 0, true);
    expect(balls.frame(0, muzzle).orbs).toHaveLength(2 * FLAK_PELLETS);
    expect(balls.frame(5000, muzzle).bursts).toEqual([]);
  });
});
