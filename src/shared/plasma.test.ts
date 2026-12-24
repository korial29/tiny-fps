import { describe, expect, it } from 'vitest';
import { EAST, yard } from '../../test/yard';
import { EYE, PLAYER_H, PLAYER_R, TICK_HZ, GRAVITY, ORBIT } from './constants/core';
import {
  GUN_RANGE,
  PLASMA_R,
  PLASMA_SPEED,
  RIFLE_SPEED,
  NADE,
  NADE_HP,
  MISSILE_R,
  NADE_R,
  NADE_RANGE,
  NADE_SPEED,
  DISK_R,
  DISK_RANGE,
  DISK_REACH,
  BOLT,
  GUN_BOLT,
} from './constants/guns';
import { LOW_EYE, LOW_H } from './constants/movement';
import { MOON } from './moon';
import { spawn } from './physics';
import {
  PLASMA_STEP,
  blast,
  cylinder,
  disk,
  fly,
  launch,
  lob,
  speedOf,
  stepOf,
  toss,
  wave,
} from './plasma';
import { MODE, TEX } from './types';
import type { PlayerState } from './types';
import { build } from './world';
import type { Brush, World } from './world';

/** Only the ground of the yard: nothing stands in a ball's way. */
const flat = build({ ...yard.def, brushes: [yard.def.brushes[0]] });

/** A shooter at the origin looking east, and a foe standing at (x, 0, z). */
const shooter = (over: Partial<PlayerState> = {}): PlayerState =>
  Object.assign(spawn(0, flat, 0), { x: 0, y: 0, z: 0, yaw: EAST, shots: 9 }, over);
const foe = (x: number, z = 0, over: Partial<PlayerState> = {}): PlayerState =>
  Object.assign(spawn(1, flat, 0), { x, y: 0, z }, over);

/** The ball `p` fires, flown all the way: the foe it burst on. */
const shoot = (w: World, p: PlayerState, foes: PlayerState[]) => fly(w, launch(p), GUN_RANGE, foes);

const wall = (x0: number, x1: number, z0 = -5, z1 = 5): Brush => ({
  min: [x0, 0, z0],
  max: [x1, 6, z1],
  top: TEX.TILE,
  side: TEX.BRICK,
});
const walled = (...b: Brush[]) => build({ ...flat.def, brushes: [...flat.def.brushes, ...b] });

