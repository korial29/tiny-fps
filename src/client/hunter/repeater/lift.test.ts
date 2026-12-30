import { beforeAll, describe, expect, it } from 'vitest';
import { REPEATER_HOLD, REPEATER_REST } from '../../../shared/repeater/constants';
import { TICK_HZ } from '../../../shared/constants/core';
import { ROLE } from '../../../shared/kit';
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { createBody } from '../../body/create';
import { loadClasses } from '../../classes/kit';
import { JOINT as J } from '../../rig';
import { animate } from '../../soldier/animate';
import { stance } from '../../soldier/stance';
import type { Runner } from '../../soldier/types';
import { LINGER, LOWER, WANDER } from './data';
import { lift } from './lift';

// The Hunter's arm with his wrist laser in use (the user, 2026-12-30: "ne pas mettre le poing tendu
// sans arrêt, le poing tendu uniquement quand il tire").
const DT = 1 / TICK_HZ;
const laser = (o: Partial<PlayerState> = {}) =>
  ({
    ...{ id: 1, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true },
    ...STILL,
    ...{ ammo: -1, flak: 90, flaked: true, ...o },
  }) as PlayerState;
beforeAll(loadClasses);

/** His own view: the right wrist's height from the eye and the muzzle, a frame of `p` on. */
const own = () => {
  const body = createBody();
  body.wear(0, undefined, false, false, true);
  body.aim([0, 0, 30]);
  return (p: PlayerState, frames = 1) => {
    let s;
    for (let i = 0; i < frames; i++) {
      body.update(p, DT);
      s = body.pose([p.x, 1.6, p.z], 0, 0)!;
    }
    return { y: s!.pos[J.HAND_R][1] - 1.6, muzzle: body.muzzle() };
  };
};
/** As others see him: the right wrist's height from the shoulder. */
const seen = () => {
  const book = new Map<number, Runner>();
  const looks = new Map([[1, { role: ROLE.HUNTER, body: 0 }]]);
  return (p: PlayerState, frames = 1) => {
    let s;
    for (let i = 0; i < frames; i++) {
      animate(book, [p], DT, undefined, undefined, [], undefined, looks as never);
      ({ s } = stance(book.get(1)!));
    }
    return { y: s!.pos[J.HAND_R][1] - s!.pos[J.ARM_R][1] };
  };
};
/** Frames after which it is down again, whatever the burst. */
const DOWN = Math.ceil((LINGER + LOWER[0] + 0.12) * (1 + WANDER) * TICK_HZ);

describe.each([
  ['his own view', own, -0.45, -0.3],
  ['a runner', seen, -0.35, -0.3],
])('the wrist laser’s arm, %s', (_, view, low, high) => {
  it('hangs with the laser in hand, is up on the first shots and between rounds, then comes down', () => {
    const frame = view();
    expect(frame(laser(), 90).y).toBeLessThan(low);
    // Most of the way on the shot's own frame, there on the third.
    expect(frame(laser({ shots: 1 })).y).toBeGreaterThan(high - 0.12);
    const up = frame(laser({ shots: 1 }), 2).y;
    expect(up).toBeGreaterThan(high);
    // FIRE held, the longest wait between two shots: a rocket's.
    for (let i = 0; i < REPEATER_HOLD; i++) {
      expect(frame(laser({ shots: 1 })).y).toBeGreaterThan(up - 0.05);
    }
    for (let shot = 2; shot < 12; shot++) {
      for (let i = 0; i < REPEATER_REST; i++) {
        expect(frame(laser({ shots: shot })).y).toBeGreaterThan(up - 0.05);
      }
    }
    let was = frame(laser({ shots: 11 })).y;
    for (let i = 0; i < DOWN; i++) {
      const { y } = frame(laser({ shots: 11 }));
      // No pop on the way down.
      expect(Math.abs(y - was)).toBeLessThan(0.04);
      was = y;
    }
    expect(was).toBeLessThan(low);
  });
});

it('sends the first shot from the raised arm’s muzzle, before the arm has moved', () => {
  const frame = own();
  const at = frame(laser(), 60).muzzle;
  frame(laser({ shots: 1 }), 3);
  const up = frame(laser({ shots: 1 }), 25).muzzle;
  expect(Math.hypot(...at.map((v, i) => v - up[i]))).toBeLessThan(0.03);
});

it('leaves the arm down after another weapon’s shot, and lowers no two bursts alike', () => {
  const l = { w: [0, 0, 0] as [number, number, number], fired: false };
  expect(lift(l, true, 0.2, 4, DT).w).toEqual([0, 0, 0]);
  const at = [3, 4, 5].map(
    n => lift({ w: [1, 1, 1], fired: true }, true, LINGER + 0.3, n, DT).w[0],
  );
  expect(new Set(at).size).toBe(3);
  // The shoulder leads, the wrist last.
  const [a, b, c] = lift({ w: [1, 1, 1], fired: true }, true, LINGER + 0.25, 4, DT).w;
  expect(a).toBeLessThan(b);
  expect(b).toBeLessThan(c);
});
