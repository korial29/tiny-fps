import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { CAPITAL, FACTIONS, MAIN, NEIGHBOURS, NEUTRAL, TERRITORIES, UPRISING_TURNS } from './data';
import {
  attack,
  begin,
  done,
  enemyOf,
  factionOf,
  lastLog,
  over,
  record,
  rulesOf,
  targets,
  tierOf,
} from './state';
import type { Conquest } from './types';

const ids = (r: string) => TERRITORIES.filter(t => t.region == r).map(t => t.id);
const count = (c: Conquest, who: number) => Object.values(c.owners).filter(o => o == who).length;

/** Plays a lost attack on the first target, and returns the state after the enemy phase. */
const lose = (c: Conquest) => record(attack(c, targets(c)[0]), false);

/** The first seed whose lost-attack enemy phase starts a defence of `kind`, with its conquest. */
const seeded = (kind: string, make: (seed: number) => Conquest) => {
  for (let seed = 0; seed < 400; seed++) {
    const c = lose(make(seed));
    if (c.pending?.kind == kind) {
      return c;
    }
  }
  throw new Error(`no ${kind}`);
};

/** The player holds his region plus the neutral `extra`, taken last turn. */
const withTaken = (seed: number, extra: string[]): Conquest => {
  const c = begin(ROLE.MARINE, 3, seed);
  for (const id of extra) {
    c.owners[id] = ROLE.MARINE;
    c.taken[id] = 0;
  }
  c.offered = NEIGHBOURS['cinder-roof'].filter(n => c.owners[n] != ROLE.MARINE).slice(0, 2);
  // The forecast drawn at begin() knew nothing of the taken land: the enemy phase draws its own.
  c.forecast = undefined;
  return c;
};

describe('conquest start', () => {
  it('starts with the fixed capitals, each faction in its region and tranquility neutral', () => {
    const c = begin(ROLE.NINJA, 2, 7);
    for (const id of ids('seraphfall')) {
      expect(factionOf(c, id)).toBe(ROLE.NINJA);
    }
    for (const id of ids('highline')) {
      expect(factionOf(c, id)).toBe(ROLE.MARINE);
    }
    for (const id of ids('landfall')) {
      expect(factionOf(c, id)).toBe(ROLE.HUNTER);
    }
    for (const id of ids('tranquility')) {
      expect(factionOf(c, id)).toBe(NEUTRAL);
    }
    expect(CAPITAL[ROLE.MARINE]).toBe('cinder-roof');
    expect([c.turn, c.phase, over(c), done(c)]).toEqual([0, 'pick', false, false]);
  });

  it('offers 2 or 3 adjacent territories he does not own', () => {
    for (const role of FACTIONS) {
      for (let seed = 0; seed < 30; seed++) {
        const c = begin(role, 0, seed);
        const t = targets(c);
        expect(t.length).toBeGreaterThanOrEqual(2);
        expect(t.length).toBeLessThanOrEqual(3);
        expect(new Set(t).size).toBe(t.length);
        for (const id of t) {
          expect(c.owners[id]).not.toBe(role);
          expect(NEIGHBOURS[id].some(n => c.owners[n] == role)).toBe(true);
        }
      }
    }
  });

  it('refuses a faction or level that does not exist, and a target not offered', () => {
    expect(() => begin(ROLE.XENO, 0)).toThrow();
    expect(() => begin(ROLE.MARINE, 8)).toThrow();
    const c = begin(ROLE.MARINE, 0, 1);
    expect(attack(c, 'cinder-roof')).toBe(c);
    expect(attack(c, 'nowhere')).toBe(c);
  });
});

