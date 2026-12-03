import { describe, expect, it } from 'vitest';
import { FLAK_RELOAD } from '../../shared/flak/constants';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { FLAK_STEPS } from '../gun/flak';
import { axes, grip, loadFrame } from '../gun/reload';
import { JOINT as J } from '../rig';
import { animate } from './animate';
import { stance } from './stance';
import type { Runner } from './types';

const DT = 1 / 60;
const man = (reload: number): PlayerState => ({
  id: 1,
  x: 5,
  y: 1,
  z: -3,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
  flaked: true,
  flak: 0,
  ammo: 0,
  reload,
});

/** The left hand and the shells' frame at `reload` ticks left of the flak shotgun's reload. */
const at = (reload: number) => {
  const book = new Map<number, Runner>();
  const p = man(reload);
  for (let i = 0; i < 20; i++) {
    animate(book, [p], DT);
  }
  const r = book.get(1)!;
  const s = stance(r).s;
  const q = s.rot[J.HAND_R];
  const sp = 1 - reload / FLAK_RELOAD;
  const [foot] = loadFrame(grip(s.pos[J.HAND_R], q, 4), axes(q, 4), 4, sp);
  return { hand: s.pos[J.HAND_L], foot };
};

const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe('the left hand in the third-person flak reload', () => {
  it('leaves the fore-end, and lies by the shells while they are pushed home', () => {
    const rest = at(0).hand;
    expect(dist(at(Math.round(FLAK_RELOAD * 0.3)).hand, rest)).toBeGreaterThan(0.1);
    for (const sp of [
      FLAK_STEPS.brought,
      (FLAK_STEPS.brought + FLAK_STEPS.home) / 2,
      FLAK_STEPS.home,
    ]) {
      const { hand, foot } = at(Math.round(FLAK_RELOAD * (1 - sp)));
      expect(dist(hand, foot), `at ${sp}`).toBeLessThan(0.2);
    }
  });
});
