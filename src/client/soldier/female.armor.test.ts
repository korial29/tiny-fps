// The woman (BODY.FEMALE): her skeleton and skin against the man's, her armour and her hair in
// every stance, her hands on the weapons, her face on the HUD.
import { cigar } from './cigar';
import { describe, expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import { rest, solve } from '../rig';
import { BELL } from '../armor/bell/data';
import { pads } from '../ninja/pads';
import { body } from '../skin/pose';
import { tressOf } from '../skin/head';
import { createRunner } from './runner';
import { soldier } from './draw';
import { hair, sway } from '../hair/assemble';
import { styleOf } from '../hair/constants';
import { REGIONS } from '../armor/regions/table';
import { armor } from '../armor/wear';
import { palette } from '../skin/head';
import { skin } from '../skin/pose';
import { F, who } from './female.armor.setup';

describe('her armour', () => {
  const draw = (build: number, lod = 3) => {
    const out: number[] = [];
    const s = body(lod, build);
    skin(out, s, solve(rest([0, 0, 0], 0, build)), palette([1, 0, 0]));
    const n = out.length;
    armor(out, 0, s, lod > 2);
    return { out, n };
  };
  it('is his suit, plate for plate, cut on her body; a bell on each shoulder, hers slimmer (the user, 2026-11-13)', () => {
    // The ninja's vest aside: a chest piece for each (armor.test.ts). The bells are no plate cut
    // out of the skin (pads.ts).
    const fem = REGIONS.filter(g => g.fem && !g.alone);
    const man = REGIONS.filter(g => g.man && !g.alone);
    expect([fem.length, man.length]).toEqual([0, 0]);
    for (const lod of [0, 1, 3]) {
      const [a, b] = [draw(0, lod), draw(F, lod)];
      expect(a.out.length - a.n).toBeGreaterThan(0);
      expect(b.out.length - b.n).toBeGreaterThan(0);
    }
  });
  it('wears a bell over each shoulder as he does, slimmer: four fifths of his', () => {
    const size = (build: number) => {
      const v: number[] = [];
      pads(v, solve(rest([0, 0, 0], 0, build)), build, [1, 1, 1], true);
      let [lo, hi] = [Infinity, -Infinity];
      for (let i = 0; i < v.length; i += STRIDE) {
        [lo, hi] = [Math.min(lo, v[i + 1]), Math.max(hi, v[i + 1])];
      }
      return hi - lo;
    };
    expect(size(F)).toBeCloseTo(size(0) * BELL.fem, 4);
    expect(BELL.fem).toBeLessThan(0.85);
  });
  it('differs from him by her armour for his, her bells for his, and her hair', () => {
    const count = (build: number) => {
      const out: number[] = [];
      soldier(out, createRunner(who(), undefined, build), [1, 0, 0], 1, false, true);
      return out.length;
    };
    const [a, b] = [draw(0, 1), draw(F, 1)];
    const hairs: number[] = [];
    hair(hairs, [0, 0, 0], [0, 0, 0, 1], styleOf(1), tressOf(1), 1, sway(0, 0, 0));
    // The bells are as many vertices on both; his cigar is not hers.
    const smoke: number[] = [];
    cigar(smoke, [0, 0, 0], [0, 0, 0, 1], false);
    expect(count(F)).toBe(
      count(0) + (b.out.length - b.n) - (a.out.length - a.n) + hairs.length - smoke.length,
    );
  });
});
