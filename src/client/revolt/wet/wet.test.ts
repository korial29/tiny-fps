import { describe, expect, it } from 'vitest';
import { HIGHLINE } from '../../../shared/map';
import { REVOLT } from '../../../shared/revolt/level';
import { fragAs } from '../../../../test/shaders';
import { BARE, fragOf } from '../../render';
import { SMOKE } from '../../landfall/data';
import { PUDDLES } from '../street/data';
import { revoltShader } from '../shader';
import { MIRRORED, MOST_SIGNS, SIGN_STEP, TEMPER } from './data';
import { boxesSeen, glowsSeen } from './seen';
import { lightUp } from './signs';
import type { Sign } from './signs';

describe("the insurgent city's wet streets", () => {
  it("are compiled into its own ground's program and no other", () => {
    expect(fragAs(REVOLT, 'LAND')).toContain('\n#define REVOLT\n');
    expect(fragAs(REVOLT, 'FLESH')).not.toContain('#define REVOLT');
    expect(fragAs(HIGHLINE, 'LAND')).not.toMatch(/REVOLT|rvm\(|rvk\(/);
  });

  it('writes each constant array as long as the loop that reads it', () => {
    const signs: Sign[] = [];
    lightUp(signs, [-31, 3, -1], [1, 0, 0], 1);
    lightUp(signs, [-31, 3, 1], [0, 1, 0], 1);
    const src = fragOf(REVOLT, 'LAND', '', false, '', '', '', '', undefined, {
      ...BARE,
      shader: revoltShader(signs, REVOLT.brushes),
    });
    for (const [n, name] of [
      ['RVS', 'rvS'],
      ['RVB', 'rvB'],
      ['RVG', 'rvG'],
      ['RVP', 'rvP'],
      ['RVT', 'rvT'],
    ]) {
      const size = Number(src.match(new RegExp(`const int ${n}=(\\d+);`))?.[1]);
      expect(size, n).toBeGreaterThan(0);
      expect(src, name).toMatch(new RegExp(`const vec4 ${name}\\[${size}\\]`));
    }
    expect(src).toContain('const int RVS=2;');
    expect(src).toContain(`const int RVP=${PUDDLES.length};`);
  });

  it('mirrors the towers and the cars, and no more lights than it may', () => {
    const boxes = boxesSeen(REVOLT.brushes);
    expect(boxes.length).toBeLessThanOrEqual(MIRRORED.boxes);
    expect(boxes.filter(b => b.top > 20).length).toBeGreaterThan(8);
    expect(boxes.filter(b => b.top < 2).length).toBeGreaterThan(8);
    const many = Array.from({ length: 200 }, (): Sign => ({
      at: [-31, 3, 0],
      rgb: [1, 1, 1],
      r: 1,
    }));
    expect(glowsSeen(many)).toHaveLength(MIRRORED.lights);
  });
});

describe('the neon', () => {
  it('never flashes more than 3 times a second', () => {
    expect(1 / (2 * TEMPER.slot)).toBeLessThan(3);
  });

  it("keeps every sign's layer among the lights, over the smoke's", () => {
    expect(-2 - SIGN_STEP * MOST_SIGNS).toBeGreaterThan(SMOKE + 0.5);
  });
});

describe('a sign built near and far', () => {
  it('keeps one number, so that it flickers as one', () => {
    const all: Sign[] = [];
    const near = lightUp(all, [1, 2, 3], [1, 0, 0], 0.5);
    lightUp(all, [4, 2, 3], [0, 1, 0], 0.5);
    expect(lightUp(all, [1, 2, 3], [1, 0, 0], 0.5)).toBe(near);
    expect(all).toHaveLength(2);
  });
});
