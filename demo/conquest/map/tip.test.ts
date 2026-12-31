import { BOSS_NAMES } from '../../../src/shared/boss/names';
import { describe, expect, it } from 'vitest';
import {
  CAPITAL,
  bossAt,
  FACTIONS,
  FACTION_NAMES,
  NEUTRAL,
  TERRITORIES,
} from '../../../src/client/conquest/data';
import { offensiveOn } from '../../../src/client/conquest/enemy';
import { begin } from '../../../src/client/conquest/state';
import { targetLines } from './tip';

describe('the target tip', () => {
  const c = begin(FACTIONS[0], 3, 7);
  const rival = FACTIONS[1];
  const capital = CAPITAL[rival];
  const free = TERRITORIES.find(t => c.owners[t.id] == NEUTRAL)!.id;

  it('says the match, the foes and the rank range around the player', () => {
    const l = targetLines(c, free, 5);
    const text = l.join('|');
    expect(l.length).toBeGreaterThanOrEqual(2);
    expect(l[1]).toMatch(/foes? · rank 3-6$/);
    expect(l[0]).toBe('Mercenaries deathmatch or zone');
    expect(targetLines({ ...c, lastMode: 'deathmatch' }, free, 5)[0]).toBe('Mercenaries zone');
    expect(targetLines({ ...c, lastMode: 'zone' }, free, 5)[0]).toBe('Mercenaries deathmatch');
    expect(text).not.toContain('XP');
  });

  it('says the modes of a rival land', () => {
    // A rival's lesser land, whichever rival holds it: every region draws the offensive too since
    // Landfall's (lot 5, 2026-12-20), so its pool is capture the flag, assassination and the offensive; a
    // Landfall one, as here, the landing too (2026-12-31).
    const land = TERRITORIES.find(
      t => c.owners[t.id] != NEUTRAL && c.owners[t.id] != c.role && CAPITAL[c.owners[t.id]] != t.id,
    )?.id;
    expect(land).toBeDefined();
    expect(offensiveOn(land!)).toBe(true);
    const who = FACTION_NAMES[c.owners[land!]];
    expect(targetLines(c, land!, 4)[0]).toBe(
      `${who} capture the flag or assassination or offensive or the landing`,
    );
    expect(targetLines({ ...c, lastMode: 'ctf' }, land!, 4)[0]).toBe(
      `${who} assassination or offensive or the landing`,
    );
    expect(targetLines({ ...c, lastMode: 'offensive' }, land!, 4)[0]).toBe(
      `${who} capture the flag or assassination or the landing`,
    );
    // 6 in capture the flag, 11 against the player alone in assassination.
    expect(targetLines(c, land!, 4)[1]).toMatch(/^6-11 foes/);
    expect(targetLines({ ...c, lastMode: 'ctf' }, land!, 4)[1]).toMatch(/^6-11 foes/);
  });

  it('names each rival capital by its boss', () => {
    for (const f of FACTIONS.slice(1)) {
      const word = BOSS_NAMES[bossAt(CAPITAL[f])!].replace('The', 'the');
      expect(targetLines(c, CAPITAL[f], 4)[0]).toBe(`${FACTION_NAMES[f]} ${word}`);
    }
  });

  it('clamps the ranks to 1..10', () => {
    expect(targetLines(c, free, 1)[1]).toContain('rank 1-2');
    expect(targetLines(c, free, 10)[1]).toContain('rank 8-10');
  });

  it('names a rival capital and its faction, counts its boss and the allies', () => {
    const l = targetLines(c, capital, 4);
    expect(l[1]).toBe('1 boss · 3 allies at your side');
    expect(l).toContain('Capital: their faction surrenders');
  });

  it('adds the streak bonus when wins run, capped at 50 %', () => {
    expect(targetLines({ ...c, streak: 3 }, capital, 4).at(-1)).toBe('+30 % XP (3 wins in a row)');
    expect(targetLines({ ...c, streak: 9 }, capital, 4).at(-1)).toContain('+50 % XP');
  });

  it('shows the best stars of a territory already fought', () => {
    expect(targetLines({ ...c, stars: { [capital]: 5 } }, capital, 4)).toContain('Best: ★☆★');
    expect(targetLines(c, capital, 4).some(l => l.startsWith('Best'))).toBe(false);
  });
});
