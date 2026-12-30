// The man's wrist is one line from the forearm to the knuckles (the user, 2026-12-30: "corrige les
// poignets du marine et ninja qui font une 'boule'"): no pinch then swell, straight or bent.
import { describe, expect, it } from 'vitest';
import { TAU } from '../../shared/physics';
import { sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, rest, solve } from '../rig';
import type { Quat } from '../rig';
import { ARM, CUFF, CUFF_NEAR, CUFF_SIDES } from '../skin/lofts';
import { body } from '../skin/pose';
import { PALM_LEAN_MAN } from './data/glove';
import { PALM_END, palmAt } from './palm';
import { palmRows } from './hand-shape';
import { posed } from '../../../test/skin';

const len = (v: Vec3) => Math.hypot(...v);
/** A section: how far along the arm (0 the wrist's joint), its half width across the thumb's way and its half depth. */
type Cut = [at: number, wide: number, deep: number];

/** The right sleeve's rings from 6 cm before the wrist, at the hand's pose `q`. */
const sleeve = (lod: number, q?: Quat): Cut[] => {
  const s = body(lod);
  const pose = rest();
  if (q) {
    pose.rot[J.HAND_R] = q;
  }
  const v = posed(s, pose);
  const n = lod === 1 ? CUFF_NEAR : CUFF_SIDES;
  const rows = new Map<number, number[]>();
  for (let i = 0; i < s.w.length; i++) {
    const y = s.v[i * 6 + 1];
    if (s.v[i * 6] > 0.17 && y > 0.92 && y < 0.985 && s.j[i * 2 + 1] === J.HAND_R) {
      const key = Math.round(y * 1e5);
      rows.set(key, [...(rows.get(key) ?? []), i]);
    }
  }
  return [...rows]
    .sort((a, b) => b[0] - a[0])
    .filter(([, r]) => r.length === n)
    .map(([y, r]) => {
      // Each side across the ring: its widest and its narrowest.
      const across = r.slice(0, n / 2).map((k, i) => len(sub(v(k), v(r[i + n / 2]))) / 2);
      return [CUFF[0] - y / 1e5 + palmRows()[0][0], Math.max(...across), Math.min(...across)];
    });
};
/** The palm's, from the cuff to where the fingers' weld starts: its flesh on it, no thumb. */
const palm = (): Cut[] => {
  const rows = palmRows();
  const z0 = rows[0][0];
  return Array.from({ length: 34 }, (_, i) => {
    const z = z0 + ((PALM_END - z0) * i) / 33;
    const p = Array.from({ length: 72 }, (_, k) => palmAt(rows, (k * TAU) / 72, z));
    const half = (d: number) => {
      const a = p.map(q => q[d]);
      return (Math.max(...a) - Math.min(...a)) / 2;
    };
    return [z, half(0), half(1)];
  });
};
/** The most the outline widens again within 2.5 cm after it narrowed, as a share: a ball. */
const ball = (line: Cut[], d: 1 | 2) => {
  let most = 0;
  for (let i = 1; i < line.length; i++) {
    // Narrowed to here.
    if (line[i][d] >= line[i - 1][d] - 1e-5) {
      continue;
    }
    for (const c of line.slice(i)) {
      if (c[0] <= line[i][0] + 0.025) {
        most = Math.max(most, c[d] / line[i][d] - 1);
      }
    }
  }
  return most;
};
const BENDS: [string, Quat | undefined][] = [
  ['straight', undefined],
  ['bent back 45', axis([0, 0, 1], Math.PI / 4)],
  ['bent in 45', axis([0, 0, 1], -Math.PI / 4)],
  ['turned 25', axis([1, 0, 0], 0.44)],
  ['turned -15', axis([1, 0, 0], -0.26)],
];

/** How much the outline may widen again, as a share: 13.4 % to the heel of the hand, 36.8 % on the round one before. */
const MOST = 0.15;

describe("the man's wrist", () => {
  for (const lod of [1, 2, 3]) {
    for (const [name, q] of BENDS) {
      it(`makes no ball, ${name}, at level ${lod}`, () => {
        const line = [...sleeve(lod, q), ...palm().slice(1)];
        expect(line.length).toBeGreaterThan(35);
        expect(ball(line, 1)).toBeLessThan(MOST);
        // From the forearm to the knuckles the hand only thins.
        expect(ball(line, 2)).toBeLessThan(0.01);
      });
    }

    it(`ends on the palm's first ring, vertex for vertex, shaded alike, at level ${lod}`, () => {
      const [s, wrist, n] = [body(lod), solve(rest()).pos[J.HAND_R], lod === 1 ? 10 : 24];
      const [z, y, a, b] = palmRows()[0];
      let count = 0;
      for (let i = 0; i < s.v.length; i += 6) {
        if (s.v[i] < 0.17 || Math.abs(s.v[i + 1] - CUFF[0]) > 1e-6 || s.j[i / 3 + 1] !== J.HAND_R) {
          continue;
        }
        const at: Vec3 = [-s.v[i + 2], s.v[i] - wrist[0], wrist[1] - s.v[i + 1]];
        const near = Array.from({ length: n }, (_, k) => {
          const q = (k * TAU) / n;
          return len(sub(at, [a * Math.cos(q), y + b * Math.sin(q), z]));
        });
        expect(Math.min(...near)).toBeLessThan(1e-5);
        // Its normal leans along the hand as the palm's first ring's does: no line round the wrist.
        const lean = -s.v[i + 4] / Math.hypot(s.v[i + 3], s.v[i + 5]);
        expect(Math.abs(Math.atan(lean) - Math.atan(PALM_LEAN_MAN))).toBeLessThan(0.12);
        count++;
      }
      expect(count).toBe(n);
    });
  }

  it('is wider across the thumb’s way than deep, no wider than the forearm over it', () => {
    expect(CUFF[4] / CUFF[3]).toBeGreaterThan(1.25);
    expect(CUFF[4]).toBeLessThan(ARM.rings.find(r => r[0] === 1.01)![4]);
  });
});
