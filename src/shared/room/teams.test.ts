import { describe, expect, it } from 'vitest';
import { END_SCREEN, FLAG_RETURN, SNAP_EVERY, TEAM_COLOR, TICK_HZ } from '../constants/core';
import { HP_MAX } from '../constants/health';
import { respawn } from '../physics';
import { ARM } from '../protocol/arm';
import { FRAG } from '../protocol/text';
import { Room } from '../room';
import { BOT_ROLES } from './shared';
import { HUMANS, XENOS } from '../survival';
import { ROLE } from '../kit';
import { FLAG, KEY, TEAM, TEX } from '../types';
import type { Snapshot } from '../types';
import type { WorldDef } from '../world';
import { ARENA, input, join, peer, roster, snap, ticks } from '../../../test/room';
import type { Peer } from '../../../test/room';

/** A 10 m island at y = 0 with the red spawn and flag on its west side, the blue ones on its east. */
const ISLE = (over: Partial<WorldDef> = {}): WorldDef => ({
  ...ARENA,
  brushes: [{ min: [-5, -5, -5], max: [5, 0, 5], top: TEX.TILE, side: TEX.BRICK }],
  teams: [
    { base: [-4, 0, 0], spawns: [[-3, 0, 0, (3 * Math.PI) / 2]] },
    { base: [3, 0, 0], spawns: [[3, 0, 3, (3 * Math.PI) / 2]] },
  ],
  ...over,
});

