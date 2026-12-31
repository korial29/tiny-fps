// The man's haircuts (the user, 2026-12-31: picking one showed nothing): each of the four draws
// something else at every level, and none shows under a helmet, a hood or on who shares his body.
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { STILL } from '../../shared/physics';
import type { Choice, PlayerState } from '../../shared/types';
import { LOWEST, CUT, STYLES, cutOf } from '../hair/constants';
import { tress } from '../hair/assemble';
import type { Pieces } from '../render/store';
import { Verts } from '../verts';
import { setBoss } from '../survival/look';
import { setGuards } from '../guards/state';
import { loadCavesKit } from '../caves/kit';
import { load } from '../pose/report/run';
import { createRunner } from './runner';
import { soldier } from './draw';

const man = (): PlayerState => ({
  ...{ id: 1, x: 0, y: 1, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true },
  ...STILL,
});
const NAMES = ['Shaved', 'Buzz', 'Short', 'Full'];
/** Every vertex he is drawn with at `lod`, on the CPU. */
const drawn = (look: Choice, lod: number) => {
  const out = new Verts();
  soldier(out, createRunner(man(), undefined, 0, look), [0.9, 0.2, 0.1], lod);
  return out;
};
/** The vertices as one number: another when one of them moves or changes colour. */
const sumOf = (v: Verts) => {
  let sum = v.length;
  for (let i = 0; i < v.length; i++) {
    sum = (Math.imul(sum, 31) + Math.round(v.a[i] * 1e5)) | 0;
  }
  return sum;
};
/** Whether close hair is among the pieces the shader draws him from. */
const haired = (look: Choice, helmets = false) => {
  const list: Pieces = [];
  const r = createRunner(man(), undefined, 0, look);
  soldier(new Verts(), r, [0.9, 0.2, 0.1], 3, helmets, false, list);
  return list.some(d => d.h);
};

beforeAll(async () => {
  await load();
  await loadCavesKit();
});
afterEach(() => {
  setBoss(undefined);
  setGuards([]);
});

describe("the man's haircuts", () => {
  it.each([0, 1, 3])('are four different heads at the level %i', lod => {
    const heads = NAMES.map((_, hair) => sumOf(drawn({ role: ROLE.MARINE, hair }, lod)));
    expect(new Set(heads).size).toBe(4);
  });

  it('are a shape over the scalp for the short and the full cut alone', () => {
    expect(NAMES.map((_, hair) => haired({ role: ROLE.MARINE, hair }))).toEqual([
      false,
      false,
      true,
      true,
    ]);
    // No cut picked, or a woman's: his painted scalp.
    expect(haired({ role: ROLE.MARINE })).toBe(false);
    expect(cutOf({})).toBeUndefined();
    expect(Math.min(...Object.values(CUT))).toBe(STYLES);
  });

  it('do not show under a helmet or a hood, nor on the Dictator and his guards', () => {
    for (const hair of [0, 1, 2, 3]) {
      expect(haired({ role: ROLE.MARINE, rank: 1, hair })).toBe(hair > 1);
      expect(haired({ role: ROLE.MARINE, rank: 2, hair })).toBe(false);
      expect(haired({ role: ROLE.ASTRONAUT, hair }, true)).toBe(false);
      expect(haired({ role: ROLE.NINJA, hair })).toBe(false);
      expect(haired({ role: ROLE.HUNTER, hair })).toBe(false);
      expect(haired({ role: ROLE.XENO, hair })).toBe(false);
    }
    setBoss(1);
    expect(haired({ role: ROLE.MARINE, hair: 3 })).toBe(false);
    setBoss(undefined);
    setGuards([1]);
    expect(haired({ role: ROLE.MARINE, hair: 3 })).toBe(false);
  });

  it('lie flat on the scalp under a helmet: the painted hair no thicker than buzzed', () => {
    const [buzz, ...longer] = [1, 2, 3].map(hair =>
      sumOf(drawn({ role: ROLE.MARINE, rank: 2, hair }, 3)),
    );
    expect(longer).toEqual([buzz, buzz]);
  });

  it.each([true, false])('stay on the head, the full cut the taller (fine %s)', fine => {
    const height = Object.values(CUT).map(style => {
      const m = tress(style, fine);
      let [low, high] = [9, 0];
      for (let i = 0; i < m.length; i += 8) {
        [low, high] = [Math.min(low, m[i + 1]), Math.max(high, m[i + 1])];
        expect(Math.abs(m[i])).toBeLessThan(0.12);
      }
      expect(low).toBeGreaterThan(LOWEST);
      return high;
    });
    expect(height[0]).toBeGreaterThan(1.81);
    expect(height[1]).toBeGreaterThan(height[0] + 0.004);
  });
});
