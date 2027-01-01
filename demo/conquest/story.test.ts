import { describe, expect, it } from 'vitest';
import { attack, begin, rulesOf, targets } from '../../src/client/conquest/state';
import { FACTIONS, TERRITORIES } from '../../src/client/conquest/data';
import type { Conquest, Pending } from '../../src/client/conquest/types';
import { ROLE } from '../../src/shared/kit';
import { WIN_HOLD } from '../../src/shared/tactics/data';
import { sequence } from './narrator/reading';
import { briefingOf, objectiveOf, quitNoteOf, readingsOf, sceneOf, streakLineOf } from './briefing';
import {
  ADVICE,
  DREADNOUGHT_ADVICE,
  JARL_ADVICE,
  KAZEHIME_ADVICE,
  DONE_TEXT,
  FACTION_INTRO,
  NO_PERK,
  PERK_WORDS,
  STREAK_ADVICE,
  VICTORY_LABELS,
  VICTORY_TEXT,
} from './story';

const c = begin(ROLE.MARINE, 3, 29);

/** The conquest in its fight phase on `pending`. */
const on = (pending: Pending): Conquest => ({ ...c, phase: 'fight', offered: [], pending });

describe('the story', () => {
  it('opens each faction with a few short paragraphs', () => {
    for (const f of FACTIONS) {
      expect(FACTION_INTRO[f].length).toBeGreaterThanOrEqual(2);
      expect(FACTION_INTRO[f].length).toBeLessThanOrEqual(4);
    }
  });

  it('ends each faction with its own victory over the Dictator, short (2026-12-20)', () => {
    for (const f of FACTIONS) {
      expect(VICTORY_TEXT[f].length).toBeGreaterThanOrEqual(2);
      expect(VICTORY_TEXT[f].length).toBeLessThanOrEqual(3);
      expect(VICTORY_LABELS[f]).toBeTruthy();
    }
    expect(new Set(FACTIONS.map(f => VICTORY_TEXT[f][0])).size).toBe(FACTIONS.length);
    expect(DONE_TEXT.join(' ')).not.toMatch(/to be continued/i);
  });
});