describe('conquest attack', () => {
  it('plays deathmatch on a neutral territory and ctf against a rival, on its region', () => {
    const c = begin(ROLE.MARINE, 5, 3);
    const neutral = targets(c).find(id => c.owners[id] == NEUTRAL);
    const rival = targets(c).find(id => c.owners[id] != NEUTRAL);
    if (neutral) {
      const f = attack(c, neutral);
      expect(f.pending).toEqual({ territory: neutral, kind: 'attack', mode: 'deathmatch' });
      expect(rulesOf(f)).toMatchObject({
        map: 'tranquility',
        lockMap: true,
        mode: 'deathmatch',
        bots: 4,
        botSkill: 5,
        // Mercenaries: the two rivals' classes.
        botRoles: { mates: ROLE.MARINE, foes: [ROLE.NINJA, ROLE.HUNTER] },
        // Shorter matches (the user, 2026-12-18).
        scoreLimit: 10,
        timeLimit: 300,
      });
      expect([...rulesOf(f)!.botRankSpread!].sort()).toEqual([-1, -2, 0, 0, 1]);
      expect(enemyOf(f)).toBeUndefined();
    }
    if (rival) {
      const f = attack(c, rival);
      expect(f.pending).toMatchObject({ kind: 'attack', mode: 'ctf', enemy: c.owners[rival] });
      expect(rulesOf(f)).toMatchObject({
        mode: 'ctf',
        bots: 4,
        botRoles: { mates: ROLE.MARINE, foes: [c.owners[rival]] },
        scoreLimit: 2,
        timeLimit: 300,
      });
      expect(enemyOf(f)).toBe(c.owners[rival]);
    }
    expect(neutral ?? rival).toBeDefined();
    expect(targets(attack(c, targets(c)[0]))).toEqual([]);
  });

  it('plays the hand-made map on a capital and Dust Basin, a map drawn afresh each match elsewhere', () => {
    expect([...MAIN]).toEqual(['cinder-roof', 'driftwood-cove', 'dust-basin', 'ash-chapel']);
    const c = begin(ROLE.MARINE, 3, 5);
    const seeds = new Set<number>();
    for (const t of TERRITORIES) {
      // Every territory attacked, as a test: the seed is the territory's and the turn's.
      const f: Conquest = {
        ...c,
        phase: 'fight',
        pending: { territory: t.id, kind: 'attack', mode: 'ctf' },
      };
      const r = rulesOf(f)!;
      expect(r.map).toBe(t.region);
      if (MAIN.has(t.id)) {
        expect(r.seed, t.id).toBeUndefined();
      } else {
        expect(r.seed, t.id).toBeDefined();
        // The briefing and the room ask for it apart: the same seed both times.
        expect(rulesOf(f)!.seed).toBe(r.seed);
        expect(rulesOf({ ...f, turn: f.turn + 1 })!.seed).not.toBe(r.seed);
        seeds.add(r.seed!);
      }
    }
    expect(seeds.size).toBe(TERRITORIES.length - MAIN.size);
  });

  it('gives the territory on a win and keeps everything on a defeat', () => {
    const c = begin(ROLE.MARINE, 0, 11);
    const id = targets(c)[0];
    const won = record(attack(c, id), true);
    expect(factionOf(won, id)).toBe(ROLE.MARINE);
    expect(won.taken[id]).toBe(0);
    expect(won.log[0][0]).toEqual({
      territory: id,
      from: c.owners[id],
      to: ROLE.MARINE,
      cause: 'attack',
    });
    const lost = record(attack(c, id), false);
    expect(factionOf(lost, id)).toBe(c.owners[id]);
    expect(lost.log[0].some(e => e.territory == id)).toBe(false);
    expect(lost.turn).toBe(lost.phase == 'pick' ? 1 : 0);
  });

  it('never mutates the state it is given', () => {
    const c = begin(ROLE.HUNTER, 0, 5);
    const copy = structuredClone(c);
    const f = attack(c, targets(c)[0]);
    record(f, true);
    expect(c).toEqual(copy);
  });
});

