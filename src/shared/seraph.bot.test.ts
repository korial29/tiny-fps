// The bots on Seraphfall (docs/SERAPH.md, docs/BOTS.md): their map knows the three routes, a bot
// alone flies each of them with the real physics, kicks, vault and all, and a match of bots scores.
import { describe, expect, it } from 'vitest';
import { Bot } from './bot';
import { round } from './bot/team';
import { FALL_SAFE } from './constants/health';
import { KITS, ROLE } from './kit';
import { navOf, path } from './nav';
import type { Step, Vec3 } from './nav';
import { move, spawn } from './physics';
import { decodeSnapshot } from './protocol/decode';
import { Room } from './room';
import { WAYS } from './routes/seraph';
import { FURY } from './seraph/halo';
import { KEY as MAP, LEVEL, MID, SERAPH, ZED } from './seraph';
import { EV, FLAG, MODE } from './types';
import type { Conn, FlagState, PlayerState } from './types';
import { build } from './world';

const world = build(SERAPH);
const nav = navOf(world);
const [red, blue] = SERAPH.teams;
const NAMES = ['Halo', 'Ribs', 'Chains'];
/** The height a way crosses the centre line at: its last point within 8 m of it. */
const height = (steps: Step[]): number =>
  steps.filter(s => Math.abs(s.to[2] - MID) < 8).at(-1)?.to[1] ?? NaN;

describe('SERAPHFALL, the bots’ map', () => {
  it('gives both teams mirror guard rounds and the same spread of routes (#690)', () => {
    // Red's round mirrored across z is blue's, post for post, in the same order.
    const [r, b] = [round(world, red.base, blue.base), round(world, blue.base, red.base)];
    expect(r.length).toBeGreaterThan(1);
    expect(r.map(p => [p.at[0], p.at[1], 2 * MID - p.at[2]].map(v => v.toFixed(3)))).toEqual(
      b.map(p => p.at.map(v => v.toFixed(3))),
    );
    // Ids alternate red, blue: each team's bots still take their places 0 to 3 (Bot.mate).
    const room = new Room({ bots: 9, map: MAP });
    const c: Conn = { send: () => undefined };
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name: 'a' }));
    const bots = (room as unknown as { players: () => { bot?: object; info: { team: number } }[] })
      .players()
      .filter(p => p.bot);
    for (const team of [0, 1]) {
      const mates = bots
        .filter(p => p.info.team === team)
        .map(p => (p.bot as unknown as { mate: number }).mate);
      expect([...mates].sort()).toEqual([0, 1, 2, 3]);
    }
  });

  it('has a xenomorph give up a power-up whose way leads out of reach, not turn back at the edge (#713)', () => {
    // Blue's Sword run-up, 45 m under the Halo's double damage: it went for it, its way led back
    // out of BOON, it made for the flag again, and so on, never leaping.
    const kit = KITS[ROLE.XENO];
    const state: PlayerState = { ...spawn(6, world, 0, 1) };
    const me = { id: 6, team: 1, state };
    const bot = new Bot(6);
    const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };
    const why = (z: number, down = 0) => {
      [state.x, state.y, state.z, state.down] = [40, -6, z, down];
      bot.think({ me, others: [], flags: [home, home], world, kit, boons: [FURY] });
      return bot.view().why;
    };
    expect([why(72), why(69), why(72)]).toEqual(['boon', 'take flag', 'take flag']);
    // A new life, a new chance.
    why(72, 60);
    expect(why(72)).toBe('boon');
  });

  it('joins the two camps by three routes at three heights, one for each a bot prefers, both ways', () => {
    expect(nav.ways).toBe(3);
    for (const [from, to] of [
      [red, blue],
      [blue, red],
    ]) {
      const [x, y, z] = from.spawns[0];
      for (const [k, r] of WAYS.entries()) {
        const steps = path(nav, world, [x, y, z], to.base, k);
        expect(steps.at(-1)!.to, NAMES[k]).toEqual(to.base);
        expect(height(steps), NAMES[k]).toBe(r.mid[1]);
        // Its own route's links, and nobody else's.
        const legs = steps.filter(s => s.leg);
        expect(legs.length).toBeGreaterThan(3);
        expect(
          legs.every(s => s.edge!.route === k || s.edge!.route === -1),
          NAMES[k],
        ).toBe(true);
      }
      // The carrier's way home is the quickest, whichever it is.
      expect(path(nav, world, to.base, from.base).at(-1)!.to).toEqual(from.base);
    }
  });

  it('flies each route’s own moves: the Quill’s four kicks, the Collarbone’s slide, the Sword’s dash', () => {
    const [x, y, z] = red.spawns[0];
    const legs = (k: number) =>
      path(nav, world, [x, y, z], blue.base, k).flatMap(s => (s.leg ? [s.leg] : []));
    const halo = legs(0);
    expect(halo.filter(l => l.k === 'leap' && l.kicks?.length === 4)).toHaveLength(1);
    expect(halo.filter(l => l.k === 'leap' && l.run && l.dash === 1)).toHaveLength(3);
    const ribs = legs(1);
    expect(ribs.filter(l => l.k === 'slide')).toHaveLength(2);
    expect(ribs.filter(l => l.k === 'leap' && l.kicks?.length === 1)).toHaveLength(2);
    const chains = legs(2);
    // Both stairs are run: no vault, no pull-up but the guard's.
    expect(chains.filter(l => l.k === 'hang')).toHaveLength(0);
    expect(chains.filter(l => l.k === 'leap' && l.dash !== undefined)).toHaveLength(1);
  });

  it('keeps a walked way for a route that failed: the stair, the walk round, the stair', () => {
    // A bot of the Halo's whose every link has failed often goes by the mesh alone.
    const again = build(SERAPH);
    const other = navOf(again);
    for (const es of other.out) {
      for (const e of es) {
        if (e.legs && e.legs.some(l => l.k === 'hang' || (l.k === 'leap' && l.sprint))) {
          e.fails = 1000;
        }
      }
    }
    const [x, y, z] = red.spawns[0];
    const steps = path(other, again, [x, y, z], blue.base, 0);
    expect(steps.at(-1)!.to).toEqual(blue.base);
    // Under the body at the centre line, on the sword's guard, and no vault on the way.
    const low = steps.filter(s => Math.abs(s.to[2] - MID) < 20);
    expect(low.length).toBeGreaterThan(0);
    expect(low.every(s => s.to[1] <= WAYS[2].mid[1] + 0.1)).toBe(true);
    expect(steps.some(s => s.leg?.k === 'hang')).toBe(false);
  });
});

