// The bots in assassination (bot/assassination/): the roles dealt round the officer, the spots he
// holds, those his guards and interceptors stand at, the attackers' regroup, and the goal a bot
// picks from them.
import { describe, expect, it } from 'vitest';
import { officerKit } from '../../assassination';
import { ATTACKERS, DEFENDERS } from '../../assassination/data';
import { KITS } from '../../kit';
import type { Vec3 } from '../../nav';
import { spawn } from '../../physics';
import { FLAG, TEX } from '../../types';
import type { FlagState } from '../../types';
import { build } from '../../world';
import { KEEP } from '../constants';
import { flat } from '../geometry';
import { Bot } from '../index';
import type { Seen, Sight } from '../types';
import { GUARD_R, GUARD_SPREAD, REGROUP } from './data';
import { besideOf, flankOf, hitSquad, holdSpots, officerSpot, placeOf, regroupOf } from '.';

// A flat floor, red's base at +z, blue's (the defenders') at -z.
const world = build({
  brushes: [{ min: [-50, -5, -50], max: [50, 0, 50], top: TEX.TILE, side: TEX.TILE }],
  teams: [
    { base: [0, 0, 40], spawns: [[0, 0, 40, 0]] },
    { base: [0, 0, -40], spawns: [[0, 0, -40, Math.PI]] },
  ],
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
});
const base = world.def.teams[DEFENDERS].base;
/** A player of `team` at (x, z), a bot unless said. */
const at = (id: number, team: number, x: number, z: number, more: Partial<Seen> = {}): Seen => ({
  id,
  team,
  state: { ...spawn(team, world, id, team), x, z, ammo: 10, mag: 5 },
  bot: true,
  ...more,
});
const roles = (team: number, players: Seen[], officer = 5, last?: ReturnType<typeof hitSquad>) =>
  [...hitSquad(team, players, { officer, downs: 0 }, world, last).roles].sort(([a], [b]) => a - b);

describe('hitSquad', () => {
  const officer = at(5, DEFENDERS, 0, -30);
  const blue = [
    officer,
    at(6, DEFENDERS, 0, -28),
    at(7, DEFENDERS, 10, -30),
    at(8, DEFENDERS, 0, -10),
  ];

  it('makes the officer, his two nearest bots his guards and the others interceptors', () => {
    expect(roles(DEFENDERS, blue)).toEqual([
      [5, 'officer'],
      [6, 'bodyguard'],
      [7, 'bodyguard'],
      [8, 'intercept'],
    ]);
    // In any order: the same roles in every head.
    expect(roles(DEFENDERS, [...blue].reverse())).toEqual(roles(DEFENDERS, blue));
    // A human officer takes no role, nor does a human defender.
    const human = [
      { ...officer, bot: undefined },
      ...blue.slice(1),
      at(9, DEFENDERS, 0, -29, { bot: undefined }),
    ];
    expect(roles(DEFENDERS, human).map(([id]) => id)).toEqual([6, 7, 8]);
  });

  it('keeps a guard on its role against one less than KEEP metres nearer', () => {
    const last = hitSquad(DEFENDERS, blue, { officer: 5, downs: 0 }, world);
    const near = at(9, DEFENDERS, 0, -30 + 10 - KEEP + 1);
    expect(roles(DEFENDERS, [...blue, near], 5, last).find(([id]) => id === 9)).toEqual([
      9,
      'intercept',
    ]);
    near.state.z = -30 + 2;
    expect(roles(DEFENDERS, [...blue, near], 5, last).find(([id]) => id === 9)).toEqual([
      9,
      'bodyguard',
    ]);
  });

  it('guards the base while the officer is down', () => {
    officer.state.down = 30;
    expect(placeOf(world, officer)).toEqual(base);
    // Bot 8, at -10, is now farther from the base than 6 and 7 still.
    const back = [...blue.slice(0, 3), at(8, DEFENDERS, 0, -39)];
    expect(roles(DEFENDERS, back).find(([id]) => id === 8)).toEqual([8, 'bodyguard']);
    officer.state.down = 0;
  });

  it('sends the attackers after the officer, the farthest one in three at his guards', () => {
    const red = [
      at(1, ATTACKERS, 0, 0),
      at(2, ATTACKERS, 0, 10),
      at(3, ATTACKERS, 0, 30),
      at(4, ATTACKERS, 0, 20),
    ];
    expect(roles(ATTACKERS, [...blue, ...red])).toEqual([
      [1, 'hunt'],
      [2, 'hunt'],
      [3, 'engage'],
      [4, 'hunt'],
    ]);
    expect(roles(ATTACKERS, red.slice(0, 2)).map(([, r]) => r)).toEqual(['hunt', 'hunt']);
  });

  it('deals no role before the officer is chosen', () => {
    expect(roles(DEFENDERS, blue, -1)).toEqual([]);
  });
});

