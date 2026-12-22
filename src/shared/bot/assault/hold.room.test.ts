// The landing's bots at their post on Landfall: a defender with no foe about walks his bunker's zone,
// and one in a fight does not strafe into a wall for good. Three stood for 10 s and more on the clifftop
// in the bench's matches (2026-12-22).
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../../constants/core';
import { gy } from '../../beachhead/ground';
import { Room } from '../../room';
import type { Player } from '../../room/shared';
import { join } from '../../../../test/room';
import type { Sight } from '../types';
import type { AssaultSight } from '.';
import { PINNED } from './data';

const landing = (bots: number) => {
  const room = new Room({ mode: 'assault', bots, map: 'landfall' });
  join(room, 'me');
  const all = () => [...room['peers'].values()] as Player[];
  return { room, all, a: room.ctf.assault! };
};

describe('a defender at his post', () => {
  it('walks from spot to spot, never 10 s within a metre of one place', () => {
    const { room, all, a } = landing(11);
    const last = new Map<Player, { x: number; z: number; k: number }>();
    let longest = 0;
    let holds = 0;
    for (let k = 0; k < 90 * TICK_HZ; k++) {
      all()
        .filter(p => !p.bot || p.info.team === a.attack)
        .forEach(p => (p.state.down = 999));
      room.tick();
      for (const p of all().filter(q => q.bot && q.info.team !== a.attack)) {
        const [{ x, z }, o] = [p.state, last.get(p)];
        if (p.bot!.view().why !== 'bunker' || !o || Math.hypot(x - o.x, z - o.z) > 1) {
          last.set(p, { x, z, k });
        } else {
          longest = Math.max(longest, k - o.k);
        }
        holds += +(p.bot!.view().why === 'bunker');
      }
    }
    expect(holds).toBeGreaterThan(60 * TICK_HZ);
    expect(longest / TICK_HZ).toBeLessThan(10);
  }, 60_000);

  it('plans its way to a new spot at once, however near the last one it is', () => {
    const { room, all, a } = landing(5);
    room.tick();
    const p = all().find(q => q.bot)!;
    const bot = p.bot!;
    // Come to its spot in the passage by the south bunker's door: the next is 3 to 4 m off, less than DRIFT.
    Object.assign(p.state, { x: 110.9, y: 30.55, z: 37.4, ground: true });
    [bot['spot'], bot['goal']] = [
      [110.9, 30.6, 37.4],
      [110.9, 30.6, 37.4],
    ];
    const sight = { world: room.world, me: { id: p.info.id, team: p.info.team, state: p.state } };
    const spot = bot['holds'](
      sight as Sight,
      a as unknown as AssaultSight,
      a.def.bunkers[0].zone,
      'bunker',
    );
    expect(spot).not.toEqual([110.9, 30.6, 37.4]);
    expect(bot['goal']).toBeUndefined();
  });

  it('leaves its strafe for its way when a wall holds it', () => {
    const { room, all } = landing(5);
    room.tick();
    const p = all().find(q => q.bot)!;
    const bot = p.bot!;
    const still = { ...p.state, x: 112, y: gy(112, 36), z: 36, vx: 0, vz: 0, ground: true };
    const from = bot['ticks'];
    const keys = Array.from({ length: 2 * PINNED + 4 }, (_, k) => {
      bot['ticks'] = from + k;
      return bot['dodge'](room.world, still);
    });
    expect(keys.some(Boolean)).toBe(true);
    expect(keys.slice(PINNED + 3, 2 * PINNED).every(v => v === 0)).toBe(true);
  });
});
