// The kusarigama as drawn: its vertices at each level of detail, its chain and its beats.
import { describe, expect, it } from 'vitest';
import { HOOK, HOOKED, HOOK_BACK, HOOK_RANGE, REAP } from '../../../shared/ninja/constants';
import { REAP_MARK } from '../../../shared/ninja/hook';
import { TICK_HZ } from '../../../shared/constants/core';
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { build } from '../../../shared/world';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Lod } from '../../shape/cache';
import { newWind } from '../clock';
import { THROWN } from '../wind';
import { beatOf, newReel, reelOn } from './beat';
import type { Chain } from './beat';
import { chain } from './chain';
import { sickle, weight } from './model';
import { streak, whirling } from './whirl';
import { yumi } from '../bow';

const me = { railed: true } as PlayerState;
const count = (v: number[]) => v.length / STRIDE;
const out = (power: number, long: number): Chain => ({ power, hand: [0, 1, 0], p: [0, 1, -long] });
const chained = (a: Vec3, b: Vec3, eye: Vec3 | Lod, sag = 0) => {
  const out: number[] = [];
  chain(out, a, b, sag, eye);
  return out;
};

describe('the kusarigama, drawn', () => {
  it('costs no more than the yumi at each level of detail, its chain in hand or out', () => {
    for (const lod of [0, 1, 2] as const) {
      const solid = count(sickle(lod)) + count(weight(lod));
      const slack = count(chained([0, 0, 0], [0.5, 0.1, 0], lod, 0.04));
      const hang = count(chained([0, 0, 0], [0, -0.2, 0], lod));
      const away = lod ? (lod === 1 ? 6 : 0) : 15;
      const out = count(chained([0, 0, 0.5], [0, 0, HOOK_RANGE], [away, 0, 0], 0.3));
      const most = count(yumi(lod, 0.5, true));
      expect(solid + slack + hang).toBeLessThanOrEqual(most);
      expect(solid + slack + out).toBeLessThanOrEqual(most);
    }
  });

  it('runs its chain from end to end, finite, and draws none for no length', () => {
    const v = chained([0, 0, 0], [0, 0, 10], [0, 1, 0], 0.3);
    expect(v.every(Number.isFinite)).toBe(true);
    const z = v.filter((_, i) => i % STRIDE === 2);
    expect(Math.min(...z)).toBeLessThan(0.1);
    expect(Math.max(...z)).toBeCloseTo(10, 1);
    expect(chained([1, 1, 1], [1, 1, 1], 2)).toEqual([]);
  });

  it('whirls, throws, hauls, then has the weight back in the hand', () => {
    const w = { ...newWind(), kind: THROWN.HOOK, release: 0.25, t: 0.15 };
    const r = newReel();
    expect(beatOf(w, r)).toMatchObject({ cast: 0, held: true });
    expect(beatOf(w, r).whirl).toBe(1);
    w.t = 0.3;
    expect(beatOf(w, r).held).toBe(false);
    expect(beatOf(w, r).cast).toBeGreaterThan(0.9);
    for (const power of [HOOK, HOOKED]) {
      for (let i = 0; i < 30; i++) {
        reelOn(r, out(power, 8), 1 / 60, me);
      }
      w.t += 0.5;
    }
    expect(beatOf(w, r)).toMatchObject({ held: false });
    expect(beatOf(w, r).haul).toBeGreaterThan(0.9);
    for (let i = 0; i < 60; i++) {
      reelOn(r, undefined, 1 / 60, me);
    }
    const b = beatOf(w, r);
    expect([b.held, b.down]).toEqual([true, 1]);
    expect(b.cast + b.haul).toBeLessThan(0.01);
  });

  it('raises the sickle for a foe about to arrive, and has it through him right after the host’s strike', () => {
    const r = newReel();
    const on = (n: number, c?: Chain) => {
      for (let k = 0; k < n; k++) {
        reelOn(r, c, 1 / 60, me);
      }
      return beatOf(newWind(), r);
    };
    expect(on(20, out(HOOKED, 9)).cut).toBeLessThan(0.01);
    expect(on(20, out(HOOKED, 3))).toMatchObject({ sweep: 0 });
    expect(beatOf(newWind(), r).cut).toBeGreaterThan(0.95);
    // Seen within 0.1 s, the time the others' bodies are drawn late.
    expect(on(6, out(HOOK_BACK, 1.5)).sweep).toBeGreaterThan(0.4);
    expect(on(60).cut).toBeLessThan(0.01);
    // Let go of on the way: no strike.
    on(5, out(HOOKED, 8));
    expect(on(5, out(HOOK_BACK, 8)).sweep).toBe(0);
  });

  it('whirls the sickle round him, before him as the sweep strikes, within the vertices of the chain out', () => {
    const p = { ...STILL, ...me, id: 1, x: 0, y: 0, z: 0, yaw: 0, burst: REAP_MARK } as PlayerState;
    const r = newReel();
    const blade = (eye: Vec3 = [0, 1.6, 0], own = true) => {
      const v: number[] = [];
      whirling(v, p, r, [0.2, 1.5, -0.3], eye, own);
      const solid = count(v);
      streak(v, p, r);
      expect(v.every(Number.isFinite)).toBe(true);
      // The glowing arc starts at the blade's point.
      return { solid, all: count(v), tip: v.slice(solid * STRIDE, solid * STRIDE + 3) };
    };
    /** The vertices left in the hands at a level of detail: the weight hung from the left fist, the slack to the right one. */
    const hands = (lod: Lod, links: Lod) =>
      count(weight(lod)) +
      count(chained([0, 0, 0], [0.4, 0, 0], links, 0.04)) +
      count(chained([0, 0, 0], [0, -0.28, 0], links));
    let worst = [0, 0];
    for (let turn = 0; turn < 2; turn++) {
      for (p.charge = 1; p.charge <= REAP.ticks; p.charge++) {
        reelOn(r, undefined, 1 / 60, p);
        const { all, tip } = blade();
        worst = [
          Math.max(worst[0], blade([2, 1.6, 2], false).all + hands(1, 0)),
          Math.max(worst[1], all + hands(2, 2)),
        ];
        if (turn && p.charge % REAP.turn === 1) {
          expect(Math.abs(tip[0])).toBeLessThan(1);
          expect(tip[2]).toBeCloseTo(-REAP.reach, 0);
        }
      }
    }
    expect(worst[0]).toBeLessThanOrEqual(count(yumi(1, 0.5, true)));
    expect(worst[1]).toBeLessThanOrEqual(count(yumi(2, 0.5, true)));
    for (let k = 0; k < 30; k++) {
      reelOn(r, undefined, 1 / 60, me);
    }
    expect(blade().all).toBe(0);
  });

  it('keeps the whirling sickle on this side of a wall', () => {
    const wall = -1.2;
    const world = build({
      brushes: [{ min: [-9, -1, wall - 1], max: [9, 8, wall], top: 0, side: 0 }],
      teams: [
        { base: [0, 0, 0], spawns: [[0, 0, 0, 0]] },
        { base: [0, 0, 0], spawns: [[0, 0, 0, 0]] },
      ],
      floor: -25,
      sun: { dir: [0, 1, 0], color: [1, 1, 1] },
      sky: [
        [0, 0, 1],
        [1, 1, 1],
      ],
    });
    const p = { ...STILL, x: 0, y: 0, z: 0, yaw: 0, pitch: 0 } as PlayerState;
    const deepest = (w?: typeof world) => {
      const r = { ...newReel(), reap: 1 };
      let z = 0;
      for (let k = 0; k < REAP.ticks; k++) {
        r.sweep = k / TICK_HZ;
        const v: number[] = [];
        whirling(v, p, r, [0.25, 1.4, -0.3], [0, 1.6, 0], true, w);
        z = Math.min(z, ...v.filter((_, i) => i % STRIDE === 2));
      }
      return z;
    };
    expect(deepest()).toBeLessThan(wall - 0.5);
    expect(deepest(world)).toBeGreaterThan(wall);
  });
});
