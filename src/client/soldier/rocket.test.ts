import { describe, expect, it } from 'vitest';
import { MAPS } from '../../shared/maps';
import { STILL, spawn } from '../../shared/physics';
import { ROCKET_MAX } from '../../shared/rocket/constants';
import { build } from '../../shared/world';
import { LONG_HOLD } from '../gun/kinds';
import { axes, fore, grip } from '../gun/reload';
import { basis, dot } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, turn } from '../rig';
import { animate } from './animate';
import { stance } from './stance';
import type { Runner } from './types';

const world = build(MAPS.highline);

/** A runner with the rocket launcher, looking at `pitch` for a second: his solved pose. */
const held = (pitch: number, over = {}) => {
  const p = { ...STILL, ...spawn(1, world, 0, 0), yaw: 0, pitch, vx: 0, vz: 0, ammo: -1 };
  const book = new Map<number, Runner>();
  const me = { ...p, rocketed: true, rockets: ROCKET_MAX, ...over };
  for (let i = 0; i < 60; i++) {
    animate(book, [me as never], 1 / 60, world);
  }
  return stance(book.get(1)!).s;
};

describe('the rocket launcher in another player’s hands', () => {
  it('follows his look up and down, his trunk leaning with it, both hands on the weapon', () => {
    const level = held(0);
    for (const pitch of [-1.2, -0.6, 0, 0.6, 1.2]) {
      const s = held(pitch);
      const ax = axes(s.rot[J.HAND_R], 5);
      expect(dot(ax[2], basis(0, pitch)[2]), `barrels at ${pitch}`).toBeGreaterThan(0.99);
      const [at] = fore(grip(s.pos[J.HAND_R], s.rot[J.HAND_R], 5), ax, 5);
      const q = s.rot[J.HAND_L];
      const [fing, back] = [turn(q, [0, -1, 0]), turn(q, [1, 0, 0])];
      const palm = s.pos[J.HAND_L].map(
        (v, i) => v + fing[i] * LONG_HOLD[0] + back[i] * LONG_HOLD[1],
      ) as Vec3;
      expect(Math.hypot(...palm.map((v, i) => v - at[i])), `left hand at ${pitch}`).toBeLessThan(
        0.01,
      );
      // Back as he looks up (+z, behind him), forward as he looks down.
      const lean = s.pos[J.NECK][2] - level.pos[J.NECK][2];
      expect(Math.sign(Math.round(lean * 200))).toBe(Math.sign(pitch));
    }
  });
});
