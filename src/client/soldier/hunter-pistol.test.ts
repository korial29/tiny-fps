// The Hunter's pistol reloaded, seen by others (the user, 2026-12-13): in his own hand all through
// it, on his longer bones, and his left hand there with the battery.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { GUN_RELOAD } from '../../shared/constants/guns';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';

import type { PlayerState } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { PISTOL_STEPS, axes, grip, loadFrame } from '../gun/reload';
import { JOINT as J } from '../rig';
import type { Quat } from '../rig';
import { animate } from './animate';
import { soldier } from './draw';
import { hunterAt } from './hunter';
import type { Runner } from './types';

const gun = vi.hoisted(() => ({ at: [] as number[], rot: [] as number[] }));
vi.mock(import('../gun/held'), async real => {
  const mod = await real();
  return {
    ...mod,
    held: ((...a: Parameters<typeof mod.held>) => {
      [gun.at, gun.rot] = [a[1], a[2]];
      return mod.held(...a);
    }) as typeof mod.held,
  };
});

const looks = new Map([[1, { role: ROLE.HUNTER, body: 0 }]]) as never;
const man = (reload: number) =>
  ({
    id: 1,
    x: 5,
    y: 1,
    z: -3,
    vy: 0,
    yaw: 0.4,
    pitch: 0,
    ground: true,
    ...STILL,
    ammo: 10,
    mag: 1,
    side: 30,
    sideMag: 1,
    sided: true,
    reload,
  }) as PlayerState;
const gap = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]));

describe('the Hunter’s pistol reloaded, seen by others', () => {
  /** At each tick: from his right hand to the pistol's, from his left palm to the battery's foot. */
  const seen: { off: number; palm: number }[] = [];
  beforeAll(() => {
    const book = new Map<number, Runner>();
    const step = (reload: number) =>
      animate(book, [man(reload)], 1 / 60, undefined, undefined, [], undefined, looks);
    for (let i = 0; i < 60; i++) {
      step(0);
    }
    for (let t = GUN_RELOAD; t > 0; t--) {
      step(t);
      soldier([], book.get(1)!, [0.9, 0.2, 0.1], 0);
      const q = gun.rot as Quat;
      const [foot] = loadFrame(grip(gun.at as Vec3, q, 0), axes(q, 0), 0, 1 - t / GUN_RELOAD);
      seen.push({ off: gap(gun.at, hunterAt[J.HAND_R]), palm: gap(foot, hunterAt[J.HAND_L]) });
    }
  });

  it('stays in his own right hand', () => {
    expect(seen).toHaveLength(GUN_RELOAD);
    for (const { off } of seen) {
      expect(off).toBeLessThan(0.01);
    }
  });

  it('has his own left hand under it at the slap', () => {
    // The wrist a palm's half length from the battery's foot (SLAP_PALM).
    expect(seen[Math.round(PISTOL_STEPS.home * GUN_RELOAD)].palm).toBeLessThan(0.08);
  });
});
