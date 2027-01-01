// The Dictator's fight through the room (boss/, room/boss.ts): its limits and roster, the throne and
// its three waves of guards, his bars, his stun and his execution, the win and the clock, the
// guards' halberds and health, and the fight on the wire. HIGHLINE, his lair's map,
// passed explicitly.
import { describe, expect, it } from 'vitest';
import { SNAP_EVERY, TICK_HZ } from '../constants/core';
import { GLORY_HP } from '../constants/health';
import { HIGHLINE } from '../map';
import { mapOf } from '../maps';
import { canStand, floorAt } from '../physics/collision';
import { Room } from '../room';
import type { Player } from '../room/shared';
import { ROLE } from '../kit';
import { KEY } from '../types';
import type { Rules } from '../types';
import { build } from '../world';
import { KIND } from '../survival/crawler/data';
import { PALACE_KEY } from '../palace/data';
import { PALACE } from '../palace/level';
import { input, join, peer, roster, snap, ticks } from '../../../test/room';
import type { Peer } from '../../../test/room';
import { lairOf } from '.';
import { BROKEN, BROKEN_LAST, EXECUTED, RISE } from './acts';
import {
  ACT,
  ATTACKERS,
  BARS,
  BOSS_DOWNS,
  BOSS_TIME,
  DICTATOR,
  GUARD_HP,
  LAIRS,
  PHASE,
  WAVES,
} from './data';
import { aloof } from '../room/boss';
import { bossKeys } from '../room/boss/keys';

const setup = (rules: Partial<Rules> = {}) => {
  const room = new Room({ mode: 'boss', map: 'highline', ...rules }, HIGHLINE);
  const c = join(room, 'h');
  room.tick();
  const throne = room.ctf.boss!;
  const byId = (id: number) => room.players().find(p => p.info.id === id)!;
  const boss = () => byId(throne.boss);
  const guards = () => throne.guards.map(byId).filter(Boolean);
  /** Puts down every guard of this wave, then lets the room see it. */
  const beat = () => {
    guards().forEach(g => room.harm(g, Infinity));
    room.tick();
  };
  const end = (p: Peer) => p.texts.find(m => m.t === 'end');
  return { room, c, throne, byId, boss, guards, beat, end };
};

/** Where `p` stands, to the centimetre. */
const at = (p: Player) => [p.state.x, p.state.y, p.state.z].map(v => Math.round(v * 100) / 100);

describe('the Dictator: the room', () => {
  it('plays to his health in 10 minutes, the people red, he a blue bot named in the roster', () => {
    const { room, c, boss } = setup();
    expect(room.rules).toMatchObject({ scoreLimit: BOSS_DOWNS, timeLimit: BOSS_TIME });
    const r = roster(c);
    expect(r.mode).toBe('boss');
    expect(r.boss).toBe(boss().info.id);
    expect(boss().bot).toBeDefined();
    expect(boss().info.team).toBe(DICTATOR);
    expect(r.players.find(p => p.id === r.you)?.team).toBe(ATTACKERS);
  });

  it('brings red bots beside the people, half of Rules.bots, and no more', () => {
    const { room } = setup({ bots: 6 });
    const reds = room.players().filter(p => p.info.team === ATTACKERS);
    expect(reds.filter(p => p.bot)).toHaveLength(2);
  });

  it('gives red bots the class of Rules.botRoles’ mates (the conquest’s palace: never a xeno)', () => {
    for (const mates of [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER]) {
      const { room, guards } = setup({ bots: 8, botRoles: { mates } });
      const reds = room.players().filter(p => p.info.team === ATTACKERS && p.bot);
      expect(reds).toHaveLength(3);
      expect(reds.every(p => p.info.role === mates)).toBe(true);
      expect(guards().every(g => g.info.kind === KIND.GUARD)).toBe(true);
    }
  });
});

