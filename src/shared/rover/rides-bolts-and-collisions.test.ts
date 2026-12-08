import { describe, expect, it } from 'vitest';
import { EAST, WEST, toward } from '../../../test/pilot';
import { land, off, rover, speeds } from '../../../test/slope';
import { BODY, BODY_H, RB, f32, flat, input, yard } from '../../../test/rover';
import { BOLT } from '../constants/guns';
import { PLAYER_R, STEP_H } from '../constants/core';
import { step } from '../gun';
import { gapTo, move, spawn } from '../physics';
import type { Body } from '../physics';
import { onWire } from '../protocol/input';
import { GUNS, ROVER } from './constants';
import { board, ride, seat } from './seats';
import { bolts } from './guns';
import { drive } from './drive';
import { footprint, hull } from './geometry';
import { park } from './park';
import { EV, KEY, MODE, NOBODY } from '../types';
import type { PlayerState, Rover } from '../types';
import { build } from '../world';

describe('ride', () => {
  it('keeps the driver on his seat, unarmed, until a press of USE', () => {
    const [r] = park(yard);
    const p = spawn(1, yard, 0);
    board(p, r, 0);
    expect(ride(p, r, input(KEY.FORWARD | KEY.FIRE), yard, 0)).toBe(false);
    expect(p.mode).toBe(MODE.RIDE);
    expect(r.driver).toBe(1);
    expect(p.shots).toBe(0);
    // Held from before he sat: not a press.
    p.held = KEY.USE;
    ride(p, r, input(KEY.USE), yard, 0);
    expect(r.driver).toBe(1);
    ride(p, r, input(0), yard, 0);
    ride(p, r, input(KEY.USE), yard, 0);
    expect(r.driver).toBe(NOBODY);
    expect(p.mode).toBe(MODE.AIR);
    expect(p.x).toBeLessThan(r.x - RB);
  });

  it('drives the rover by his keys and his look, and carries him', () => {
    const r = rover(flat, 0, 0, 0);
    const p = spawn(1, flat, 0);
    board(p, r, 0);
    for (let n = 0; n < 240; n++) {
      // JUMP is the handbrake, not a jump: he stays seated.
      ride(p, r, onWire(input(KEY.FORWARD | (n > 200 ? KEY.JUMP : 0), 0.6)), flat, 0);
      expect(p.mode).toBe(MODE.RIDE);
    }
    expect(Math.abs(off(r, 0.6))).toBeLessThan(0.05);
    expect(speeds(r).all).toBeGreaterThan(8);
    expect(Math.hypot(r.x, r.z)).toBeGreaterThan(20);
    // On his seat, at its speed, looking where he looks.
    const q = { ...p };
    seat(q, r, 0);
    expect([p.x, p.y, p.z, p.vx, p.vy, p.vz]).toEqual([q.x, q.y, q.z, r.vx, r.vy, r.vz]);
    expect(p.yaw).toBeCloseTo(0.6, 3);
    expect(p.held).toBe(KEY.JUMP);
  });

  it('gets him out at speed the same on every replay', () => {
    const go = (): [Rover, ReturnType<typeof spawn>] => {
      const r = rover(flat, 0, 0, 0);
      const p = spawn(1, flat, 0);
      board(p, r, 0);
      for (let n = 0; n < 200; n++) {
        ride(p, r, onWire(input(KEY.FORWARD | (n === 199 ? KEY.USE : 0), n / 150)), flat, 0);
      }
      return [r, p];
    };
    const [r, p] = go();
    expect(r.driver).toBe(NOBODY);
    expect(p.mode).toBe(MODE.AIR);
    expect(Math.hypot(p.vx, p.vz)).toBeGreaterThan(10);
    expect([p.vx, p.vy, p.vz]).toEqual([r.vx, r.vy, r.vz]);
    expect(go()).toEqual([r, p]);
  });

  it('frees the seat of a driver the kill floor took', () => {
    const [r] = park(yard);
    Object.assign(r, { x: 95, z: 0, yaw: f32(EAST) });
    const p = spawn(1, yard, 0);
    board(p, r, 0);
    let [fell, ticks, ev] = [false, 0, 0];
    while (r.driver === 1 && ticks < 900) {
      fell = ride(p, r, input(KEY.FORWARD, EAST), yard, 0) || fell;
      ev |= p.ev;
      ticks++;
    }
    // The rover went under with him; he is back at his spawn, on his feet.
    expect(fell).toBe(true);
    expect(ev & EV.RESPAWN).toBe(EV.RESPAWN);
    expect(r.driver).toBe(NOBODY);
    expect(p.mode).toBe(MODE.GROUND);
    expect([p.x, p.y, p.z]).toEqual([0, 0, 0]);
  });
});