describe('the officer’s spots, his guards’ and the regroup', () => {
  it('gives the two guards each a flank', () => {
    const r = hitSquad(
      DEFENDERS,
      [at(5, 1, 0, -30), at(6, 1, 0, -28), at(7, 1, 0, -29)],
      { officer: 5, downs: 0 },
      world,
    ).roles;
    expect([flankOf(r, 6), flankOf(r, 7)]).toEqual([-1, 1]);
  });

  it('stands a guard GUARD_R metres from the officer toward the threat, to its flank', () => {
    const place: Vec3 = [0, 0, -30];
    const spot = besideOf(world, place, [0, 0, 0], GUARD_R, 1);
    expect(flat(spot[0], spot[2], place[0], place[2])).toBeCloseTo(GUARD_R, 3);
    expect(spot[1]).toBe(0);
    // Toward +z, turned by the spread.
    expect(Math.atan2(spot[0], spot[2] - place[2])).toBeCloseTo(GUARD_SPREAD, 3);
    // Off the floor, the officer's place.
    expect(besideOf(world, [0, 0, -49], [0, 0, -100], GUARD_R, 0)).toEqual([0, 0, -49]);
  });

  it('holds the spot of the floor farthest from the attackers, and the base with none', () => {
    const spots = holdSpots(world);
    expect(spots[0]).toEqual(base);
    expect(spots.every(v => v[1] === 0)).toBe(true);
    expect(holdSpots(world)).toBe(spots);
    expect(officerSpot(world, base, [], 0)).toEqual(base);
    const foe: Vec3 = [30, 0, -40];
    const spot = officerSpot(world, base, [foe], 0);
    expect(flat(spot[0], spot[2], foe[0], foe[2])).toBeGreaterThan(70);
    // Each metre walked costs: a dear walk keeps him nearer.
    const near = officerSpot(world, base, [foe], 0.9);
    expect(flat(near[0], near[2], base[0], base[2])).toBeLessThan(
      flat(spot[0], spot[2], base[0], base[2]),
    );
  });

  it('regroups REGROUP metres off the defenders’ base toward the attackers’', () => {
    const r = regroupOf(world);
    expect(flat(r[0], r[2], 0, -40 + REGROUP)).toBeLessThan(1e-9);
    expect(r[1]).toBe(0);
  });
});

describe('Bot: goals in assassination', () => {
  const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };
  const sight = (me: Seen, others: Seen[], downs = 0, more: Partial<Sight> = {}): Sight => {
    const hit = { officer: 5, downs };
    return {
      me,
      others,
      flags: [home, home],
      world,
      hit,
      squad: hitSquad(me.team, [me, ...others], hit, world),
      ...more,
    };
  };
  const view = (s: Sight) => {
    const bot = new Bot(s.me.id);
    bot.think(s);
    return bot.view();
  };
  const officer = () => at(5, DEFENDERS, 0, -30);
  const guards = () => [
    at(6, DEFENDERS, 0, -28),
    at(7, DEFENDERS, 2, -30),
    at(8, DEFENDERS, 0, -10),
  ];
  const red = () => [at(1, ATTACKERS, 0, 20), at(2, ATTACKERS, 0, 25), at(3, ATTACKERS, 0, 40)];
  const goal = (s: Sight) => view(s).path.at(-1)!;

  it('the officer holds a spot away from the attackers, and flees to a pack when hurt', () => {
    const kit = officerKit(KITS[0]);
    const me = officer();
    const hold = view(sight(me, [...guards(), ...red()], 0, { kit }));
    expect(hold.why).toBe('officer');
    expect(hold.path.at(-1)![2]).toBeLessThan(-30);
    me.state.hp = Math.floor(kit.hp / 2);
    const pack: Vec3 = [10, 0, -35];
    const flee = sight(me, [...guards(), ...red()], 0, { kit, packs: [pack, [0, 0, 18]] });
    expect(view(flee).why).toBe('flee');
    expect(goal(flee)).toEqual(pack);
  });

  it('a guard stands by the officer toward the threat; the interceptor runs at it', () => {
    const [six, seven, eight] = guards();
    const g = view(sight(six, [officer(), seven, eight, ...red()]));
    expect(g.why).toBe('bodyguard');
    const spot = g.path.at(-1)!;
    expect(flat(spot[0], spot[2], 0, -30)).toBeCloseTo(GUARD_R, 0);
    expect(spot[2]).toBeGreaterThan(-30);
    const i = view(sight(eight, [officer(), six, seven, ...red()]));
    expect(i.why).toBe('intercept');
    expect(i.path.at(-1)).toEqual([0, 0, 20]);
  });

  it('the attackers hunt the officer, one in three his guards, and regroup after a down', () => {
    const blue = [officer(), ...guards()];
    const [one, two, three] = red();
    const hunt = sight(one, [two, three, ...blue]);
    expect(view(hunt).why).toBe('hunt officer');
    expect(goal(hunt)).toEqual([0, 0, -30]);
    const engage = sight(three, [one, two, ...blue]);
    expect(view(engage).why).toBe('engage');
    expect(goal(engage)).toEqual([0, 0, -10]);
    const regroup = sight(one, [two, three, ...blue], 1);
    expect(view(regroup).why).toBe('regroup');
    // The view rounds to a decimetre.
    const [x, y, z] = goal(regroup);
    expect(flat(x, z, regroupOf(world)[0], regroupOf(world)[2])).toBeLessThan(0.1);
    expect(y).toBe(0);
  });
});
