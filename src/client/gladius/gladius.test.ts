// The marine's gladius and shield of light: their sizes, how they deploy, and that nothing of the light is left once they are in.
import { describe, expect, it } from 'vitest';
import { STRIDE, dot, sub } from '../mesh';
import type { Vec3 } from '../mesh';
import { hands } from '../body/hands';
import { fatigues } from '../fatigues/fatigues';
import { IDENTITY, JOINT as J, PARENT, REST, solve } from '../rig';
import type { Pose } from '../rig';
import { CAST } from '../armor/regions/arm';
import { FLARE, RIDGE_RISE } from '../armor/data/regions';
import { CUFF, vambrace } from '../armor/regions/arm';
import type { Lod } from '../shape/cache';
import { bracelet } from './bracelet';
import { BLADE, BRACELET, GRIP, LIGHT, SEAT, SHIELD } from './data';
import { circleAt, rimAt, shield } from './shield';
import { blade, bordersAt, hilt, lit, seatAxes, seatOf } from './sword';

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
  it('has a fine blade of 0.64 m with one edge, on a hilt for one hand', () => {
    const v = blade(lod, 1);
    const [tip, root] = axis(v, 2);
    expect(root - tip).toBeCloseTo(0.64, 5);
    const [x0, x1] = axis(v, 0);
    expect(x1 - x0).toBeLessThan(0.01);
    const [back, edge] = bordersAt(0);
    expect(edge - back).toBeCloseTo(0.037, 5);
    // White along the edge's side alone.
    for (let i = 0; i < v.length; i += STRIDE) {
      if (v[i + 6] === LIGHT.core[0] && v[i + 2] > root - 0.01) {
        expect(v[i + 1]).toBeGreaterThan(0);
      }
    }
    const [front, end] = axis(hilt(lod), 2);
    expect(end - front).toBeGreaterThan(0.17);
    expect(end - front).toBeLessThan(0.21);
  });

  it('has a buckler of 0.42 m across', () => {
    const [lo, hi] = axis(shield(lod, 1), 0);
    expect(Math.abs(hi - lo - 0.42)).toBeLessThan(0.02);
  });

  it('leaves no light once they are in, but the ring of the bracelet', () => {
    expect(blade(lod, 0)).toEqual([]);
    expect(lit(lod, 0)).toEqual([]);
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
      expect(tip).toBeCloseTo(-BLADE.base - 0.64 * o, 6);
      const point: number[] = [];
      for (let i = 0; i < v.length; i += STRIDE) {
        if (v[i + 2] < tip + 1e-6) {
          expect(Math.abs(v[i])).toBeLessThan(1e-9);
          point.push(v[i + 1]);
        }
      }
      expect(Math.max(...point) - Math.min(...point)).toBeLessThan(1e-9);
    }
  });

  it('cuts its point on a slant to its back', () => {
    const [back, edge] = bordersAt(0.86);
    expect(edge).toBeGreaterThan(0.8 * BLADE.wide);
    const [b1, e1] = bordersAt(1);
    expect(e1).toBeCloseTo(b1, 12);
    expect(b1 - back).toBeLessThan(0.1 * BLADE.wide);
  });

  it('grows the circle from the arm, its rim ahead of the inner ones', () => {
    let last = 0;
    for (let o = 0.02; o <= 1; o += 0.02) {
      const r = rimAt(o);
      expect(r).toBeGreaterThan(last);
      expect(circleAt(0, o)).toBeLessThan(r);
      last = r;
    }
    expect(rimAt(0)).toBe(SHIELD.from);
    expect(rimAt(1)).toBeCloseTo(0.21, 9);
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

describe('the hilt in the hand', () => {
  const POSE: Pose = { at: [0, 0, 0], yaw: 0, hips: [0, 0, 0], rot: REST.map(() => IDENTITY) };
  /** The right hand's vertices closed `curl`, in the hilt's own space. */
  const closed = (curl: number) => {
    const s = solve(POSE);
    const v: number[] = [];
    hands(v, s, 0, [curl, curl], [0.1, 0.1, 0.1], [0.1, 0.1, 0.1], {}, false, J.HAND_L);
    const [at, ax] = [seatOf(s.pos[J.HAND_R], s.rot[J.HAND_R]), seatAxes(s.rot[J.HAND_R])];
    const all: Vec3[] = [];
    for (let i = 0; i < v.length; i += STRIDE) {
      const p = sub([v[i], v[i + 1], v[i + 2]], at);
      all.push([dot(p, ax[0]), dot(p, ax[1]), -dot(p, ax[2])]);
    }
    return all;
  };

  it('runs down the middle of what the four fingers close round', () => {
    const hand = closed(SEAT.curl);
    for (const from of [-0.03, -0.015, 0, 0.015]) {
      const finger = hand.filter(p => p[2] > from && p[2] < from + 0.015);
      expect(finger.length).toBeGreaterThan(50);
      const near = Math.min(...finger.map(p => Math.hypot(p[0], p[1])));
      // Closed on the grip, and no deeper in it than a glove's padding gives.
      expect(near).toBeGreaterThan(GRIP.b - 0.005);
      expect(near).toBeLessThan(GRIP.b + 0.003);
    }
  });

  it("lies across the fingers, its edge on the knuckles' side", () => {
    const [x, y, z] = seatAxes([0, 0, 0, 1]);
    expect([x, y, z].map(v => v.map(c => c + 0))).toEqual([
      [-1, 0, 0],
      [0, -1, 0],
      [0, 0, -1],
    ]);
  });
});
