// The Hunter's arms, shoulders and neck keep a man's proportions (the user, 2026-12-23), as shares of
// his height, from the crown of his bare head to his soles.
import { expect, it } from 'vitest';
import { cutAt, girthOf } from '../../../test/sections';
import type { Vec3 } from '../mesh';
import { STRIDE } from '../mesh';
import { JOINT as J } from '../rig';
import { hunter } from './model';
import { bareHead } from './model/bare';
import { HUNTER_REST } from './rest';

const UP: Vec3 = [0, 1, 0];
const tall = bareHead(1)['Bare skull'].reduce(
  (top, v, i) => (i % STRIDE === 1 ? Math.max(top, v) : top),
  0,
);

/** The section `t` along the bone from the joint `a` to the joint `b`, its sizes shares of his height. */
const section = (skin: number[], a: number, b: number, t: number) => {
  const [from, to] = [HUNTER_REST[a], HUNTER_REST[b]];
  const along = to.map((v, k) => v - from[k]) as Vec3;
  const cut = cutAt(skin, from.map((v, k) => v + along[k] * t) as Vec3, along, 0.115);
  const { girth, wide, deep } = girthOf(cut, along);
  return { girth: girth / tall, wide: wide / tall, deep: deep / tall };
};

for (const talon of [false, true]) {
  const parts = hunter(1, talon);
  const skin = [...parts['Marine anatomy'], ...(parts['Right arm'] ?? [])];

  it.each([
    ['left', J.ARM_L, J.FOREARM_L, J.HAND_L],
    ['right', J.ARM_R, J.FOREARM_R, J.HAND_R],
  ])(`keeps a man's ${talon ? 'arms on his zombie' : 'arms'}: %s`, (_, a, b, c) => {
    const biceps = section(skin, a, b, 0.57);
    expect(biceps.girth).toBeGreaterThan(0.2);
    expect(biceps.girth).toBeLessThan(0.22);
    expect(biceps.deep).toBeGreaterThan(biceps.wide);
    // The deltoid ends in a notch.
    const notch = section(skin, a, b, 0.42).girth;
    expect(notch).toBeLessThan(biceps.girth - 0.004);
    expect(notch).toBeLessThan(section(skin, a, b, 0.15).girth - 0.03);
    const fore = [0.15, 0.25, 0.33, 0.5, 0.7].map(t => section(skin, b, c, t).girth);
    expect(Math.max(...fore)).toBeGreaterThan(0.17);
    expect(Math.max(...fore)).toBeLessThan(0.182);
    expect(Math.max(...fore.slice(0, 3))).toBe(Math.max(...fore));
    const wrist = section(skin, b, c, 0.95);
    expect(wrist.girth).toBeGreaterThan(0.1);
    expect(wrist.girth).toBeLessThan(0.11);
    expect(wrist.wide).toBeLessThan(0.85 * wrist.deep);
  });

  it(`is widest across the deltoids${talon ? ', his zombie too' : ''}`, () => {
    const across = (y: number) =>
      (2 * Math.max(...cutAt(skin, [0, y, 0], UP, 9).map(p => Math.abs(p[0])))) / tall;
    // Level with the shoulder joint, where the arms do not hang out yet.
    expect(across(HUNTER_REST[J.ARM_L][1])).toBeGreaterThan(0.28);
    expect(across(HUNTER_REST[J.ARM_L][1])).toBeLessThan(0.31);
    // The shoulder line stays level to its outer end: no slope from the neck to the elbow.
    expect(across(1.79)).toBeGreaterThan(0.25);
  });
}

it('has a neck about as big round as his biceps', () => {
  const girth = girthOf(cutAt(bareHead(1)['Bare neck'], [0, 1.9, 0], UP, 1), UP).girth / tall;
  expect(girth).toBeGreaterThan(0.21);
  expect(girth).toBeLessThan(0.23);
});
