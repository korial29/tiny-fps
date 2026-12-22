// The landing's bots through the room on Landfall (bot/assault/, room/bots.ts): a bot-only round
// of a few minutes, the human out of play. The attackers leave the barges for the beach (past the
// shore), a
// defender mans a bunker's gun, and no bot stands still more than STILL seconds off a barge or a gun.
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../../constants/core';
import { FRAME } from '../../beachhead/frame';
import { gunsOf } from '../../assault/gun';
import { Room } from '../../room';
import type { Player } from '../../room/shared';
import { join } from '../../../../test/room';

/** Seconds played, and the seconds a free bot may stand within a metre of one place. */
const PLAYED = 150;
const STILL = 10;

describe('the landing’s bots: the room', () => {
  it('land, man the guns and keep moving', () => {
    const room = new Room({ mode: 'assault', bots: 9, map: 'landfall' });
    join(room, 'me');
    const peers = () => [...room['peers'].values()] as Player[];
    const still = new Map<number, { x: number; z: number; t: number }>();
    const landed = new Set<number>();
    const gunners = new Set<number>();
    let stuck = 0;
    for (let k = 0; k < PLAYED * TICK_HZ; k++) {
      // The human stays out of play.
      peers().find(p => !p.bot)!.state.down = 999;
      room.tick();
      const a = room.ctf.assault!;
      for (const p of peers()) {
        const id = p.info.id;
        if (!p.bot) {
          continue;
        }
        const gun = a.guns.findIndex(g => g.by === id);
        if (gun >= 0 && p.info.team !== a.attack && !a.fallen[gunsOf(a.def)[gun].of]) {
          gunners.add(id);
        }
        if (
          p.info.team === a.attack &&
          !a.aboard.has(id) &&
          !p.state.down &&
          p.state.x > FRAME.shore
        ) {
          landed.add(id);
        }
        const free = !p.state.down && !a.aboard.has(id) && gun < 0;
        const was = still.get(id);
        if (!free || !was || Math.hypot(p.state.x - was.x, p.state.z - was.z) > 1) {
          still.set(id, { x: p.state.x, z: p.state.z, t: k });
        } else if (k - was.t === STILL * TICK_HZ) {
          stuck++;
        }
      }
    }
    expect(landed.size).toBeGreaterThanOrEqual(3);
    expect(gunners.size).toBeGreaterThanOrEqual(1);
    expect(stuck).toBe(0);
  }, 60_000);
});
