import { describe, expect, it } from 'vitest';
import { duo } from '../../../test/teams';
import { match } from '../../../test/weapon';
import { PLAYER_R } from '../constants/core';
import { GUN_RANGE, PLASMA_SPEED } from '../constants/guns';
import { STRIKE, step } from '../gun';
import { KITS, ROLE } from '../kit';
import { spawn } from '../physics';
import { fly, launch, speedOf, stepOf } from '../plasma';
import { hpOf } from '../ninja/constants';
import { KEY, TEX } from '../types';
import type { PlayerState } from '../types';
import { build } from '../world';
import type { World } from '../world';
import {
  CROSSBOW_COOL,
  CROSSBOW_HP,
  CROSSBOW_MAG,
  CROSSBOW_MAX,
  CROSSBOW_RANGE,
  CROSSBOW_R,
  CROSSBOW_RELOAD,
  CROSSBOW_SPEED,
  QUARREL,
} from './constants';

const NINJA = KITS[ROLE.NINJA];
const HELD = KEY.BLADE | KEY.RAIL;
const world = build({
  brushes: [{ min: [-100, -5, -100], max: [100, 1, 100], top: TEX.TILE, side: TEX.BRICK }],
  teams: duo([
    [0, 1, 0, 0],
    [40, 1, 0, 0],
  ]),
} as Parameters<typeof build>[0]);

const armed = (): PlayerState => {
  const p = spawn(0, world, 0, 0, NINJA);
  [p.rockets, p.flak] = [CROSSBOW_MAG, CROSSBOW_MAX];
  return p;
};
const run = (p: PlayerState, keys: number) =>
  step(
    p,
    { seq: 0, keys, yaw: 0, pitch: 0 } as Parameters<typeof step>[1],
    world,
    0,
    true,
    [],
    NINJA,
  );

describe("the ninja's crossbow", () => {
  it('shoots a bolt each CROSSBOW_COOL ticks while FIRE is held, then swaps its magazine', () => {
    const p = armed();
    const shots: number[] = [];
    for (let t = 0; t < CROSSBOW_COOL * CROSSBOW_MAG; t++) {
      if (run(p, HELD | KEY.FIRE) === STRIKE.SHOT) {
        shots.push(t);
      }
    }
    expect(shots).toEqual(Array.from({ length: CROSSBOW_MAG }, (_, k) => k * CROSSBOW_COOL));
    expect([p.rockets, p.flak]).toEqual([0, CROSSBOW_MAX - CROSSBOW_MAG]);
    for (let t = 0; t < CROSSBOW_RELOAD; t++) {
      run(p, HELD);
    }
    expect([p.rockets, p.flak, p.reload]).toEqual([CROSSBOW_MAG, CROSSBOW_MAX - CROSSBOW_MAG, 0]);
  });

  it('swaps a magazine begun on R, for what is left when that is less', () => {
    const p = armed();
    [p.rockets, p.flak] = [3, 12];
    run(p, HELD | KEY.RELOAD);
    expect(p.reload).toBe(CROSSBOW_RELOAD);
    for (let t = 0; t < CROSSBOW_RELOAD; t++) {
      run(p, HELD);
    }
    expect([p.rockets, p.flak]).toEqual([12, 12]);
    // All he carries is in it: nothing to swap for.
    run(p, HELD | KEY.RELOAD);
    expect(p.reload).toBe(0);
  });

  it('never has the flak shotgun, whose field holds his bolts, in hand', () => {
    const p = armed();
    run(p, KEY.RAIL | KEY.RIFLE | KEY.FIRE);
    expect([p.flaked, p.wield, p.shells, p.tubes]).toEqual([false, true, 0, 0]);
    // Nor when the bolts are all he has.
    Object.assign(p, { ammo: -1, rail: -1, rifle: -1, side: -1 });
    run(p, KEY.RAIL | KEY.RIFLE);
    expect(!!p.flaked).toBe(false);
  });

  it('carries no bolt without the crossbow, and never more in it than carried', () => {
    const p = armed();
    [p.rockets, p.flak, p.shells] = [-1, 20, 2];
    run(p, 0);
    expect([p.rockets, p.flak, p.shells]).toEqual([-1, -1, 0]);
    [p.rockets, p.flak] = [30, 7];
    run(p, 0);
    expect([p.rockets, p.flak]).toEqual([7, 7]);
  });

  it('is on the rocket launcher’s rack, its magazine full; the flak shotgun’s gives him nothing', () => {
    const at = (key: 'rocket' | 'flak') => {
      const p = spawn(0, world, 0, 0, NINJA);
      const racked = { ...world.def.teams[0], [key]: [p.x, p.y, p.z] };
      const w = { ...world, def: { ...world.def, teams: [racked, world.def.teams[1]] } };
      const i = { seq: 0, keys: 0, yaw: 0, pitch: 0 } as Parameters<typeof step>[1];
      step(p, i, w as typeof world, 0, true, [], NINJA);
      return [p.rockets, p.flak, p.tubes, p.shells];
    };
    expect(at('rocket')).toEqual([CROSSBOW_MAG, CROSSBOW_MAX, 0, 0]);
    expect(at('flak')).toEqual([-1, -1, 0, 0]);
  });

  it('sends a bolt of its own kind down the look', () => {
    const p = armed();
    run(p, HELD | KEY.FIRE);
    expect(launch(p, 0)).toMatchObject({ power: QUARREL, left: CROSSBOW_RANGE });
    expect(hpOf(QUARREL)).toBe(CROSSBOW_HP);
  });

  it('fires nothing once its last bolt is gone', () => {
    const p = armed();
    [p.rockets, p.flak] = [1, 1];
    expect(run(p, HELD | KEY.FIRE)).toBe(STRIKE.SHOT);
    for (let t = 0; t < CROSSBOW_RELOAD * 2; t++) {
      expect(run(p, HELD | KEY.FIRE)).toBe(STRIKE.NONE);
    }
    expect([p.rockets, p.flak]).toEqual([0, 0]);
  });
});

