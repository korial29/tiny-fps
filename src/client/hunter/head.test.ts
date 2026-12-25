// The Hunter's bare head against his body (the user, 2026-12-24: "make it more harmonious with the
// rest of the body"): a small narrow mask on broad shoulders before.
import { expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import { unmasked } from './animation';
import { hunter } from './model';
import { HEAD_RISE } from './constants';
import { EYE_CORE, SEAT } from './data/face';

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
  expect(wide / shoulders).toBeGreaterThan(0.275);
  expect(wide).toBeGreaterThan(0.202);
  expect(wide).toBeLessThan(0.208);
  expect(high).toBeGreaterThan(0.3);
  // An oval, from the cheekbones down to the chin: 0.96 before, a block.
  const chin = Math.min(...face.filter((_, i) => i % STRIDE === 1));
  const jaw = span(face, 0, (_, y) => y < chin + 0.07);
  expect(jaw / wide).toBeGreaterThan(0.85);
  expect(jaw / wide).toBeLessThan(0.88);
  // On a neck nearly as wide, under the jaw's corners: 0.62 of it before.
  const neck = span(parts['Bare neck'], 0, (_, y) => y > chin + 0.035 && y < chin + 0.06);
  expect(neck / jaw).toBeGreaterThan(0.85);
  expect(neck / jaw).toBeLessThan(1);
  // The locks widen it, at the cheeks' height: 0.47 of the shoulders before.
  const cheeks = (_: number, y: number) => y > chin + 0.09 && y < chin + 0.16;
  const both = [...parts['Dreads1'], ...parts['Dreads-1']];
  expect(span(both, 0, cheeks) / shoulders).toBeGreaterThan(0.53);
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
