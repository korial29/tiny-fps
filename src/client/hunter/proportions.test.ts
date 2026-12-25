// The Hunter's arms, shoulders and neck keep a man's proportions (the user, 2026-12-23), as shares of
// his height, from the crown of his bare head to his soles.
import { expect, it } from 'vitest';
import { cutAt, girthOf } from '../../../test/sections';
import type { Vec3 } from '../mesh';
import { STRIDE } from '../mesh';
import { JOINT as J } from '../rig';
import { BENDS, followed, shareOf } from './animation';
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
    // The deltoid runs on into the arm, no hollow where it ends (the user, 2026-12-25) and no bulge.
    const notch = section(skin, a, b, 0.42).girth;
    expect(Math.abs(notch - biceps.girth)).toBeLessThan(0.006);
    expect(notch).toBeLessThan(section(skin, a, b, 0.15).girth - 0.015);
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
    expect(across(HUNTER_REST[J.ARM_L][1])).toBeLessThan(0.335);
    // The shoulder line stays level to its outer end: no slope from the neck to the elbow.
    expect(across(1.79)).toBeGreaterThan(0.25);
  });
}

it('has a neck hardly bigger round than his biceps', () => {
  const girth = girthOf(cutAt(bareHead(1)['Bare neck'], [0, 1.9, 0], UP, 1), UP).girth / tall;
  expect(girth).toBeGreaterThan(0.225);
  expect(girth).toBeLessThan(0.245);
});

it('bends the inside of his upper arm without a step (the user, 2026-12-23: a corner by the biceps)', () => {
  const k = BENDS.findIndex(b => b[1] === J.ARM_L);
  const skin = hunter(1)['Marine anatomy'];
  // His left arm's skin nearest the ribs, from the armpit to the elbow.
  // From over the fold, 3 cm higher since 2026-12-25.
  let last = 0;
  for (let y = 1.65; y > 1.38; y -= 0.01) {
    const x = Math.max(...cutAt(skin, [0, y, 0], UP, 9).map(p => (p[0] > -0.23 ? -9 : p[0])));
    const share = shareOf([x, y, 0], k);
    expect(share).toBeGreaterThan(last - 0.05);
    expect(share - last).toBeLessThan(0.4);
    expect(followed('Arm net', [x, Math.min(y, 1.49), 0])).toContain(J.ARM_L);
    last = share;
  }
  expect(last).toBe(1);
});

it('has a low broad chest (the user, 2026-12-23: less prominent)', () => {
  const parts = hunter(1);
  /** How far ahead the part `name` comes between two heights, clear of the arms. */
  const ahead = (name: string, low: number, high: number) => {
    let z = 0;
    for (let i = 0; i < parts[name].length; i += STRIDE) {
      const [x, y, d] = parts[name].slice(i, i + 3);
      if (Math.abs(x) < 0.22 && y > low && y < high) {
        z = Math.max(z, -d);
      }
    }
    return z;
  };
  // In profile, past the ribs under it: 4 cm before.
  const relief = ahead('Marine anatomy', 1.6, 1.74) - ahead('Marine anatomy', 1.5, 1.56);
  expect(relief).toBeGreaterThan(0.018);
  expect(relief).toBeLessThan(0.028);
  // The side armour lies close on it.
  expect(ahead('Rib guard', 1.6, 1.74) - ahead('Marine anatomy', 1.6, 1.74)).toBeLessThan(0.018);
  // No sliver of it hangs before the shoulder.
  for (let i = 0; i < parts['Rib guard'].length; i += STRIDE) {
    expect(Math.abs(parts['Rib guard'][i])).toBeLessThan(0.268);
  }
});
