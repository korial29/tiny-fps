import { describe, expect, it } from 'vitest';
import { createPredictor } from '../client/play/predict';
import { SWIM_DEPTH, SWIM_SPEED } from './constants/core';
import { XENO_SWIM } from './constants/health';
import { STRIKE, step } from './gun';
import { KITS, ROLE } from './kit';
import { encodeInput, onWire } from './protocol/input';
import { decodeSnapshot } from './protocol/decode';
import { Room } from './room';
import { EV, KEY, MODE, TEX } from './types';
import type { Conn } from './types';
import { STILL, spawn } from './physics';
import { build } from './world';
import type { WorldDef } from './world';
import { Sim, EAST, SOUTH, WEST } from '../../test/pilot';
import { duo } from '../../test/teams';

/**
 * Deep sea bed (top -3) for x < 0, a shoal (top -1) for x > 0; the water at 0 and a kill floor far
 * under. A rock stands 3 m out of the deep water, too high to pull oneself onto from it.
 */
const SEA: WorldDef = {
  brushes: [
    { min: [-100, -8, -50], max: [0, -3, 50], top: TEX.TILE, side: TEX.BRICK },
    { min: [0, -8, -50], max: [100, -1, 50], top: TEX.TILE, side: TEX.BRICK },
    { min: [-10, -8, 20], max: [-4, 3, 26], top: TEX.TILE, side: TEX.BRICK },
  ],
  teams: duo([[30, -1, 0, 0]], [[60, -1, 0, 0]]),
  floor: -20,
  water: 0,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
};
const world = build(SEA);
const LEVEL = -SWIM_DEPTH;
const swimmer = () => new Sim(spawn(0, world, 0), world).put(-20, -3, 0, WEST);