describe('a plasma ball', () => {
  it('leaves the eye of the mode along the look, named by the shots count, with the range to go', () => {
    const b = launch(shooter({ x: 3, z: 4, pitch: 0.3 }), 1);
    expect(b).toMatchObject({ id: 9, by: 0, team: 1, x: 3, y: EYE, z: 4, left: GUN_RANGE });
    expect(b.burst).toBe(false);
    expect([b.dx, b.dy, b.dz]).toEqual([
      expect.closeTo(Math.cos(0.3), 9),
      expect.closeTo(Math.sin(0.3), 9),
      expect.closeTo(0, 9),
    ]);
    expect(launch(shooter({ mode: MODE.CROUCH })).y).toBe(LOW_EYE);
  });

  it('flies PLASMA_SPEED: PLASMA_STEP metres a tick, and is spent after GUN_RANGE', () => {
    expect(PLASMA_STEP * TICK_HZ).toBeCloseTo(PLASMA_SPEED, 9);
    const b = launch(shooter());
    let n = 0;
    while (b.left > 0 && n < 1000) {
      expect(fly(flat, b, PLASMA_STEP, [])).toBeUndefined();
      expect(b.burst).toBe(false);
      n++;
    }
    // A whole number of steps to the metre, give or take the last hair of float rounding.
    expect(Math.abs(n - GUN_RANGE / PLASMA_STEP)).toBeLessThanOrEqual(1);
    expect(b.x).toBeCloseTo(GUN_RANGE, 9);
    expect(b.left).toBe(0);
  });

  it("flies the pistol's ball at 1000 m/s as far as 200 m, the rifle's round at 400 (the user, 2026-12-10)", () => {
    expect([PLASMA_SPEED, GUN_RANGE, RIFLE_SPEED]).toEqual([1000, 200, 400]);
    expect(stepOf(launch(shooter())) * TICK_HZ).toBeCloseTo(1000, 9);
    expect(stepOf(launch(shooter({ power: 5 }))) * TICK_HZ).toBeCloseTo(1000, 9);
    expect(stepOf(launch(shooter({ rifled: true }))) * TICK_HZ).toBe(400);
    // The katana's arc keeps its own.
    expect(stepOf(wave(shooter({ cut: 5 })))).toBeLessThan(PLASMA_STEP);
  });

  it('sweeps its whole step: a body or a thin wall inside one tick of flight stops it', () => {
    // 16.7 m a tick: a foe and a 5 cm wall both lie inside the first step from the eye.
    expect(PLASMA_STEP).toBeGreaterThan(16);
    const f = foe(8);
    const b = launch(shooter());
    expect(fly(flat, b, PLASMA_STEP, [f])).toBe(f);
    expect([b.burst, b.x]).toEqual([true, expect.closeTo(8 - PLAYER_R - PLASMA_R, 9)]);
    const thin = walled(wall(10, 10.05));
    const c = launch(shooter());
    expect(fly(thin, c, PLASMA_STEP, [foe(12)])).toBeUndefined();
    expect([c.burst, c.x]).toEqual([true, expect.closeTo(10 - PLASMA_R, 9)]);
  });

  it('hits an enemy in front, at the eye height of the look', () => {
    const f = foe(10);
    expect(shoot(flat, shooter(), [f])).toBe(f);
    // The eye is 1.6 m up and the cylinder 1.8 m: a look 0.015 rad up still hits at 10 m...
    expect(shoot(flat, shooter({ pitch: 0.015 }), [f])).toBe(f);
    // ...and 0.1 rad up passes over the head, and 0.1 rad down hits the body.
    expect(shoot(flat, shooter({ pitch: 0.1 }), [f])).toBeUndefined();
    expect(shoot(flat, shooter({ pitch: -0.1 }), [f])).toBe(f);
    expect(shoot(flat, shooter({ pitch: -0.2 }), [f])).toBeUndefined();
    expect(EYE).toBeLessThan(PLAYER_H);
  });

  it('bursts on the body where it meets it, a ball’s radius out of it', () => {
    const b = launch(shooter());
    expect(fly(flat, b, GUN_RANGE, [foe(10)])).toBeDefined();
    expect(b.burst).toBe(true);
    expect(b.x).toBeCloseTo(10 - PLAYER_R - PLASMA_R, 9);
    expect(b.left).toBeCloseTo(GUN_RANGE - b.x, 9);
  });

  it('is a ball wider than a laser: a miss by more than PLAYER_R + PLASMA_R sideways, a hit by less', () => {
    const r = PLAYER_R + PLASMA_R;
    expect(shoot(flat, shooter(), [foe(10, r - 0.01)])).toBeDefined();
    expect(shoot(flat, shooter(), [foe(10, -(r - 0.01))])).toBeDefined();
    expect(shoot(flat, shooter(), [foe(10, r + 0.01)])).toBeUndefined();
    // Behind the shooter, or off to the side.
    expect(shoot(flat, shooter(), [foe(-10)])).toBeUndefined();
    expect(shoot(flat, shooter(), [foe(0, 10)])).toBeUndefined();
  });

  it('goes along the yaw, whatever way he faces', () => {
    for (const [yaw, x, z] of [
      [0, 0, -9],
      [Math.PI, 0, 9],
      [Math.PI / 2, -9, 0],
      [Math.PI / 4, -9 * Math.SQRT1_2, -9 * Math.SQRT1_2],
    ]) {
      expect(shoot(flat, shooter({ yaw }), [foe(x, z)]), `yaw ${yaw}`).toBeDefined();
      expect(shoot(flat, shooter({ yaw: yaw + 0.2 }), [foe(x, z)]), `yaw ${yaw}`).toBeUndefined();
    }
  });

  it('takes the nearest of two in line, and the one it reaches when the near one is beside it', () => {
    const [near, far] = [foe(6), foe(12)];
    expect(shoot(flat, shooter(), [far, near])).toBe(near);
    expect(shoot(flat, shooter(), [near, far])).toBe(near);
    const beside = foe(6, 1);
    expect(shoot(flat, shooter(), [beside, far])).toBe(far);
  });

  it('is as low as the target: a slide or a crouch passes under a ball from the standing eye', () => {
    expect(shoot(flat, shooter(), [foe(10, 0, { mode: MODE.CROUCH })])).toBeUndefined();
    expect(shoot(flat, shooter(), [foe(10, 0, { mode: MODE.SLIDE })])).toBeUndefined();
    expect(LOW_H).toBeLessThan(EYE);
    // From a crouch, the eye is down at 0.7 m: the same low target is hit.
    const low = shooter({ mode: MODE.CROUCH });
    expect(shoot(flat, low, [foe(10, 0, { mode: MODE.CROUCH })])).toBeDefined();
    expect(LOW_EYE).toBeLessThan(LOW_H);
    // And a standing target is hit by the low eye too.
    expect(shoot(flat, low, [foe(10)])).toBeDefined();
  });

  it('hits from above and from below, down a slope of fire', () => {
    // From a roof 8 m up, looking 0.7 rad down.
    const up = shooter({ y: 8, pitch: -0.7 });
    const x = (8 + EYE - 0.9) / Math.tan(0.7);
    expect(shoot(flat, up, [foe(x)])).toBeDefined();
    expect(shoot(flat, up, [foe(x + 4)])).toBeUndefined();
    // From the ground, up at one standing on a roof 5 m up.
    const below = shooter({ pitch: Math.atan2(5 + 0.9 - EYE, 10) });
    expect(shoot(flat, below, [foe(10, 0, { y: 5 })])).toBeDefined();
    expect(shoot(flat, below, [foe(10)])).toBeUndefined();
  });

  it('bursts on a brush a ball’s radius before its face, and not on one behind the target or beside the line', () => {
    const f = foe(10);
    expect(shoot(walled(wall(5, 5.5)), shooter(), [f])).toBeUndefined();
    const b = launch(shooter());
    fly(walled(wall(5, 5.5)), b, GUN_RANGE, []);
    expect(b.burst).toBe(true);
    expect(b.x).toBeCloseTo(5 - PLASMA_R, 9);
    expect(shoot(walled(wall(12, 12.5)), shooter(), [f])).toBe(f);
    expect(shoot(walled(wall(5, 5.5, 3, 8)), shooter(), [f])).toBe(f);
    // A wall whose edge passes within the ball's radius of its centre stops it.
    expect(shoot(walled(wall(5, 5.5, PLASMA_R - 0.01, 8)), shooter(), [f])).toBeUndefined();
    // A low step does not stop it: the eye is above the top.
    const step = { ...wall(5, 5.5), max: [5.5, 1, 5] as [number, number, number] };
    expect(shoot(walled(step), shooter(), [f])).toBe(f);
    // A floor does: aimed down into the flat ground, it bursts there, short of a target standing
    // under it.
    const down = launch(shooter({ pitch: -0.5 }));
    expect(fly(flat, down, GUN_RANGE, [foe(30, 0, { y: -5 })])).toBeUndefined();
    expect([down.burst, down.y]).toEqual([true, expect.closeTo(PLASMA_R, 9)]);
  });

  it('flies a tick at a time to the same end as in one go', () => {
    const f = foe(30, 0.2);
    const b = launch(shooter());
    let hit: PlayerState | undefined;
    for (let k = 0; k < 100 && !b.burst; k++) {
      hit = fly(flat, b, PLASMA_STEP, [f]);
    }
    const c = launch(shooter());
    expect(hit).toBe(f);
    expect(fly(flat, c, GUN_RANGE, [f])).toBe(f);
    expect(b.x).toBeCloseTo(c.x, 9);
  });

  it('reaches GUN_RANGE and no further', () => {
    expect(shoot(flat, shooter(), [foe(GUN_RANGE - 1)])).toBeDefined();
    expect(shoot(flat, shooter(), [foe(GUN_RANGE + 1)])).toBeUndefined();
  });
});

