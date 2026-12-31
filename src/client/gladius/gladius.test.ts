// The marine's gladius and shield of light: their sizes, how they deploy, and that nothing of the light is left once they are in.
import { describe, expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import { fatigues } from '../fatigues/fatigues';
import { JOINT as J, PARENT, REST } from '../rig';
import { CAST } from '../armor/regions/arm';
import { FLARE, RIDGE_RISE } from '../armor/data/regions';
import { CUFF, vambrace } from '../armor/regions/arm';
import type { Lod } from '../shape/cache';
import { bracelet } from './bracelet';
import { BLADE, BRACELET, SHIELD } from './data';
import { circleAt, rimAt, shield } from './shield';
import { blade, halfAt, hilt } from './sword';

const LODS: Lod[] = [0, 1, 2];
const OPEN = [0.02, 0.25, 0.5, 0.75, 1];
const axis = (v: number[], d: number, layer?: number) => {
  let [lo, hi] = [Infinity, -Infinity];
  for (let i = 0; i < v.length; i += STRIDE) {
    if (layer === undefined || v[i + 8] === layer) {
      [lo, hi] = [Math.min(lo, v[i + d]), Math.max(hi, v[i + d])];
    }
  }
  return [lo, hi];
};
const glows = (v: number[]) => v.filter((x, i) => i % STRIDE === 8 && x <= -2).length;

describe.each(LODS)('at the level of detail %i', lod => {
  it('has a blade of 0.55 m by 0.07, flat, on a hilt for one hand', () => {
    const v = blade(lod, 1);
    const [tip, root] = axis(v, 2);
    expect(root - tip).toBeCloseTo(0.55, 5);
    const [lo, hi] = axis(v, 1);
    expect(hi - lo).toBeCloseTo(0.07, 3);
    const [x0, x1] = axis(v, 0);
    expect(x1 - x0).toBeLessThan(0.016);
    const [front, back] = axis(hilt(lod), 2);
    expect(back - front).toBeGreaterThan(0.15);
    expect(back - front).toBeLessThan(0.2);
  });

  it('has a shield of 0.85 m across', () => {
    const [lo, hi] = axis(shield(lod, 1), 0);
    expect(Math.abs(hi - lo - 0.85)).toBeLessThan(0.025);
  });

  it('leaves no light once they are in, but the ring of the bracelet', () => {
    expect(blade(lod, 0)).toEqual([]);
    expect(shield(lod, 0)).toEqual([]);
    expect(glows(hilt(lod))).toBe(0);
    expect(glows(bracelet(lod, 'plate'))).toBeGreaterThan(0);
  });

  it('is made of sound triangles however far they are out', () => {
    const all = [hilt(lod), bracelet(lod, 'plate'), bracelet(lod, 'sleeve')];
    for (const v of [...all, ...OPEN.flatMap(o => [blade(lod, o), shield(lod, o)])]) {
      expect(v.length % (3 * STRIDE)).toBe(0);
      expect(v.every(Number.isFinite)).toBe(true);
    }
  });
});

describe('deploying', () => {
  it('slides the blade out with its point formed at every length', () => {
    for (const o of OPEN) {
      const v = blade(2, o);
      const [tip, root] = axis(v, 2);
      expect(root).toBeCloseTo(-BLADE.base, 6);
      expect(tip).toBeCloseTo(-BLADE.base - 0.55 * o, 6);
      for (let i = 0; i < v.length; i += STRIDE) {
        if (v[i + 2] < tip + 1e-6) {
          expect(Math.hypot(v[i], v[i + 1])).toBeLessThan(1e-9);
        }
      }
    }
  });

  it('has a faint waist under the widest of the blade, then the point', () => {
    expect(halfAt(0.3)).toBeLessThan(halfAt(0));
    expect(halfAt(0.3)).toBeLessThan(halfAt(0.68));
    expect(halfAt(0.68)).toBe(BLADE.wide);
    expect(halfAt(1)).toBe(0);
  });

  it('grows the circle from the arm, its rim ahead of the inner ones', () => {
    let last = 0;
    for (let o = 0.02; o <= 1; o += 0.02) {
      const r = rimAt(o);
      expect(r).toBeGreaterThan(last);
      expect(circleAt(0, o)).toBeLessThan(r);
      expect(circleAt(1, o)).toBeLessThanOrEqual(circleAt(0, o));
      last = r;
    }
    expect(rimAt(0)).toBe(SHIELD.from);
    expect(rimAt(1)).toBeCloseTo(0.425, 9);
  });
});

describe('the bracelet', () => {
  /** How far out the place (x, z) is of the bracelet's inside, 1 on it. */
  const out = ([a, b]: readonly number[], x: number, z: number) => {
    const p = 2 / BRACELET.square;
    return (Math.abs(x) / a) ** p + (Math.abs(z) / b) ** p;
  };
  const wrist = [0, 0, 0];
  for (let j: number = J.HAND_R; j >= 0; j = PARENT[j]) {
    REST[j].forEach((v, i) => (wrist[i] += v));
  }

  it("closes round the suit's forearm plate, and the sleeve of the combat uniform", () => {
    // The plate's own section (armor/regions/arm.ts), with the ridge down its outside.
    for (let y = BRACELET.y[0]; y <= BRACELET.y[1]; y += 0.004) {
      const h = y + wrist[1];
      const t = Math.max(0, (h - CAST.y[1]) / (CAST.y[2] - CAST.y[1]));
      const half = [CAST.x, CAST.z].map(s => s[1] + (s[2] - s[1]) * t);
      for (let a = 0; a < 6.28; a += 0.1) {
        const [x, z] = [Math.cos(a), Math.sin(a)].map(
          (c, i) => half[i] * Math.sign(c) * Math.abs(c) ** (2 / CAST.n),
        );
        const up = vambrace(CAST.cx + x, h) * Math.sign(x) * +(x > 0);
        expect(out(BRACELET.plate, x + up, z)).toBeLessThan(1.02);
      }
    }
    expect(CUFF.wrist).toBeLessThan(wrist[1] + BRACELET.y[0]);
    expect(RIDGE_RISE[1]).toBeLessThan(FLARE[1]);
    for (const lod of [2, 3]) {
      const { v, j } = fatigues(lod, 0);
      let [worst, seen] = [0, 0];
      for (let i = 0; i < v.length; i += 6) {
        const [x, y, z] = [v[i] - wrist[0], v[i + 1] - wrist[1], v[i + 2] - wrist[2]];
        const k = (i / 6) * 2;
        // The right forearm's own, up to the wrist.
        const arm = [j[k], j[k + 1]].some(b => b === J.FOREARM_R || b === J.HAND_R);
        if (arm && y > BRACELET.y[0] && y < BRACELET.y[1]) {
          worst = Math.max(worst, out(BRACELET.sleeve, x, z));
          seen++;
        }
      }
      expect(seen).toBeGreaterThan(0);
      expect(worst, `${worst}`).toBeLessThan(1.02);
    }
  });
});
