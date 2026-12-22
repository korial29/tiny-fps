import { beforeAll, describe, expect, it } from 'vitest';
import { XENO, at, pit } from '../../../../../test/xeno';
import { EYE, SNAP_EVERY, TICK_HZ } from '../../../../shared/constants/core';
import { BLOW, CLAW_HEAVY } from '../../../../shared/constants/health';
import { step } from '../../../../shared/gun';
import { KEY } from '../../../../shared/types';
import type { PlayerState } from '../../../../shared/types';
import { createBody } from '../../../body/create';
import { HOLD } from '../../../melee/constants';
import { STRIDE, basis } from '../../../mesh';
import type { Vec3 } from '../../../mesh';
import { load } from '../../../pose/report/run';
import { JOINT as J } from '../../../rig';
import { tremble } from './charge';

const DT = 1 / TICK_HZ;
const [TAN, ASPECT] = [Math.tan((35 * Math.PI) / 180), 16 / 9];
type Seen = { hands: number[][]; p: PlayerState; verts: Vec3[] };
type Play = {
  left?: boolean;
  /** A snapshot every `every` ticks. */
  every?: number;
  /** The hold put on the own view on the strike's tick, seconds. */
  halt?: number;
  verts?: (k: number) => boolean;
  each?: (p: PlayerState, k: number) => void;
};

/** The own view's hands, ahead of the eye, FIRE held as `keys` say each tick. */
const play = (n: number, keys: (k: number) => number, o: Play = {}): Seen[] => {
  const p = { ...at(0, 0), cut: o.left ? BLOW.CLAW_R : BLOW.CLAW_L } as PlayerState;
  const body = createBody();
  body.wear(0, undefined, false, true);
  let q = { ...p };
  for (let i = 0; i < 40; i++) {
    body.update(q, DT);
  }
  const out: Seen[] = [];
  for (let k = 0; k < n; k++) {
    step(p, { seq: 0, keys: keys(k), yaw: 0, pitch: 0 }, pit, 0, true, [], XENO);
    o.each?.(p, k);
    q = k % (o.every ?? 1) ? q : { ...p };
    if (o.halt && p.heavy && p.swing === CLAW_HEAVY.ticks - CLAW_HEAVY.strike) {
      body.halt(o.halt);
    }
    body.update(q, DT);
    const eye: Vec3 = [q.x, q.y + EYE, q.z];
    const [r, u, f] = basis(q.yaw, 0);
    const seen = (v: ArrayLike<number>, i = 0): Vec3 => {
      const d = [v[i] - eye[0], v[i + 1] - eye[1], v[i + 2] - eye[2]];
      return [r, u, f].map(a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]) as Vec3;
    };
    const verts: Vec3[] = [];
    if (o.verts?.(k)) {
      const drawn: number[] = [];
      body.draw(drawn, eye, q.yaw, 0, 0, [1, 0, 0]);
      for (let i = 0; i < drawn.length; i += STRIDE) {
        const v = seen(drawn, i);
        if (v[2] > 0.1 && Math.abs(v[0]) < v[2] * TAN * ASPECT && Math.abs(v[1]) < v[2] * TAN) {
          verts.push(v);
        }
      }
    }
    const { pos } = body.pose(eye, q.yaw, 0)!;
    out.push({ hands: [seen(pos[J.HAND_L]), seen(pos[J.HAND_R])], p: { ...p }, verts });
  }
  return out;
};
const gap = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** How far the hands go at most in a tick, from `a` to `b`, metres. */
const fastest = (s: Seen[], a = 1, b = s.length) =>
  Math.max(
    ...s.slice(a, b).flatMap(({ hands }, i) => hands.map((h, j) => gap(h, s[a + i - 1].hands[j]))),
  );
const held =
  (n: number, from = 0) =>
  (k: number) =>
    k >= from && k < from + n ? KEY.FIRE : 0;
const strikeOf = (s: Seen[]) =>
  s.findIndex(({ p }) => p.heavy && p.swing === CLAW_HEAVY.ticks - CLAW_HEAVY.strike);