describe('Room: teams', () => {
  const teamOf = (c: Peer, id: number) => roster(c).players.find(p => p.id === id)!.team;

  it('puts each joiner in the smaller team, red when they are equal', () => {
    const room = new Room({}, ARENA);
    const peers = ['a', 'b', 'c', 'd', 'e'].map(n => join(room, n));
    expect(roster(peers[0]).players.map(p => p.team)).toEqual([0, 1, 0, 1, 0]);
    expect(roster(peers[0]).players.map(p => p.color)).toEqual(
      roster(peers[0]).players.map(p => TEAM_COLOR[p.team]),
    );
  });

  it('gives each team’s bots one of each class, whatever side the person takes', () => {
    // The classes taken in turn by name gave red the ninjas and Hunters, blue the marines and
    // xenos: one side won every bot match (#690).
    for (const people of [1, 2]) {
      const room = new Room({ bots: 8 + people }, ARENA);
      const peers = Array.from({ length: people }, (_, k) => join(room, `p${k}`));
      room.tick();
      const bots = roster(peers[0]).players.filter(p => p.name.endsWith('(bot)'));
      expect(bots).toHaveLength(8);
      for (const team of [0, 1]) {
        const roles = bots.filter(p => p.team === team).map(p => p.role);
        expect([...roles].sort(), `${people} people, team ${team}`).toEqual([...BOT_ROLES].sort());
      }
    }
  });

  describe('Rules.botRoles', () => {
    const bots = (room: Room, c: Peer) => {
      room.tick();
      const r = roster(c).players;
      return {
        me: r.find(p => !p.name.endsWith('(bot)'))!,
        bots: r.filter(p => p.name.endsWith('(bot)')),
      };
    };

    it('gives the human’s team bots the mates class and the other team the foes class', () => {
      const room = new Room(
        { bots: 9, botRoles: { mates: ROLE.NINJA, foes: [ROLE.HUNTER] } },
        ARENA,
      );
      const { me, bots: bs } = bots(room, join(room, 'me'));
      expect(bs).toHaveLength(8);
      expect(bs.filter(p => p.team === me.team).map(p => p.role)).toEqual(
        Array(4).fill(ROLE.NINJA),
      );
      expect(bs.filter(p => p.team !== me.team).map(p => p.role)).toEqual(
        Array(4).fill(ROLE.HUNTER),
      );
    });

    it('gives every deathmatch bot the foes class', () => {
      const room = new Room(
        { mode: 'deathmatch', bots: 5, botRoles: { foes: [ROLE.NINJA] } },
        ARENA,
      );
      const { bots: bs } = bots(room, join(room, 'me'));
      expect(bs.length).toBeGreaterThan(0);
      expect(bs.map(p => p.role)).toEqual(Array(bs.length).fill(ROLE.NINJA));
    });

    it('takes several foes classes in turn, never another', () => {
      const foes = [ROLE.NINJA, ROLE.HUNTER];
      const room = new Room({ mode: 'deathmatch', bots: 5, botRoles: { foes } }, ARENA);
      const { bots: bs } = bots(room, join(room, 'me'));
      const roles = new Set(bs.map(p => p.role));
      expect([...roles].sort()).toEqual([...foes].sort());
    });

    it('gives survival’s allied bots the mates class and leaves the xenos alone', () => {
      const room = new Room({ mode: 'survival', bots: 5, botRoles: { mates: ROLE.HUNTER } }, ARENA);
      const c = join(room, 'me');
      room.tick();
      const bs = roster(c).players.filter(p => p.name.endsWith('(bot)'));
      const allies = bs.filter(p => p.team === HUMANS);
      expect(allies.length).toBeGreaterThan(0);
      expect(allies.every(p => p.role === ROLE.HUNTER)).toBe(true);
      for (const x of bs.filter(p => p.team === XENOS)) {
        expect(x.role).toBe(ROLE.XENO);
      }
    });

    it('leaves the choice as it was for a field the rule leaves out', () => {
      const room = new Room({ bots: 9, botRoles: { foes: [ROLE.HUNTER] } }, ARENA);
      const { me, bots: bs } = bots(room, join(room, 'me'));
      expect(
        bs
          .filter(p => p.team === me.team)
          .map(p => p.role)
          .sort(),
      ).toEqual([...BOT_ROLES].sort());
      expect(bs.filter(p => p.team !== me.team).every(p => p.role === ROLE.HUNTER)).toBe(true);
    });
  });

  describe('Rules.botRankSpread', () => {
    const ranked = (rules: ConstructorParameters<typeof Room>[0], rank: number) => {
      const room = new Room(rules, ARENA);
      const c = peer();
      room.connect(c);
      room.receive(c, JSON.stringify({ t: 'join', name: 'me', rank }));
      room.tick();
      const r = roster(c).players;
      return { me: r.find(p => p.name == 'me')!, bots: r.filter(p => p.name.endsWith('(bot)')) };
    };

    it('ranks the bots around the human, the same ranks on both teams (the user, 2026-12-18)', () => {
      const { me, bots: bs } = ranked({ bots: 8, botRankSpread: [-2, 1, 0] }, 5);
      const side = (mine: boolean) =>
        bs
          .filter(p => (p.team === me.team) == mine)
          .map(p => p.rank)
          .sort();
      expect(side(true)).toEqual([3, 5, 6]);
      // The fourth foe takes the first offset again.
      expect(side(false)).toEqual([3, 3, 5, 6]);
    });

    it('clamps a rank to the ladder', () => {
      const { bots: bs } = ranked({ mode: 'deathmatch', bots: 3, botRankSpread: [-2, 1] }, 1);
      expect(bs.map(p => p.rank).sort()).toEqual([1, 2]);
    });

    it('takes a bot’s rank from its skill without a spread', () => {
      const { bots: bs } = ranked({ bots: 4, botSkill: 0 }, 9);
      expect(bs.every(p => p.rank === 1)).toBe(true);
    });
  });

  it('fills the smaller team after players leave, and leaves the others where they are', () => {
    const room = new Room({}, ARENA);
    const [a, b, , d] = ['a', 'b', 'c', 'd'].map(n => join(room, n));
    // Red 0 and 2, blue 1 and 3. Both blues leave: the next two joiners are blue, then it is a tie.
    room.disconnect(b);
    room.disconnect(d);
    expect(roster(a).players.map(p => [p.id, p.team])).toEqual([
      [0, 0],
      [2, 0],
    ]);
    const e = join(room, 'e');
    const f = join(room, 'f');
    const g = join(room, 'g');
    expect(roster(e).players.map(p => [p.id, p.team])).toEqual([
      [0, 0],
      [1, 1],
      [2, 0],
      [3, 1],
      [4, 0],
    ]);
    expect(teamOf(f, 3)).toBe(1);
    expect(teamOf(g, 4)).toBe(0);
  });

  it('starts every player on a spawn of his team, and puts him back there after a fall', () => {
    const isle = ISLE();
    // A mode whose falls come back at once: capture the flag's lie their time (respawn/).
    const room = new Room({ mode: 'zone' }, isle);
    const [a, b] = [join(room, 'a'), join(room, 'b')];
    ticks(room, SNAP_EVERY);
    const [red, blue] = isle.teams.map(t => t.spawns[0]);
    expect(snap(a).players.map(p => [p.x, p.z])).toEqual([
      [red[0], red[2]],
      [blue[0], blue[2]],
    ]);
    // The blue player runs off his island, falls, and is put back at a blue spawn.
    let seq = 0;
    const step = (keys: number) => {
      room.receive(b, input(seq++, keys, (3 * Math.PI) / 2));
      room.tick();
    };
    for (let k = 0; k < 400 && snap(a).players[1].y > -3; k++) {
      step(KEY.FORWARD);
    }
    expect(snap(a).players[1].y).toBeLessThan(-3);
    for (let k = 0; k < 120; k++) {
      step(0);
    }
    expect(snap(a).players[1]).toMatchObject({ x: blue[0], z: blue[2], y: 0, ground: true });
  });
});