describe('bolts', () => {
  const r = { ...park(build({ ...land().def, rovers: [[10, 0, 5, 0]] }))[0] };

  it('are two, one from each laser, named in a row, as strong as BOLT says', () => {
    const [l, q] = bolts(r, 3, 1, 0, 0, 255);
    expect([l.id, q.id]).toEqual([255, 0]);
    expect([l.by, l.team, l.power, l.left, l.burst]).toEqual([3, 1, BOLT, ROVER.GUN_RANGE, false]);
    // The nose points to -z: the left laser is on -x, both ahead of the centre.
    expect(l.x).toBeCloseTo(r.x + GUNS[0][0], 5);
    expect(q.x).toBeCloseTo(r.x + GUNS[1][0], 5);
    expect(l.z).toBeCloseTo(r.z - GUNS[0][2], 5);
    expect(l.y).toBeCloseTo(r.y + GUNS[0][1], 5);
  });

  it('cross where the driver looks, GUN_AIM metres from the centre, whatever the nose points at', () => {
    for (const [yaw, pitch] of [
      [0, 0],
      [1.2, 0.25],
      [4, -0.6],
    ]) {
      const aim = [
        r.x - Math.sin(yaw) * Math.cos(pitch) * ROVER.GUN_AIM,
        r.y + Math.sin(pitch) * ROVER.GUN_AIM,
        r.z - Math.cos(yaw) * Math.cos(pitch) * ROVER.GUN_AIM,
      ];
      for (const b of bolts(r, 0, 0, yaw, pitch, 0)) {
        expect(Math.hypot(b.dx, b.dy, b.dz)).toBeCloseTo(1, 9);
        const t = Math.hypot(aim[0] - b.x, aim[1] - b.y, aim[2] - b.z);
        expect(b.x + b.dx * t).toBeCloseTo(aim[0], 6);
        expect(b.y + b.dy * t).toBeCloseTo(aim[1], 6);
        expect(b.z + b.dz * t).toBeCloseTo(aim[2], 6);
      }
    }
  });
});

