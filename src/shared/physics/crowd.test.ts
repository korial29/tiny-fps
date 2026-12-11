import { describe, expect, it } from 'vitest';
import { PLAYER_H, PLAYER_R } from '../constants/core';
import { ROOFTOPS } from '../map';
import { move, spawn } from '../physics';
import { KEY, MODE } from '../types';
import type { PlayerState } from '../types';
import { build } from '../world';
import { crowd } from './crowd';

const world = build(ROOFTOPS);
/** On red's start roof, open floor 4 m round (6, 10, 70). */
const at = (id: number, x: number, z: number, y = 10): PlayerState =>
  Object.assign(spawn(id, world, 0), { id, x, y, z });
const flat = (a: PlayerState, b: PlayerState) => Math.hypot(a.x - b.x, a.z - b.z);
/** One step of each, in id order, each against the others where they stand then (as the room runs them). */
const tick = (
  all: PlayerState[],
  keys: (p: PlayerState) => number,
  yaw: (p: PlayerState) => number,
) =>
  all.forEach(p =>
    move(p, { seq: 0, keys: keys(p), yaw: yaw(p), pitch: 0 }, world, 0, crowd(all, p)),
  );

describe('soft player collision', () => {
  it('stops two players walking into each other about two radii apart, never through', () => {
    const [a, b] = [at(0, 6, 72), at(1, 6, 68)];
    let closest = Infinity;
    for (let k = 0; k < 180; k++) {
      // a faces north (-z), b south.
      tick(
        [a, b],
        () => KEY.FORWARD,
        p => (p === a ? 0 : Math.PI),
      );
      closest = Math.min(closest, flat(a, b));
      expect(a.z).toBeGreaterThan(b.z);
    }
    // Leaning on each other they settle a few centimetres in, and never deep.
    expect(flat(a, b)).toBeGreaterThan(2 * PLAYER_R - 0.06);
    expect(flat(a, b)).toBeLessThan(2 * PLAYER_R);
    expect(closest).toBeGreaterThan(2 * PLAYER_R - 0.25);
    expect(a.y).toBe(b.y);
  });

  it('pushes a sprinter out gently, a share of the overlap a step', () => {
    const [a, b] = [at(0, 6, 72), at(1, 6, 70.9)];
    a.vz = -9;
    const gaps: number[] = [];
    for (let k = 0; k < 30; k++) {
      tick(
        [a, b],
        () => 0,
        () => 0,
      );
      gaps.push(flat(a, b));
    }
    // No step moves him back more than CROWD_MAX, and the overlap is gone within a quarter second.
    gaps.slice(1).forEach((g, k) => expect(g - gaps[k]).toBeLessThanOrEqual(0.0601));
    expect(gaps.at(-1)!).toBeGreaterThan(2 * PLAYER_R - 0.01);
  });

  it('never lets a player stand on a head: he slides off beside him', () => {
    const b = at(1, 6, 70);
    const a = at(0, 6.05, 70, 10 + PLAYER_H + 0.6);
    a.mode = MODE.AIR;
    a.ground = false;
    for (let k = 0; k < 120; k++) {
      tick(
        [a, b],
        () => 0,
        () => 0,
      );
      // Never held up on the head.
      expect(a.ground && a.y > b.y + 0.5).toBe(false);
    }
    expect(a.y).toBe(10);
    expect(a.ground).toBe(true);
    expect(flat(a, b)).toBeGreaterThan(2 * PLAYER_R - 0.06);
  });

  it('separates two players on one spot along a fixed axis, with no NaN', () => {
    const [a, b] = [at(0, 6, 70), at(1, 6, 70)];
    for (let k = 0; k < 60; k++) {
      tick(
        [a, b],
        () => 0,
        () => 0,
      );
    }
    expect(a.x).toBeGreaterThan(b.x);
    expect(flat(a, b)).toBeGreaterThan(2 * PLAYER_R - 0.06);
  });

  it('leaves out the mover, the players down, locked or seated, and keeps teammates', () => {
    const me = at(0, 6, 70);
    const others = [
      at(1, 7, 70),
      Object.assign(at(2, 7, 71), { down: 30 }),
      Object.assign(at(3, 7, 72), { lock: 5 }),
      Object.assign(at(4, 7, 73), { mode: MODE.RIDE }),
      Object.assign(at(5, 7, 74), { mode: MODE.CROUCH }),
    ];
    const bodies = crowd([me, ...others], me);
    expect(bodies.map(o => o.a[2])).toEqual([70, 74]);
    expect(bodies.every(o => o.soft)).toBe(true);
    expect(bodies[1].h).toBeLessThan(PLAYER_H);
    expect(crowd(others, Object.assign(at(0, 6, 70), { lock: 3 }))).toEqual([]);
  });
});