describe('conquest enemy phase', () => {
  it('lets rivals expand and clash but never take from the player', () => {
    const grab = new Set<string>();
    for (let seed = 0; seed < 150; seed++) {
      const c = lose(begin(ROLE.MARINE, 0, seed));
      for (const e of c.log[0]) {
        grab.add(e.cause);
        if (e.cause == 'expand' || e.cause == 'clash') {
          expect(e.to).not.toBe(ROLE.MARINE);
          expect(e.from).not.toBe(ROLE.MARINE);
          expect(e.cause == 'expand' ? e.from : e.from).toBe(
            e.cause == 'expand' ? NEUTRAL : e.from,
          );
        }
      }
    }
    expect(grab.has('expand')).toBe(true);
  });

  it('draws a counter-attack in ctf on a territory bordering the rival, and a loss gives it away', () => {
    const c = seeded('counter', seed => begin(ROLE.MARINE, 0, seed));
    const p = c.pending!;
    expect(p.mode).toBe('ctf');
    expect(c.owners[p.territory]).toBe(ROLE.MARINE);
    expect(NEIGHBOURS[p.territory].some(n => c.owners[n] == p.enemy)).toBe(true);
    expect(rulesOf(c)).toMatchObject({ mode: 'ctf' });
    expect(rulesOf(c)).not.toHaveProperty('waves');
    const won = record(c, true);
    expect(factionOf(won, p.territory)).toBe(ROLE.MARINE);
    expect(won.phase).toBe('pick');
    const lost = record(c, false);
    expect(factionOf(lost, p.territory)).toBe(p.enemy);
    expect(lastLog(lost).at(-1)).toMatchObject({
      territory: p.territory,
      to: p.enemy,
      cause: 'defence',
    });
  });

  it('draws a xeno raid in survival with 8 players and 3 waves, and a loss makes it neutral', () => {
    const c = seeded('raid', seed => begin(ROLE.NINJA, 1, seed));
    const p = c.pending!;
    expect(p.mode).toBe('survival');
    expect(rulesOf(c)).toMatchObject({
      mode: 'survival',
      bots: 8,
      waves: 3,
      map: expect.any(String),
      botRoles: { mates: ROLE.NINJA },
    });
    expect(c.owners[p.territory]).toBe(ROLE.NINJA);
    expect(enemyOf(c)).toBeUndefined();
    expect(factionOf(record(c, true), p.territory)).toBe(ROLE.NINJA);
    const lost = record(c, false);
    expect(factionOf(lost, p.territory)).toBe(NEUTRAL);
    expect(lastLog(lost).at(-1)).toMatchObject({ cause: 'raid', to: NEUTRAL });
    expect(lost.turn).toBe(1);
    expect(lost.phase).toBe('pick');
  });

  it('draws an uprising only in a territory taken within the last turns, and a loss makes it neutral', () => {
    const c = seeded('uprising', seed => withTaken(seed, ['dust-basin']));
    const p = c.pending!;
    expect(p).toMatchObject({ territory: 'dust-basin', mode: 'deathmatch' });
    expect(rulesOf(c)).toMatchObject({
      mode: 'deathmatch',
      map: 'tranquility',
      // Rebels of every faction.
      botRoles: { mates: ROLE.MARINE, foes: [...FACTIONS] },
    });
    expect(factionOf(record(c, false), 'dust-basin')).toBe(NEUTRAL);
    expect(factionOf(record(c, true), 'dust-basin')).toBe(ROLE.MARINE);
  });

  it('draws no uprising without a recent conquest, nor after UPRISING_TURNS turns', () => {
    for (let seed = 0; seed < 150; seed++) {
      expect(lose(begin(ROLE.MARINE, 0, seed)).pending?.kind).not.toBe('uprising');
      const old = withTaken(seed, ['dust-basin']);
      old.turn = UPRISING_TURNS;
      old.log = Array.from({ length: old.turn + 1 }, () => []);
      expect(lose(old).pending?.kind).not.toBe('uprising');
    }
  });

  // Never two matches in a row on the same map (the user, 2026-12-17): a conquest, its uprising and
  // its reconquest were three matches in the same scenery.
  it('never strikes the territory just conquered in the same enemy phase', () => {
    let events = 0;
    for (let seed = 0; seed < 200; seed++) {
      const c = begin(ROLE.MARINE, 0, seed);
      const t = targets(c)[0];
      const after = record(attack(c, t), true);
      if (after.pending) {
        events++;
        expect(after.pending.territory).not.toBe(t);
      }
    }
    expect(events).toBeGreaterThan(50);
  });

  it('does not offer back a territory lost in an event on the next turn', () => {
    let checked = 0;
    for (let seed = 0; seed < 200; seed++) {
      const c = lose(begin(ROLE.MARINE, 0, seed));
      if (!c.pending) {
        continue;
      }
      const lost = record(c, false);
      if (lost.phase != 'pick') {
        continue;
      }
      checked++;
      expect(lost.offered).not.toContain(c.pending.territory);
      expect(lost.offered.length).toBeGreaterThan(0);
    }
    expect(checked).toBeGreaterThan(50);
  });
});