describe('its bolt in flight, beside the pistol’s plasma', () => {
  const EAST = -Math.PI / 2;
  /** A shot down +x from the origin, a bolt or the pistol's ball. */
  const shot = (power: number, w: World) =>
    launch(Object.assign(spawn(0, w, 0), { x: 0, y: 1, z: 0, yaw: EAST, shots: 9, power }), 0);
  const foe = (x: number) => Object.assign(spawn(1, world, 0), { x, y: 1, z: 0 });
  /** The world with a wall 5 cm thick across the way at `x`. */
  const thin = (x: number) =>
    build({
      ...world.def,
      brushes: [
        { min: [-300, -5, -100], max: [300, 1, 100], top: TEX.TILE, side: TEX.BRICK },
        { min: [x, 1, -5], max: [x + 0.05, 7, 5], top: TEX.TILE, side: TEX.BRICK },
      ],
    });
  /** Flown a tick at a time, as the host does: whom it struck, where it burst, in how many ticks. */
  const flown = (power: number, w: World, foes: PlayerState[]) => {
    const b = shot(power, w);
    let hit: PlayerState | undefined;
    let ticks = 0;
    while (!b.burst && b.left > 0 && ticks < 60) {
      hit = fly(w, b, stepOf(b), foes);
      ticks++;
    }
    return { hit, x: b.x, burst: b.burst, ticks };
  };

  it('is as fast and goes as far', () => {
    expect([CROSSBOW_SPEED, CROSSBOW_RANGE]).toEqual([PLASMA_SPEED, GUN_RANGE]);
    const [bolt, ball] = [QUARREL, 1].map(power => shot(power, world));
    expect([speedOf(bolt), stepOf(bolt)]).toEqual([speedOf(ball), stepOf(ball)]);
  });

  // 16.7 m a tick: near ones lie inside the first step, far ones at every place of a later one.
  it.each([2, 8, 16.6, 16.7, 40, 90, 133.4, 150, 180])(
    'strikes a foe and a 5 cm wall %d m off on the same tick as the plasma',
    x => {
      const f = foe(x);
      const open = thin(250);
      const [bolt, ball] = [QUARREL, 1].map(power => flown(power, open, [f]));
      expect([bolt.hit, ball.hit]).toEqual([f, f]);
      expect(bolt.x).toBeCloseTo(x - PLAYER_R - CROSSBOW_R, 5);
      const walled = thin(x);
      const [stopped, other] = [QUARREL, 1].map(power => flown(power, walled, [foe(x + 1)]));
      expect([stopped.hit, stopped.burst]).toEqual([undefined, true]);
      expect(other.hit).toBeUndefined();
      expect(stopped.x).toBeCloseTo(x - CROSSBOW_R, 5);
      // The two radii differ by centimetres: a tick apart at most.
      expect(Math.abs(bolt.ticks - ball.ticks)).toBeLessThanOrEqual(1);
    },
  );
});

describe('a change of class with the crossbow', () => {
  it.each([ROLE.MARINE, ROLE.HUNTER])('leaves class %d none of its bolts as a gun', role => {
    const m = match();
    const change = (to: number) =>
      m.room.receive(m.bob, JSON.stringify({ t: 'body', body: 0, role: to }));
    change(ROLE.NINJA);
    m.put(m.bob, 10, 0, { rockets: CROSSBOW_MAG, flak: CROSSBOW_MAX });
    m.room.tick();
    expect(m.state(m.bob)).toMatchObject({ rockets: CROSSBOW_MAG, flak: CROSSBOW_MAX });
    change(role);
    m.room.tick();
    expect(m.state(m.bob)).toMatchObject({ rockets: -1, flak: -1, shells: 0 });
    // Nor a marine's shells and rockets as bolts.
    m.put(m.bob, 10, 0, { rockets: 6, flak: 20 });
    change(ROLE.NINJA);
    m.room.tick();
    expect(m.state(m.bob)).toMatchObject({ rockets: -1, flak: -1 });
  });
});