describe("a mounted gun's bolt", () => {
  it("flies as fast as a rifle round, a vehicle's bolt as before", () => {
    expect(speedOf({ power: GUN_BOLT })).toBe(400);
    expect(speedOf({ power: BOLT })).toBe(120);
  });
});

describe("the Hunter's disc (the user, 2026-11-25: too hard to land)", () => {
  const thrown = (z: number, w = flat) => {
    const b = disk(shooter());
    return [fly(w, b, DISK_RANGE, [foe(10, z)]), b] as const;
  };

  it('hits a body it passes DISK_REACH from, and misses one just further', () => {
    expect(DISK_REACH).toBeGreaterThan(DISK_R);
    const r = PLAYER_R + DISK_REACH;
    expect(thrown(r - 0.01)[0]).toBeDefined();
    expect(thrown(-(r - 0.01))[0]).toBeDefined();
    expect(thrown(r + 0.01)[0]).toBeUndefined();
    // Bursting DISK_REACH out of the body, on the near side.
    const [, b] = thrown(0);
    expect(b.x).toBeCloseTo(10 - PLAYER_R - DISK_REACH, 5);
  });

  it('still brushes past a wall its DISK_R clears', () => {
    // A wall's face 0.3 m beside the line: further than DISK_R, nearer than DISK_REACH.
    const [hit, b] = thrown(20, walled(wall(4, 6, 0.3, 2)));
    expect(hit).toBeUndefined();
    expect(b.burst).toBe(false);
  });
});