describe('conquest collapse', () => {
  // Marine; the hunters hold landfall, whose capital is driftwood-cove, plus dust-basin.
  const besiege = (seed: number): Conquest => {
    const c = begin(ROLE.MARINE, 0, seed);
    c.owners['dust-basin'] = ROLE.HUNTER;
    c.owners['salt-flats'] = ROLE.MARINE;
    c.offered = ['driftwood-cove'];
    return c;
  };

  it('makes a rival surrender all its land when its capital falls (the user, 2026-12-18)', () => {
    const c = record(attack(besiege(3), 'driftwood-cove'), true);
    expect(count(c, ROLE.HUNTER)).toBe(0);
    for (const id of ['driftwood-cove', 'wreck-point', 'dust-basin']) {
      expect(factionOf(c, id)).toBe(ROLE.MARINE);
    }
    const log = c.log[0];
    expect(log[0]).toMatchObject({ territory: 'driftwood-cove', cause: 'attack' });
    expect(
      log
        .filter(e => e.cause == 'surrender')
        .map(e => e.territory)
        .sort(),
    ).toEqual(['dust-basin', 'wreck-point']);
    // Surrendered land is not open to an uprising.
    expect(c.taken).not.toHaveProperty('wreck-point');
  });

  it('leaves the rival standing when another of its territories falls', () => {
    const c0 = besiege(3);
    c0.offered = ['wreck-point'];
    c0.owners['gutter-mile'] = ROLE.MARINE;
    const c = record(attack(c0, 'wreck-point'), true);
    expect(factionOf(c, 'driftwood-cove')).toBe(ROLE.HUNTER);
    expect(c.log[0].some(e => e.cause == 'surrender')).toBe(false);
  });
});

describe('conquest end', () => {
  const defend = (loses: string): Conquest => {
    const c = begin(ROLE.MARINE, 0, 1);
    c.phase = 'fight';
    c.offered = [];
    c.pending = { territory: loses, kind: 'raid', mode: 'survival' };
    return c;
  };

  it('is over when the capital falls, and takes no more moves', () => {
    const c = record(defend('cinder-roof'), false);
    expect(over(c)).toBe(true);
    expect(factionOf(c, 'cinder-roof')).toBe(NEUTRAL);
    expect(targets(c)).toEqual([]);
    expect(rulesOf(c)).toBeUndefined();
    expect(record(c, true)).toBe(c);
    expect(attack(c, 'dust-basin')).toBe(c);
    expect(over(record(defend('cinder-roof'), true))).toBe(false);
  });

  it('losing another territory is not the end', () => {
    expect(over(record(defend('gutter-mile'), false))).toBe(false);
  });

  it('is done with all 12 held, and takes no more moves', () => {
    const c = begin(ROLE.HUNTER, 0, 2);
    for (const t of TERRITORIES) {
      c.owners[t.id] = ROLE.HUNTER;
    }
    c.owners['dust-basin'] = NEUTRAL;
    c.offered = ['dust-basin'];
    const end = record(attack(c, 'dust-basin'), true);
    expect(done(end)).toBe(true);
    expect(count(end, ROLE.HUNTER)).toBe(12);
    expect(end.log[0]).toHaveLength(1);
    expect(record(end, false)).toBe(end);
    expect(attack(end, 'dust-basin')).toBe(end);
  });

  it('knocks a rival out when it holds nothing, and it stays out', () => {
    const c = begin(ROLE.MARINE, 0, 4);
    for (const id of ids('landfall')) {
      c.owners[id] = NEUTRAL;
    }
    for (let seed = 0; seed < 40; seed++) {
      c.rng = seed;
      const n = lose(c);
      expect(n.log[0].some(e => e.to == ROLE.HUNTER)).toBe(false);
    }
  });
});

describe('conquest escalation', () => {
  it('grows the bots with the territories held: ctf and deathmatch 4, 6, 8, survival 8', () => {
    const c = begin(ROLE.MARINE, 3, 1);
    const rules = (
      held: number,
      kind: 'attack' | 'raid',
      mode: 'ctf' | 'deathmatch' | 'survival',
    ) => {
      const d = structuredClone(c);
      TERRITORIES.forEach((t, i) => (d.owners[t.id] = i < held ? ROLE.MARINE : ROLE.NINJA));
      d.phase = 'fight';
      d.pending = {
        territory: TERRITORIES[0].id,
        kind,
        mode,
        ...(mode == 'ctf' ? { enemy: ROLE.NINJA } : {}),
      };
      return { tier: tierOf(d), bots: rulesOf(d)!.bots };
    };
    expect([3, 5, 6, 8, 9, 12].map(n => rules(n, 'attack', 'ctf'))).toEqual([
      { tier: 0, bots: 4 },
      { tier: 0, bots: 4 },
      { tier: 1, bots: 6 },
      { tier: 1, bots: 6 },
      { tier: 2, bots: 8 },
      { tier: 2, bots: 8 },
    ]);
    expect([3, 6, 9].map(n => rules(n, 'attack', 'deathmatch').bots)).toEqual([4, 6, 8]);
    expect([3, 6, 9].map(n => rules(n, 'raid', 'survival').bots)).toEqual([8, 8, 8]);
    expect(count(c, ROLE.MARINE)).toBe(3);
  });
});