describe('the briefing', () => {
  it('tells an attack on a neutral territory: mercenaries, deathmatch', () => {
    const neutral = c.offered.find(id => c.owners[id] == -1);
    const b = briefingOf(
      neutral
        ? attack(c, neutral)
        : on({ territory: 'dust-basin', kind: 'attack', mode: 'deathmatch' }),
    );
    expect([b.headline, b.foe, b.mode]).toEqual(['Attack', 'Mercenaries', 'Deathmatch']);
    expect(b.stake).toContain('costs the turn');
  });

  it('warns that a rival surrenders when its capital falls', () => {
    const b = briefingOf(
      on({ territory: 'driftwood-cove', kind: 'attack', mode: 'ctf', enemy: ROLE.HUNTER }),
    );
    expect(b.stake).toContain('Krigare surrender');
  });

  it('names the capital’s champion and his rank, the player’s plus three on the ladder', () => {
    const capital = on({
      territory: 'driftwood-cove',
      kind: 'attack',
      mode: 'ctf',
      enemy: ROLE.HUNTER,
    });
    expect(briefingOf(capital, 4).champion).toBe(
      'Their champion guards the capital: rank 7, in gold.',
    );
    expect(briefingOf(capital, 9).champion).toContain('rank 10,');
    const lesser = on({ territory: 'salt-flats', kind: 'attack', mode: 'ctf', enemy: ROLE.HUNTER });
    expect(briefingOf(lesser, 4).champion).toBeUndefined();
  });

  it('tells the attack on Driftwood Cove as the Jarl’s fight, read by the two factions that attack it', () => {
    for (const role of [ROLE.MARINE, ROLE.NINJA]) {
      const c = {
        ...on({ territory: 'driftwood-cove', kind: 'attack', mode: 'boss', enemy: ROLE.HUNTER }),
        role,
        streak: 3,
      };
      const b = briefingOf(c, 4);
      expect([b.mode, b.foe, b.bots, b.region]).toEqual([
        'The Jarl',
        'The Jarl, chief of the Krigare',
        'You and 3 allied bots against the Jarl',
        'Landfall',
      ]);
      expect(b.objective).toContain('8 minutes');
      expect(b.stake).toContain('Krigare surrender');
      expect(b.advice.startsWith(JARL_ADVICE[role])).toBe(true);
      expect(b.champion).toBeUndefined();
      const read =
        role == ROLE.MARINE
          ? ['jarl-terran', 'streak-three-terran']
          : ['jarl-hyoko', 'streak-three'];
      expect([b.read, readingsOf(c)]).toEqual([read, read]);
      // Every word is typed with its voice.
      expect(sequence(b.read).cues.at(-1)![0]).toBe(b.advice.length);
      expect(sceneOf(c.pending!)).toBe('assault');
      expect(quitNoteOf(c.pending!)).toContain('the territory is not taken');
    }
    expect(new Set(Object.values(JARL_ADVICE)).size).toBe(2);
  });

  it('tells the Dreadnought to both rivals of the Terrans', () => {
    for (const role of [ROLE.HUNTER, ROLE.NINJA]) {
      const c = {
        ...on({ territory: 'cinder-roof', kind: 'attack', mode: 'boss', enemy: ROLE.MARINE }),
        role,
        streak: 3,
      };
      const b = briefingOf(c, 4);
      expect([b.mode, b.foe, b.bots]).toEqual([
        'The Dreadnought',
        'The Dreadnought, war machine of the Terrans',
        'You and 3 allied bots against the Dreadnought',
      ]);
      expect(b.objective).toContain('Bring down the Dreadnought');
      expect(b.objective).toContain('8 minutes');
      expect(b.stake).toContain('Terrans surrender');
      expect(b.advice.startsWith(DREADNOUGHT_ADVICE[role])).toBe(true);
      expect(b.champion).toBeUndefined();
      const read =
        role == ROLE.HUNTER
          ? ['dreadnought-krigare', 'streak-three-krigare']
          : ['dreadnought-hyoko', 'streak-three'];
      expect([b.read, readingsOf(c)]).toEqual([read, read]);
      expect(sequence(b.read).cues.at(-1)![0]).toBe(b.advice.length);
      expect(quitNoteOf(c.pending!)).toContain('the territory is not taken');
    }
    expect(Object.keys(DREADNOUGHT_ADVICE)).toHaveLength(2);
  });

  it('tells Kazehime and her weakness to both rivals of the Hyōkō, each read by its advisor', () => {
    for (const role of [ROLE.MARINE, ROLE.HUNTER]) {
      const c = {
        ...on({ territory: 'ash-chapel', kind: 'attack', mode: 'boss', enemy: ROLE.NINJA }),
        role,
        streak: 3,
      };
      const b = briefingOf(c, 4);
      expect([b.mode, b.foe, b.bots]).toEqual([
        'Kazehime',
        'Kazehime, goddess of the wind of the Hyōkō',
        'You and 3 allied bots against Kazehime',
      ]);
      expect(b.objective).toContain('8 minutes');
      expect(b.stake).toContain('Hyōkō surrender');
      expect(b.advice.startsWith(KAZEHIME_ADVICE[role])).toBe(true);
      expect(KAZEHIME_ADVICE[role]).toMatch(/shrines.*wind/);
      expect(b.champion).toBeUndefined();
      const read =
        role == ROLE.MARINE
          ? ['kazehime-terran', 'streak-three-terran']
          : ['kazehime-krigare', 'streak-three-krigare'];
      expect([b.read, readingsOf(c)]).toEqual([read, read]);
      expect(sequence(b.read).cues.at(-1)![0]).toBe(b.advice.length);
      expect(quitNoteOf(c.pending!)).toContain('the territory is not taken');
    }
    expect(Object.keys(KAZEHIME_ADVICE)).toHaveLength(2);
  });

  it('adds one line when the nemesis is back, none otherwise', () => {
    const p = on({ territory: 'salt-flats', kind: 'attack', mode: 'ctf', enemy: ROLE.HUNTER });
    expect(briefingOf(p).nemesis).toBeUndefined();
    const c = { ...p, nemesis: { name: 'Rex (bot)', role: ROLE.HUNTER, rank: 5 } };
    expect(briefingOf(c).nemesis).toBe('Rex is back for you, rank 5.');
    expect(
      briefingOf({ ...c, nemesis: { ...c.nemesis, role: ROLE.NINJA } }).nemesis,
    ).toBeUndefined();
  });

  it('tells an attack on a rival: its troops, capture the flag', () => {
    const b = briefingOf(
      on({ territory: 'salt-flats', kind: 'attack', mode: 'ctf', enemy: ROLE.HUNTER }),
    );
    expect([b.foe, b.mode, b.bots]).toEqual(['Krigare troops', 'Capture the flag', '6 against 6']);
    expect(b.region).toBe('Landfall');
  });

  it("tells an offensive in its own name, the advisor in each faction's voice", () => {
    const b = briefingOf(
      on({ territory: 'gutter-mile', kind: 'counter', mode: 'offensive', enemy: ROLE.NINJA }),
    );
    expect([b.mode, b.foe, b.region]).toEqual(['Offensive', 'Hyōkō troops', 'Highline']);
    expect(b.objective).toContain(`${WIN_HOLD / 60} minutes`);
    const lines = FACTIONS.map(role => {
      const mine = {
        ...on({ territory: 'gutter-mile', kind: 'counter', mode: 'offensive', enemy: ROLE.NINJA }),
        role,
      };
      return briefingOf(mine).advice;
    });
    expect(new Set(lines).size).toBe(FACTIONS.length);
    expect(sceneOf({ territory: 'gutter-mile', kind: 'attack', mode: 'offensive', enemy: 1 })).toBe(
      'assault',
    );
  });

  it('tells each defence by its kind: what attacks, what is lost', () => {
    const counter = briefingOf(
      on({ territory: 'gutter-mile', kind: 'counter', mode: 'ctf', enemy: ROLE.NINJA }),
    );
    expect(counter.headline).toBe('Counter-attack');
    expect(counter.stake).toContain('Hyōkō');
    const raid = briefingOf(on({ territory: 'antenna-row', kind: 'raid', mode: 'survival' }));
    expect([raid.foe, raid.mode, raid.bots]).toEqual([
      'Xenos',
      'Survival',
      '3 allied bots at your side',
    ]);
    const rebels = briefingOf(on({ territory: 'antenna-row', kind: 'uprising', mode: 'uprising' }));
    expect([rebels.headline, rebels.foe]).toEqual(['Uprising', 'Rebels']);
    expect([rebels.region, rebels.mode, rebels.bots]).toEqual([
      'Insurgent city',
      'Insurrection',
      '1 against 10',
    ]);
    // Nothing of the night infiltration, which shares the room's mode.
    expect(rebels.objective).toMatch(/3 transmitters.*leader.*3 lives and 10 minutes/);
    expect(rebels.objective).not.toMatch(/fort|alarm|officer|night/i);
    expect(rebels.stake).toContain('falls to no one');
  });

  it('warns that the capital is the conquest', () => {
    const b = briefingOf(
      on({ territory: 'cinder-roof', kind: 'counter', mode: 'ctf', enemy: ROLE.HUNTER }),
    );
    expect(b.stake).toContain('conquest is over');
  });

  it('takes its bots from the rules, a quit note from the kind', () => {
    const p: Pending = { territory: 'salt-flats', kind: 'attack', mode: 'ctf', enemy: ROLE.HUNTER };
    expect(briefingOf(on(p)).bots).toBe(
      `${rulesOf(on(p))!.bots! / 2} against ${rulesOf(on(p))!.bots! / 2}`,
    );
    expect(quitNoteOf(p)).toContain('not taken');
    expect(quitNoteOf({ ...p, kind: 'raid' })).toContain('falls');
    expect(targets(c).length).toBeGreaterThan(0);
  });

  it('shows one scene a kind of match (the user, 2026-12-16)', () => {
    const at = (p: Omit<Pending, 'territory'>) => sceneOf({ territory: 'salt-flats', ...p });
    expect([
      at({ kind: 'attack', mode: 'ctf', enemy: ROLE.HUNTER }),
      at({ kind: 'attack', mode: 'deathmatch' }),
      at({ kind: 'counter', mode: 'ctf', enemy: ROLE.NINJA }),
      at({ kind: 'uprising', mode: 'uprising' }),
      at({ kind: 'raid', mode: 'survival' }),
    ]).toEqual(['assault', 'frontier', 'defence', 'uprising', 'raid']);
  });

  it('shows the night for the infiltration alone (the user, 2026-12-28)', () => {
    const at = (territory: string, mode: Pending['mode']) =>
      sceneOf({ territory, kind: 'attack', mode, enemy: ROLE.HUNTER });
    expect(at('salt-flats', 'assassination')).toBe('infiltration');
    for (const mode of ['ctf', 'offensive', 'boss'] as const) {
      expect(at('salt-flats', mode)).toBe('assault');
    }
    // No fort on the moon: an officer's mission there is no infiltration.
    const moon = TERRITORIES.filter(t => t.region == 'tranquility');
    expect(moon.length).toBeGreaterThan(0);
    for (const { id } of moon) {
      expect(at(id, 'assassination')).toBe('assault');
    }
  });

  it('shows the frigate when the player’s side lands, the defence when the rival does (the user, 2026-12-31)', () => {
    const p = { territory: 'salt-flats', mode: 'assault', enemy: ROLE.HUNTER } as const;
    expect(sceneOf({ ...p, kind: 'attack' })).toBe('landing');
    expect(sceneOf({ ...p, kind: 'counter' })).toBe('defence');
    // Each side is told its own goal, never captures.
    const goals = (['attack', 'counter'] as const).map(
      kind => briefingOf(on({ ...p, kind })).objective,
    );
    expect(goals[0]).toContain('Land from the barges');
    expect(goals[1]).toContain('They land from the sea');
  });

  it('lists the region bonuses held, or how to earn one (the user, 2026-12-18)', () => {
    const p: Pending = { territory: 'salt-flats', kind: 'attack', mode: 'ctf', enemy: ROLE.HUNTER };
    expect(briefingOf(on(p)).bonuses).toBe(`Region bonuses: ${PERK_WORDS.highline}.`);
    const owners: Record<string, number> = { ...c.owners, 'gutter-mile': ROLE.NINJA };
    expect(briefingOf({ ...on(p), owners }).bonuses).toBe(NO_PERK);
    for (const t of ['driftwood-cove', 'salt-flats', 'wreck-point']) {
      owners[t] = ROLE.MARINE;
    }
    expect(briefingOf({ ...on(p), owners }).bonuses).toBe('Region bonuses: Landfall: +2 health.');
  });

  it('words each mode’s goal', () => {
    expect(
      (['deathmatch', 'survival', 'ctf', 'zone'] as const).map(m => objectiveOf(m).split(' ')[0]),
    ).toEqual(['Finish', 'Hold', 'Score', 'Hold']);
    expect(objectiveOf('zone')).toBe(
      'Hold the zone alone for 60 s, or longer than them when the clock runs out. A draw is a defeat.',
    );
    expect(objectiveOf('assassination')).toBe(
      'Go in alone, by night: the fort has several ways in. Kill the officer. From behind, a glory kill takes a guard who has not noticed you without a sound. If the alarm sounds, hide until it calms down. You have 3 lives and 8 minutes.',
    );
  });

  it('words the escort objective and gives an uprising’s escort its advice and its mode', () => {
    expect(objectiveOf('escort')).toBe(
      'Escort the VIP to their base. He only moves with one of you beside him; three downs or the clock and the uprising wins.',
    );
    const b = briefingOf(on({ territory: 'dust-basin', kind: 'uprising', mode: 'escort' }));
    expect([b.foe, b.mode, b.bots]).toEqual(['Rebels', 'Escort', '6 against 6']);
    expect(b.advice).toContain('stay at his side');
  });

  it('names assassination and gives it its advice', () => {
    const p: Pending = {
      territory: 'salt-flats',
      kind: 'attack',
      mode: 'assassination',
      enemy: ROLE.HUNTER,
    };
    const b = briefingOf(on(p));
    expect([b.mode, b.region, b.bots, b.foe]).toEqual([
      'Assassination',
      'Night fort',
      '1 against 11',
      'Krigare troops',
    ]);
    expect(b.advice).toContain('Intelligence has located one of their officers');
  });
});

