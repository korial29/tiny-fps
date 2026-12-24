// Whom the racks and the packs serve in a tactics match, and the troops' endless reserve (the user,
// 2026-12-24): supply.ts, room/supply.ts.
import { FULL } from '../../../test/tactics';
import { describe, expect, it } from 'vitest';
import { join, ticks } from '../../../test/bot';
import { PACK_BACK, PACK_HP } from '../constants/guns';
import { TICK_HZ } from '../constants/core';
import { ROLE, kitOf } from '../kit';
import { ROOFTOPS } from '../map';
import { spawn } from '../physics';
import { Room } from '../room';
import type { Every } from '../types';
import { build } from '../world';
import { createMatch } from './match';
import { supply } from './supply';

const every: Every = () => () => {};

/** A solo match on Highline deployed, the enemy out of the way. */
const deployed = () => {
  const m = createMatch({ ...FULL, map: 'highline', seed: 3, side: 0 }, every);
  const c = join(m.room, 'hero');
  m.seat();
  m.start();
  m.tactics.setup(m.human()!.info.id);
  m.room.receive(c, JSON.stringify({ t: 'ready' }));
  const hero = m.human()!;
  const possess = (on: boolean) => m.room.receive(c, JSON.stringify({ t: 'possess', on }));
  const troop = m.room.players().find(p => p.bot && p.info.team === 0 && p !== hero)!;
  const foe = m.room.players().find(p => p.info.team === 1)!;
  // The others far up and down for good: nobody shoots, nobody else steps on a pack.
  for (const p of m.room.players()) {
    if (![hero, troop, foe].includes(p)) {
      Object.assign(p.state, { down: 1e6, y: 300 });
    }
  }
  return { m, room: m.room, hero, troop, foe, possess };
};

describe('the health packs of a tactics match', () => {
  it('stay under a trooper, an AI side’s fighter and a hero his bot plays', () => {
    const { m, room, hero, troop, foe } = deployed();
    const [x, y, z] = room.world.def.packs![0];
    expect(hero.driven).toBe(false);
    for (const p of [troop, foe, hero]) {
      Object.assign(p.state, { x, y, z, vx: 0, vy: 0, vz: 0, hp: 1 });
      room.heal([p]);
      expect(p.state.hp).toBe(1);
      expect(room.gone[0]).toBe(0);
    }
    m.destroy();
  });

  it('heal a hero played by hand, and are back after their time', () => {
    const { m, room, hero, possess } = deployed();
    const [x, y, z] = room.world.def.packs![0];
    possess(true);
    Object.assign(hero.state, { x, y, z, vx: 0, vy: 0, vz: 0, hp: 1 });
    room.heal([hero]);
    expect(hero.state.hp).toBe(1 + PACK_HP);
    expect(room.gone[0]).toBeGreaterThan(0);
    for (let k = 0; k < PACK_BACK * TICK_HZ; k++) {
      room.heal([]);
    }
    expect(room.gone[0]).toBe(0);
    m.destroy();
  });

  it('serve everyone in the other modes, bots included', () => {
    const room = new Room({ bots: 2 }, ROOFTOPS);
    join(room);
    ticks(room, 60);
    const bot = room.players().find(p => p.bot)!;
    const [x, y, z] = ROOFTOPS.packs![0];
    Object.assign(bot.state, { x, y, z, hp: 1, down: 0 });
    room.heal([bot]);
    expect(bot.state.hp).toBe(1 + PACK_HP);
  });
});

describe('the reserves of a tactics match', () => {
  it('never run out for a trooper, and do for a hero played by hand', () => {
    const { m, room, hero, troop, possess } = deployed();
    const full = room.kit(troop).ammo;
    for (const p of [troop, hero]) {
      p.state.ammo = 0;
    }
    possess(true);
    room.tick();
    expect(troop.state.ammo).toBe(full);
    expect(hero.state.ammo).toBe(0);
    possess(false);
    room.tick();
    expect(hero.state.ammo).toBe(room.kit(hero).ammo);
    m.destroy();
  });

  it('are topped up alone: magazines, grenades, bombs, rockets and weapons not carried stay', () => {
    const w = build(ROOFTOPS);
    for (const role of [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER]) {
      const kit = kitOf(role, w.def);
      const p = spawn(0, w, 0);
      Object.assign(p, { ammo: 0, side: 0, rifle: 0, flak: 0, rail: -1, rockets: 0, shells: 0 });
      Object.assign(p, { nades: 0, mag: 1, cap: 0, clip: 2, sideMag: 0 });
      const was = { ...p };
      supply(p, kit);
      expect(p.ammo).toBe(kit.ammo);
      for (const key of ['nades', 'mag', 'cap', 'clip', 'sideMag', 'rockets', 'shells'] as const) {
        expect(p[key], `${role} ${key}`).toBe(was[key]);
      }
      expect(p.rail).toBe(-1);
      // The ninja's bombs and the Hunter's disc wait in `rifle`.
      expect(p.rifle).toBe(role === ROLE.MARINE ? kit.rifle : 0);
    }
  });
});
