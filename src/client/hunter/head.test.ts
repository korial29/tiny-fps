// The Hunter's bare head against his body (the user, 2026-12-24: "make it more harmonious with the
// rest of the body"): a small narrow mask on broad shoulders before.
import { expect, it } from 'vitest';
import { HEAD_R } from '../../shared/constants/guns';
import { STRIDE } from '../mesh';
import { unmasked } from './animation';
import { hunter } from './model';
import { HEAD_AHEAD, HEAD_RISE } from './constants';
import { BROW, EYE, EYE_CORE, MOUTH, SEAT, TEETH } from './data/face';
import { helmetStrands } from './model/head';
import { skullAt } from './model/face';
import { edge, shellAt } from './model/shell';

const parts = unmasked(1);
/** From where to where the part `name` goes along the axis `k`, where `at` holds. */
const span = (v: number[], k: number, at: (x: number, y: number, z: number) => boolean) => {
  let [lo, hi] = [Infinity, -Infinity];
  for (let i = 0; i < v.length; i += STRIDE) {
    if (at(v[i], v[i + 1], v[i + 2])) {
      [lo, hi] = [Math.min(lo, v[i + k]), Math.max(hi, v[i + k])];
    }
  }
  return hi - lo;
};
const face = parts['Bare skull'];
const all = () => true;

it('has a head in keeping with his shoulders', () => {
  // Over the upper arms' tops, both sides.
  const shoulders = span(parts['Marine anatomy'], 0, (_, y) => y > 1.6 && y < 1.76);
  const [wide, high] = [span(face, 0, all), span(face, 1, all)];
  // 0.194 (0.27 of the shoulders) and 0.284 m at first, then 0.218: too wide (the user, 2026-12-25).
  // The skull's own width since, the cheekbones finer than it (the user, 2027-01-01).
  expect(wide / shoulders).toBeGreaterThan(0.265);
  expect(wide).toBeGreaterThan(0.192);
  expect(wide).toBeLessThan(0.2);
  expect(high).toBeGreaterThan(0.3);
  // An oval, from the cheekbones down to the chin: 0.96 before, a block.
  const chin = Math.min(...face.filter((_, i) => i % STRIDE === 1));
  const jaw = span(face, 0, (_, y) => y < chin + 0.07);
  // 0.85 to 0.88 until 2027-01-01 (a finer face).
  expect(jaw / wide).toBeGreaterThan(0.78);
  expect(jaw / wide).toBeLessThan(0.84);
  // On a neck nearly as wide, under the jaw's corners: 0.62 of it before.
  const neck = span(parts['Bare neck'], 0, (_, y) => y > chin + 0.035 && y < chin + 0.06);
  expect(neck / jaw).toBeGreaterThan(0.85);
  // Under 1 until 2027-01-01: the jaw is finer now, the neck as it was.
  expect(neck / jaw).toBeLessThan(1.04);
  // The locks widen it, at the cheeks' height: 0.47 of the shoulders before.
  const cheeks = (_: number, y: number) => y > chin + 0.09 && y < chin + 0.16;
  const both = [...parts['Dreads1'], ...parts['Dreads-1']];
  expect(span(both, 0, cheeks) / shoulders).toBeGreaterThan(0.53);
});

it('has a fine face and a fine mouth (the user, 2027-01-01)', () => {
  // The sculpture's half widths: 0.1235, 0.121, 0.113, 0.098 and 0.074 before.
  for (const [y, most] of [
    [1.77, 0.114],
    [1.72, 0.11],
    [1.68, 0.102],
    [1.645, 0.084],
    [1.615, 0.06],
  ]) {
    const half = skullAt(y, Math.PI / 2)[0];
    expect(half, `${y}`).toBeLessThan(most);
    expect(half, `${y}`).toBeGreaterThan(most - 0.008);
  }
  // The skull over them as it was.
  expect(skullAt(1.86, Math.PI / 2)[0]).toBeCloseTo(0.121, 4);
  // 0.054 by 0.0246 before, gaping.
  expect(MOUTH.wide).toBeLessThan(0.048);
  expect(MOUTH.high).toBeLessThan(0.016);
  // The canines by its corners, short: at 0.4 of its half width and 0.026 long before.
  const [x, root, tip] = TEETH[0];
  expect(x / MOUTH.wide).toBeGreaterThan(0.6);
  expect(root - tip).toBeLessThan(0.02);
  // A softer look: the eyes' corners rose 0.026 and the ridges 0.031 to the temple before.
  expect(EYE.outer[1] - EYE.inner[1]).toBeLessThan(0.019);
  expect(BROW[3][1] - BROW[0][1]).toBeLessThan(0.023);
  // The brow ridges: 0.022 at the thickest before, standing 0.029 out.
  expect(Math.max(...BROW.map(([, , r]) => r))).toBeLessThan(0.0145);
  expect(Math.max(...BROW.map(([, , r, out]) => r + out))).toBeLessThan(0.0215);
});

