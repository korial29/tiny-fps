import { describe, expect, it, vi } from 'vitest';
import { Bot, squad } from './index';
import type { Seen } from './index';
import { step } from '../gun';
import { KITS, ROLE } from '../kit';
import { HIGHLINE } from '../map';
import { MOON } from '../moon';
import { navOf, path } from '../nav';
import * as navigation from '../nav';
import { move, spawn } from '../physics';
import { Room } from '../room';
import { EV, FLAG, KEY, TEX } from '../types';
import type { FlagState } from '../types';
import { build } from '../world';
import { join, snap, ticks } from '../../../test/bot';

describe('Bot: team play', () => {
  const world = build({
    brushes: [{ min: [-50, -5, -50], max: [50, 0, 50], top: TEX.TILE, side: TEX.TILE }],
    teams: [
      { base: [0, 0, 40], spawns: [[0, 0, 10, 0]] },
      { base: [0, 0, -40], spawns: [[0, 0, -10, Math.PI]] },
    ],
    floor: -20,
    sun: { dir: [0, 1, 0], color: [1, 1, 1] },
    sky: [
      [0, 0, 1],
      [1, 1, 1],
    ],
  });
  const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };
  const carried = (by: number): FlagState => ({ ...home, state: FLAG.CARRIED, by });
  /** A player of `team` at (x, z), a bot unless said. */
  const at = (id: number, team: number, x: number, z: number, more: Partial<Seen> = {}): Seen => ({
    id,
    team,
    state: { ...spawn(team, world, id, team), x, z, ammo: 10, mag: 5 },
    bot: true,
    ...more,
  });
  // Four red bots strung along x at z 0, two blue ones.
  const reds = () => [at(0, 0, -30, 0), at(1, 0, -10, 0), at(2, 0, 10, 0), at(3, 0, 30, 0)];

  it('sends the half of the team nearest to the enemy who has our flag after him, the rest on', () => {
    const blue = at(9, 1, 35, 5);
    const { roles } = squad(0, [...reds(), blue], [carried(9), home], world);
    expect([0, 1, 2, 3].map(id => roles.get(id))).toEqual(['attack', 'attack', 'chase', 'chase']);
  });

  it('breaks equal distances by bot id, regardless of roster order', () => {
    const team = [at(7, 0, -10, 0), at(2, 0, 10, 0)];
    const { roles } = squad(0, [...team, at(9, 1, 0, 0)], [carried(9), home], world);
    expect(roles.get(2)).toBe('chase');
    expect(roles.get(7)).toBe('attack');
  });

  it('chases with all but an escort when both flags are out: no capture till ours is home', () => {
    const team = [...reds(), at(4, 0, 0, 20)];
    const { roles } = squad(0, [...team, at(9, 1, 35, 5)], [carried(9), carried(4)], world);
    expect([0, 1, 2, 3].map(id => roles.get(id)).sort()).toEqual([
      'chase',
      'chase',
      'chase',
      'escort',
    ]);
    // The carrier has none: he runs home.
    expect(roles.has(4)).toBe(false);
  });

  it('breaks a flag standoff between the last two bots at their bases', () => {
    const room = new Room({ bots: 3, botSkill: 7 }, world.def);
    const client = join(room);
    for (const p of room['players']()) {
      if (!p.bot) {
        p.state.down = 9999;
        continue;
      }
      const [x, y, z] = world.def.teams[p.info.team].base;
      p.info.role = ROLE.MARINE;
      Object.assign(p.state, { x, y, z, ammo: 30, mag: 6 });
      room['ctf'].flags[1 - p.info.team] = carried(p.info.id);
    }
    ticks(room, 10 * 60);
    expect(snap(client).flags.every(f => f.state === FLAG.CARRIED)).toBe(true);
    for (let s = 10; s < 40 && snap(client).flags.every(f => f.state === FLAG.CARRIED); s++) {
      ticks(room, 60);
    }
    expect(snap(client).flags.some(f => f.state !== FLAG.CARRIED)).toBe(true);
  });

  it('prioritises recovering its flag over a nearby enemy and health pack', () => {
    const bot = new Bot(0);
    const me = at(0, 0, 0, 10);
    me.state.hp = 2;
    const decoy = at(1, 1, 0, 3);
    const carrier = at(2, 1, 0, -10);
    const sight = {
      me,
      others: [decoy, carrier],
      flags: [carried(carrier.id), home],
      world,
      kit: KITS[ROLE.XENO],
      packs: [[8, 0, 10] as [number, number, number]],
    };
    bot.think(sight);
    expect(bot.view()).toMatchObject({ why: 'chase carrier', path: [[0, 0, -10]] });
    // The drop is close enough to reuse the chase path, but the new objective needs its own point.
    sight.flags[0] = { ...home, state: FLAG.DROPPED, z: -8 };
    bot.think(sight);
    expect(bot.view()).toMatchObject({ why: 'return flag', path: [[0, 0, -8]] });
  });

  it('escorts its carrier with the two nearest, guards home with one', () => {
    const team = [...reds(), at(4, 0, 12, 0)];
    const { roles } = squad(0, team, [home, carried(4)], world);
    // The carrier at x 12: bots 2 (x 10) and 3 (x 30); bot 1 is the nearest left to red's base.
    expect([0, 1, 2, 3].map(id => roles.get(id))).toEqual(['attack', 'guard', 'escort', 'escort']);
  });

  it('keeps its job against a teammate a little nearer: no swap of the guard each tick', () => {
    // Red's base at z 40: bot 1 is 8 m off it, bot 0 10 m.
    const team = [at(0, 0, 0, 30), at(1, 0, 0, 32), at(2, 0, 0, 0)];
    expect(squad(0, team, [home, home], world).roles.get(1)).toBe('guard');
    const last = { roles: new Map([[0, 'guard' as const]]) };
    expect(squad(0, team, [home, home], world, last).roles.get(0)).toBe('guard');
    // A teammate more than KEEP nearer takes it.
    const close = [team[0], at(1, 0, 0, 38), team[2]];
    expect(squad(0, close, [home, home], world, last).roles.get(1)).toBe('guard');
  });

  it('sends the nearest free bot to a teammate who is low with an enemy on him', () => {
    const human = at(5, 0, 20, 10, { bot: undefined });
    human.state.hp = 2;
    const { roles, trouble } = squad(0, [...reds(), human, at(9, 1, 25, 12)], [home, home], world);
    expect(trouble?.id).toBe(5);
    expect([...roles].filter(([, r]) => r === 'help')).toEqual([[2, 'help']]);
    // Healthy again: no help.
    human.state.hp = 8;
    expect([
      ...squad(0, [...reds(), human, at(9, 1, 25, 12)], [home, home], world).roles.values(),
    ]).not.toContain('help');
  });

  it('takes the role the room hands it', () => {
    const bot = new Bot(0);
    const me = at(0, 0, 0, 10);
    bot.think({
      me,
      others: [],
      flags: [home, home],
      world,
      squad: { roles: new Map([[0, 'guard']]) },
    });
    expect(bot.view().why).toBe('guard');
  });

  it('goes for a health pack close by when it is low', () => {
    const bot = new Bot(0);
    const me = at(0, 0, 0, 10);
    me.state.hp = 2;
    bot.think({ me, others: [], flags: [home, home], world, packs: [[8, 0, 10]] });
    expect(bot.view().why).toBe('health');
    me.state.hp = 8;
    bot.think({ me, others: [], flags: [home, home], world, packs: [[8, 0, 10]] });
    expect(bot.view().why).toBe('take flag');
  });

  it('keeps going for its pack past MEND: a way that leads away first does not lose it', () => {
    const bot = new Bot(0);
    const me = at(0, 0, 0, 10);
    me.state.hp = 2;
    const packs: [number, number, number][] = [[25, 0, 10]];
    bot.think({ me, others: [], flags: [home, home], world, packs });
    expect(bot.view().why).toBe('health');
    // 35 m off it now: past MEND, within MEND_KEEP times it.
    me.state.x = -10;
    bot.think({ me, others: [], flags: [home, home], world, packs });
    expect(bot.view().why).toBe('health');
    // A bot that was not going for it leaves it there.
    const fresh = new Bot(1);
    fresh.think({ me: { ...me, id: 1 }, others: [], flags: [home, home], world, packs });
    expect(fresh.view().why).toBe('take flag');
  });

  it('does not take a Hunter’s cannon charging (`rail`) for a rail gun', () => {
    const world = build(HIGHLINE);
    const bot = new Bot(0);
    const me = at(0, 0, 43, 156);
    Object.assign(me.state, { y: 19, ammo: 10, rail: 40, cap: 3 });
    const kit = KITS[ROLE.HUNTER];
    expect(bot.think({ me, others: [], flags: [home, home], world, kit }).keys & KEY.RAIL).toBe(0);
  });

  it('takes a Hunter to his own weapons on the racks: the disc on the rifle rack (the user, 2026-11-26)', () => {
    const world = build(HIGHLINE);
    const kit = KITS[ROLE.HUNTER];
    const bot = new Bot(0);
    const me = at(0, 0, 43, 156);
    Object.assign(me.state, { y: 19, ammo: -1, rail: -1, rifle: -1, blade: true, wield: true });
    bot.think({ me, others: [], flags: [home, home], world, kit });
    expect(bot.view().why).toBe('disc rack');
    for (let k = 0; k < 600 && (me.state.rifle ?? -1) < 0; k++) {
      const intent = bot.think({ me, others: [], flags: [home, home], world, kit });
      step(me.state, { ...intent, seq: k }, world, 0, true, [], kit);
    }
    expect(me.state.rifle).toBe(0);
  });

  it('seeks a nearby missing rifle, then equips it, while a carrier goes home', () => {
    const world = build(HIGHLINE);
    const bot = new Bot(0);
    const me = at(0, 0, 43, 156);
    me.state.y = 19;
    me.state.ammo = 10;
    me.state.blade = true;
    bot.think({ me, others: [], flags: [home, home], world });
    expect(bot.view().why).toBe('rifle rack');
    me.state.rifle = 10;
    expect(bot.think({ me, others: [], flags: [home, home], world }).keys & KEY.RIFLE).toBeTruthy();
    me.state.rail = 10;
    expect(bot.think({ me, others: [], flags: [home, home], world }).keys & KEY.RAIL).toBeTruthy();
    bot.think({ me, others: [], flags: [home, carried(me.id)], world });
    expect(bot.view().why).toBe('flag home');
  });

  it.each([
    [
      HIGHLINE,
      240,
      [
        ['rifle', 43, 19, 156],
        ['rail', 18, 26, 145],
      ],
    ],
    [
      MOON,
      280,
      [
        ['rifle', 145, 0, 194],
        ['rail', 43, 0, 164],
      ],
    ],
  ] as const)('walks to the distant racks and picks up their weapons', (def, zed, starts) => {
    const world = build(def);
    for (const team of [0, 1]) {
      for (const [name, x, y, z] of starts) {
        const bot = new Bot(team);
        const me = at(team, team, x, team ? zed - z : z);
        Object.assign(me.state, { y, ammo: 10, blade: true });
        for (let k = 0; k < 600 && (me.state[name] ?? -1) < 0; k++) {
          const intent = bot.think({ me, others: [], flags: [home, home], world });
          step(me.state, { ...intent, seq: k }, world, team);
        }
        expect(me.state[name], `${name}, team ${team}`).toBeGreaterThan(0);
      }
    }
  });

  it('paces failed rack searches and waits for the floor before searching again', () => {
    const world = build(MOON);
    const bot = new Bot(0);
    const me = at(0, 0, 31, 155);
    Object.assign(me.state, { y: 0, ammo: 10, blade: true, rifle: 10, rail: -1 });
    const search = vi.spyOn(navigation, 'path');
    const scans = () =>
      search.mock.calls.filter(([, , , goal]) => goal === MOON.teams[0].rail).length;
    try {
      for (let k = 0; k < 10; k++) {
        bot.think({ me, others: [], flags: [home, home], world });
      }
      expect(scans()).toBe(1);
      me.state.ground = false;
      for (let k = 0; k < 60; k++) {
        bot.think({ me, others: [], flags: [home, home], world });
      }
      expect(scans()).toBe(1);
      me.state.ground = true;
      bot.think({ me, others: [], flags: [home, home], world });
      expect(scans()).toBe(2);
    } finally {
      search.mockRestore();
    }
  });

  it('fights the enemy on its carrier before a nearer one', () => {
    const bot = new Bot(0);
    const me = at(0, 0, 0, 10);
    const carrier = at(4, 0, 6, -8, { bot: undefined });
    // A blue 8 m ahead, and one 4 m off the carrier, 18 m ahead.
    const near = at(8, 1, -2, 2);
    const onHim = at(9, 1, 6, -6);
    bot.think({ me, others: [carrier, near, onHim], flags: [home, carried(4)], world });
    expect(bot.view().foe).toBe(9);
  });
});

