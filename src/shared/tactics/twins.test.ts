// No side of a tactics match has the better bots (2026-12-24): red's, of the even ids, aimed better.
import { FULL } from '../../../test/tactics';
import { describe, expect, it } from 'vitest';
import { join } from '../../../test/bot';
import type { Bot } from '../bot/index';
import type { Persona } from '../bot/types';
import { createMatch } from './match';
import { ALL } from './data';

const seedOf = (b: Bot | undefined) => (b as unknown as { seed: number }).seed;
const persona = (b: Bot | undefined) => (b as unknown as { persona: Persona }).persona;
type Match = ReturnType<typeof createMatch>;
/** The bodies of side `t`, by id. */
const side = (m: Match, t: number) =>
  m.room
    .players()
    .filter(p => p.info.team === t)
    .sort((a, b) => a.info.id - b.info.id);

const ai = { kind: 'ai' } as const;
const idle = () => () => {};

describe('the bots of the two sides', () => {
  it('are of the same characters, body for body, between two AI commanders', () => {
    for (const foeSkill of [undefined, 4]) {
      const m = createMatch({ ...FULL, seed: 1, ...(foeSkill ? { foeSkill } : {}) }, idle);
      m.room.wanted = () => ALL;
      m.room.fill();
      m.tactics.setupSeats([ai, ai]);
      const [red, blue] = [side(m, 0), side(m, 1)];
      expect(red).toHaveLength(ALL / 2);
      expect(red.map(p => persona(p.bot))).toEqual(blue.map(p => persona(p.bot)));
      expect(red.map(p => seedOf(p.bot))).toEqual(blue.map(p => seedOf(p.bot)));
      // Sixteen characters, not one.
      expect(new Set(red.map(p => persona(p.bot).miss)).size).toBe(ALL / 2);
      m.destroy();
    }
  });

  it('have other chances in another match', () => {
    const seeds = [1, 2].map(seed => {
      const m = createMatch({ ...FULL, seed }, idle);
      m.room.fill(ALL);
      m.tactics.setupSeats([ai, ai]);
      const out = side(m, 0).map(p => seedOf(p.bot));
      m.destroy();
      return out;
    });
    expect(seeds[0].some((s, k) => s === seeds[1][k])).toBe(false);
  });

  it('differ by the level played alone, against a person', () => {
    const m = createMatch({ ...FULL, seed: 1, side: 0, foeSkill: 1 }, idle);
    join(m.room, 'hero');
    m.seat();
    m.tactics.setup(m.human()!.info.id);
    const [mine, foes] = [side(m, 0), side(m, 1)];
    expect(mine[0]).toBe(m.human());
    expect(mine[0].bot).toBeUndefined();
    for (let k = 1; k < mine.length; k++) {
      const [a, b] = [persona(mine[k].bot), persona(foes[k].bot)];
      expect(a.strafe).toBe(b.strafe);
      expect(a.track).toBeGreaterThan(b.track);
    }
    m.destroy();
  });
});