describe('collisions', () => {
  /** How far the player's centre is from the body's axis on the floor plane. */
  const from = (p: PlayerState, o: Body): number => Math.hypot(...gapTo(o, p.x, p.z).slice(0, 2));
  /** The least distance from a circle of r's body to o's axis, and the overlap of their heights. */
  const gap = (r: Rover, o: Rover): number =>
    Math.min(...footprint(r).map(([x, , z]) => Math.hypot(...gapTo(hull(o), x, z).slice(0, 2))));
  /** A player on foot at (x, z) of the moon's flat ground, standing. */
  const walker = (x: number, z: number): PlayerState => ({ ...spawn(1, flat, 0), x, z });
  /** `n` steps of a player on foot toward `yaw` among the bodies. */
  const walk = (p: PlayerState, n: number, keys: number, yaw: number, bodies: Body[]): void => {
    for (let k = 0; k < n; k++) {
      move(p, onWire(input(keys, yaw)), flat, 0, bodies);
    }
  };

  it('gives the body as the stadium round the front and rear circles of the footprint', () => {
    const r = rover(flat, 3, 4, 0.7);
    const [front, , rear] = footprint(r);
    expect(hull(r)).toEqual({ a: front, b: rear, r: RB, h: BODY_H });
  });

  it('stops a player walking into a parked rover from every side, and he slides along it', () => {
    const r = rover(flat, 0, 0, 0.6);
    const body = hull(r);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      const [x, z] = [10 * Math.sin(a), 10 * Math.cos(a)];
      const yaw = toward(x, z, 0, 0);
      const p = walker(x, z);
      let least = Infinity;
      for (let n = 0; n < 240; n++) {
        walk(p, 1, KEY.FORWARD | KEY.SPRINT, yaw, [body]);
        least = Math.min(least, from(p, body));
      }
      // He came against it and round it, never into it, on the ground.
      expect(least).toBeGreaterThan(RB + PLAYER_R - 1e-4);
      expect(least).toBeLessThan(RB + PLAYER_R + 0.01);
      expect(p.mode).toBe(MODE.GROUND);
      expect(p.y).toBe(0);
      // Without it he walks through.
      const ghost = walker(x, z);
      let through = Infinity;
      for (let n = 0; n < 240; n++) {
        walk(ghost, 1, KEY.FORWARD | KEY.SPRINT, yaw, []);
        through = Math.min(through, from(ghost, body));
      }
      expect(through).toBeLessThan(0.5);
    }
    // Along its side he is not held: he slides on past its nose.
    const side = rover(flat, 0, 0, 0);
    const p = walker(-5, 0.5);
    walk(p, 120, KEY.FORWARD, toward(-5, 0, 0, -4), [hull(side)]);
    expect(p.z).toBeLessThan(-ROVER.BODY[0] - RB);
    expect(from(p, hull(side))).toBeGreaterThan(RB + PLAYER_R - 1e-4);
  });

  it('lets a player land on top, stand there, jump up onto it and walk off it', () => {
    const r = rover(flat, 0, 0, EAST);
    const body = hull(r);
    const top = footprint(r)[1][1] + BODY_H;
    const p = { ...walker(0.5, 0.2), y: 4 };
    walk(p, 120, 0, 0, [body]);
    expect(p.mode).toBe(MODE.GROUND);
    expect(p.y).toBeCloseTo(top, 3);
    // It is too tall to walk up: he jumps onto it from the ground (half gravity).
    const q = walker(0, 5);
    let on = false;
    for (let n = 0; n < 120 && !on; n++) {
      walk(q, 1, KEY.FORWARD | (n % 2 ? 0 : KEY.JUMP), 0, [body]);
      on = q.mode === MODE.GROUND && q.y > top - 0.01;
    }
    expect(on).toBe(true);
    expect(BODY_H).toBeGreaterThan(STEP_H);
    // And off the far side, down to the ground: the jump still buffered takes him 4 m over it, a
    // big drop he lands hard from (ROLL_DROP), and is up again HARD_TICKS later.
    walk(q, 150, KEY.FORWARD, 0, [body]);
    expect(q.z).toBeLessThan(-RB - PLAYER_R);
    expect(q.y).toBe(0);
    expect(q.mode).toBe(MODE.GROUND);
  });

  it('pushes a player out of a rover that drove into him slowly', () => {
    const r = rover(flat, 0, 0, EAST);
    const p = walker(2.6, 0);
    walk(p, 1, 0, 0, [hull(r)]);
    expect(from(p, hull(r))).toBeGreaterThan(RB + PLAYER_R - 1e-4);
    // Ahead of the nose, out ahead of it.
    expect(p.x).toBeGreaterThan(ROVER.BODY[0] + RB);
    // Dead on the axis: out by its right.
    const q = walker(0, 0);
    walk(q, 1, 0, 0, [hull(r)]);
    expect(q.z).toBeCloseTo(RB + PLAYER_R, 4);
  });

  it('does not touch the players in its seats', () => {
    const go = (bodies: boolean): [PlayerState, PlayerState, Rover] => {
      const r = rover(flat, 0, 0, EAST);
      const [d, s] = [spawn(1, flat, 0), spawn(2, flat, 1)];
      board(d, r, 0);
      board(s, r, 1);
      for (let n = 0; n < 180; n++) {
        const i = onWire(
          input(KEY.FORWARD | (n % 40 === 0 ? KEY.JUMP : 0), EAST + Math.sin(n / 30)),
        );
        ride(d, r, i, flat, 0, bodies ? [r] : []);
        step(s, i, flat, 0, true, bodies ? [hull(r)] : []);
        seat(s, r, 1);
        expect([d.mode, s.mode]).toEqual([MODE.RIDE, MODE.RIDE]);
      }
      return [d, s, r];
    };
    const [d, s, r] = go(true);
    expect(speeds(r).all).toBeGreaterThan(8);
    expect(go(false)).toEqual([d, s, r]);
  });

  it('stops a rover on another, which it does not push, and bounces it back a little', () => {
    const go = (fleet: boolean, yaw = 0): { a: Rover; b: Rover; least: number; before: number } => {
      const a = rover(flat, -20, 0, EAST);
      const b = rover(flat, 0, 0, yaw);
      const both = fleet ? [a, b] : [];
      const still = (): number[] => [b.x, b.z, b.vx, b.vz, b.yaw];
      const parked = still();
      let [least, before] = [Infinity, 0];
      for (let n = 0; n < 300; n++) {
        // Its speed on the last step before the first touch.
        before = least > 2 * RB + 0.5 ? speeds(a).along : before;
        drive(a, onWire(input(KEY.FORWARD, EAST)), flat, both);
        drive(b, undefined, flat, both);
        least = Math.min(least, gap(a, b));
        if (fleet) {
          expect(still()).toEqual(parked);
        }
      }
      return { a, b, least, before };
    };
    for (const yaw of [0, EAST, 0.8]) {
      const { a, least, before } = go(true, yaw);
      expect(least).toBeGreaterThan(2 * RB - 1e-3);
      expect(before).toBeGreaterThan(10);
      // Square on, against it at the end, its engine still pushing: no further on. At an angle it
      // slides off the other's side.
      if (yaw !== 0.8) {
        expect(a.x).toBeLessThan(0);
        expect(speeds(a).along).toBeLessThan(before / 2);
      }
      expect(go(true, yaw)).toEqual(go(true, yaw));
    }
    // The first contact sends it back: its speed toward the other turns round.
    const a = rover(flat, -6, 0, EAST);
    const b = rover(flat, 0, 0, 0);
    Object.assign(a, { vx: 10 });
    let back = false;
    for (let n = 0; n < 60 && !back; n++) {
      drive(a, undefined, flat, [a, b]);
      back = a.vx < 0;
    }
    expect(back).toBe(true);
    // Without a fleet the two pass through each other.
    expect(go(false).least).toBeLessThan(0.5);
  });

  it('keeps two rovers driven at each other apart: head on they stop, off centre they scrape past', () => {
    for (const dz of [0, 0.5]) {
      const a = rover(flat, -20, 0, EAST);
      const b = rover(flat, 20, dz, WEST);
      let least = Infinity;
      for (let n = 0; n < 300; n++) {
        drive(a, onWire(input(KEY.FORWARD, EAST)), flat, [a, b]);
        drive(b, onWire(input(KEY.FORWARD, WEST)), flat, [a, b]);
        least = Math.min(least, gap(a, b), gap(b, a));
      }
      // Each moves out of the other on its own step: at most one step of the other's into it.
      expect(least).toBeGreaterThan(2 * RB - 0.3);
      if (dz) {
        expect(Math.abs(b.z - a.z)).toBeGreaterThan(2 * RB);
      } else {
        expect(b.x - a.x).toBeGreaterThan(2 * (BODY[0] + RB) - 0.3);
      }
    }
  });
});
