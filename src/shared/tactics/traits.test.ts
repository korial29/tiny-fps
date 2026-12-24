// The squads' traits (the user, 2026-12-24): what sets a conquest army's Scouts and Heavies apart
// reaches each fighter's body at the start, by the dropship and in a takeover, and nobody else's.
import { FULL_FORCES } from '../../../test/tactics';
import { describe, expect, it } from 'vitest';
import { join, roster } from '../../../test/bot';
import { SUPER_ARMOR } from '../constants/health';
import { TICK_HZ } from '../constants/core';
import { KITS } from '../kit';
import { grant } from '../rank';
import { Room } from '../room';
import { BUDGET, CAPTURE, DEATH_VIEW, FLIGHT_TIME, SIGHT_R, SQUAD_TYPES, TRAIN_TIME } from './data';
import type { Kinds } from './data';
import { createTactics } from './tactics';
import type { TacticsSetup } from './setup';

const { run: RUN } = KITS[0];
const [FAST, STURDY] = [
  { pace: 1.2, health: 0.75 },
  { pace: 0.85, armor: 3 },
];
const ARMY: Kinds = [
  { name: 'Assault', role: 0, size: 4, cost: 80, about: '', capture: 1.5 },
  {
    name: 'Scouts',
    role: 0,
    size: 3,
    cost: 60,
    about: '',
    trait: FAST,
    eyes: { near: 55, far: 160 },
  },
  { name: 'Heavy', role: 0, size: 4, cost: 110, about: '', trait: STURDY },
];
const shop = { budget: BUDGET, kinds: ARMY };

const setUp = (o: TacticsSetup) => {
  const room = new Room({ map: 'highline', bots: 32, maxPlayers: 32, botSkill: 4 });
  const c = join(room, 'hero');
  const t = createTactics(room, 'highline', 3, o);
  const tick = room.tick.bind(room);
  room.tick = () => {
    tick();
    t.after();
  };
  const byId = (id: number) => room.players().find(p => p.info.id === id)!;
  const id = room.players().find(p => !p.bot)!.info.id;
  t.setup(id);
  const ticks = (s: number) => {
    for (let k = 0; k < s * TICK_HZ; k++) {
      room.tick();
    }
  };
  return { room, c, t, id, byId, ticks };
};

/** Speeds, health and armour of each type's fighters at rank 5 (2 armour points). */
const BODIES = [
  { run: RUN, hp: 8, armor: 2 },
  { run: RUN * 1.2, hp: 6, armor: 2 },
  { run: RUN * 0.85, hp: 8, armor: 5 },
];