describe('Room: capture the flag', () => {
  const EAST = (3 * Math.PI) / 2;
  const WEST = Math.PI / 2;
  /** Per peer, the next seq. */
  const seqs = new Map<Peer, number>();
  /** Drives a peer with forward at yaw, a tick per input, until the snapshot says done (or max). */
  const run = (room: Room, c: Peer, yaw: number, done: (s: Snapshot) => boolean, max = 1200) => {
    ticks(room, SNAP_EVERY);
    for (let k = 0; k < max && !done(snap(c)); k++) {
      const n = seqs.get(c) ?? 0;
      seqs.set(c, n + 1);
      room.receive(c, input(n, KEY.FORWARD, yaw));
      room.tick();
      room.tick();
    }
    return snap(c);
  };
  const flags = (c: Peer) => snap(c).flags;

  it('carries the score, the clock and both flags on every snapshot, flags home at the start', () => {
    const room = new Room({}, ARENA);
    const a = join(room);
    ticks(room, SNAP_EVERY);
    expect(snap(a)).toMatchObject({
      score: [0, 0],
      clock: 480,
      over: false,
      flags: [{ state: FLAG.HOME }, { state: FLAG.HOME }],
    });
    ticks(room, TICK_HZ);
    expect(snap(a).clock).toBe(479);
  });

  it('keeps the clock still with nobody in the room', () => {
    const room = new Room({}, ARENA);
    ticks(room, 10 * TICK_HZ);
    const a = join(room);
    ticks(room, SNAP_EVERY);
    expect(snap(a).clock).toBe(480);
  });

  it('lets a player take the enemy flag and carry it home for a capture with the real physics', () => {
    const room = new Room({}, ARENA);
    const a = join(room, 'Ann');
    run(room, a, EAST, s => s.flags[TEAM.BLUE].state === FLAG.CARRIED);
    expect(flags(a)).toMatchObject([{ state: FLAG.HOME }, { state: FLAG.CARRIED, by: 0 }]);
    // Home to the red flag, 60 m back: the capture sends the blue flag home.
    const done = run(room, a, WEST, s => s.score[0] > 0);
    expect(done.score).toEqual([1, 0]);
    expect(done.flags.map(f => f.state)).toEqual([FLAG.HOME, FLAG.HOME]);
  });

  it('does not score a carrier who gets home while his own flag is away', () => {
    const room = new Room({}, ARENA);
    const a = join(room, 'Ann');
    const b = join(room, 'Bob');
    run(room, a, EAST, s => s.flags[TEAM.BLUE].state === FLAG.CARRIED);
    // Ann steps off the line Bob runs along: the players collide (soft, the user 2026-12-11).
    room['peers'].get(a)!.state.z += 2;
    // Bob is blue and runs west for the red flag, on the same line, and takes it.
    ticks(room, SNAP_EVERY);
    const bob = snap(b).players[1];
    expect(bob.x).toBeGreaterThan(60);
    run(room, b, WEST, s => s.flags[TEAM.RED].state === FLAG.CARRIED);
    expect(flags(a)[TEAM.RED]).toMatchObject({ state: FLAG.CARRIED, by: 1 });
    // Ann is home with the blue flag, and the red one is Bob's: no capture.
    run(room, a, WEST, s => s.players[0].x < -29, 1200);
    expect(snap(a).players[0].x).toBeLessThan(-29);
    expect(snap(a).score).toEqual([0, 0]);
    expect(flags(a)[TEAM.BLUE]).toMatchObject({ state: FLAG.CARRIED, by: 0 });
  });

  it('drops the flag where a carrier stood when he falls off the map, and returns it after FLAG_RETURN seconds', () => {
    const room = new Room({}, ISLE());
    const a = join(room, 'Ann');
    run(room, a, EAST, s => s.flags[TEAM.BLUE].state === FLAG.CARRIED);
    // On east: off the island's east edge, into the void, and back at the spawn.
    const s = run(room, a, EAST, s => s.flags[TEAM.BLUE].state === FLAG.DROPPED);
    const f = s.flags[TEAM.BLUE];
    expect(f.x).toBeGreaterThan(4);
    expect(f.x).toBeLessThan(6);
    expect([f.y, f.z]).toEqual([0, 0]);
    expect(f.left).toBe(FLAG_RETURN);
    expect(snap(a).players[0].y).toBeLessThan(0.5);
    // Nobody picks it up: it goes home by itself.
    ticks(room, FLAG_RETURN * TICK_HZ + SNAP_EVERY);
    expect(flags(a)[TEAM.BLUE].state).toBe(FLAG.HOME);
  });

  it('drops the flag where a carrier last stood when he leaves', () => {
    const room = new Room({}, ISLE());
    const a = join(room, 'Ann');
    const b = join(room, 'Bob');
    run(room, a, EAST, s => s.flags[TEAM.BLUE].state === FLAG.CARRIED);
    const { x } = snap(a).players[0];
    room.disconnect(a);
    ticks(room, SNAP_EVERY);
    expect(flags(b)[TEAM.BLUE]).toMatchObject({ state: FLAG.DROPPED, y: 0, z: 0 });
    expect(Math.abs(flags(b)[TEAM.BLUE].x - x)).toBeLessThan(0.3);
  });

  it('exposes drop(id) for the tackle: the carrier drops it where he stands, others have nothing to drop', () => {
    const room = new Room({}, ISLE());
    const a = join(room, 'Ann');
    run(room, a, EAST, s => s.flags[TEAM.BLUE].state === FLAG.CARRIED);
    const { x } = snap(a).players[0];
    expect(room.drop(7)).toBe(false);
    expect(room.drop(0)).toBe(true);
    expect(room.drop(0)).toBe(false);
    ticks(room, SNAP_EVERY);
    expect(flags(a)[TEAM.BLUE]).toMatchObject({ state: FLAG.DROPPED, y: 0, z: 0 });
    // The wire keeps a lying flag to 1/16 m.
    expect(Math.abs(flags(a)[TEAM.BLUE].x - x)).toBeLessThanOrEqual(1 / 32);
  });

  describe('the match', () => {
    it('ends at the score limit: tells everyone, shows the end screen, then starts a new match', () => {
      const room = new Room({ scoreLimit: 1 }, ARENA);
      const a = join(room, 'Ann');
      const b = join(room, 'Bob');
      run(room, a, EAST, s => s.flags[TEAM.BLUE].state === FLAG.CARRIED);
      run(room, a, WEST, s => s.over);
      for (const c of [a, b]) {
        expect(c.texts.filter(m => m.t === 'end')).toEqual([
          {
            t: 'end',
            score: [1, 0],
            players: [
              { id: 0, name: 'Ann', team: 0, caps: 1, returns: 0, frags: 0 },
              { id: 1, name: 'Bob', team: 1, caps: 0, returns: 0, frags: 0 },
            ],
          },
        ]);
      }
      expect(snap(b)).toMatchObject({ over: true, score: [1, 0], clock: END_SCREEN });
      // The end screen runs END_SCREEN seconds; then everyone is back at his spawn, scores clear.
      ticks(room, END_SCREEN * TICK_HZ + SNAP_EVERY);
      const s = snap(a);
      expect(s).toMatchObject({ over: false, score: [0, 0], clock: 480 });
      expect(s.flags.map(f => f.state)).toEqual([FLAG.HOME, FLAG.HOME]);
      const [red, blue] = ARENA.teams.map(t => t.spawns[0]);
      expect(s.players.map(p => [p.x, p.z])).toEqual([
        [red[0], red[2]],
        [blue[0], blue[2]],
      ]);
      expect(s.players.every(p => p.ground && p.vx === 0 && p.vz === 0)).toBe(true);
      // The next match counts from nothing: no second 'end' for the old captures.
      expect(a.texts.filter(m => m.t === 'end')).toHaveLength(1);
    });

    it('ends at the time limit with the draw or the team ahead', () => {
      const room = new Room({ timeLimit: 2 }, ARENA);
      const a = join(room, 'Ann');
      ticks(room, 2 * TICK_HZ);
      expect(a.texts.filter(m => m.t === 'end')).toEqual([
        {
          t: 'end',
          score: [0, 0],
          players: [{ id: 0, name: 'Ann', team: 0, caps: 0, returns: 0, frags: 0 }],
        },
      ]);
      expect(snap(a)).toMatchObject({ over: true, clock: END_SCREEN });
    });

    it('starts again from scratch when the room has been empty', () => {
      const room = new Room({ timeLimit: 60 }, ARENA);
      const a = join(room, 'Ann');
      ticks(room, 5 * TICK_HZ);
      expect(snap(a).clock).toBe(55);
      room.disconnect(a);
      const b = join(room, 'Bob');
      ticks(room, SNAP_EVERY);
      expect(snap(b)).toMatchObject({ clock: 60, score: [0, 0] });
    });
  });
});