describe('the Dictator: phase 1, the throne', () => {
  it('sits him on his throne, unarmed, out of reach and nobody’s target, his keys all dropped', () => {
    const { room, throne, boss } = setup();
    expect(throne.phase).toBe(PHASE.THRONE);
    expect(at(boss())).toEqual(LAIRS.highline.throne.slice(0, 3));
    expect(boss().state).toMatchObject({ ammo: -1, blade: false, rockets: -1 });
    room.harm(boss(), 100);
    expect(throne.hp).toBe(BARS[PHASE.SABER]);
    expect(boss().state.down).toBe(0);
    expect(aloof(room, boss().info.id)).toBe(true);
    expect(bossKeys(room, boss(), KEY.FORWARD | KEY.FIRE)).toBe(0);
  });

  it('sends 3, then 4, then 5 guards and their chief, each wave once the last is all down; they never come back', () => {
    const { room, throne, guards, beat, c } = setup();
    for (const [k, men] of WAVES.entries()) {
      const size = men + +(k === WAVES.length - 1);
      expect(throne.wave).toBe(k + 1);
      expect(guards()).toHaveLength(size);
      expect(guards().every(g => g.info.team === DICTATOR && g.bot)).toBe(true);
      ticks(room, SNAP_EVERY);
      expect(snap(c).boss).toMatchObject({
        phase: PHASE.THRONE,
        wave: k + 1,
        left: size,
        hp: BARS[PHASE.SABER],
      });
      // One down lies there, the wave goes on.
      const [first, ...rest] = guards();
      room.harm(first, Infinity);
      ticks(room, 4 * TICK_HZ);
      expect(first.state.down).toBeGreaterThan(0);
      expect(throne.wave).toBe(k + 1);
      expect(throne.left).toBe(rest.length);
      beat();
    }
    expect(throne.phase).toBe(PHASE.SABER);
    expect(guards()).toHaveLength(0);
    expect(room.players().filter(p => p.info.team === DICTATOR)).toHaveLength(1);
  });

  it.each([
    ['marine', ROLE.MARINE],
    ['ninja', ROLE.NINJA],
    ['hunter', ROLE.HUNTER],
  ] as const)(
    'has halberd guards alone in every wave, their health by the %s who meets them, whatever his rank',
    (cls, role) => {
      for (const rules of [{}, { ranked: true }, { map: PALACE_KEY, ranked: true }]) {
        const def = rules.map ? PALACE : HIGHLINE;
        const room = new Room({ mode: 'boss', map: 'highline', bots: 8, ...rules }, def);
        const c = peer();
        room.connect(c);
        room.receive(c, JSON.stringify({ t: 'join', name: 'h', role, rank: 10 }));
        room.tick();
        const throne = room.ctf.boss!;
        for (const [k, size] of WAVES.entries()) {
          // Their chief leads the last (the user, 2026-12-31; room/boss/captain.room.test.ts).
          const chiefs = room.players().filter(p => p.info.chief);
          expect(chiefs).toHaveLength(+(k === WAVES.length - 1));
          const guards = room
            .players()
            .filter(p => throne.guards.includes(p.info.id) && !p.info.chief);
          expect(guards).toHaveLength(size);
          for (const { info, state } of guards) {
            expect(info).toMatchObject({ kind: KIND.GUARD, role: ROLE.MARINE, team: DICTATOR });
            expect(state).toMatchObject({ halberd: true, blade: true, wield: true });
            expect(state).toMatchObject({ hp: GUARD_HP[cls], ammo: -1, rail: -1, rifle: -1 });
            expect([state.nades, state.armor, state.flak ?? -1, state.rockets ?? -1]).toEqual([
              ...[0, 0, -1, -1],
            ]);
          }
          // The roster tells the page so.
          const told = roster(c).players.filter(p => throne.guards.includes(p.id) && !p.chief);
          expect(told.map(p => p.kind)).toEqual(guards.map(() => KIND.GUARD));
          // Nor does he pick anything up on his way.
          ticks(room, 2);
          guards.forEach(({ state }) => expect(state).toMatchObject({ halberd: true, ammo: -1 }));
          [...guards, ...chiefs].forEach(g => room.harm(g, Infinity));
          room.tick();
        }
        expect(throne.phase).toBe(PHASE.SABER);
        // He himself has no halberd.
        const him = room.players().find(p => p.info.id === throne.boss)!;
        expect([him.info.kind, him.state.halberd]).toEqual([undefined, undefined]);
      }
    },
  );
});

describe('the Dictator: his guards and the pick-ups', () => {
  it.each([
    ['health pack', PALACE.packs![0], { hp: 2 }, 'hp', 0],
    ['vest', PALACE.vests![0], { armor: 0 }, 'armor', PALACE.packs!.length + PALACE.ammo!.length],
    [
      'double damage',
      PALACE.furies![0],
      { fury: 0 },
      'fury',
      PALACE.packs!.length + PALACE.ammo!.length + PALACE.vests!.length,
    ],
  ] as const)(
    'leave the %s to the players, even standing on it',
    (_, [x, y, z], hurt, field, k) => {
      // Unranked, for the vests: `k` counts the packs, the ammo, the vests, then the double damage.
      const room = new Room({ mode: 'boss', map: PALACE_KEY }, PALACE);
      join(room, 'h');
      room.tick();
      const guard = room.players().find(p => room.ctf.boss!.guards.includes(p.info.id))!;
      const player = room.players().find(p => !p.bot)!;
      const stand = (p: Player) => {
        Object.assign(p.state, { x, y, z, vx: 0, vy: 0, vz: 0, ...hurt });
        room.heal([p]);
      };
      stand(guard);
      expect(guard.state).toMatchObject(hurt);
      expect(room.gone[k]).toBe(0);
      stand(player);
      expect(room.gone[k]).toBeGreaterThan(0);
      expect(player.state[field]).toBeGreaterThan(2);
    },
  );
});

