import { beforeAll, describe, expect, it } from 'vitest';
import { LIMB } from '../../shared/types';
import { shape } from '../body/hand-shape';
import { JOINT as J, SKELETON } from '../rig';
import { MOTTLED } from '../mesh';
import { load } from '../pose/report/run';
import { gash } from '../skin/gash';
import type { Skin } from '../skin/lofts';
import { beast, bindOf } from '../skin/pose';
import { CHITIN_X, TUBE_BLUE, WET_SHADE } from './data/common';
import { PLATES, SPAN } from './data/forearm';
import { forearmed, relief } from './forearm';

// The user, 2026-12-30: "améliorer le rendu des bras du xeno": in its own eyes its forearms were thin
// smooth sticks, its claws of its skin's tone.
describe("the xeno's own forearm", () => {
  beforeAll(load);
  /** How wide the right forearm of `s` is, the back of the hand's way, `down` metres under the elbow. */
  const wide = (s: Skin, down: number, near = 0.008) => {
    const [, y0] = bindOf(SKELETON.XENO)[J.FOREARM_R];
    const x: number[] = [];
    for (let i = 0; i < s.w.length; i++) {
      const fore = s.j[2 * i] === J.FOREARM_R || s.j[2 * i + 1] === J.FOREARM_R;
      if (fore && Math.abs(y0 - s.v[i * 6 + 1] - down) < near) {
        x.push(s.v[i * 6]);
      }
    }
    return Math.max(...x) - Math.min(...x);
  };

  it('is a fuller muscle under the elbow, on the same flat wrist', () => {
    const [was, now] = [beast(2), forearmed(beast(2))];
    expect(wide(now, 0.11) - wide(was, 0.11)).toBeGreaterThan(0.006);
    expect(wide(now, 0.11)).toBeLessThan(0.09);
    expect(wide(now, 0.245)).toBeCloseTo(wide(was, 0.245), 3);
  });

  // The coordinator, 2026-12-30: a rigid shell's two ends showed as a sleeve's rims.
  it('comes out of the skin and goes back into it with no rim', () => {
    for (let a = -3; a < 3.2; a += 0.2) {
      expect(relief(SPAN.from, a)[0]).toBe(0);
      expect(relief(SPAN.to, a)[0]).toBe(0);
      // Under a third of a millimetre over the first and last centimetre.
      expect(relief(SPAN.from + 0.01, a)[0]).toBeLessThan(0.0003);
      expect(relief(SPAN.to - 0.01, a)[0]).toBeLessThan(0.0003);
    }
    // The plates of its middle stand out over 3 mm.
    const out = Array.from({ length: 100 }, (_, i) => relief(0.09 + i * 0.0004, PLATES.turn)[0]);
    expect(Math.max(...out) - Math.min(...out)).toBeGreaterThan(0.003);
  });

  it("goes on the skin's own vertices, closed, for few more", () => {
    for (const was of [beast(2), gash(2, LIMB.ARM_L)[0]]) {
      const now = forearmed(was);
      expect(forearmed(was)).toBe(now);
      expect(now.v.subarray(0, was.v.length)).toEqual(was.v);
      expect(now.v.every(Number.isFinite)).toBe(true);
      expect(Math.max(...now.t)).toBeLessThan(now.w.length);
      expect(Math.max(...now.w)).toBeLessThanOrEqual(1);
      expect(now.cm.length).toBe(now.t.length);
      expect(now.l?.length).toBe(now.t.length / 3);
      expect(now.t.length - was.t.length).toBeLessThan(2 * 4000);
      // As many open edges as before: no crack where the new rows start and end.
      const open = (s: Skin) => {
        const e = new Set<string>();
        for (let t = 0; t < s.t.length; t += 3) {
          for (let k = 0; k < 3; k++) {
            const [a, b] = [s.t[t + k], s.t[t + ((k + 1) % 3)]];
            if (!e.delete(`${b} ${a}`)) {
              e.add(`${a} ${b}`);
            }
          }
        }
        return e.size;
      };
      expect(open(now)).toBe(open(was));
    }
  });

  it('has claws at least twice as light as its skin, polished, on wet fingers', () => {
    const { v, claws } = shape(0.2, CHITIN_X, 0, 0, undefined, CHITIN_X, 0, false, false, true);
    expect(claws).toHaveLength(5);
    const horn = (i: number) => claws.some(c => i >= c.from && i < c.to);
    const skins = new Set<number>();
    for (let i = 0; i < v.length; i += 10) {
      if (horn(i)) {
        expect(v[i + 9]).toBe(MOTTLED);
        expect(v[i + 6]).toBeGreaterThan(CHITIN_X[0] * 2);
      } else {
        expect(v[i + 9]).toBe(TUBE_BLUE);
        skins.add(v[i + 7] / WET_SHADE);
      }
    }
    // The knuckles against the joints' hollows.
    expect(Math.max(...skins) / Math.min(...skins)).toBeGreaterThan(3);
  });
});