describe('the traits of an army’s squads', () => {
  it('reach every fighter of both sides, hero and all, at the start', () => {
    const { room, c, t, byId } = setUp({ mine: shop, foe: shop, ...FULL_FORCES });
    expect(t.squads()).toHaveLength(6);
    for (const sq of t.squads()) {
      for (const id of sq.ids) {
        const p = byId(id);
        expect({ run: room.kit(p).run, hp: p.state.hp, armor: p.state.armor }).toEqual(
          BODIES[sq.type],
        );
        expect(room.kit(p)).toBe(room.kit(p));
        expect(roster(c).players.find(q => q.id === id)!.trait).toEqual(ARMY[sq.type].trait);
      }
    }
    // Those in no squad have none.
    const idle = room.players().filter(p => t.benched(p.info.id));
    expect(idle.length).toBeGreaterThan(0);
    expect(idle.every(p => !p.info.trait)).toBe(true);
  });

  it('reach the hero at his own rank, and come with a squad by the dropship', () => {
    const { t, id, byId, ticks } = setUp({
      mine: shop,
      foe: shop,
      forces: [[2], [0]],
      heroRank: 1,
    });
    expect(byId(id).state).toMatchObject({ hp: 8, armor: 3 });
    t.bank()[t.team()] = 1000;
    expect(t.recruit(t.team(), 1)).toBe(true);
    ticks(TRAIN_TIME + FLIGHT_TIME + 0.5);
    const sq = t.squads().find(s => s.team === t.team() && s.type === 1)!;
    const up = sq.ids.filter(k => t.alive(k));
    expect(up.length).toBeGreaterThan(0);
    for (const k of up) {
      expect(byId(k).info.trait).toBe(FAST);
      expect(byId(k).state.hp).toBeLessThanOrEqual(6);
    }
  });

  it('go with the body the hero takes over, whatever his page’s profile sends', () => {
    const { room, c, t, id, byId, ticks } = setUp({ mine: shop, foe: shop, forces: [[1, 2], [0]] });
    const scouts = t.squads().find(s => s.ids.includes(id))!;
    expect(byId(id).info.trait).toBe(FAST);
    for (const k of scouts.ids) {
      Object.assign(byId(k).state, { down: 60, hp: 0 });
    }
    ticks(DEATH_VIEW + 0.3);
    expect(t.heroStatus()).toBe('up');
    expect(byId(id).info.trait).toBe(STURDY);
    expect(room.kit(byId(id)).run).toBe(RUN * 0.85);
    expect(roster(c).players.find(q => q.id === id)!.trait).toEqual(STURDY);
    room.receive(c, JSON.stringify({ t: 'body', body: 1, role: 1 }));
    expect(byId(id).info.trait).toBe(STURDY);
    room.tick();
    expect(byId(id).info).toMatchObject({ role: 0, trait: STURDY });
  });

  it('give the point and the fog their kinds’ rate and sight', () => {
    const { room, t, id, byId } = setUp({ mine: shop, foe: shop, forces: [[0, 1], [0]] });
    const [p] = t.points();
    const [quick, scouts, foes] = t.squads();
    /** Everyone but `k` far under the map, `k` on the point: a tick's gain of its bar, in ticks at the usual rate. */
    const gain = (k: number) => {
      for (const q of room.players()) {
        Object.assign(q.state, { x: 500, y: 300, z: 500, vx: 0, vy: 0, vz: 0 });
      }
      const [x, y, z] = p.at;
      Object.assign(byId(k).state, { x, y, z });
      const was = p.bar;
      room.tick();
      return Math.abs(p.bar - was) * CAPTURE * TICK_HZ;
    };
    expect(byId(id).info.team).toBe(quick.team);
    expect(gain(quick.ids[1])).toBeCloseTo(1.5);
    expect(gain(scouts.ids[1])).toBeCloseTo(1);
    // High over the map, SIGHT_R + 20 from the enemy: in the Scouts' sight alone.
    const seen = (k: number) => {
      for (let n = 0; n < TICK_HZ; n++) {
        for (const q of room.players()) {
          Object.assign(q.state, { x: 0, y: 900, z: 0, vx: 0, vy: 0, vz: 0 });
        }
        for (const e of foes.ids) {
          byId(e).state.z = 900;
        }
        byId(k).state.z = 900 - SIGHT_R - 20;
        room.tick();
      }
      return t.sees(quick.team, foes.ids[1]);
    };
    expect(seen(quick.ids[1])).toBe(false);
    expect(seen(scouts.ids[1])).toBe(true);
  });

  it('are none of the default kinds’', () => {
    const { room, t, byId } = setUp(FULL_FORCES);
    expect(SQUAD_TYPES.some(k => k.trait)).toBe(false);
    for (const sq of t.squads()) {
      for (const id of sq.ids) {
        expect(room.kit(byId(id))).toBe(KITS[sq.role]);
        expect('trait' in byId(id).info).toBe(false);
      }
    }
  });

  it('add their armour past a vest’s, SUPER_ARMOR at most', () => {
    const { room, id, byId } = setUp(FULL_FORCES);
    const s = byId(id).state;
    grant(s, { ...KITS[0], rank: 10, plate: 3 });
    expect(s.armor).toBe(6);
    grant(s, { ...KITS[0], rank: 10, plate: 9 });
    expect(s.armor).toBe(SUPER_ARMOR);
    grant(s, { ...room.kit(byId(id)), rank: 10, armor: 1 });
    expect(s.armor).toBe(3);
  });
});
