// The caves' rock and water: their code in the caves' own program alone, a stream whose every vertex is whole, and
// pools that are deep where the shader draws water.
import { expect, it } from 'vitest';
import { MAPS } from '../../../shared/maps';
import { CAVES } from '../../../shared/caves/level';
import { shaded } from '../../../../test/shaders';
import { STRIDE } from '../../mesh';
import { FALL, RIVER, STREAM } from './data';
import { CAVES_SHADER } from './glsl';
import { createPools } from './pools';
import { streamOf } from './stream';

const code = Object.values(CAVES_SHADER.glsl!).join('\n');

it('gives its shader to the caves’ land and to no other map', () => {
  expect(CAVES_SHADER.defines!(CAVES, true)).toContain('CAVE');
  expect(CAVES_SHADER.defines!(CAVES, false)).not.toContain('CAVE');
  for (const def of Object.values(MAPS).filter(m => m.scenery !== 'caves')) {
    expect(shaded(def).shader, def.name).not.toBe(CAVES_SHADER);
    expect(CAVES_SHADER.defines!(def, true), def.name).toBe('');
    expect(CAVES_SHADER.defines!(def, false), def.name).toBe('');
  }
});

it('writes GLSL that a driver takes: a bad shader draws no rock and says nothing (2026-12-28)', () => {
  // A negative number put after a minus is a decrement, of an input here.
  expect(code).not.toMatch(/--/);
  expect(code).not.toMatch(/undefined|NaN|\$\{/);
  // Its helpers' names are no variable's: cg, a crack's width elsewhere in the shader, hid the function.
  for (const name of ['cvg', 'cvr', 'cvl', 'cvh', 'cvm']) {
    expect(code.match(new RegExp(`(float|vec[234]) ${name}\\b(?!\\()`)), name).toBeNull();
  }
  for (const [open, close] of ['{}', '()', '[]']) {
    expect(code.split(open).length, open).toBe(code.split(close).length);
  }
});

it('lays a whole stream at its level, and its fall', () => {
  const v: number[] = [];
  const run = streamOf(() => 0.5);
  let s = run.next();
  while (!s.done) {
    s = run.next();
  }
  v.push(...s.value);
  expect(v.length % (STRIDE * 3)).toBe(0);
  expect(v.every(Number.isFinite)).toBe(true);
  let fall = 0;
  for (let o = 0; o < v.length; o += STRIDE) {
    expect(v[o + 8]).toBe(STREAM);
    if (v[o + 7] < FALL + 1.5) {
      fall++;
    } else {
      expect(v[o + 1]).toBeCloseTo(RIVER.level, 1);
    }
  }
  expect(fall).toBeGreaterThan(0);
});

it('has a pool deep in its middle, at 1 on its edge, at 0 off it and on another floor', () => {
  const at = createPools([{ p: [0, 2, 0], r: 1, long: 0, a: 0, b: 0 }]);
  expect(at([0, 2, 0])).toBe(2);
  expect(at([1.35, 2, 0])).toBeCloseTo(1, 5);
  expect(at([2.9, 2, 0])).toBe(0);
  expect(at([0, 5, 0])).toBe(0);
});
