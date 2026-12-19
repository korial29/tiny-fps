import { describe, expect, it } from 'vitest';
import { analyse } from '../src/client/pose/report/motion/analyse';
import { CHAINS, NAMES } from '../src/client/pose/report/motion/data';
import { JOINTS } from '../src/client/rig';

const FPS = 60;
const N = 240;
const t = (i: number) => i / FPS;
/** A seeded smooth noise: value noise on a 0.3 s grid, cosine-blended. */
const noise = (seed: number, hz = 3) => {
  const grid = Array.from(
    { length: 80 },
    (_, k) => (Math.sin((k + 1) * 12.9898 * (seed + 1) + seed) * 43758.5453) % 1,
  );
  return (i: number) => {
    const x = t(i) * hz;
    const k = Math.floor(x);
    const f = (1 - Math.cos((x - k) * Math.PI)) / 2;
    return grid[k] * (1 - f) + grid[k + 1] * f;
  };
};
const make = (f: (i: number) => number) => Array.from({ length: N }, (_, i) => f(i));
const sine = (hz: number, deg: number, phase = 0) =>
  make(i => deg * Math.sin(2 * Math.PI * hz * t(i) + phase));
/** A layered, irregular curve: three incommensurate sines, a burst envelope and smooth drift. */
const alive = (seed: number, deg = 8) => {
  const n = noise(seed);
  const m = noise(seed + 7, 1.3);
  return make(
    i =>
      deg *
      ((0.6 + 0.8 * Math.abs(m(i))) * Math.sin(2 * Math.PI * 0.9 * t(i) + seed) +
        0.5 * Math.sin(2 * Math.PI * 2.3 * t(i) + 2 * seed) +
        0.3 * Math.sin(2 * Math.PI * 5.1 * t(i + 3 * seed)) +
        1.5 * n(i)),
  );
};
const lagFrames = (a: number[], k: number) => a.map((_, i) => a[Math.max(0, i - k)]);
const flagsOf = (
  c: Record<string, number[]>,
  sym = false,
  chains = [['a', 'b']],
  sides: [string, string][] = [['a', 'b']],
) =>
  Object.fromEntries(
    analyse(c, FPS, {}, { chains, sides, allowSymmetric: sym }).map(v => [v.joint, v.flags]),
  );

describe('motion-report', () => {
  it('names every joint of the rig', () => {
    expect(NAMES.length).toBe(JOINTS);
    expect(CHAINS.flat().every(n => NAMES.includes(n))).toBe(true);
  });

  it('flags a frozen joint', () => {
    const f = flagsOf({ a: make(() => 0.1), b: alive(1) });
    expect(f.a).toContain('frozen');
    expect(f.b).not.toContain('frozen');
  });

  it('flags a pure sine as periodic, not a layered curve', () => {
    const f = flagsOf({ a: sine(1.2, 10), b: alive(2) });
    expect(f.a).toContain('periodic');
    expect(f.b).not.toContain('periodic');
  });

  it('flags a chain moving as one, not one that follows through', () => {
    const base = alive(3);
    const locked = flagsOf({ a: base, b: base.map(v => v * 0.7) }, true);
    expect(locked.a).toContain('lockstep');
    expect(locked.b).toContain('lockstep');
    const follows = flagsOf({ a: base, b: lagFrames(base, 9).map(v => v * 0.7) }, true);
    expect(follows.a).not.toContain('lockstep');
    const apart = flagsOf({ a: alive(3), b: alive(4) }, true);
    expect(apart.a).not.toContain('lockstep');
  });

  it('flags a mirrored pair unless symmetry is allowed', () => {
    const base = alive(5);
    const f = flagsOf({ a: base, b: base.map(v => -v) }, false, []);
    expect(f.a).toContain('mirror');
    expect(flagsOf({ a: base, b: base.map(v => -v) }, true, []).a).not.toContain('mirror');
    expect(flagsOf({ a: alive(5), b: alive(6, 5) }, false, []).a).not.toContain('mirror');
  });

  it('passes a layered, noisy, staggered body', () => {
    const spine = alive(10);
    const c = {
      a: spine,
      b: lagFrames(alive(11), 7),
      c: alive(12, 12),
      d: lagFrames(alive(13, 6), 14),
    };
    const v = analyse(c, FPS, {}, { chains: [['a', 'b', 'c', 'd']], sides: [['a', 'c']] });
    expect(v.flatMap(x => x.flags)).toEqual([]);
  });
});
