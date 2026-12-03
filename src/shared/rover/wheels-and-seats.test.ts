import { describe, expect, it } from 'vitest';
import { EAST } from '../../../test/pilot';
import { land, box, hill, rover } from '../../../test/slope';
import { A, B, BODY, BODY_H, L0, RB, REST, WR, f32, flat, yard } from '../../../test/rover';
import { DASH_COOLDOWN, DASH_TICKS } from '../constants/movement';
import { PLAYER_R } from '../constants/core';
import { spawn } from '../physics';
import { ground } from '../relief';
import { ROVER } from './constants';
import { board, leave, seat } from './seats';
import { footprint, wheels } from './geometry';
import { park } from './park';
import { MODE, NOBODY } from '../types';

describe('wheels and footprint', () => {
  it('tell where the wheels are and how far each spring is squeezed', () => {
    const r = rover(flat, 5, 0, 0);
    const at = wheels(r, flat);
    // Front left, front right, rear left, rear right of a nose that points to -z.
    expect(at.map(([x, , z]) => [x - 5, z].map(v => +v.toFixed(3)))).toEqual([
      [-B, -A],
      [B, -A],
      [-B, A],
      [B, A],
    ]);
    for (const [, y, , c] of at) {
      expect(y).toBeCloseTo(WR, 5);
      expect(c).toBeCloseTo(WR + L0 - REST, 2);
    }
    // In the air the springs are out; near the ground they are squeezed to their travel at most.
    r.y = 5;
    for (const [, y, , c] of wheels(r, flat)) {
      expect(c).toBe(0);
      expect(y).toBeCloseTo(5 - L0, 5);
    }
    r.y = 0.3;
    for (const [, y, , c] of wheels(r, flat)) {
      expect(c).toBe(ROVER.CMAX);
      expect(y).toBeCloseTo(0.3 - L0 + ROVER.CMAX, 5);
    }
    // Nose up, right side down: the front and the left corners are the high ones.
    Object.assign(r, { y: 5, pitch: 0.3, roll: 0.2 });
    const [fl, fr, rl, rr] = wheels(r, flat).map(([, y]) => y);
    expect(fl).toBeGreaterThan(fr);
    expect(fr).toBeGreaterThan(rl);
    expect(rl).toBeGreaterThan(rr);
  });

  it('give the three circles of the body along the nose, at the height of the wheels', () => {
    const r = rover(flat, 0, 0, EAST);
    const body = footprint(r);
    expect(body.map(([x]) => +x.toFixed(3))).toEqual(BODY);
    for (const [, y, z] of body) {
      expect(y).toBeCloseTo(r.y - WR - L0, 6);
      expect(z).toBeCloseTo(0, 6);
    }
    // They cover the wheels: a wall the body clears, the wheels clear.
    for (const [x, , z] of wheels(r, flat)) {
      expect(Math.min(...body.map(([bx, , bz]) => Math.hypot(x - bx, z - bz)))).toBeLessThan(RB);
    }
  });
});