it('is no wider than the mask at any height: it goes under the helmet', () => {
  const shell = ['Cranial shell', 'Mandible shell'].flatMap(n => hunter(1)[n]);
  for (let y = SEAT.at + HEAD_RISE + 0.03; y < 2.0; y += 0.02) {
    const near = (up: number) => (_: number, h: number) => Math.abs(h - up - y) < 0.012;
    const [own, room] = [span(face, 0, near(SEAT.lift)), span(shell, 0, near(0))];
    if (own > 0 && room > 0) {
      expect(room - own).toBeGreaterThan(0.01);
    }
  }
});

it('has dim eyes and wears the worn metal of his gear', () => {
  expect(Math.max(...EYE_CORE)).toBeLessThan(0.9);
  // Before, blue-black horn: as much more blue than red as half its light.
  const crown = parts['Bare crown'];
  let [red, blue] = [0, 0];
  for (let i = 0; i < crown.length; i += STRIDE) {
    red += crown[i + 6];
    blue += crown[i + 9];
  }
  expect(blue / red).toBeLessThan(1.1);
});

/** From where to where the part `name` of `of` goes ahead (-z) at the heights about `y`. */
const depth = (of: Record<string, number[]>, name: string, y: number) => {
  let [lo, hi] = [Infinity, -Infinity];
  for (let i = 0; i < of[name].length; i += STRIDE) {
    if (Math.abs(of[name][i + 1] - y) < 0.014 && Math.abs(of[name][i]) < 0.03) {
      [lo, hi] = [Math.min(lo, of[name][i + 2]), Math.max(hi, of[name][i + 2])];
    }
  }
  return [lo, hi];
};
const front = (v: number[]) => Math.min(...v.filter((_, i) => i % STRIDE === 2));

it('carries his head ahead, bare and helmeted alike (the user, 2026-12-25: too far back)', () => {
  // 0.146 and 0.219 m ahead of the joint before.
  expect(-front(face)).toBeGreaterThan(0.16);
  const mask = -front(hunter(1)['Mandible shell']);
  expect(mask).toBeGreaterThan(0.235);
  // The mask stood 7 cm out of the head's hit volume (HEAD_R): 2 cm more at most.
  expect(mask - HEAD_R).toBeLessThan(0.09);
  expect(HEAD_AHEAD).toBeLessThanOrEqual(0.02);
});

it('leans his neck from the trapezius to the head, no step at its foot or at the nape', () => {
  const neck = parts['Bare neck'];
  const ys = [...new Set(neck.filter((_, i) => i % STRIDE === 1).map(y => y.toFixed(4)))].map(
    Number,
  );
  const [low, top] = [Math.min(...ys), Math.max(...ys)];
  const middle = (y: number) => depth(parts, 'Bare neck', y).reduce((a, b) => a + b) / 2;
  // As deep behind as ahead of its axis but for 7 to 14 mm: the lean takes it 2 cm on.
  expect(middle(top)).toBeLessThan(-0.01);
  expect(middle(low)).toBeGreaterThan(0.005);
  // The nape goes into the skull.
  expect(depth(parts, 'Bare neck', top)[1]).toBeLessThan(depth(parts, 'Bare skull', top)[1]);
});

/** The part `name` of the finished model as points where it was built, before fit(). */
const built = (name: string, lod: 0 | 1 | 2 = 2, from = 0, to = Infinity) => {
  const v = hunter(lod)[name];
  const out: [number, number, number][] = [];
  for (let i = from; i < Math.min(to, v.length); i += STRIDE) {
    out.push([v[i], v[i + 1] - HEAD_RISE, v[i + 2] + HEAD_AHEAD]);
  }
  return out;
};

