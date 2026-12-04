// The kusarigama's chain as the client gets it to draw (combat/balls.ts, hooked.ts).
import { describe, expect, it } from 'vitest';
import { HOOK, HOOKED, HOOK_BACK, HOOK_RANGE } from '../../shared/ninja/constants';
import { ROOFTOPS } from '../../shared/map';
import { spawn } from '../../shared/physics';
import type { Ball } from '../../shared/types';
import { build } from '../../shared/world';
import { createBalls } from '../combat/balls';
import type { Vec3 } from '../mesh';
import { onHook } from './hooked';

const world = build(ROOFTOPS);
const HAND: Vec3 = [0, 60, 0];
/** High over the roofs, looking along -z. */
const ninja = { ...spawn(0, world, 0), x: 0, y: 60, z: 0, yaw: 0, pitch: 0, power: HOOK, shots: 1 };
const ball = (over: Partial<Ball>): Ball => ({
  id: 1,
  by: 0,
  x: 0,
  y: 61,
  z: -9,
  dx: 0,
  dy: 0,
  dz: 1,
  burst: false,
  ...over,
});

describe('the kusarigama’s chain, drawn', () => {
  for (const own of [true, false]) {
    it(`runs from the hand to the hook, out and back, ${own ? 'the own' : "another's"}`, () => {
      const balls = createBalls(world);
      const me = own ? 0 : 5;
      const at = (now: number) => balls.frame(now, () => HAND);
      if (own) {
        balls.fire({ ...ninja, wield: false, railed: true }, 0);
        at(0);
        // It waits at the end of its range for the host's word.
        const [o] = at(600).orbs;
        expect([o.power, o.hand]).toEqual([HOOK, HAND]);
        expect(o.p[2]).toBeCloseTo(-HOOK_RANGE, 3);
      } else {
        balls.snapshot([ball({ power: HOOK })], me, 600);
        expect(at(750).orbs[0]).toMatchObject({ power: HOOK, hand: HAND });
      }
      for (const power of [HOOKED, HOOK_BACK]) {
        balls.snapshot([ball({ power })], me, 800);
        const [a, b] = [at(950).orbs[0], at(1000).orbs[0]];
        expect(a).toMatchObject({ power, hand: HAND });
        expect(b.p[2]).toBeGreaterThan(a.p[2]);
      }
      // Caught: gone, with no impact.
      balls.snapshot([ball({ power: HOOK_BACK, burst: true })], me, 1010);
      expect(at(1200)).toEqual({ orbs: [], bursts: [] });
    });
  }

  it('holds the body it pulls, where that one is drawn', () => {
    const orb = (power: number) => ({
      p: [0, 61, -9] as Vec3,
      d: [0, 0, 1] as Vec3,
      tail: 0,
      power,
    });
    const foe = { ...ninja, z: -11, stun: 30 };
    expect(onHook([orb(HOOKED)], [ninja, foe])[0].p[2]).toBe(-11);
    expect(onHook([orb(HOOK_BACK)], [ninja, foe])[0].p[2]).toBe(-9);
  });
});