describe('the charged claws in the own view (the user, 2026-12-22)', () => {
  beforeAll(load);

  it.each([
    ['left', true, 0],
    ['right', false, 1],
  ])('draws the %s back, strikes far on its own side and lingers 150 to 180 ms', (_, left, j) => {
    const s = play(150, held(70), { left, verts: k => k > 2 && k % 4 == 0 && k < 130 });
    const hit = strikeOf(s);
    const own = (k: number) => s[k].hands[j];
    // Held back and up of the guard, on its side, clear of the crosshair.
    expect(own(66)[1]).toBeGreaterThan(own(0)[1] + 0.12);
    expect(Math.abs(own(66)[0])).toBeGreaterThan(0.2);
    // At its reach on the host's tick, by a hand's breadth at most.
    const far = Math.max(...s.map(({ hands }) => hands[j][2]));
    expect(own(hit)[2]).toBeGreaterThan(far - 0.05);
    const still = s.slice(hit).findIndex((_, k) => gap(own(hit + k + 1), own(hit + k)) > 0.0075);
    expect(still / TICK_HZ).toBeGreaterThanOrEqual(0.13);
    expect(still / TICK_HZ).toBeLessThanOrEqual(0.2);
    // The claws' tips on their own sides, and the hands never closer than 8 cm.
    for (const { verts } of s.filter(q => q.verts.length)) {
      const xs = verts.map(v => v[0]);
      const l = Math.max(...xs.filter(x => x < 0));
      const r = Math.min(...xs.filter(x => x >= 0));
      expect(l).toBeLessThanOrEqual(-0.02);
      expect(r).toBeGreaterThanOrEqual(0.02);
      expect(r - l).toBeGreaterThanOrEqual(0.08);
    }
  });

  it('folds the other hand in and near for the wind-up, a beat later, and throws it out behind the blow', () => {
    for (const left of [true, false]) {
      const s = play(130, held(70), { left });
      const [j, side] = left ? [1, 1] : [0, -1];
      const own = (k: number) => s[k].hands[j];
      // Not moved by a tap's first ticks: the guard's own tension only.
      expect(gap(own(8), own(0))).toBeLessThan(0.05);
      expect(side * own(66)[0]).toBeLessThan(side * own(0)[0] - 0.05);
      expect(own(66)[2]).toBeLessThan(own(0)[2] - 0.08);
      expect(side * own(78)[0]).toBeGreaterThan(side * own(66)[0] + 0.12);
      // Home again before the striking hand is.
      const home = (h: number) => {
        const last = s[129].hands[h];
        return s.reduce((at, { hands }, k) => (gap(hands[h], last) > 0.05 ? k : at), 0);
      };
      expect(home(j)).toBeLessThan(home(1 - j));
    }
  });

  it('is no mirrored copy, one hand of the other', () => {
    const [l, r] = [true, false].map(left => play(100, held(70), { left }));
    const off = l.map(({ hands }, k) => {
      const [x, y, z] = hands[0];
      return gap([-x, y, z], r[k].hands[1]);
    });
    expect(Math.max(...off.slice(20))).toBeGreaterThan(0.015);
  });

  it('lingers inside a landed hit’s hold, not after it', () => {
    const [free, hit] = [0, HOLD[1]].map(halt => play(150, held(70), { halt }));
    const k = strikeOf(free);
    const till = (s: Seen[]) =>
      s.slice(k).findIndex((_, i) => gap(s[k + i + 1].hands[1], s[k + i].hands[1]) > 0.0075);
    expect(till(hit) - till(free)).toBeLessThanOrEqual(3);
  });

  it.each([
    ['a tap', held(6), {}],
    ['a press let go just under a charge', held(16), {}],
    ['a press let go just over it', held(20), {}],
    ['a half charge', held(35), {}],
    ['a press cutting the recovery', (k: number) => held(70)(k) | held(40, 84)(k), {}],
    ['a charge on the run', (k: number) => held(70)(k) | KEY.FORWARD, {}],
    ['a charge in a jump', (k: number) => held(70)(k) | (k == 30 ? KEY.JUMP : 0), {}],
    ['snapshots as the room sends them', held(70), { every: SNAP_EVERY }],
  ])('never pops: %s', (_, keys, o) => {
    // No tick takes a hand much further than the plain swipe's blow (a press of one tick):
    // the charged one goes further in as many ticks.
    const plain = fastest(play(60, held(1)));
    expect(fastest(play(170, keys, o))).toBeLessThan(1.4 * plain);
  });

  it('lets a dropped charge go over several ticks', () => {
    const s = play(110, held(50), {
      each: (p, k) => {
        if (k >= 50) {
          p.swing = p.charge = 0;
          p.heavy = false;
        }
      },
    });
    expect(gap(s[49].hands[1], s[109].hands[1])).toBeGreaterThan(0.08);
    expect(fastest(s, 45)).toBeLessThan(0.035);
  });

  it('holds as smoothly on snapshots as on every tick', () => {
    const s = play(66, held(70), { every: SNAP_EVERY });
    const jerk = s.slice(12, 64).map((_, i) => gap(s[13 + i].hands[1], s[12 + i].hands[1]));
    expect(Math.max(...jerk)).toBeLessThan(0.012);
  });

  it('trembles smoothly, never stepped, no two channels alike', () => {
    const [a, b] = [0, 3].map(c => Array.from({ length: 240 }, (_, i) => tremble(i / 60, c)));
    for (let i = 2; i < a.length; i++) {
      expect(Math.abs(a[i] - 2 * a[i - 1] + a[i - 2])).toBeLessThan(0.9);
    }
    expect(Math.max(...a.map((v, i) => Math.abs(v - b[i])))).toBeGreaterThan(0.3);
  });
});