it('has a helmet closed round the back of his head (the user, 2026-12-25)', () => {
  for (const lod of [0, 1, 2] as const) {
    const shell = built('Cranial shell', lod);
    const most = (k: number) => shell.reduce((a, b) => (b[k] > a[k] ? b : a));
    // The crown at 2.01 before, 8 cm behind the skull's middle; the rear edge at 1.847, a tilted cap.
    const top = most(1);
    expect(top[1]).toBeGreaterThan(1.93);
    expect(top[1]).toBeLessThan(1.96);
    const skull = parts['Bare skull'].filter((_, i) => i % STRIDE === 2);
    const middle = (Math.min(...skull) + Math.max(...skull)) / 2 + HEAD_AHEAD;
    expect(top[2]).toBeLessThan(middle + 1e-3);
    const nape = shell.filter(([x, , z]) => Math.abs(x) < 1e-6 && z > 0.05);
    expect(Math.min(...nape.map(p => p[1]))).toBeLessThan(1.725);
    // It bulges at the occiput, no lip over it, and closes in under that.
    const rear = most(2);
    // Slightly longer (the user, 2026-12-25): at 0.204 at first.
    expect(rear[2]).toBeGreaterThan(0.22);
    expect(rear[2]).toBeLessThan(0.23);
    expect(rear[1]).toBeGreaterThan(1.8);
    expect(rear[1]).toBeLessThan(1.86);
  }
});

it('roots the helmet locks under its edge, none through the shell', () => {
  const centre = 0.012;
  for (const { part, from, to } of helmetStrands(2)) {
    for (const [x, y, z] of built(part, 2, from, to)) {
      // The angle of the shell's point that way, found again from its own shape.
      let a = Math.atan2(x, centre - z);
      for (let n = 0; n < 8; n++) {
        const q = shellAt(a, y);
        a += Math.atan2(x, centre - z) - Math.atan2(q[0], centre - q[2]);
      }
      if (y > edge(a)) {
        const q = shellAt(a, y);
        const wall = Math.hypot(q[0], q[2] - centre);
        expect(Math.hypot(x, z - centre)).toBeLessThan(wall + 5e-4);
      }
    }
  }
});

it('lays the temple rails on the shell, their tips too', () => {
  for (const side of ['1', '-1']) {
    for (const [x, y, z] of built('Swept temple rail' + side)) {
      const out = Math.min(
        ...Array.from({ length: 721 }, (_, i) => {
          const q = shellAt(((i - 360) * Math.PI) / 360, y);
          return Math.hypot(q[0] - x, q[2] - z);
        }),
      );
      expect(out).toBeLessThan(z > 0.08 ? 0.021 : 0.023);
    }
  }
});

it('fixes the rangefinder on the helmet, at his left temple (the user, 2026-12-25: it floated)', () => {
  const centre = 0.012;
  for (const lod of [0, 1, 2] as const) {
    const metal = [...built('Cranial shell', lod), ...built('Swept temple rail-1', lod)];
    /** How far out of the metal the point is, level, from the head's axis: under 0 in it. */
    const out = ([x, y, z]: [number, number, number]) => {
      const far = Math.hypot(x, z - centre);
      const [dx, dz] = [x / far, (z - centre) / far];
      let wall = -Infinity;
      for (let i = 0; i < metal.length; i += 3) {
        // The triangle in the ray's own frame: along it, across it and up.
        const t = metal.slice(i, i + 3).map(p => {
          const [px, pz] = [p[0], p[2] - centre];
          return [px * dx + pz * dz, px * dz - pz * dx, p[1] - y];
        });
        const area = (a: number[], b: number[]) => a[1] * b[2] - a[2] * b[1];
        const w = [area(t[1], t[2]), area(t[2], t[0]), area(t[0], t[1])];
        const all = w[0] + w[1] + w[2];
        if (Math.abs(all) > 1e-12 && w.every(k => k / all >= 0)) {
          wall = Math.max(wall, (t[0][0] * w[0] + t[1][0] * w[1] + t[2][0] * w[2]) / all);
        }
      }
      return far - wall;
    };
    const off = built('Rangefinder', lod).map(out);
    // Its plate's edge is 3 mm in the metal and its pod stands on that: 8 cm of air before.
    expect(Math.min(...off), `lod ${lod}`).toBeLessThan(-0.001);
    expect(Math.min(...off)).toBeGreaterThan(-0.012);
    expect(Math.max(...off)).toBeLessThan(0.036);
  }
});