describe('swimming', () => {
  it('floats a body that falls in or sinks under the level, with no respawn', () => {
    const s = new Sim(spawn(0, world, 0), world).put(-20, 6, 0, WEST);
    s.until(p => p.mode === MODE.SWIM, 0);
    expect(s.p.y).toBe(Math.fround(LEVEL));
    s.run(120, 0);
    expect(s.p.mode).toBe(MODE.SWIM);
    expect(s.p.y).toBe(Math.fround(LEVEL));
    expect(s.ev & EV.RESPAWN).toBe(0);
    expect(s.p.ground).toBe(false);
  });

  it('is slow, and no jump or dash lifts the swimmer', () => {
    const s = swimmer();
    s.run(180, KEY.FORWARD | KEY.SPRINT);
    expect(s.p.mode).toBe(MODE.SWIM);
    const v = Math.hypot(s.p.vx, s.p.vz);
    expect(v).toBeLessThanOrEqual(SWIM_SPEED + 1e-4);
    expect(v).toBeGreaterThan(SWIM_SPEED - 0.05);
    s.step(KEY.JUMP | KEY.FORWARD);
    s.step(KEY.DASH | KEY.FORWARD);
    s.run(5, KEY.FORWARD);
    expect(s.p.mode).toBe(MODE.SWIM);
    expect(s.p.y).toBe(Math.fround(LEVEL));
    expect(s.p.vy).toBe(0);
  });

  it('puts the swimmer on his feet where the bed rises to the level, and back afloat going out', () => {
    const s = swimmer().run(2, 0);
    expect(s.p.mode).toBe(MODE.SWIM);
    s.until(p => p.mode === MODE.GROUND, KEY.FORWARD, EAST, 600);
    expect(s.p.mode).toBe(MODE.GROUND);
    expect(s.p.y).toBeCloseTo(-1, 5);
    s.until(p => p.mode === MODE.SWIM, KEY.FORWARD, WEST, 600);
    expect(s.p.mode).toBe(MODE.SWIM);
    expect(s.ev & EV.RESPAWN).toBe(0);
  });

  it('puts the weapon away: FIRE shoots nothing afloat, and does on the shoal', () => {
    const fire = (x: number, y: number) => {
      const p = spawn(0, world, 0);
      Object.assign(p, { x, y, z: 0 });
      let struck = 0;
      for (let k = 0; k < 40; k++) {
        const i = onWire({ keys: KEY.FIRE, yaw: WEST, pitch: 0, seq: 0 });
        struck += +(step(p, i, world, 0, true) !== STRIKE.NONE);
      }
      return { mode: p.mode, ammo: p.ammo, struck };
    };
    const full = spawn(0, world, 0).ammo;
    const wet = fire(-20, -3);
    expect(wet.mode).toBe(MODE.SWIM);
    expect(wet.ammo).toBe(full);
    expect(wet.struck).toBe(0);
    expect(fire(30, -1).struck).toBeGreaterThan(0);
  });
  it('dives where he looks down, rests on the bed, climbs where he looks up, and drifts to the surface with no key', () => {
    const s = swimmer().run(2, 0);
    for (let k = 0; k < 90; k++) {
      s.step(KEY.FORWARD, WEST, -0.9);
    }
    expect(s.p.mode).toBe(MODE.SWIM);
    expect(s.p.y).toBeLessThan(LEVEL - 0.8);
    // Under the kill floor of a world with a deep bed would be a respawn: not afloat.
    for (let k = 0; k < 200; k++) {
      s.step(KEY.FORWARD, WEST, -1.2);
    }
    expect(s.p.y).toBeCloseTo(-3, 5);
    expect(s.p.mode).toBe(MODE.SWIM);
    expect(s.ev & EV.RESPAWN).toBe(0);
    for (let k = 0; k < 200; k++) {
      s.step(KEY.FORWARD, WEST, 1.0);
    }
    expect(s.p.y).toBeCloseTo(LEVEL, 5);
    for (let k = 0; k < 60; k++) {
      s.step(KEY.FORWARD, WEST, -1.2);
    }
    expect(s.p.y).toBeLessThan(LEVEL - 1);
    for (let k = 0; k < 300; k++) {
      s.step(0, WEST, -1.2);
    }
    expect(s.p.y).toBeCloseTo(LEVEL, 5);
    // Looking up at the surface never lifts him over it.
    s.run(30, KEY.FORWARD);
    for (let k = 0; k < 30; k++) {
      s.step(KEY.FORWARD, WEST, 1.5);
    }
    expect(s.p.y).toBeLessThanOrEqual(Math.fround(LEVEL));
  });
});

