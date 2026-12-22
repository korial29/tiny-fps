import { beforeAll, describe, expect, it } from 'vitest';
import { XENO, at, pit } from '../../../../../test/xeno';
import { TICK_HZ } from '../../../../shared/constants/core';
import { BLOW } from '../../../../shared/constants/health';
import { step } from '../../../../shared/gun';
import { ROLE } from '../../../../shared/kit';
import { KEY } from '../../../../shared/types';
import type { Choice, PlayerState } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import { load } from '../../../pose/report/run';
import { JOINT as J } from '../../../rig';
import { animate } from '../../../soldier/animate';
import type { Runner } from '../../../soldier/types';
import { stance } from '../../../soldier/stance';

const LOOKS = new Map<number, Choice>([[0, { role: ROLE.XENO, body: 0, tone: 0, hair: 0 }]]);
type Drop = (p: PlayerState, k: number) => void;

/** Each joint from the feet, every tick, as another sees it. */
const play = (n: number, keys: (k: number) => number, left = false, each?: Drop): Vec3[][] => {
  const p = { ...at(0, 0), yaw: 0, cut: left ? BLOW.CLAW_R : BLOW.CLAW_L } as PlayerState;
  const book = new Map<number, Runner>();
  const out: Vec3[][] = [];
  for (let k = -40; k < n; k++) {
    if (k >= 0) {
      step(p, { seq: 0, keys: keys(k), yaw: 0, pitch: 0 }, pit, 0, true, [], XENO);
      each?.(p, k);
    }
    const q = { ...p };
    animate(book, [q], 1 / TICK_HZ, pit, undefined, undefined, undefined, LOOKS);
    const { s } = stance(book.get(0)!);
    if (k >= 0) {
      out.push(s.pos.map(v => [v[0] - p.x, v[1] - p.y, v[2] - p.z]));
    }
  }
  return out;
};
const gap = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const TRUNK = [J.PELVIS, J.SPINE, J.CHEST, J.HEAD];
const HANDS = [J.HAND_L, J.HAND_R];
/** How far any of `joints` goes at most in a tick, metres. */
const fastest = (s: Vec3[][], joints: number[], from = 1, to = s.length) =>
  Math.max(...s.slice(from, to).flatMap((v, i) => joints.map(j => gap(v[j], s[from + i - 1][j]))));
const held =
  (n: number, from = 0) =>
  (k: number) =>
    k >= from && k < from + n ? KEY.FIRE : 0;

describe('the charged claws as others see them (the user, 2026-12-22)', () => {
  beforeAll(load);

  it.each([
    ['left', true, J.HAND_R, 1],
    ['right', false, J.HAND_L, -1],
  ])(
    'folds the other arm over the chest for the %s, then throws it back',
    (_, left, hand, side) => {
      const s = play(120, held(70), left);
      const from = (k: number, j: number) => s[k][j].map((v, i) => v - s[k][J.CHEST][i]);
      // A beat after the striking one, then ahead of the chest and in, up off its guard.
      const [guard, fold, thrown] = [from(0, hand), from(66, hand), from(78, hand)];
      expect(gap(s[8][hand], s[0][hand])).toBeLessThan(0.75 * gap(s[66][hand], s[0][hand]));
      expect(fold[2]).toBeLessThan(-0.05);
      expect(side * fold[0]).toBeLessThan(side * guard[0] - 0.08);
      // Released: back (+z) and out on its own side.
      expect(thrown[2]).toBeGreaterThan(fold[2] + 0.2);
      expect(side * thrown[0]).toBeGreaterThan(side * fold[0] + 0.1);
    },
  );

  it.each([
    ['a tap turning into a hold', held(20)],
    ['a release at half a charge', held(35)],
    ['a full charge', held(70)],
    ['a press cutting the recovery', (k: number) => held(70)(k) | held(40, 84)(k)],
  ])('never pops: %s', (_, keys) => {
    const [plain, s] = [play(60, held(1)), play(170, keys)];
    // No tick takes a hand or the trunk much further than the plain swipe's own.
    expect(fastest(s, HANDS)).toBeLessThan(1.25 * fastest(plain, HANDS));
    expect(fastest(s, TRUNK)).toBeLessThan(0.1);
  });

  it('lets a dropped charge go over several ticks', () => {
    const s = play(110, held(50), false, (p, k) => {
      if (k >= 50) {
        p.swing = p.charge = 0;
        p.heavy = false;
      }
    });
    expect(gap(s[49][J.HAND_R], s[109][J.HAND_R])).toBeGreaterThan(0.3);
    expect(fastest(s, HANDS, 45)).toBeLessThan(0.12);
    expect(fastest(s, TRUNK, 45)).toBeLessThan(0.04);
  });
});