describe('cylinder', () => {
  it('is the distance into an upright cylinder, Infinity on a miss, 0 from inside', () => {
    const c = foe(10);
    expect(cylinder([0, 1, 0], [1, 0, 0], c, 0.5, PLAYER_H)).toBeCloseTo(9.5, 9);
    expect(cylinder([0, 1, 0], [-1, 0, 0], c, 0.5, PLAYER_H)).toBe(Infinity);
    expect(cylinder([0, 3, 0], [1, 0, 0], c, 0.5, PLAYER_H)).toBe(Infinity);
    expect(cylinder([10, 1, 0], [1, 0, 0], c, 0.5, PLAYER_H)).toBe(0);
    // Straight down onto the head.
    expect(cylinder([10.1, 5, 0], [0, -1, 0], c, 0.5, PLAYER_H)).toBeCloseTo(5 - PLAYER_H, 9);
  });
});

describe('a grenade', () => {
  /** The grenade `p` launches, tossed to its burst: the places it went through, tick by tick, and the foe it burst on. */
  const thrown = (w: World, p: PlayerState, foes: PlayerState[] = []) => {
    const b = lob(p);
    const path: [number, number, number][] = [[b.x, b.y, b.z]];
    let hit: PlayerState | undefined;
    while (!b.burst && path.length < 5000) {
      hit = toss(w, b, foes);
      path.push([b.x, b.y, b.z]);
    }
    return { b, path, hit };
  };

  it('leaves the eye along the look at NADE_SPEED, with no drift, named like a ball', () => {
    const b = lob(shooter({ rifled: true, shots: 12, pitch: 0.2 }));
    expect(b).toMatchObject({ id: 12, by: 0, power: NADE, v: NADE_SPEED, left: NADE_RANGE });
    expect([b.dx, b.dy, b.dz]).toEqual([
      expect.closeTo(Math.cos(0.2), 9),
      expect.closeTo(Math.sin(0.2), 9),
      expect.closeTo(0, 9),
    ]);
    expect(b.y).toBeCloseTo(EYE, 5);
  });

  it('falls in an arc under gravity and bursts on the floor where the parabola lands', () => {
    const { b, path } = thrown(flat, shooter());
    // Level from the eye: down to a ball's radius over the floor in sqrt(2 h / g) seconds.
    const t = Math.sqrt((2 * (EYE - PLASMA_R)) / GRAVITY);
    expect(b.burst).toBe(true);
    expect(b.y).toBeCloseTo(PLASMA_R, 3);
    expect(Math.abs(b.x - NADE_SPEED * t)).toBeLessThan(NADE_SPEED / TICK_HZ);
    expect(Math.abs(path.length - 1 - t * TICK_HZ)).toBeLessThan(1.5);
    // Higher it goes further, over a top where it flies level.
    const up = thrown(flat, shooter({ pitch: 0.5 }));
    const top = Math.max(...up.path.map(q => q[1]));
    expect(top).toBeCloseTo(EYE + (NADE_SPEED * Math.sin(0.5)) ** 2 / (2 * GRAVITY), 0);
    expect(up.b.x).toBeGreaterThan(50);
    expect(up.b.z).toBeCloseTo(0, 5);
  });

  it('follows the map’s gravity: twice as far on the moon', () => {
    const moon = build({ ...flat.def, gravity: 0.5 });
    const [here, there] = [flat, moon].map(w => thrown(w, shooter({ pitch: 0.3 })).b.x);
    expect(there / here).toBeGreaterThan(1.8);
  });

  it('bursts on the first wall, and on the first foe, not on one who is not handed in', () => {
    const w = walled(wall(20, 21));
    const onWall = thrown(w, shooter({ pitch: 0.2 }));
    expect(onWall.b.burst).toBe(true);
    // Within a ball's radius of the wall: the grid finds a brush in the cells the tick crosses.
    expect(onWall.b.x).toBeGreaterThan(20 - PLASMA_R - 1e-3);
    expect(onWall.b.x).toBeLessThanOrEqual(20);
    expect(onWall.b.y).toBeGreaterThan(1);
    const f = foe(8);
    const onFoe = thrown(w, shooter(), [f]);
    expect(onFoe.hit).toBe(f);
    expect(onFoe.b.x).toBeCloseTo(8 - PLAYER_R - PLASMA_R, 3);
    expect(thrown(w, shooter(), []).b.x).toBeGreaterThan(10);
  });

  it("flies straight as a ship's missile, with no gravity, to the end of its range", () => {
    const b = { ...lob(shooter({ pitch: 0.1 })), missile: true };
    const [dy, y0] = [b.dy, b.y];
    for (let k = 0; k < 120 && !b.burst; k++) {
      toss(flat, b, []);
    }
    expect(b.dy).toBeCloseTo(dy, 6);
    expect(b.y - y0).toBeCloseTo(Math.tan(0.1) * b.x, 2);
  });

  it('bursts in the air at the end of its range', () => {
    const w = build({ ...flat.def, gravity: 0.2 });
    const { b } = thrown(w, shooter({ pitch: 1.5 }));
    expect(b.burst).toBe(true);
    expect(b.left).toBe(0);
    expect(b.y).toBeGreaterThan(50);
  });

  it('keeps a float32 state, so two flights of the same launch are the same to the bit', () => {
    const [a, c] = [0, 1].map(() => thrown(flat, shooter({ pitch: 0.37, yaw: 1.1 })).path);
    expect(a).toEqual(c);
    expect(
      a
        .slice(1)
        .flat()
        .every(v => v === Math.fround(v)),
    ).toBe(true);
  });

  describe('its blast', () => {
    const at = (x: number, y = 1): [number, number, number] => [x, y, 0];

    it('takes NADE_HP at the body, less with the distance, nothing from NADE_R on', () => {
      const f = foe(0);
      expect(blast(flat, at(0.5), f)).toBe(NADE_HP);
      expect(blast(flat, at(NADE_R / 2), f)).toBe(Math.ceil(NADE_HP / 2));
      expect(blast(flat, at(NADE_R - 0.1), f)).toBe(1);
      expect(blast(flat, at(NADE_R), f)).toBe(0);
      const hp = Array.from({ length: 12 }, (_, k) => blast(flat, at(k * 0.5), f));
      expect(hp).toEqual([...hp].sort((a, b) => b - a));
    });

    it("reaches 8 m, a ship's missile MISSILE_R (the user, 2026-11-14)", () => {
      const f = foe(0);
      expect(NADE_R).toBe(8);
      expect(MISSILE_R).toBeGreaterThan(NADE_R);
      expect(blast(flat, at(NADE_R + 1), f)).toBe(0);
      expect(blast(flat, at(NADE_R + 1), f, MISSILE_R)).toBeGreaterThan(0);
      expect(blast(flat, at(MISSILE_R), f, MISSILE_R)).toBe(0);
    });

    it('measures to the nearest of the body, feet to head', () => {
      const f = foe(0);
      // At his feet and just over his head it is as near as beside him.
      expect(blast(flat, at(0.3, 0.1), f)).toBe(NADE_HP);
      expect(blast(flat, at(0, 1.8 + NADE_R / 2), f)).toBe(Math.ceil(NADE_HP / 2));
    });

    it('does not go through a wall, and does over a low one', () => {
      const f = foe(3);
      expect(blast(walled(wall(1, 2)), at(0), f)).toBe(0);
      const low = walled({ ...wall(1, 2), max: [2, 0.9, 5] });
      expect(blast(low, at(0), f)).toBe(blast(flat, at(0), f));
      expect(blast(low, at(0), f)).toBeGreaterThan(0);
    });
  });
});