describe('the xenomorph in the water (the user, 2026-12-06)', () => {
  const xeno = (x: number, z: number, yaw: number) => {
    const s = new Sim(spawn(0, world, 0, 0, KITS[ROLE.XENO]), world).put(x, -3, z, yaw);
    s.kit = KITS[ROLE.XENO];
    return s.run(2, 0);
  };

  it('swims faster than a man, and gets up to speed sooner', () => {
    const [man, it] = [swimmer(), xeno(-20, 0, WEST)];
    const speeds = [man, it].map(s => {
      s.run(20, KEY.FORWARD);
      const early = Math.hypot(s.p.vx, s.p.vz);
      s.run(160, KEY.FORWARD | KEY.SPRINT);
      return [early, Math.hypot(s.p.vx, s.p.vz)];
    });
    expect(it.p.mode).toBe(MODE.SWIM);
    expect(speeds[1][1]).toBeCloseTo(XENO_SWIM, 3);
    expect(speeds[1][1]).toBeGreaterThan(speeds[0][1] + 2.5);
    // A third of a second in: most of its top speed, a man barely half of his.
    expect(speeds[1][0] / XENO_SWIM).toBeGreaterThan(0.95);
    expect(speeds[0][0] / SWIM_SPEED).toBeLessThan(0.9);
  });

  it('takes hold of a rock too high to pull itself onto with the sprint held, climbs it and stands on top', () => {
    const s = xeno(-7, 12, SOUTH);
    s.until(p => p.mode === MODE.GROUND, KEY.FORWARD | KEY.SPRINT, SOUTH, 300);
    expect(s.modes.has(MODE.CLING)).toBe(true);
    expect(s.p.y).toBeCloseTo(3, 4);
    // A man, and the xenomorph with forward alone, stay in the water.
    const man = new Sim(spawn(0, world, 0), world).put(-7, -3, 12, SOUTH).run(2, 0);
    const walk = xeno(-7, 12, SOUTH);
    for (const t of [man.run(300, KEY.FORWARD | KEY.SPRINT), walk.run(300, KEY.FORWARD)]) {
      expect(t.p.mode).toBe(MODE.SWIM);
      expect(t.modes.has(MODE.CLING)).toBe(false);
    }
  });

  it('swims on when it climbs back down the rock into the water', () => {
    const s = xeno(-7, 12, SOUTH);
    s.until(p => p.mode === MODE.CLING && p.y > 0, KEY.FORWARD | KEY.SPRINT, SOUTH, 300);
    // Back down, looking at the wall: S goes down it.
    s.until(p => p.mode === MODE.SWIM, KEY.BACK, SOUTH, 300);
    expect(s.p.mode).toBe(MODE.SWIM);
    expect(s.p.y).toBeCloseTo(-SWIM_DEPTH, 4);
    expect(s.ev & EV.RESPAWN).toBe(0);
  });

  it('agrees with the host exactly: swimming, the hold, the climb and the top, snapshots late', () => {
    const room = new Room({}, SEA);
    const bins: ArrayBuffer[] = [];
    const conns: Conn[] = [
      { send: d => typeof d !== 'string' && bins.push(d) },
      { send: () => {} },
    ];
    const [me] = conns.map((c, k) => {
      room.connect(c);
      room.receive(c, JSON.stringify({ t: 'join', name: `p${k}`, role: ROLE.XENO }));
      return room['peers'].get(c)!.state;
    });
    Object.assign(me, STILL, { x: -20, y: LEVEL, z: 0, mode: MODE.SWIM, ground: false });
    room.tick();
    room.tick();
    const pred = createPredictor(world);
    pred.you(me.id, 0, ROLE.XENO);
    pred.snapshot(decodeSnapshot(bins.at(-1)!)!, 0);
    bins.length = 0;
    // Round the rock's corner, at it, up and over.
    const script = (k: number) =>
      k < 100
        ? { keys: KEY.FORWARD | KEY.SPRINT, yaw: EAST }
        : { keys: KEY.FORWARD | KEY.SPRINT, yaw: SOUTH };
    const modes = new Set<number>();
    let high = -Infinity;
    for (let k = 0; k < 420; k++) {
      const i = script(k);
      room.receive(conns[0], encodeInput({ seq: k, ...i, pitch: 0, view: room['ticks'] }));
      room.tick();
      pred.step({ ...i, pitch: 0 }, (k * 1000) / 60);
      modes.add(me.mode);
      high = Math.max(high, me.y);
      // Each snapshot reaches him 6 ticks late.
      if (k > 6 && bins.length) {
        pred.snapshot(decodeSnapshot(bins.shift()!)!, (k * 1000) / 60);
      }
    }
    for (const b of bins) {
      pred.snapshot(decodeSnapshot(b)!, 6000);
    }
    const own = pred.me(1)!;
    expect([...modes]).toEqual(expect.arrayContaining([MODE.SWIM, MODE.CLING, MODE.GROUND]));
    // Over the top and back into the water beyond it.
    expect(high).toBeCloseTo(3, 4);
    expect([own.x, own.y, own.z, own.vx, own.vy, own.vz, own.mode]).toEqual([
      me.x,
      me.y,
      me.z,
      me.vx,
      me.vy,
      me.vz,
      me.mode,
    ]);
  });
});
