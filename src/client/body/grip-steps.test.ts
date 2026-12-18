// The own grip eased in steps (2026-12-18): a weapon switch or a reload built both hands again
// every frame, 3 to 4 ms each; in steps, a few hands an ease, and the grip at rest as before.
import { describe, expect, it } from 'vitest';
import { GUN_RELOAD } from '../../shared/constants/guns';
import type { PlayerState } from '../../shared/types';
import { createBody } from './create';
import { GRIP_STEPS } from './data/steps';
import * as glove from './glove';
import { stepped, stepsOf } from './grip-steps';
import { DT, eyeOf, man } from './view.setup';

/** A value eased from `a` toward `b` as the body eases (x += (b - x) * k a frame): what is drawn of it. */
const eased = (a: number, b: number, k = 0.15, frames = 600) => {
  const st = stepsOf();
  const drawn: number[] = [];
  let x = a;
  for (let i = 0; i < frames; i++) {
    drawn.push(stepped(st, i * DT, [x])[0]);
    x += (b - x) * k;
  }
  return drawn;
};
const keys = (v: number[]) => new Set(v.map(x => Math.round(x * 1e9))).size;

describe('the own grip in steps', () => {
  it('lands on a few steps through an ease, and at rest on its exact value', () => {
    for (const [a, b] of [
      [0, 0.9],
      [0.77, 0.9],
      [0.9, 0],
      [0.3, 0.93],
      [1, 0.85],
    ]) {
      const drawn = eased(a, b);
      // A step a 1/GRIP_STEPS crossed, the slowing end held, and the rest.
      expect(keys(drawn), `${a} to ${b}`).toBeLessThanOrEqual(
        Math.ceil(Math.abs(b - a) * GRIP_STEPS) + 3,
      );
      let x = a;
      for (let i = 0; i < 599; i++) {
        x += (b - x) * 0.15;
      }
      expect(drawn.at(-1)).toBe(x);
    }
  });

  it('draws the same frame twice the same', () => {
    const st = stepsOf();
    stepped(st, 0, [0.2]);
    const a = stepped(st, DT, [0.5])[0];
    expect(stepped(st, DT, [0.5])[0]).toBe(a);
  });

  /** The hands built over `n` frames from a rest with `from` to the state `seq(t)`. */
  const builds = (
    from: Partial<PlayerState>,
    seq: (t: number) => Partial<PlayerState>,
    n: number,
  ) => {
    const body = createBody();
    const at = (o: Partial<PlayerState>) => {
      const p = man({ ammo: 30, mag: 15, ...from, ...o });
      body.update(p, DT);
      body.draw([], eyeOf(p), 0, 0);
    };
    for (let t = 0; t < 120; t++) {
      at({});
    }
    const before = glove.shaped;
    for (let t = 0; t < n; t++) {
      at(seq(t));
    }
    return glove.shaped - before;
  };

  // Before: 136 hands to the katana, 117 to the fists, 34 through the pistol's reload.
  it('builds a few hands through a weapon switch or a reload, not two a frame', () => {
    expect(builds({ blade: true }, () => ({ wield: true }), 120)).toBeLessThanOrEqual(24);
    expect(builds({}, () => ({ fists: true }), 120)).toBeLessThanOrEqual(24);
    const reload = (t: number) => ({
      reload: Math.max(GUN_RELOAD - t, 0),
      mag: t < GUN_RELOAD ? 0 : 15,
    });
    expect(builds({}, reload, GUN_RELOAD + 90)).toBeLessThanOrEqual(24);
  }, 60_000);
});