describe('the edge of space (WorldDef.seam)', () => {
  const SEAM = 300;
  const space = build({ ...flat.def, seam: SEAM });
  /** A ball from (0, y, 0) along the unit (dx, dy, 0), with `left` metres to go. */
  const ball = (y: number, dx: number, dy: number, left = 500) => ({
    ...launch(shooter()),
    ...{ x: 0, y, z: 0, dx, dy, dz: 0, left },
  });

  it('stops a shot climbing to it there, and a foe past it is not reached', () => {
    // On the line 30 m east, 20 m over the seam: hit with no seam.
    const up = foe(30, 0, { y: SEAM + 20 - PLAYER_H / 2 });
    expect(fly(flat, ball(SEAM - 20, 0.6, 0.8), 500, [up])).toBe(up);
    const b = ball(SEAM - 20, 0.6, 0.8);
    expect(fly(space, b, 500, [up])).toBeUndefined();
    expect(b.burst).toBe(true);
    expect(b.y).toBeCloseTo(SEAM, 3);
    expect(b.x).toBeCloseTo(15, 3);
  });

  it('stops a shot diving to it from space, the same way', () => {
    const down = foe(0, 0, { y: SEAM - 60 });
    expect(fly(flat, ball(SEAM + 40, 0, -1), 500, [down])).toBe(down);
    const b = ball(SEAM + 40, 0, -1);
    expect(fly(space, b, 500, [down])).toBeUndefined();
    expect([b.burst, b.y]).toEqual([true, SEAM]);
  });

  it('lets a shot on its own side fly on: along it, away from it, and on a map with no seam', () => {
    for (const [w, y, dy] of [
      [space, SEAM + 50, 0],
      [space, SEAM + 50, 1],
      [space, SEAM - 50, -0.6],
      [flat, SEAM - 20, 0.8],
    ] as const) {
      const b = ball(y, Math.sqrt(1 - dy * dy), dy, 100);
      fly(w, b, 100, []);
      expect(b.left).toBeCloseTo(0, 3);
      expect(b.burst).toBe(false);
    }
  });

  it('is the moon’s, at ORBIT.SEAM', () => {
    expect(MOON.seam).toBe(ORBIT.SEAM);
  });
});
