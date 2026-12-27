import { describe, expect, it } from 'vitest';
import { GLORY_DASH, GLORY_TICKS } from '../../../../shared/constants/health';
import { ROLE } from '../../../../shared/kit';
import { STILL } from '../../../../shared/physics';
import { LIMB } from '../../../../shared/types';
import type { PlayerState } from '../../../../shared/types';
import type { View } from '../../../glory/glory';
import { add, basis } from '../../../mesh';
import type { Vec3 } from '../../../mesh';
import { JOINT as J, axis, mul, rest, solve, turn } from '../../../rig';
import { animate } from '../../../soldier/animate';
import { stance } from '../../../soldier/stance';
import type { Runner } from '../../../soldier/types';
import { EYES } from './data';
import { createEyes, looking } from './eyes';

const [ME, FOE] = [2, 5];
const DT = 1 / 60;
const own: View = { at: [0, 1.6, 0], yaw: 0, pitch: 0, roll: 0, fov: 0 };
const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** The two, `e` ticks into the lock (before it under 0). */
const pair = (e: number, foe: Partial<PlayerState> = {}): [PlayerState, PlayerState] => {
  const on = e >= 0 && e < GLORY_TICKS;
  const z = 1 + 1.1 * (1 - Math.min(Math.max(e / GLORY_DASH, 0), 1));
  const lock = on ? GLORY_TICKS - e : 0;
  const base = { ...STILL, ground: true, hp: 50, yaw: 0, pitch: 0 } as unknown as PlayerState;
  return [
    { ...base, id: ME, x: 0, y: 0, z, lock, foe: FOE },
    {
      ...base,
      ...{ id: FOE, x: 0, y: 0, z: 0, yaw: Math.PI, lock, foe: ME },
      ...(e >= GLORY_TICKS ? { hp: 0, down: 400, lost: LIMB.EATEN } : {}),
      ...foe,
    },
  ];
};

const roleOf =
  (role = ROLE.MARINE as number) =>
  (id: number) =>
    id === ME ? ROLE.XENO : role;

describe('looking()', () => {
  it('is the yaw, pitch and roll that basis() makes the same axes of', () => {
    const q = mul(mul(axis([0, 1, 0], 0.7), axis([1, 0, 0], -0.9)), axis([0, 0, 1], 0.3));
    const [r, u, f] = basis(...looking(q));
    [
      [r, [1, 0, 0]],
      [u, [0, 1, 0]],
      [f, [0, 0, -1]],
    ].forEach(([a, v]) =>
      turn(q, v as Vec3).forEach((x, i) => expect((a as Vec3)[i]).toBeCloseTo(x, 6)),
    );
  });
});

describe('the xeno’s eyes over its prey', () => {
  it('ride the head of the body the others see, its own body in the same pose, then go back to his aim', () => {
    const eyes = createEyes(undefined, roleOf());
    const book = new Map<number, Runner>();
    const looks = new Map([ME, FOE].map(id => [id, { role: roleOf()(id) }]));
    let last: View | undefined;
    for (let e = -10; e < GLORY_TICKS + 120; e++) {
      const [me, foe] = pair(e);
      eyes.frame(me, [foe], DT);
      if (e < 0) {
        expect(eyes.led).toBe(false);
        continue;
      }
      if (eyes.led) {
        animate(book, [foe, me], DT, undefined, undefined, [], undefined, looks);
        [FOE, ME].forEach(id => (book.get(id)!.s = stance(book.get(id)!).s));
      }
      const v = eyes.view({ ...own, at: [me.x, 1.6, me.z] });
      const secs = (e - GLORY_TICKS) * DT;
      if (e * DT > EYES.IN + DT && secs < EYES.HOLD) {
        const s = book.get(ME)!.s!;
        const at = add(s.pos[J.HEAD], turn(s.rot[J.HEAD], EYES.AT));
        at.forEach((x, i) => expect(v.at[i]).toBeCloseTo(x, 6));
        const laid = solve(eyes.laid()!.pose(rest([0, 0, 0], 0)));
        expect(laid.pos[J.HAND_L]).toEqual(s.pos[J.HAND_L]);
      }
      if (last) {
        // No cut anywhere: 18 cm and 17 degrees a frame at most.
        expect(Math.hypot(...v.at.map((x, i) => x - last!.at[i]))).toBeLessThan(0.18);
        expect(Math.abs(turned(v.yaw - last.yaw))).toBeLessThan(0.3);
        expect(Math.abs(v.pitch - last.pitch)).toBeLessThan(0.26);
      }
      last = v;
      expect(eyes.mine(FOE)).toBe(true);
    }
    expect(eyes.led).toBe(false);
    expect(eyes.laid()).toBeUndefined();
    expect(eyes.view(own)).toBe(own);
  });

  it('leave a boss, another xeno and a lock with a blade to the views they have', () => {
    for (const [role, foe, me] of [
      [ROLE.MARINE, { giant: {} }, {}],
      [ROLE.XENO, {}, {}],
      [ROLE.MARINE, {}, { wield: true }],
    ] as const) {
      const eyes = createEyes(undefined, roleOf(role));
      const [a, b] = pair(30, foe as Partial<PlayerState>);
      eyes.frame({ ...a, ...me }, [b], DT);
      expect(eyes.led).toBe(false);
      expect(eyes.mine(FOE)).toBe(false);
    }
  });

  it('give him his view back at once when it lets go of him', () => {
    const eyes = createEyes(undefined, roleOf());
    for (let e = 0; e < 40; e++) {
      const [me, foe] = pair(e);
      eyes.frame(me, [foe], DT);
    }
    for (let t = 0; t < EYES.CUT + 2 * DT; t += DT) {
      const [me, foe] = pair(-1);
      eyes.frame(me, [foe], DT);
    }
    expect(eyes.led).toBe(false);
  });
});
