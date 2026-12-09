import { describe, expect, it } from 'vitest';
import { PLAYER_R, RUN_SPEED } from '../constants/core';
import { CLIMB_INSET, SPRINT_SPEED, VAULT_MIN_SPEED } from '../constants/movement';
import { holstered } from '../gun/stow';
import { EV, KEY, MODE } from '../types';
import { build } from '../world';
import { EAST } from '../../../test/pilot';
import type { Sim } from '../../../test/pilot';
import { at, hurdles, running } from '../../../test/yard';

/** The yard with the 1 m hurdle (z 0) made a fixture, as a station's console is. */
const desk = build({
  ...hurdles.def,
  brushes: hurdles.def.brushes.map((b, i) => (i === 1 ? { ...b, fixture: true } : b)),
});

const { FORWARD, SPRINT, RIGHT } = KEY;

/** A run east along the lane at z from x 6 at `speed`, `keys` held, until x 14 or `max` steps. */
const lane = (z: number, speed: number, keys = FORWARD | SPRINT, y = 0, max = 120): Sim => {
  const s = running(6, z, EAST, speed, hurdles);
  s.p.y = y;
  s.until(p => p.x > 14, keys, EAST, max);
  return s;
};

describe('the vault over a low obstacle', () => {
  it.each([
    ['running', RUN_SPEED, FORWARD],
    ['sprinting', SPRINT_SPEED, FORWARD | SPRINT],
  ])(
    'goes over a 1 m hurdle %s, the speed kept, clear of it, and lands beyond',
    (_, speed, keys) => {
      const s = running(6, 0, EAST, speed, hurdles);
      let start = -1;
      let land = -1;
      for (let k = 0; k < 120 && s.p.x < 14; k++) {
        s.step(keys, EAST);
        // The cylinder over the hurdle's footprint has its feet on its top or over it.
        if (s.p.x > 10 - PLAYER_R + 0.01 && s.p.x < 10.3 + PLAYER_R - 0.01) {
          expect(s.p.y, `step ${k} at x ${s.p.x}`).toBeGreaterThanOrEqual(1 - 0.011);
        }
        if (s.p.ev & EV.VAULT) {
          start = k;
          expect(s.p.mode).toBe(MODE.VAULT);
          expect(s.p.edge).toBe(1);
        }
        if (s.p.mode === MODE.VAULT) {
          expect(Math.hypot(s.p.vx, s.p.vz), `step ${k}`).toBeCloseTo(speed, 4);
          expect(holstered(s.p)).toBe(true);
        }
        if (start >= 0 && land < 0 && s.p.ev & EV.LAND) {
          land = k;
          expect(s.p.mode).toBe(MODE.GROUND);
          expect(s.p.y).toBe(0);
          expect(s.p.x).toBeGreaterThan(10.3 + PLAYER_R);
          expect(Math.hypot(s.p.vx, s.p.vz)).toBeCloseTo(speed, 4);
        }
      }
      expect(start).toBeGreaterThanOrEqual(0);
      expect(land - start).toBeGreaterThan(20);
      expect(land - start).toBeLessThan(45);
      expect(s.p.x).toBeGreaterThan(14);
    },
  );

  it('goes onto a deep box and runs on along its top', () => {
    const s = lane(20, SPRINT_SPEED);
    expect(s.ev & EV.VAULT).toBe(EV.VAULT);
    expect(s.p.x).toBeGreaterThan(14);
    // Off the far end of the box: back on the ground, having run its length at speed.
    s.until(p => p.ground, FORWARD | SPRINT, EAST, 60);
    expect(s.p.y).toBe(0);
    const t = running(6, 20, EAST, SPRINT_SPEED, hurdles);
    t.until(p => p.mode === MODE.GROUND && p.y === 1, FORWARD | SPRINT, EAST, 60);
    expect(t.p.x).toBeGreaterThanOrEqual(10 + CLIMB_INSET);
    expect(Math.hypot(t.p.vx, t.p.vz)).toBeCloseTo(SPRINT_SPEED, 4);
  });

  it('does not vault when walking slowly, nor strafing into it', () => {
    const slow = running(6, 0, EAST, VAULT_MIN_SPEED - 1.5, hurdles);
    // Drained by the rail gun's ring: held to a walk under VAULT_MIN_SPEED.
    slow.p.slow = 255;
    slow.until(p => p.x > 14, FORWARD, EAST, 120);
    expect(slow.modes.has(MODE.VAULT)).toBe(false);
    expect(slow.p.x).toBeCloseTo(10 - PLAYER_R, 2);
    // Looking north, running east with the strafe: the look is off the face.
    const side = at(6, 0, 0, 0, hurdles);
    side.p.vx = RUN_SPEED;
    side.until(p => p.x > 14, RIGHT, 0, 120);
    expect(side.modes.has(MODE.VAULT)).toBe(false);
    expect(side.p.x).toBeCloseTo(10 - PLAYER_R, 2);
  });

  it('does not vault an obstacle too tall, nor a kerb a step takes', () => {
    const tall = lane(10, SPRINT_SPEED);
    expect(tall.modes.has(MODE.VAULT)).toBe(false);
    expect(tall.p.x).toBeCloseTo(10 - PLAYER_R, 2);
    const kerb = lane(40, SPRINT_SPEED);
    expect(kerb.modes.has(MODE.VAULT)).toBe(false);
    expect(kerb.p.x).toBeGreaterThan(14);
  });

  it('does not vault with no room to land: a wall past it, a parapet over a drop', () => {
    const wall = lane(50, SPRINT_SPEED);
    expect(wall.modes.has(MODE.VAULT)).toBe(false);
    expect(wall.p.x).toBeCloseTo(10 - PLAYER_R, 2);
    const roof = lane(30, SPRINT_SPEED, FORWARD | SPRINT, 4);
    expect(roof.modes.has(MODE.VAULT)).toBe(false);
    expect(roof.p.y).toBe(4);
    expect(roof.p.x).toBeCloseTo(10 - PLAYER_R, 2);
  });

  it('never vaults a fixture: a sprint at a console stops at its desk', () => {
    // The user, 2026-12-09: the vault carried the player over Landfall's console, off its button.
    const s = running(6, 0, EAST, SPRINT_SPEED, desk);
    s.until(p => p.x > 14, FORWARD | SPRINT, EAST, 120);
    expect(s.modes.has(MODE.VAULT)).toBe(false);
    expect(s.p.y).toBe(0);
    expect(s.p.x).toBeCloseTo(10 - PLAYER_R, 2);
  });
});
