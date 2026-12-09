import { describe, expect, it } from 'vitest';
import {
  HARD_KEEP,
  HARD_TICKS,
  ROLL_LOCK,
  ROLL_MIN_SPEED,
  ROLL_TICKS,
  ROLL_WINDOW,
  SLIDE_MIN_SPEED,
  SPRINT_SPEED,
} from '../constants/movement';
import { KITS, ROLE } from '../kit';
import { EV, KEY, MODE } from '../types';
import { EAST } from '../../../test/pilot';
import type { Sim } from '../../../test/pilot';
import { falling, running } from '../../../test/yard';

const { FORWARD, SPRINT, JUMP, CROUCH } = KEY;

/** A fall from `y` on the open yard, moving east at `speed`; `keys(k)` the keys of its k-th step. */
const drop = (
  y: number,
  speed: number,
  keys: (k: number) => number = () => 0,
  role: number = ROLE.MARINE,
): Sim => {
  const s = falling(y, -200, -50, EAST);
  s.kit = KITS[role];
  s.p.vx = Math.fround(speed);
  s.until(
    p => p.ground,
    (_, k) => keys(k),
    EAST,
    300,
  );
  return s;
};

/** The steps a fall from `y` takes to the floor, with no key held. */
const touchdown = (y: number): number => {
  const s = falling(y, -200, -50, EAST);
  return s.until(p => p.ground, 0, EAST, 300);
};

describe('the landing of a big drop', () => {
  it.each(KITS.map((k, n) => [n, k] as const))(
    'never comes of a jump or a double jump on flat ground, kit %i',
    (_, kit) => {
      const s = running(-200, -50, EAST, SPRINT_SPEED);
      s.kit = kit;
      s.step(FORWARD | SPRINT | JUMP, EAST);
      s.until(p => p.vy <= 0, FORWARD | SPRINT, EAST, 120);
      s.step(FORWARD | SPRINT | JUMP, EAST);
      expect(s.p.vy, 'a double jump').toBeGreaterThan(0);
      s.until(p => p.ground, FORWARD | SPRINT, EAST, 300);
      s.run(5, FORWARD | SPRINT, EAST);
      expect(s.modes.has(MODE.ROLL) || s.modes.has(MODE.HARD)).toBe(false);
      expect(s.ev & (EV.ROLL | EV.HARD)).toBe(0);
    },
  );

  it('is a plain landing from 3 m, under the 3.5 m of a big drop', () => {
    const s = drop(3, 6);
    expect(s.p.mode).toBe(MODE.GROUND);
    expect(s.p.ev & (EV.ROLL | EV.HARD)).toBe(0);
  });

  it('lands hard from 4 m with no crouch: the speed cut, no jump, then on the feet', () => {
    const s = drop(4, 6);
    expect(s.p.mode).toBe(MODE.HARD);
    expect(s.p.ev & EV.HARD).toBe(EV.HARD);
    expect(Math.hypot(s.p.vx, s.p.vz)).toBeCloseTo(6 * HARD_KEEP, 5);
    // Jump held through the stagger: it never leaves the floor.
    for (let k = 1; k < HARD_TICKS; k++) {
      s.step(k % 2 ? JUMP : 0, EAST);
      expect(s.p.ground, `step ${k}`).toBe(true);
    }
    s.step(0, EAST);
    expect(s.p.mode).toBe(MODE.GROUND);
  });

  it('rolls from 4 m with crouch held: the speed kept, low, then running', () => {
    const s = drop(4, 6, () => CROUCH | FORWARD);
    expect(s.p.mode).toBe(MODE.ROLL);
    expect(s.p.ev & EV.ROLL).toBe(EV.ROLL);
    expect(Math.hypot(s.p.vx, s.p.vz)).toBeCloseTo(6, 5);
    s.until(p => p.mode !== MODE.ROLL, FORWARD, EAST, ROLL_TICKS + 2);
    expect(s.p.mode).toBe(MODE.GROUND);
    expect(s.p.vx).toBeGreaterThan(4);
  });

  it('keeps at most a sprint through the roll, and gets one of ROLL_MIN_SPEED from a still fall', () => {
    expect(Math.hypot(drop(6, 12, () => CROUCH).p.vx)).toBeCloseTo(SPRINT_SPEED, 5);
    const s = drop(4, 0, () => CROUCH);
    expect(s.p.mode).toBe(MODE.ROLL);
    expect(Math.hypot(s.p.vx, s.p.vz)).toBeCloseTo(ROLL_MIN_SPEED, 5);
  });

  it('rolls on a crouch let go up to ROLL_WINDOW steps before the floor, lands hard before that', () => {
    const n = touchdown(5);
    const tap = (before: number) => drop(5, 6, k => (k === n - before ? CROUCH : 0)).p.mode;
    expect(tap(1)).toBe(MODE.ROLL);
    expect(tap(ROLL_WINDOW)).toBe(MODE.ROLL);
    expect(tap(ROLL_WINDOW + 2)).toBe(MODE.HARD);
  });

  it('jumps out of a roll only once ROLL_LOCK steps of it have gone', () => {
    const s = drop(4, 6, () => CROUCH);
    const lift: number[] = [];
    for (let k = 0; k < ROLL_TICKS && lift.length === 0; k++) {
      // A press each other step, so that the buffer is always fresh.
      const t = s.p.t;
      s.step(k % 2 ? 0 : JUMP, EAST);
      if (!s.p.ground) {
        lift.push(t);
      }
    }
    expect(lift.length).toBe(1);
    expect(lift[0]).toBeGreaterThanOrEqual(ROLL_LOCK);
    expect(lift[0]).toBeLessThanOrEqual(ROLL_LOCK + 2);
  });
});

