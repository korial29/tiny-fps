import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../constants/core';
import { ROLE } from '../kit';
import { ROOFTOPS } from '../map';
import { Room } from '../room';
import type { Player } from '../room/shared';
import type { Conn, PlayerState } from '../types';
import { HUMANS, WAVE_BREAK, XENOS, XENO_ROT } from '.';
import {
  POOL_DEPTH,
  POOL_EVERY,
  POOL_HP,
  POOL_R,
  SPLASH_HP,
  SPLASH_R,
  SPLASH_REACH,
  apart,
  inPool,
} from './acid';

const at = (x: number, y: number, z: number) => ({ x, y, z }) as PlayerState;

describe('survival: acid, the geometry', () => {
  it('holds whoever stands within POOL_R and POOL_DEPTH of the fallen xenomorph', () => {
    const x = at(0, 2, 0);
    expect(inPool(at(POOL_R - 0.01, 2, 0), x)).toBe(true);
    expect(inPool(at(0.5, 2 + POOL_DEPTH - 0.01, 0.5), x)).toBe(true);
    expect(inPool(at(POOL_R + 0.01, 2, 0), x)).toBe(false);
    // Jumping over it, or on the floor below.
    expect(inPool(at(0, 2 + POOL_DEPTH + 0.01, 0), x)).toBe(false);
    expect(inPool(at(0, 2 - POOL_DEPTH - 0.01, 0), x)).toBe(false);
  });

  it('measures the distance along the floor and up', () => {
    expect(apart(at(0, 0, 0), at(3, 4, 0))).toBe(5);
    expect(apart(at(1, 2, 3), at(1, 2, 3))).toBe(0);
  });
});

const peer = (): Conn => ({ send: () => undefined });

/** A room on ROOFTOPS with `n` humans in it, in `mode`. */
const room = (n: number, mode: 'survival' | 'ctf' = 'survival') => {
  const r = new Room({ mode, bots: 8, botSkill: 2 }, ROOFTOPS);
  for (let k = 0; k < n; k++) {
    const c = peer();
    r.connect(c);
    r.receive(c, JSON.stringify({ t: 'join', name: `p${k}` }));
  }
  return r;
};
const team = (r: Room, t: number) => r.players().filter(p => p.info.team === t);
const place = (p: Player, x: number, y: number, z: number) =>
  Object.assign(p.state, { x, y, z, vx: 0, vy: 0, vz: 0 });

/** A survival room past the first wave's break, `n` humans and one fallen xenomorph. */
const fallen = (n: number) => {
  const r = room(n);
  for (let k = 0; k < WAVE_BREAK * TICK_HZ; k++) {
    r.tick();
  }
  const [x, ...rest] = team(r, XENOS);
  // The others fall too, so no live claws strike the humans.
  rest.forEach(p => r.harm(p, Infinity));
  r.harm(x, Infinity);
  return { r, x, humans: team(r, HUMANS) };
};

describe('survival: acid pools', () => {
  it('burns POOL_HP every POOL_EVERY ticks from a human standing in it', () => {
    const { r, x, humans } = fallen(1);
    const [h] = humans;
    expect(x.state.down).toBeGreaterThan(0);
    const hp = h.state.hp;
    place(h, x.state.x + 0.3, x.state.y, x.state.z);
    r.sear(humans, [x]);
    expect(h.state.hp).toBe(hp - POOL_HP);
    // Then once every POOL_EVERY ticks of the room.
    const before = h.state.hp;
    for (let k = 0; k < POOL_EVERY * 2; k++) {
      place(h, x.state.x + 0.3, x.state.y, x.state.z);
      r.tick();
    }
    expect(h.state.hp).toBe(before - 2 * POOL_HP);
  });

  it('dries up XENO_ROT after the xenomorph fell, counted by the room', () => {
    const { r, x, humans } = fallen(1);
    const [h] = humans;
    // The next wave held off, so the xenomorph keeps lying.
    r.lull = 10 * XENO_ROT * TICK_HZ;
    // Out of the pool while the room counts how long it has lain.
    place(h, x.state.x + 20, x.state.y, x.state.z);
    for (let k = 0; k < XENO_ROT * TICK_HZ; k++) {
      r.tick();
    }
    expect(x.state.down).toBeGreaterThan(0);
    const hp = h.state.hp;
    place(h, x.state.x + 0.3, x.state.y, x.state.z);
    r.sear(humans, [x]);
    expect(h.state.hp).toBe(hp - POOL_HP);
    r.tick();
    const dry = h.state.hp;
    place(h, x.state.x + 0.3, x.state.y, x.state.z);
    r.sear(humans, [x]);
    expect(h.state.hp).toBe(dry);
  });

  it('spares a human jumping over it', () => {
    const { r, x, humans } = fallen(1);
    const [h] = humans;
    const hp = h.state.hp;
    place(h, x.state.x, x.state.y + POOL_DEPTH + 0.2, x.state.z);
    r.sear(humans, [x]);
    expect(h.state.hp).toBe(hp);
  });
});

describe('survival: acid splash', () => {
  it('splashes SPLASH_HP on the humans round a xenomorph killed close', () => {
    const { r, x, humans } = fallen(3);
    const [by, near, far] = humans;
    // Bots carry their own rank, so each has its own max HP.
    const hp = near.state.hp;
    const farHp = far.state.hp;
    place(by, x.state.x + SPLASH_REACH - 0.5, x.state.y, x.state.z);
    place(near, x.state.x, x.state.y, x.state.z + SPLASH_R - 0.5);
    place(far, x.state.x, x.state.y, x.state.z - SPLASH_R - 0.5);
    r.splash(x, by);
    expect(near.state.hp).toBe(hp - SPLASH_HP);
    expect(far.state.hp).toBe(farHp);
  });

  it('does not splash from a far kill', () => {
    const { r, x, humans } = fallen(2);
    const [by, near] = humans;
    const hp = near.state.hp;
    place(by, x.state.x + SPLASH_REACH + 0.5, x.state.y, x.state.z);
    place(near, x.state.x + 0.5, x.state.y, x.state.z);
    r.splash(x, by);
    expect(near.state.hp).toBe(hp);
  });

  it('does nothing outside survival', () => {
    const r = room(2, 'ctf');
    const [a, b] = r.players().filter(p => !p.bot);
    const foe = r.players().find(p => p.info.team !== a.info.team && p !== b)!;
    foe.info.role = ROLE.XENO;
    expect(r.kit(foe).xeno).toBe(true);
    place(foe, 0, 5, 0);
    place(a, 1, 5, 0);
    place(b, 0, 5, 1);
    b.info.team = a.info.team;
    const hp = [a.state.hp, b.state.hp];
    r.harm(foe, Infinity, a);
    expect([a.state.hp, b.state.hp]).toEqual(hp);
    // No pool either: a full minute by the fallen xenomorph.
    for (let k = 0; k < 60 * TICK_HZ && foe.state.down; k++) {
      place(a, foe.state.x, foe.state.y, foe.state.z);
      r.tick();
    }
    expect(a.state.hp).toBe(hp[0]);
  });
});