describe('each faction’s own words (the user, 2026-12-23)', () => {
  it('gives every line of advice and of a streak three tempers, no two alike', () => {
    for (const lines of [ADVICE, STREAK_ADVICE] as Record<string, Record<string, string>>[]) {
      for (const k of Object.keys(lines.terran)) {
        expect(new Set(Object.values(lines).map(l => l[k])).size, k).toBe(FACTIONS.length);
      }
    }
  });

  it('reach the briefing of that faction', () => {
    const p: Pending = { territory: 'salt-flats', kind: 'raid', mode: 'survival' };
    expect(FACTIONS.map(role => briefingOf({ ...on(p), role }).advice)).toEqual([
      ADVICE.terran.raid,
      ADVICE.hyoko.raid,
      ADVICE.krigare.raid,
    ]);
  });
});

describe('the streak advice', () => {
  const at = (streak: number, broke = 0) => streakLineOf({ role: ROLE.MARINE, streak, broke });
  it('speaks from two wins, by steps, and after a long streak is broken', () => {
    expect(at(0)).toBe('');
    expect(at(1)).toBe('');
    expect(at(2)).toBe(STREAK_ADVICE.terran.two);
    expect(at(3)).toBe(STREAK_ADVICE.terran.three);
    expect(at(4)).toBe(STREAK_ADVICE.terran.three);
    expect(at(5)).toBe(STREAK_ADVICE.terran.five);
    expect(at(9)).toBe(STREAK_ADVICE.terran.five);
    expect(at(0, 3)).toBe(STREAK_ADVICE.terran.broke);
    expect(at(0, 2)).toBe('');
  });
  it('ends the briefing advice', () => {
    const c = {
      ...attack(begin(FACTIONS[0], 3, 7), begin(FACTIONS[0], 3, 7).offered[0]),
      streak: 2,
    };
    expect(briefingOf(c).advice.endsWith(STREAK_ADVICE.terran.two)).toBe(true);
  });
});
