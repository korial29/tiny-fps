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
// sans arrêt, le poing tendu uniquement quand il tire"), folded before it to show it is chosen ("voir
// son bras droit replié avant de tirer").
const DT = 1 / TICK_HZ;
const laser = (o: Partial<PlayerState> = {}) =>
  ({
    ...{ id: 1, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true },
    ...STILL,
    ...{ ammo: -1, flak: 90, flaked: true, ...o },
  }) as PlayerState;
beforeAll(loadClasses);

type Sight = { at: number[]; bend: number; muzzle?: number[] | undefined };
const bendOf = ([a, b, c]: number[][]) => {
  const [u, v] = [a.map((x, i) => x - b[i]), c.map((x, i) => x - b[i])];
  const dot = u.reduce((n, x, i) => n + x * v[i], 0);
  return (Math.acos(dot / Math.hypot(...u) / Math.hypot(...v)) * 180) / Math.PI;
};
const arm = [J.ARM_R, J.FOREARM_R, J.HAND_R];
/** His own view a frame of `p` on: the right wrist from the eye (right, up, back), the elbow's angle (180 straight) and the muzzle. */
const own = () => {
  const body = createBody();
  body.wear(0, undefined, false, false, true);
  body.aim([0, 0, 30]);
  return (p: PlayerState, frames = 1): Sight => {
    let s;
    for (let i = 0; i < frames; i++) {
      body.update(p, DT);
      s = body.pose([p.x, 1.6, p.z], 0, 0)!;
    }
    const [x, y, z] = s!.pos[J.HAND_R];
    const bend = bendOf(arm.map(k => s!.pos[k]));
    return { at: [x - p.x, y - 1.6, z - p.z], bend, muzzle: body.muzzle() };
  };
};
/** As others see him: the right wrist from the shoulder. */
const seen = () => {
  const book = new Map<number, Runner>();
  const looks = new Map([[1, { role: ROLE.HUNTER, body: 0 }]]);
  return (p: PlayerState, frames = 1): Sight => {
    let s;
    for (let i = 0; i < frames; i++) {
      animate(book, [p], DT, undefined, undefined, [], undefined, looks as never);
      ({ s } = stance(book.get(1)!));
    }
    const at = s!.pos[J.HAND_R].map((v, i) => v - s!.pos[J.ARM_R][i]);
    return { at, bend: bendOf(arm.map(k => s!.pos[k])) };
  };
};
const gap = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]));
/** Frames after which it is folded again, whatever the burst. */
const DOWN = Math.ceil((LINGER + LOWER[0] + 0.12) * (1 + WANDER) * TICK_HZ);

describe.each([
  ['his own view', own],
  ['a runner', seen],
])('the wrist laser’s arm, %s', (_, view) => {
  it('is folded with the laser in hand, out on the first shot and between rounds, then folded again', () => {
    const frame = view();
    const rest = frame(laser(), 90);
    expect(rest.bend).toBeLessThan(115);
    // On its way on the shot's own frame, there on the third, and straighter than folded.
    frame(laser({ shots: 1 }), 3);
    const up = frame(laser({ shots: 1 }), 5);
    expect(up.bend).toBeGreaterThan(rest.bend + 15);
    expect(up.at[2]).toBeLessThan(rest.at[2] - 0.08);
    // FIRE held, the longest wait between two shots: a rocket's.
    for (let i = 0; i < REPEATER_HOLD; i++) {
      expect(gap(frame(laser({ shots: 1 })).at, up.at)).toBeLessThan(0.06);
    }
    for (let shot = 2; shot < 12; shot++) {
      for (let i = 0; i < REPEATER_REST; i++) {
        expect(gap(frame(laser({ shots: shot })).at, up.at)).toBeLessThan(0.06);
      }
    }
    let was = frame(laser({ shots: 11 }));
    for (let i = 0; i < DOWN; i++) {
      const now = frame(laser({ shots: 11 }));
      // No pop on the way back.
      expect(gap(now.at, was.at)).toBeLessThan(0.04);
      was = now;
    }
    expect(gap(was.at, rest.at)).toBeLessThan(0.05);
    expect(was.bend).toBeLessThan(120);
  });
});

it('shows the folded arm in the lower right of his view, clear of the crosshair, as the laser is chosen, and lets it go', () => {
  const frame = own();
  const hung = frame(laser({ flaked: false }), 60);
  let was = hung;
  for (let i = 0; i < 40; i++) {
    const now = frame(laser());
    expect(gap(now.at, was.at)).toBeLessThan(0.07);
    was = now;
  }
  for (const v of [0, 7]) {
    let z = 0;
    for (let i = 0; i < 180; i++) {
      z -= v * DT;
      const [x, y, d] = frame(laser({ z, vz: -v })).at;
      // Its height and side over how far ahead it is: the view's lower edge is at -0.77.
      const [up, right] = [y / -d, x / -d];
      expect(d).toBeLessThan(-0.2);
      if (i > 20) {
        expect(up).toBeGreaterThan(-0.95);
        expect(up).toBeLessThan(-0.3);
        expect(right).toBeGreaterThan(0.3);
      }
    }
  }
  expect(gap(frame(laser({ flaked: false }), 60).at, hung.at)).toBeLessThan(0.03);
});

it('sends the first shot from the raised arm’s muzzle, before the arm has moved', () => {
  const frame = own();
  const at = frame(laser(), 60).muzzle!;
  frame(laser({ shots: 1 }), 3);
  const up = frame(laser({ shots: 1 }), 25).muzzle!;
  expect(Math.hypot(...at.map((v, i) => v - up[i]))).toBeLessThan(0.03);
});

it('leaves the arm down after another weapon’s shot, and lowers no two bursts alike', () => {
  const l = { w: [0, 0, 0] as [number, number, number], fired: false, ready: 1 };
  expect(lift(l, true, 0.2, 4, DT).w).toEqual([0, 0, 0]);
  const at = [3, 4, 5].map(
    n => lift({ w: [1, 1, 1], fired: true, ready: 1 }, true, LINGER + 0.3, n, DT).w[0],
  );
  expect(new Set(at).size).toBe(3);
  // The shoulder leads, the wrist last.
  const [a, b, c] = lift({ w: [1, 1, 1], fired: true, ready: 1 }, true, LINGER + 0.25, 4, DT).w;
  expect(a).toBeLessThan(b);
  expect(b).toBeLessThan(c);
});
