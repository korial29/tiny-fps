import { describe, expect, it } from 'vitest';
import { RANK_MAX, XP, XP_RANKS } from '../../shared/rank/data';
import { INSIGNIA_H, INSIGNIA_W, MINI_H, MINI_W } from './data';
import { artOf } from './insignia';
import { createRun } from './run';
import { createProfile, loadProfile, parse, saveProfile, standing } from './store';

const memory = (init?: string) => {
  const m = new Map<string, string>(init === undefined ? [] : [['tiny-fps-profile', init]]);
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
};

describe('the profile', () => {
  it('saves and loads its XP', () => {
    const s = memory();
    expect(saveProfile({ xp: 321 }, s)).toBe(true);
    expect(loadProfile(s)).toEqual({ xp: 321 });
  });

  it('reads garbage, a missing key and a broken storage as a fresh profile', () => {
    for (const raw of [
      null,
      '',
      'x{',
      '[]',
      '{"xp":"9"}',
      '{"xp":null}',
      '{"xp":-5}',
      '{"xp":1e999}',
    ]) {
      const xp = parse(raw).xp;
      expect(Number.isFinite(xp) && xp >= 0).toBe(true);
    }
    expect(parse('{"xp":-5}').xp).toBe(0);
    expect(parse('{"xp":"9"}').xp).toBe(0);
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadProfile(broken)).toEqual({ xp: 0 });
    expect(saveProfile({ xp: 5 }, broken)).toBe(false);
  });

  it('places the XP on the ladder', () => {
    expect(standing(0)).toMatchObject({ rank: 1, into: 0, span: 150, fill: 0 });
    expect(standing(XP_RANKS[2] + 175)).toMatchObject({ rank: 3, into: 175, span: 350, fill: 0.5 });
    expect(standing(XP_RANKS[RANK_MAX - 1]).fill).toBe(1);
  });
});

describe("a match's XP", () => {
  it('adds each deed to the profile, saved as it goes', () => {
    const s = memory();
    const p = createProfile(s);
    const run = createRun(p);
    run.deed('frag');
    run.deed('frag');
    run.deed('capture');
    run.deed('return');
    run.deed('wave');
    expect(p.xp()).toBe(2 * XP.FRAG + XP.CAPTURE + XP.RETURN + XP.WAVE);
    expect(loadProfile(s).xp).toBe(p.xp());
    run.end('win');
    expect(run.xp('match')).toBe(XP.MATCH);
    expect(run.xp('win')).toBe(XP.WIN);
    expect(run.total()).toBe(p.xp());
  });

  it('adds the streak bonus to a won match only, as a line of its own', () => {
    const [won, lost] = [createProfile(memory()), createProfile(memory())];
    const a = createRun(won, undefined, 0.3);
    a.deed('frag', 3);
    a.end('win');
    const base = 3 * XP.FRAG + XP.MATCH + XP.WIN;
    expect(a.xp('streak')).toBe(Math.round(0.3 * base));
    expect(a.count('streak')).toBe(1);
    expect(a.total()).toBe(won.xp());
    const b = createRun(lost, undefined, 0.3);
    b.deed('frag', 3);
    b.end('loss');
    expect(b.xp('streak')).toBe(0);
  });

  it("settles from the host's tally what the live count missed, once", () => {
    const p = createProfile(memory());
    const run = createRun(p);
    run.deed('frag');
    run.end('draw', { frags: 3, caps: 1, returns: 2 });
    run.end('win');
    expect(run.count('frag')).toBe(3);
    expect(run.count('capture')).toBe(1);
    expect(run.count('return')).toBe(2);
    expect(run.count('win') + run.count('loss')).toBe(0);
    expect(p.xp()).toBe(3 * XP.FRAG + XP.CAPTURE + 2 * XP.RETURN + XP.MATCH);
  });

  it('takes a little for a defeat but never a rank', () => {
    const p = createProfile(memory(), { xp: XP_RANKS[1] + 5 });
    const run = createRun(p);
    run.end('loss');
    expect(p.xp()).toBe(XP_RANKS[1] + 5 + XP.MATCH + XP.LOSS);
    const low = createProfile(memory(), { xp: XP_RANKS[1] });
    createRun(low).deed('loss');
    expect(low.xp()).toBe(XP_RANKS[1]);
  });

  it('says when a deed raises the rank', () => {
    const p = createProfile(memory(), { xp: XP_RANKS[1] - XP.FRAG });
    const seen: boolean[] = [];
    createRun(p, g => seen.push(g.rankUp)).deed('frag');
    expect(seen).toEqual([true]);
    expect(p.rank()).toBe(2);
  });
});

describe('the insignia', () => {
  it('has a picture of the grid size for each rank, none the same', () => {
    const seen = new Set<string>();
    for (let r = 1; r <= RANK_MAX; r++) {
      const art = artOf(r);
      expect(art).toHaveLength(INSIGNIA_H);
      art.forEach(row => expect(row).toHaveLength(INSIGNIA_W));
      expect(art.join('')).toMatch(/a/);
      seen.add(art.join('|'));
      const small = artOf(r, true);
      expect(small).toHaveLength(MINI_H);
      small.forEach(row => expect(row).toHaveLength(MINI_W));
      expect(small.join('')).toMatch(/a/);
      seen.add(small.join('|'));
    }
    expect(seen.size).toBe(2 * RANK_MAX);
  });

  it('counts its marks: chevrons, bars and stars', () => {
    const lit = (r: number) => artOf(r).join('').replace(/\./g, '').length;
    expect(lit(3)).toBeGreaterThan(lit(2));
    expect(lit(4)).toBeGreaterThan(lit(3));
    // The fifth rank is the fourth's three chevrons over a bar.
    expect(lit(5)).toBeGreaterThan(lit(4) - 1);
    expect(artOf(5)[13]).toMatch(/aaaaaaaaa/);
    expect(lit(7)).toBe(2 * lit(6));
    expect(lit(9)).toBe(2 * lit(8));
  });
});
