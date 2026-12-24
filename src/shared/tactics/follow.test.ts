import { appendFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../constants/core';
import { Room } from '../room';
import { join } from '../../../test/bot';
import { ordersOf } from './squads';
import type { Squad } from './squads';

type Vec3 = [number, number, number];
const LOG = process.env.FOLLOW_LOG;

/**
 * Seconds until the hero's three followers stand within 8 m of him, sent from `from` while he
 * stands at his spawn (a person who presses nothing): the Tab handover's catch-up on Highline.
 */
const catchUp = (from: Vec3, moves?: Vec3, limit = 90): number => {
  const room = new Room({ map: 'highline', bots: 4, maxPlayers: 4 });
  // A follower who falls off a roof on the way comes back at once at the hero's side, as when the
  // times below were measured: capture the flag's 10 s (respawn/) are not what is timed here.
  room.world.camps = false;
  join(room, 'hero');
  const hero = room.players().find(p => !p.bot)!;
  const mates = room.players().filter(p => p.bot);
  // One side: nobody to fight on the way.
  mates.forEach((p, k) => {
    p.info = { ...p.info, team: hero.info.team };
    Object.assign(p.state, { x: from[0] + k, y: from[1], z: from[2], vx: 0, vy: 0, vz: 0 });
  });
  const sq: Squad = {
    team: hero.info.team,
    n: 0,
    wave: 0,
    type: 0,
    role: 0,
    ids: [hero.info.id, ...mates.map(p => p.info.id)],
    command: { kind: 'follow', lead: hero.info.id },
    aggressive: true,
    formation: 'wedge',
  };
  const alive = (id: number) => room.players().find(p => p.info.id === id)?.state;
  for (let t = 0; t < limit * TICK_HZ; t++) {
    // The hero gone elsewhere at 6 s (he ran off while his squad came): their ways go stale.
    if (moves && t === 6 * TICK_HZ) {
      Object.assign(hero.state, { x: moves[0], y: moves[1], z: moves[2], vx: 0, vy: 0, vz: 0 });
    }
    if (t % 15 === 0) {
      room.orders = ordersOf(room.world, sq, alive, hero.info.id);
    }
    room.tick();
    const h = hero.state;
    if (mates.every(p => Math.hypot(p.state.x - h.x, p.state.z - h.z) < 8)) {
      return t / TICK_HZ;
    }
  }
  return Infinity;
};

describe('the Tab follow', () => {
  it('brings the hero’s squad back to him from the middle and from the far point', () => {
    const times = [
      catchUp([44, 17.2, 120]),
      catchUp([48, 21.2, 66]),
      catchUp([44, 17.2, 120], [48, 21.2, 174]),
      catchUp([48, 21.2, 66], [48, 21.2, 174]),
    ];
    if (LOG) {
      appendFileSync(LOG, `${JSON.stringify(times)}\n`);
    }
    // Measured 2026-12-19: [24.6, 31.6, 18.1, 46.6] s before the quickest way for ordered bots
    // (plan.ts), [23.0, 30.3, 12.1, 17.2] after: on their routes they went on to the hero's old
    // place before turning back.
    expect(times[0]).toBeLessThan(28);
    expect(times[1]).toBeLessThan(35);
    expect(times[2]).toBeLessThan(15);
    expect(times[3]).toBeLessThan(22);
  });
});