describe('conquest determinism', () => {
  const play = (c: Conquest, turns: number): Conquest => {
    for (let i = 0; i < turns && !over(c) && !done(c); i++) {
      c =
        c.phase == 'pick'
          ? attack(c, targets(c)[0])
          : record(c, (c.turn + c.log[c.turn].length) % 3 != 0);
    }
    return c;
  };

  it('plays the same game from the same seed and choices, differently from another', () => {
    const a = play(begin(ROLE.MARINE, 4, 99), 60);
    expect(play(begin(ROLE.MARINE, 4, 99), 60)).toEqual(a);
    expect(play(begin(ROLE.MARINE, 4, 100), 60)).not.toEqual(a);
  });

  it('goes on the same after a save and a reload', () => {
    const mid = play(begin(ROLE.HUNTER, 2, 5), 17);
    const reloaded = JSON.parse(JSON.stringify(mid)) as Conquest;
    expect(play(reloaded, 40)).toEqual(play(mid, 40));
  });

  it('keeps every owner a faction or neutral, and the log in order of turns', () => {
    const c = play(begin(ROLE.NINJA, 0, 8), 80);
    expect(c.log).toHaveLength(c.turn + 1);
    for (const o of Object.values(c.owners)) {
      expect([NEUTRAL, ...FACTIONS]).toContain(o);
    }
  });
});

describe('conquest forecast', () => {
  const forecastOf = (c: Conquest) => c.forecast!;

  it('is drawn at the start and again at each turn, and is a possible event', () => {
    let c = begin(ROLE.MARINE, 0, 4);
    expect(c.forecast).toBeDefined();
    for (let i = 0; i < 5 && c.phase == 'pick'; i++) {
      expect(c.forecast).toBeDefined();
      expect(c.forecast!.kind).not.toBe('attack');
      expect(c.owners[c.forecast!.territory]).toBe(c.role);
      c = lose(c);
      c = c.phase == 'fight' ? record(c, true) : c;
    }
  });

  it('is the event the enemy phase plays, when it still stands', () => {
    let played = 0;
    for (let seed = 0; seed < 40; seed++) {
      const c0 = begin(ROLE.MARINE, 0, seed);
      const f = forecastOf(c0);
      const c = lose(c0);
      if (c.phase == 'fight') {
        expect(c.pending).toEqual(f);
        played++;
      }
    }
    expect(played).toBeGreaterThan(20);
  });

  it('gives a quiet turn when the player takes the counter-attack’s only source', () => {
    const c0 = begin(ROLE.MARINE, 0, 1);
    // Antenna Row is threatened by the Krigare from Salt Flats alone; the player is offered Salt Flats.
    for (const id of NEIGHBOURS['antenna-row']) {
      if (c0.owners[id] == ROLE.HUNTER && id != 'salt-flats') {
        c0.owners[id] = NEUTRAL;
      }
    }
    c0.forecast = { territory: 'antenna-row', kind: 'counter', mode: 'ctf', enemy: ROLE.HUNTER };
    c0.offered = ['salt-flats'];
    const c = record(attack(c0, 'salt-flats'), true);
    expect(c.owners['salt-flats']).toBe(ROLE.MARINE);
    expect(c.phase).toBe('pick');
    expect(c.pending).toBeUndefined();
    expect(c.turn).toBe(1);
  });

  it('falls back to drawing an event for a conquest saved without a forecast', () => {
    const c0 = begin(ROLE.MARINE, 0, 3);
    c0.forecast = undefined;
    const c = lose(c0);
    expect(c.phase == 'fight' ? c.pending!.kind : 'quiet').not.toBe('attack');
    expect(c.phase == 'fight' || c.forecast !== undefined || c.phase == 'pick').toBe(true);
  });
});