describe('the seats', () => {
  it("take a player aboard: he rides, on his seat, at the rover's speed", () => {
    const [r] = park(yard);
    Object.assign(r, { vx: 3, vy: 1, vz: -2 });
    const p = { ...spawn(4, yard, 0), edge: 2, dash: DASH_COOLDOWN, buffer: 3, coyote: 4 };
    board(p, r, 0);
    expect(r.driver).toBe(4);
    expect(r.rider).toBe(NOBODY);
    expect(p.mode).toBe(MODE.RIDE);
    expect(p.ground).toBe(false);
    expect([p.t, p.edge, p.buffer, p.coyote]).toEqual([0, 0, 0, 0]);
    // A dash's burst is over, its cooldown is not.
    expect(p.dash).toBe(DASH_COOLDOWN - DASH_TICKS);
    expect([p.vx, p.vy, p.vz]).toEqual([3, 1, -2]);
    // The driver sits on the left of a nose that points to -z, the rider on the right.
    expect(p.x).toBeLessThan(r.x);
    const q = { ...spawn(5, yard, 0), dash: 7 };
    board(q, r, 1);
    expect(r.rider).toBe(5);
    expect(q.dash).toBe(7);
    expect(q.x).toBeGreaterThan(r.x);
    expect(q.y).toBe(p.y);
    expect(Math.hypot(q.x - r.x, q.z - r.z)).toBeLessThan(RB);
  });

  it('follow the rover, leaning with it', () => {
    const [r] = park(yard);
    const p = spawn(1, yard, 0);
    board(p, r, 1);
    const [dx, dy, dz] = [p.x - r.x, p.y - r.y, p.z - r.z];
    Object.assign(r, { x: 40, y: 6, z: -12 });
    seat(p, r, 1);
    expect(p.x - r.x).toBeCloseTo(dx, 5);
    expect(p.y - r.y).toBeCloseTo(dy, 5);
    expect(p.z - r.z).toBeCloseTo(dz, 5);
    expect([p.x, p.y, p.z].map(f32)).toEqual([p.x, p.y, p.z]);

    // Parked across a 25 degree slope: neither seat is left in the air or sunk in the ground.
    const w = land(hill(25));
    const s = rover(w, 60, 0, 0);
    const [left, right] = [spawn(1, w, 0), spawn(2, w, 0)];
    board(left, s, 0);
    board(right, s, 1);
    expect(right.y - left.y).toBeGreaterThan(0.3);
    const over = [left, right].map(q => q.y - ground(w, q.x, q.z));
    expect(Math.abs(over[0] - over[1])).toBeLessThan(0.05);
    expect(over[0]).toBeGreaterThan(0.5);
    expect(over[0]).toBeLessThan(0.9);
    // Nose up the same slope, the seats ahead of the centre are higher than it would be level.
    const up = rover(w, 60, 0, EAST);
    const d = spawn(3, w, 0);
    board(d, up, 0);
    expect(d.y - up.y).toBeGreaterThan(dy + 0.03);
  });

  it('let a player out on the side of his seat, in the air, at its speed', () => {
    const r = rover(flat, 0, 0, 0);
    Object.assign(r, { vx: 2, vy: 0.5, vz: -9 });
    const [p, q] = [spawn(1, flat, 0), spawn(2, flat, 0)];
    board(p, r, 0);
    board(q, r, 1);
    leave(p, r, 0, flat);
    expect([r.driver, r.rider]).toEqual([NOBODY, 2]);
    expect(p.mode).toBe(MODE.AIR);
    expect([p.t, p.coyote]).toEqual([0, 0]);
    expect([p.vx, p.vy, p.vz]).toEqual([2, 0.5, -9]);
    // Clear of the body on the left, his feet on the ground.
    expect(p.x).toBeLessThan(-RB - PLAYER_R);
    expect(p.x).toBeGreaterThan(-RB - 3 * PLAYER_R);
    expect(p.y).toBe(0);
    leave(q, r, 1, flat);
    expect(r.rider).toBe(NOBODY);
    expect(q.x).toBe(-p.x);
    expect([q.y, q.z]).toEqual([p.y, p.z]);
    for (const v of [p.x, p.y, p.z, q.x]) {
      expect(v).toBe(f32(v));
    }
    // In flight there is no floor beside it: he leaves from the top of it.
    r.y = 12;
    board(p, r, 0);
    leave(p, r, 0, flat);
    expect(p.y).toBeCloseTo(12 - WR - L0 + BODY_H, 5);
    expect(Math.abs(p.x)).toBeLessThan(0.01);
  });

  it('let him out on the other side of a wall, on top between two, never in a brush or the ground', () => {
    // A wall along the left of a nose to -z, as close as the body gets to it.
    const wall = box([-2.2, -1, -20], [-1.2, 4, 20]);
    const w = land(undefined, [wall]);
    const r = rover(w, 0, 0, 0);
    const p = spawn(1, w, 0);
    board(p, r, 0);
    leave(p, r, 0, w);
    expect(p.x).toBeGreaterThan(RB + PLAYER_R);
    expect(p.y).toBe(0);
    // The rider's own side is free.
    board(p, r, 1);
    leave(p, r, 1, w);
    expect(p.x).toBeGreaterThan(RB + PLAYER_R);

    // Walls on both sides: he stands up on the rover.
    const alley = land(undefined, [wall, box([1.2, -1, -20], [2.2, 4, 20])]);
    for (const s of [0, 1] as const) {
      board(p, r, s);
      leave(p, r, s, alley);
      expect(Math.abs(p.x)).toBeLessThan(0.01);
      expect(p.y).toBeCloseTo(r.y - WR - L0 + BODY_H, 5);
      expect(p.mode).toBe(MODE.AIR);
    }

    // A low step beside it is a floor to get out on, a slab at head height is in the way.
    const kerb = land(undefined, [box([-3, -1, -20], [-1.2, 0.4, 20])]);
    board(p, r, 0);
    leave(p, r, 0, kerb);
    expect(p.x).toBeLessThan(-RB - PLAYER_R);
    expect(p.y).toBe(f32(0.4));
    const lintel = land(undefined, [box([-3, 1.2, -20], [-1.2, 1.6, 20])]);
    board(p, r, 0);
    leave(p, r, 0, lintel);
    expect(p.x).toBeGreaterThan(RB + PLAYER_R);

    // Across a slope, the uphill side: on the ground there, not under it.
    const slope = land(hill(25));
    const s = rover(slope, 60, 0, 0);
    board(p, s, 1);
    leave(p, s, 1, slope);
    expect(p.x).toBeGreaterThan(s.x + RB);
    expect(p.y).toBeCloseTo(ground(slope, p.x, p.z), 5);
    board(p, s, 0);
    leave(p, s, 0, slope);
    expect(p.x).toBeLessThan(s.x - RB);
    expect(p.y).toBeGreaterThanOrEqual(ground(slope, p.x, p.z));

    // On a bridge as wide as the rover, a drop on both sides: on top, over the deck.
    const bridge = land(() => -10, [box([-1.3, -11, -20], [1.3, 0, 20])]);
    const b = rover(bridge, 0, 0, 0, 0);
    Object.assign(b, { y: f32(REST) });
    for (const s of [0, 1] as const) {
      board(p, b, s);
      leave(p, b, s, bridge);
      expect(Math.abs(p.x)).toBeLessThan(0.01);
      expect(p.y).toBeGreaterThan(1);
    }
    // A deck a little wider on the driver's side: he steps out on it, and the rider follows him there.
    const quay = land(() => -10, [box([-3, -11, -20], [1.3, 0, 20])]);
    board(p, b, 0);
    leave(p, b, 0, quay);
    expect(p.x).toBeLessThan(-RB - PLAYER_R);
    expect(p.y).toBe(0);
    board(p, b, 1);
    leave(p, b, 1, quay);
    expect(p.x).toBeLessThan(-RB - PLAYER_R);

    // At the bound, the side past it: he is kept inside.
    const edge = rover(flat, 299.5, 0, 0);
    board(p, edge, 1);
    leave(p, edge, 1, flat);
    expect(p.x).toBeLessThanOrEqual(300);
  });
});
