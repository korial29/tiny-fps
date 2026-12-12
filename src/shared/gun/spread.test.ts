import { describe, expect, it } from 'vitest';
import { FIRE, armed, hit } from '../../../test/gun';
import { BLOOM_MAX, GUN_COOLDOWN, RIFLE_CLIP, RIFLE_COOL } from '../constants/guns';
import { STRIKE } from '../gun';
import { launch } from '../plasma';
import { KEY } from '../types';
import type { PlayerState } from '../types';

const { RIFLE, SPECIAL } = KEY;
/** How far off his look the shot `p` has just fired leaves, radians. */
const off = (p: PlayerState) => {
  const b = launch(p);
  const look = launch({ ...p, stray: 0 });
  return Math.acos(Math.min(1, b.dx * look.dx + b.dy * look.dy + b.dz * look.dz));
};
/** `p` with his hands off for `n` ticks. */
const rest = (p: PlayerState, n: number) => {
  for (let k = 0; k < n; k++) {
    hit(p, 0);
  }
};
/** The stray of each of `n` pistol shots clicked every `gap` ticks. */
const clicks = (p: PlayerState, n: number, gap: number) =>
  Array.from({ length: n }, () => {
    expect(hit(p, FIRE)).toBe(STRIKE.SHOT);
    const stray = p.stray!;
    rest(p, gap - 1);
    return stray;
  });

describe('the aim of shots fired fast (the user, 2026-12-12)', () => {
  it('is dead on for the first shot, and for 4 pistol shots a second', () => {
    expect(clicks(armed(), 6, GUN_COOLDOWN)).toEqual([0, 0, 0, 0, 0, 0]);
  });

  it('opens with the pistol clicked faster, the faster the wider', () => {
    const [slow, fast] = [clicks(armed(), 6, 10), clicks(armed(), 6, 4)];
    expect([slow[0], fast[0]]).toEqual([0, 0]);
    expect(slow[5]).toBeGreaterThan(0);
    expect(fast[5]).toBeGreaterThan(slow[5]);
  });

  it('closes whole in 0.3 s of rest', () => {
    const p = armed();
    clicks(p, 6, 2);
    rest(p, 1);
    expect(p.bloom).toBeGreaterThan(0);
    rest(p, BLOOM_MAX);
    expect(p.bloom).toBe(0);
    hit(p, FIRE);
    expect(off(p)).toBe(0);
  });

  it('opens as the laser rifle is held, from a first round dead on', () => {
    const p = Object.assign(armed(), {
      ammo: -1,
      rifle: RIFLE_CLIP,
      clip: RIFLE_CLIP,
      rifled: true,
    });
    const strays: number[] = [];
    for (let k = 0; k < 24 * RIFLE_COOL; k++) {
      if (hit(p, RIFLE | FIRE) === STRIKE.LASER) {
        strays.push(p.stray!);
      }
    }
    expect(strays[0]).toBe(0);
    expect(strays[4]).toBeLessThan(0.012);
    expect(strays.every((s, i) => !i || s >= strays[i - 1])).toBe(true);
    expect(strays.at(-1)).toBeCloseTo(0.02);
  });

  it('leaves the burst dead on', () => {
    const p = armed();
    clicks(p, 4, 2);
    rest(p, 1);
    expect(p.bloom).toBeGreaterThan(0);
    expect(hit(p, SPECIAL)).toBe(STRIKE.SHOT);
    expect(off(p)).toBe(0);
  });
});