describe('the Dictator: his bars', () => {
  /** The fight at his duel, his rise over; red alone in the room but for one peer. */
  const saber = (rules: Partial<Rules> = {}) => {
    const s = setup({ bots: 2, ...rules });
    WAVES.forEach(() => s.beat());
    ticks(s.room, RISE);
    const me = s.room.players().find(p => p.info.team === ATTACKERS && !p.bot)!;
    /** `n` points of damage from the person, his knee kept out of it. */
    const hit = (n: number) => {
      s.throne.posture = -1e4;
      s.room.harm(s.boss(), n, me);
    };
    /** Empties his bar. */
    const empty = () => hit(s.throne.hp);
    return { ...s, me, empty };
  };

  it('comes down to the arena untouchable, then takes the damage from the saber’s bar', () => {
    const s = setup({ bots: 2 });
    WAVES.forEach(() => s.beat());
    expect(s.throne).toMatchObject({ phase: PHASE.SABER, act: ACT.RISE });
    // He glides down: no jump a snapshot would show as a teleport.
    let last = s.boss().state;
    for (let k = 0; k < RISE; k++) {
      const was = { ...last };
      s.room.tick();
      last = s.boss().state;
      expect(Math.hypot(last.x - was.x, last.y - was.y, last.z - was.z)).toBeLessThan(2);
    }
    const { room, throne, boss, c } = s;
    expect(Math.hypot(...at(boss()).map((v, k) => v - LAIRS.highline.arena[k]))).toBeLessThan(0.5);
    expect(boss().state).toMatchObject({ blade: true, wield: true, ammo: -1, rockets: -1 });
    const red = room.players().find(p => p.info.team === ATTACKERS)!;
    const body = boss().state.hp;
    room.harm(boss(), 10, red);
    expect(throne.hp).toBe(BARS[PHASE.SABER] - 10);
    expect(boss().state.hp).toBe(body);
    expect(aloof(room, boss().info.id)).toBe(false);
    ticks(room, SNAP_EVERY);
    expect(snap(c).boss).toMatchObject({ phase: PHASE.SABER, hp: BARS[PHASE.SABER] - 10 });
  });

  it('is stunned by an empty bar, then rises alone in the storm, its bar whole', () => {
    const { room, throne, boss, empty } = saber();
    empty();
    room.tick();
    expect(throne).toMatchObject({ phase: PHASE.SABER, act: ACT.BROKEN });
    expect(boss().state.hp).toBe(GLORY_HP);
    expect(bossKeys(room, boss(), KEY.FORWARD | KEY.FIRE)).toBe(0);
    ticks(room, BROKEN);
    expect(throne).toMatchObject({ phase: PHASE.STORM, act: ACT.RISE, hp: BARS[PHASE.STORM] });
    expect(boss().state.hp).toBeGreaterThan(GLORY_HP);
    expect(boss().state.down).toBe(0);
  });

  it('is executed by a person’s E: not dead, the author healed, the next bar at 85 %', () => {
    const { room, throne, boss, me, c, empty } = saber();
    empty();
    room.tick();
    const kills = c.texts.filter(m => m.t === 'frag').length;
    const p = boss().state;
    Object.assign(me.state, { x: p.x, y: p.y, z: p.z + 1.4, yaw: 0, hp: 1, stun: 0 });
    room.receive(c, input(1000, KEY.USE));
    ticks(room, 5);
    expect(me.state.exec).toBeTruthy();
    ticks(room, 130);
    expect(throne).toMatchObject({ phase: PHASE.STORM, executions: 1 });
    expect(throne.hp).toBe(Math.round(BARS[PHASE.STORM] * EXECUTED));
    expect(boss().state.down).toBe(0);
    expect(boss().state.lost ?? 0).toBe(0);
    // No frag: he is not dead.
    expect(c.texts.filter(m => m.t === 'frag').length).toBe(kills);
    expect(me.state.hp).toBeGreaterThan(1);
  });

  it('starts each phase with its own weapon in hand, executed or risen alone', () => {
    const arms = {
      [PHASE.STORM]: { blade: false, wield: false, rocketed: false, rockets: -1 },
      [PHASE.SHELL]: { blade: false, wield: false, rocketed: false, rockets: -1 },
    };
    for (const executed of [true, false]) {
      const { room, throne, boss, empty } = saber();
      expect(boss().state).toMatchObject({ blade: true, wield: true });
      for (const phase of [PHASE.STORM, PHASE.SHELL] as const) {
        empty();
        room.tick();
        if (executed) {
          throne.execute();
        } else {
          throne.t = 1;
        }
        room.tick();
        expect(throne).toMatchObject({ phase, act: ACT.RISE });
        expect(boss().state).toMatchObject(arms[phase]);
        ticks(room, RISE + 2);
        expect(boss().state).toMatchObject(arms[phase]);
      }
    }
  });

  it('has his katana back when his execution is cut short', () => {
    const { room, throne, boss, me, c, empty } = saber();
    empty();
    room.tick();
    const p = boss().state;
    Object.assign(me.state, { x: p.x, y: p.y, z: p.z + 1.4, yaw: 0, stun: 0 });
    room.receive(c, input(1000, KEY.USE));
    ticks(room, 5);
    expect(boss().state).toMatchObject({ wield: false });
    expect(boss().state.lock).toBeGreaterThan(0);
    room.harm(me, Infinity);
    ticks(room, 3);
    expect(throne).toMatchObject({ phase: PHASE.SABER, act: ACT.BROKEN });
    expect(boss().state).toMatchObject({ lock: 0, blade: true, wield: true });
  });

  it('is taken by a xeno’s bite too, which holds his clock and skips no phase', () => {
    const { room, throne, boss, me, c, empty } = saber();
    me.info.role = ROLE.XENO;
    empty();
    room.tick();
    // The bite comes as his stun ends.
    throne.t = 6;
    const p = boss().state;
    Object.assign(me.state, { x: p.x, y: p.y, z: p.z + 1.4, yaw: 0, stun: 0, wield: false });
    room.receive(c, input(1000, KEY.USE));
    ticks(room, 5);
    expect(boss().state.lock).toBeGreaterThan(0);
    ticks(room, 10);
    expect(throne).toMatchObject({ phase: PHASE.SABER, act: ACT.BROKEN });
    ticks(room, 180);
    expect(throne).toMatchObject({ phase: PHASE.STORM, executions: 1 });
    expect(boss().state.down).toBe(0);
  });

  it('dies of his last bar: red wins at once', () => {
    const { room, throne, boss, c, end, empty } = saber();
    throne.phase = PHASE.SHELL;
    throne.hp = BARS[PHASE.SHELL];
    throne.resume();
    room.tick();
    expect(boss().state).toMatchObject({ blade: false, wield: false, rockets: -1 });
    // Open: his shell takes half of a shot while he throws.
    throne.go(ACT.GATHER, 60);
    empty();
    ticks(room, BROKEN_LAST - 1);
    expect(boss().state.down).toBe(0);
    ticks(room, 1 + SNAP_EVERY);
    expect(boss().state.down).toBeGreaterThan(0);
    expect(end(c)).toMatchObject({ t: 'end', score: [1, 0], win: ATTACKERS });
  });

  it('is put back in his place, unhurt, by a death that skips health', () => {
    const { room, throne, boss } = saber();
    boss().state.x += 5;
    room.harm(boss(), Infinity);
    expect(throne.hp).toBe(BARS[PHASE.SABER]);
    room.tick();
    expect(at(boss())).toEqual(LAIRS.highline.arena.slice(0, 3));
  });

  it('wins for blue when the clock runs out, and the next match starts on the throne again', () => {
    const { room, throne, boss, c, end } = saber({ timeLimit: 4 });
    ticks(room, 5 * TICK_HZ);
    expect(end(c)).toMatchObject({ t: 'end', score: [0, 0], win: DICTATOR });
    while (room.ctf.over) {
      room.tick();
    }
    room.tick();
    expect(throne).toMatchObject({
      phase: PHASE.THRONE,
      wave: 1,
      hp: BARS[PHASE.SABER],
      act: ACT.FIGHT,
    });
    expect(throne.guards).toHaveLength(WAVES[0]);
    expect(at(boss())).toEqual(LAIRS.highline.throne.slice(0, 3));
  });
});

describe('the Dictator: his lairs', () => {
  it('stands over a floor at each of his places, with room to stand', () => {
    for (const [key, lair] of Object.entries(LAIRS)) {
      const w = build(mapOf(key));
      for (const [x, y, z] of [lair.throne, lair.arena]) {
        expect(floorAt(w, x, z, y + 0.5)).toBe(y);
        expect(canStand({ x, y, z } as never, w)).toBe(true);
      }
    }
  });

  it('takes a map’s team points where it has no lair of its own', () => {
    const lair = lairOf('nowhere', HIGHLINE);
    expect(lair.throne.slice(0, 3)).toEqual(HIGHLINE.teams[1].base);
    expect(lair.arena.slice(0, 3)).toEqual(HIGHLINE.teams[0].base);
    expect(lairOf('highline', HIGHLINE)).toBe(LAIRS.highline);
  });
});