describe('SERAPHFALL, a bot alone with the real physics', () => {
  const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };

  /**
   * A bot of this id and team run until `done` (the other flag, unless given), from its spawn or
   * from `from`: how high it crossed the centre line, whether it was put back at a spawn, whether
   * it vaulted off a hang, its hardest landing, the modes it went through, how long it took and
   * where it ended.
   */
  const flight = (
    id: number,
    team: number,
    secs: number,
    o: { from?: Vec3; flags?: FlagState[]; to?: Vec3 } = {},
  ) => {
    // Armed: it has no rack to go by first.
    const armed = { ammo: 10, mag: 5, blade: true, rifle: 10, rail: 10 };
    const state: PlayerState = { ...spawn(id, world, 0, team), ...armed };
    if (o.from) {
      [state.x, state.y, state.z] = o.from.map(Math.fround);
    }
    const me = { id, team, state };
    const bot = new Bot(id);
    const [bx, , bz] = o.to ?? SERAPH.teams[1 - team].base;
    const modes = new Set<number>();
    let [put, vault, y, hard, ev, k] = [false, false, NaN, 0, 0, 0];
    for (; k < secs * 60 && (state.x - bx) ** 2 + (state.z - bz) ** 2 >= 4; k++) {
      const [z, was] = [state.z, state.mode];
      const i = bot.think({ me, others: [], flags: o.flags ?? [home, home], world });
      move(state, { ...i, seq: k & 0xffff }, world, team);
      put ||= !!(state.ev & EV.RESPAWN);
      ev |= state.ev;
      modes.add(state.mode);
      // Off a hang by a jump that is no climb: the vault.
      vault ||= was === MODE.HANG && state.mode === MODE.AIR && !!(state.ev & EV.JUMP);
      hard = state.ev & EV.LAND ? Math.max(hard, state.fall) : hard;
      if ((z - MID) * (state.z - MID) <= 0 && z !== state.z) {
        y = state.y;
      }
    }
    return { put, vault, y, hard, ev, modes, seconds: k / 60, state };
  };

  for (const [k, r] of WAYS.entries()) {
    it(`runs the ${NAMES[k]} to the other flag, red and blue, never fallen nor hurt by a landing`, () => {
      for (const team of [0, 1]) {
        const f = flight(k, team, 60);
        expect([team, f.put, f.y]).toEqual([team, false, r.mid[1]]);
        expect(f.hard).toBeLessThanOrEqual(FALL_SAFE);
        // 26.4 s, 26.6 s and 30.6 s when the routes were written: the tests' pilot takes 23.8,
        // 25.5 and 31.4 (a bot comes at each take-off from its own run-in).
        expect(f.seconds).toBeLessThan([28, 28, 33][k]);
        // What the route is made of was flown, not walked round: wall-runs, the slide, the dash in the
        // air (the Ribs have none). The Chains ask for no wall-run, but a bot that hops up the stair
        // may take one along the curtain.
        expect([
          k === 2 || !!(f.ev & EV.WALLRUN_START),
          f.modes.has(MODE.SLIDE),
          f.vault,
          !!(f.ev & EV.DASH),
        ]).toEqual(
          [
            [true, false, false, true],
            [true, true, false, false],
            [true, false, false, true],
          ][k],
        );
        expect(!!(f.ev & EV.GRAB) && !!(f.ev & EV.CLIMB)).toBe(true);
      }
    });
  }

  it('comes down off the Halo’s ring, from the double damage or either end of its arcs (#713)', () => {
    // The ring had no way down on the mesh: a bot that went up for the double damage stood there.
    for (const team of [0, 1]) {
      for (const from of [FURY, [63, LEVEL.halo, 111], [63, LEVEL.halo, 89]] as Vec3[]) {
        const f = flight(0, team, 60, { from });
        expect([team, ...from, f.put]).toEqual([team, ...from, false]);
        expect(f.hard).toBeLessThanOrEqual(FALL_SAFE);
        expect(f.seconds).toBeLessThan(40);
      }
    }
  });

  it('carries the flag home from the other camp by the quickest way, unhurt, whatever its own route', () => {
    for (const team of [0, 1]) {
      for (const id of [0, 1, 2]) {
        const flags = [home, home];
        const [x, y, z] = SERAPH.teams[1 - team].base;
        flags[1 - team] = { state: FLAG.CARRIED, by: id, x, y, z, left: 0 };
        const f = flight(id, team, 60, { from: [x, y, z], flags, to: SERAPH.teams[team].base });
        expect([team, id, f.put]).toEqual([team, id, false]);
        expect(f.hard).toBeLessThanOrEqual(FALL_SAFE);
        expect(f.seconds).toBeLessThan(33);
      }
    }
  });
});