describe('the xenomorph', () => {
  const xeno = KITS[ROLE.XENO];
  const ROLLED = EV.ROLL | EV.HARD | EV.SLIDE_START;

  // Its big drop is twice the soldier's, for a jump √2 times his (big() in state.ts): 12 m passes it.
  it('takes a big drop on its feet at once, the speed kept, crouch held or not', () => {
    const s = drop(12, 6, () => 0, ROLE.XENO);
    expect(s.p.mode).toBe(MODE.GROUND);
    expect(s.p.ev & EV.LAND).toBe(EV.LAND);
    expect(s.p.ev & ROLLED).toBe(0);
    expect(Math.hypot(s.p.vx, s.p.vz)).toBeCloseTo(6, 5);
    const low = drop(12, 6, () => CROUCH | FORWARD, ROLE.XENO);
    expect(low.p.mode).toBe(MODE.CROUCH);
    expect(low.ev & ROLLED).toBe(0);
    expect(low.modes.has(MODE.ROLL) || low.modes.has(MODE.HARD) || low.modes.has(MODE.SLIDE)).toBe(
      false,
    );
  });

  it('crouches at a sprint instead of sliding, on the floor or landing with crouch held', () => {
    expect(SPRINT_SPEED).toBeGreaterThan(SLIDE_MIN_SPEED);
    const s = running(-200, -50, EAST, SPRINT_SPEED);
    s.kit = xeno;
    s.run(10, FORWARD | SPRINT | CROUCH, EAST);
    expect(s.modes.has(MODE.SLIDE)).toBe(false);
    expect(s.ev & ROLLED).toBe(0);
    expect(s.p.mode).toBe(MODE.CROUCH);
    const land = drop(1, SPRINT_SPEED, () => CROUCH, ROLE.XENO);
    expect(land.p.mode).toBe(MODE.CROUCH);
  });

  it('leaves the soldier rolling, landing hard and sliding', () => {
    expect(drop(6, 6, () => CROUCH, ROLE.MARINE).p.mode).toBe(MODE.ROLL);
    expect(drop(6, 6, () => 0, ROLE.MARINE).p.mode).toBe(MODE.HARD);
    expect(drop(1, SPRINT_SPEED, () => CROUCH, ROLE.MARINE).p.mode).toBe(MODE.SLIDE);
    const s = running(-200, -50, EAST, SPRINT_SPEED);
    s.run(3, FORWARD | SPRINT | CROUCH, EAST);
    expect(s.modes.has(MODE.SLIDE)).toBe(true);
    expect(s.ev & EV.SLIDE_START).toBe(EV.SLIDE_START);
  });
});