describe('Room: frags', () => {
  /** Ann and Cid red, Bob blue, in a match. */
  const trio = () => {
    const room = new Room({}, ARENA);
    const [a, b, c] = ['Ann', 'Bob', 'Cid'].map(n => join(room, n));
    ticks(room, SNAP_EVERY);
    const who = (p: Peer) => room['peers'].get(p)!;
    /** `foe` goes down at `by`'s hand, and is up again. */
    const kill = (foe: Peer, by?: Peer, how?: number) => {
      room['harm'](who(foe), HP_MAX, by && who(by), how);
      respawn(who(foe).state, room['world'], foe === b ? TEAM.BLUE : TEAM.RED);
      who(foe).state.hp = HP_MAX;
    };
    const frags = (p: Peer) => p.texts.filter(m => m.t === 'frag');
    return { room, a, b, c, kill, frags };
  };

  it("tells everyone an enemy's frag: who put whom down, how, his count, and the match's first", () => {
    const { a, b, c, kill, frags } = trio();
    kill(b, a, FRAG.BLADE);
    kill(b, a);
    kill(b, c, FRAG.FIST);
    kill(a, b, FRAG.NADE);
    const told = [
      { t: 'frag', by: 0, who: 1, how: FRAG.BLADE, arm: ARM.KATANA, n: 1, first: true },
      { t: 'frag', by: 0, who: 1, how: FRAG.GUN, arm: ARM.PISTOL, n: 2 },
      { t: 'frag', by: 2, who: 1, how: FRAG.FIST, arm: ARM.FISTS, n: 1 },
      { t: 'frag', by: 1, who: 0, how: FRAG.NADE, arm: ARM.GRENADE, n: 1 },
    ];
    for (const p of [a, b, c]) {
      expect(frags(p)).toEqual(told);
    }
  });

  it('counts no frag for a fall, a teammate or his own blast', () => {
    const { a, b, c, kill, frags } = trio();
    kill(a);
    kill(a, c);
    kill(b, b, FRAG.NADE);
    expect(frags(a)).toEqual([]);
    // The first enemy's frag is still the first blood.
    kill(a, b);
    expect(frags(c)).toEqual([
      { t: 'frag', by: 1, who: 0, how: FRAG.GUN, arm: ARM.PISTOL, n: 1, first: true },
    ]);
  });

  it('tells the victim alone where the damage came from, never for a fall or his own blast', () => {
    const { room, a, b, c } = trio();
    const hurts = (p: Peer) => p.texts.filter(m => m.t === 'hurt');
    const [pa, pb] = [a, b].map(p => room['peers'].get(p)!);
    room['harm'](pa, 1);
    room['harm'](pa, 1, pa);
    expect(hurts(a)).toEqual([]);
    room['harm'](pa, 1, pb);
    expect(hurts(a)).toEqual([
      { t: 'hurt', x: Math.round(pb.state.x * 10) / 10, z: Math.round(pb.state.z * 10) / 10 },
    ]);
    expect([hurts(b), hurts(c)]).toEqual([[], []]);
  });

  it('puts the frags in the end of the match, and the next counts from nothing', () => {
    const { room, a, b, kill, frags } = trio();
    kill(b, a);
    kill(b, a);
    room['ctf']['clock'] = 1;
    ticks(room, SNAP_EVERY);
    const end = a.texts.find(m => m.t === 'end');
    expect(end?.t === 'end' && end.players.map(p => p.frags)).toEqual([2, 0, 0]);
    // No frag on the end screen.
    kill(b, a);
    expect(frags(a)).toHaveLength(2);
    ticks(room, END_SCREEN * TICK_HZ + SNAP_EVERY);
    kill(b, a);
    expect(frags(a).at(-1)).toMatchObject({ n: 1, first: true });
  });
});
