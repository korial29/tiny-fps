// Escort through the room (vip/, room/vip.ts): its limits, the VIP and the extraction in the roster,
// the VIP chosen and chosen again, his health, his walk only with an escort within ESCORT_R, the
// extraction, his downs and the clock ending the match, his progress kept across a down. Highline,
// passed explicitly: ROOFTOPS has no nav way between its stands (vip.test.ts).
import { describe, expect, it } from 'vitest';
import { SNAP_EVERY, TICK_HZ } from '../constants/core';
import { DOWN_TICKS } from '../constants/guns';
import { kitOf } from '../kit';
import { MAPS } from '../maps';
import { Room } from '../room';
import { MODE } from '../types';
import type { Rules } from '../types';
import { join, roster, snap, ticks } from '../../../test/room';
import type { Peer } from '../../../test/room';
import { ESCORTS, ESCORT_R, ESCORT_TIME, STOPPERS, VIP_DOWNS, VIP_HP } from './data';

const setup = (rules: Partial<Rules> = {}) => {
  const room = new Room({ mode: 'escort', map: 'highline', bots: 3, ...rules }, MAPS.highline);
  const red = join(room, 'r');
  room.tick();
  const byId = (id: number) => room.players().find(p => p.info.id === id)!;
  const vip = () => byId(roster(red).vip!);
  const me = () => byId(roster(red).you);
  /** Everyone but the VIP and `keep` far off the route, where nobody escorts nor hunts him. */
  const away = (keep?: number) => {
    for (const p of room.players()) {
      if (p !== vip() && p.info.id !== keep) {
        Object.assign(p.state, { x: 32, y: 26, z: 224, vx: 0, vz: 0 });
        Object.assign(p.state, { z: p.info.team === STOPPERS ? 16 : 224 });
      }
    }
  };
  const end = (c: Peer) => c.texts.find(m => m.t === 'end');
  return { room, red, byId, vip, me, away, end };
};

describe('escort: the room', () => {
  it('plays to 3 downs in 5 minutes, and names the VIP and the extraction in the roster', () => {
    const { room, red } = setup();
    expect(room.rules).toMatchObject({ scoreLimit: VIP_DOWNS, timeLimit: ESCORT_TIME });
    const r = roster(red);
    expect(r).toMatchObject({ mode: 'escort', scoreLimit: VIP_DOWNS });
    expect(r.extract).toEqual(MAPS.highline.teams[STOPPERS].base);
    const vip = r.players.find(p => p.id === r.vip)!;
    expect(vip.team).toBe(ESCORTS);
    expect(vip.id).not.toBe(r.you);
  });

  it('gives the VIP double health, and chooses another red bot when he leaves', () => {
    const { room, red, vip } = setup({ bots: 4 });
    const first = vip();
    const hp = kitOf(first.info.role, room.world.def).hp;
    expect(room.kit(first).hp).toBe(hp * VIP_HP);
    expect(first.state.hp).toBe(hp * VIP_HP);
    room.disconnect(first.conn);
    room.tick();
    const next = vip();
    // The room may give the bot that fills the place the id it freed: another player all the same.
    expect(next).not.toBe(first);
    expect(room.players()).not.toContain(first);
    expect(next.bot && next.info.team).toBe(ESCORTS);
    expect(roster(red).vip).toBe(next.info.id);
  });

  it('walks the VIP on with a mate within 6 m, and stops him, crouched, without one', () => {
    const { room, vip, me, away } = setup();
    const v = vip();
    const from = { ...v.state };
    // His escort at his side, the others far.
    const walk = () => {
      away(me().info.id);
      Object.assign(me().state, { x: v.state.x + 2, y: v.state.y, z: v.state.z, vx: 0, vz: 0 });
    };
    for (let k = 0; k < TICK_HZ; k++) {
      walk();
      room.tick();
    }
    const went = Math.hypot(v.state.x - from.x, v.state.z - from.z);
    expect(went).toBeGreaterThan(1);
    // Alone: he stops where he is.
    away();
    ticks(room, TICK_HZ / 2);
    const stood = { ...v.state };
    for (let k = 0; k < TICK_HZ; k++) {
      away();
      Object.assign(me().state, { x: v.state.x + ESCORT_R + 1, y: v.state.y, z: v.state.z });
      room.tick();
    }
    expect(Math.hypot(v.state.x - stood.x, v.state.z - stood.z)).toBeLessThan(0.05);
    expect(v.state.mode).toBe(MODE.CROUCH);
  });

  it('ends the match won by red once the VIP is at the extraction', () => {
    const { room, red, vip, end } = setup();
    const [x, y, z] = MAPS.highline.teams[STOPPERS].base;
    Object.assign(vip().state, { x: x + 1, y, z, vx: 0, vz: 0 });
    room.tick();
    expect(end(red)).toMatchObject({ t: 'end', win: ESCORTS });
    expect((end(red) as { score: number[] }).score[0]).toBe(100);
  });

  it('ends the match won by blue at the VIP’s third down', () => {
    const { room, red, vip, end } = setup();
    for (let k = 0; k < VIP_DOWNS; k++) {
      expect(end(red)).toBeUndefined();
      room.harm(vip(), 100);
      ticks(room, DOWN_TICKS + 2);
    }
    expect(end(red)).toMatchObject({ t: 'end', score: [0, VIP_DOWNS], win: STOPPERS });
  });

  it('gives blue the match when the clock runs out', () => {
    const { room, red, away, end } = setup({ timeLimit: 1 });
    away();
    ticks(room, TICK_HZ + 1);
    expect(end(red)).toMatchObject({ t: 'end', win: STOPPERS });
  });

  it('keeps the VIP’s progress across a down and brings him back on his route', () => {
    const { room, red, vip, away } = setup();
    const route = room.ctf.vip!.route;
    // Corner by corner: his progress counts no further than ROUTE_AHEAD past what he had.
    for (const [x, y, z] of route.points.slice(1, 5)) {
      away();
      Object.assign(vip().state, { x, y, z, vx: 0, vz: 0 });
      ticks(room, SNAP_EVERY);
    }
    const done = snap(red).score[0];
    expect(done).toBe(Math.floor((100 * route.along[4]) / route.length));
    room.harm(vip(), 100);
    for (let k = 0; k < DOWN_TICKS + 2; k++) {
      away();
      room.tick();
    }
    ticks(room, SNAP_EVERY);
    expect(vip().state.down).toBe(0);
    expect(snap(red).score).toEqual([done, 1]);
    // Back at the last corner he got past (the fourth, or the third by a rounding of his
    // progress at the fourth), not at a spawn.
    const spot = room.ctf.vip!.spot();
    expect(route.points.slice(3, 5)).toContain(spot);
    expect(Math.hypot(vip().state.x - spot[0], vip().state.z - spot[2])).toBeLessThan(0.5);
  });
});