describe('SERAPHFALL, a bot fallen to Hell', () => {
  it('climbs back up its side’s stair from the crust and runs on to the other flag, unhurt', () => {
    const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };
    for (const team of [0, 1]) {
      for (const [x, z] of [
        [40, 150],
        [70, 120],
      ]) {
        const zz = team ? ZED - z : z;
        const armed = { ammo: 10, mag: 5, blade: true, rifle: 10, rail: 10 };
        const state: PlayerState = { ...spawn(2, world, 0, team), ...armed };
        [state.x, state.y, state.z] = [x, LEVEL.crust, zz].map(Math.fround);
        const bot = new Bot(2);
        const [bx, , bz] = SERAPH.teams[1 - team].base;
        let [put, hard, k] = [false, 0, 0];
        for (; k < 60 * 60 && (state.x - bx) ** 2 + (state.z - bz) ** 2 >= 4; k++) {
          const i = bot.think({
            me: { id: 2, team, state },
            others: [],
            flags: [home, home],
            world,
          });
          move(state, { ...i, seq: k & 0xffff }, world, team);
          put ||= !!(state.ev & EV.RESPAWN);
          hard = state.ev & EV.LAND ? Math.max(hard, state.fall) : hard;
        }
        expect([team, x, z, put]).toEqual([team, x, z, false]);
        expect(hard).toBeLessThanOrEqual(FALL_SAFE);
        expect(k / 60).toBeLessThan(45);
      }
    }
  });
});

describe('SERAPHFALL, a match of bots', () => {
  it('has a bot take the other flag and carry it home to score', () => {
    const room = new Room({ bots: 9, map: MAP });
    let last: ArrayBuffer | undefined;
    const c: Conn = {
      send: d => {
        if (typeof d !== 'string') {
          last = d;
        }
      },
    };
    room.connect(c);
    room.receive(c, JSON.stringify({ t: 'join', name: 'bench' }));
    const players = [
      ...(
        room as unknown as { peers: Map<Conn, { bot?: unknown; state: PlayerState }> }
      ).peers.values(),
    ];
    const me = players.find(p => !p.bot)!;
    let [score, carried, k] = [0, false, 0];
    // One match is one draw: the match is given 15 minutes.
    for (; k < 60 * 900 && !score; k++) {
      // The bench lies down: he touches no flag and nobody shoots him.
      me.state.down = 999;
      room.tick();
      if (last && k % 30 === 0) {
        const snap = decodeSnapshot(last)!;
        carried ||= snap.flags.some(f => f.state === FLAG.CARRIED);
        score = snap.score[0] + snap.score[1];
      }
    }
    expect(carried).toBe(true);
    expect(score).toBe(1);
  });
});