describe('Bot: the guard', () => {
  for (const def of [HIGHLINE, MOON]) {
    it(`walks a round about its flag on ${def.name}, watching the ways in at each point, never falling`, () => {
      const world = build(def);
      const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };
      for (const team of [0, 1]) {
        const bot = new Bot(team ? 3 : 4);
        const base = def.teams[team].base;
        const me = {
          id: team ? 3 : 4,
          team,
          state: {
            ...spawn(team, world, 0, team),
            x: base[0],
            y: base[1],
            z: base[2],
            ammo: 10,
            mag: 5,
          },
        };
        const squad = { roles: new Map([[me.id, 'guard' as const]]) };
        const posts = new Set<string>();
        let far = 0;
        // The ways in: where the ways from the enemy's base, one by route, come within 12 m.
        const nav = navOf(world);
        const ins = [-1, 0, 1, 2].map(r =>
          [
            def.teams[1 - team].base,
            ...path(nav, world, def.teams[1 - team].base, base, r).map(st => st.to),
          ]
            .reverse()
            .find(q => Math.hypot(q[0] - base[0], q[2] - base[2]) > 12)!,
        );
        let [watch, stood] = [0, 0];
        for (let k = 0; k < 60 * 60; k++) {
          const i = bot.think({ me, others: [], flags: [home, home], world, squad });
          move(me.state, { ...i, seq: k & 0xffff }, world, team);
          expect(me.state.ev & EV.RESPAWN).toBe(0);
          far = Math.max(far, Math.hypot(me.state.x - base[0], me.state.z - base[2]));
          posts.add(bot.view().path.at(-1)!.join());
          if (k > 120 && Math.hypot(me.state.vx, me.state.vz) < 0.3) {
            stood++;
            // Its look within 0.7 rad of one of them (the sweep is 0.35 either side).
            watch += +ins.some(
              q =>
                Math.cos(me.state.yaw - Math.atan2(-(q[0] - me.state.x), -(q[2] - me.state.z))) >
                Math.cos(0.7),
            );
          }
        }
        expect(stood).toBeGreaterThan(600);
        expect(watch / stood).toBeGreaterThan(0.8);
        expect(posts.size).toBeGreaterThanOrEqual(4);
        expect(far).toBeLessThan(8);
        expect(far).toBeGreaterThan(3);
      }
    });
  }
});
