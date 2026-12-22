// The landing's bots through the room on Landfall (bot/assault/, room/bots.ts): a bot-only round
// of a few minutes, the human out of play. The attackers leave the barges for the beach (past the
// shore), a
// defender mans a bunker's gun, and no bot stands still more than STILL seconds off a barge or a gun.
import { describe, expect, it } from 'vitest';
import { TICK_HZ } from '../../constants/core';
import { FRAME } from '../../beachhead/frame';
import { gunsOf } from '../../assault/gun';
import type { Assault } from '../../assault/match';
import { Room } from '../../room';
import type { Player } from '../../room/shared';
import { NOBODY } from '../../types';
import { join } from '../../../../test/room';
import { seenBy } from '.';

/** Seconds played, and the seconds a free bot may stand within a metre of one place. */
const PLAYED = 150;
const STILL = 10;

/** The guns with a gunner, a bit each by gunsOf()'s order. */
const manned = (a: Assault): number =>
  a.guns.reduce((m, g, k) => (g.by === NOBODY ? m : m | (1 << k)), 0);

/**
 * The attackers of `rooms` rooms, one up at a time, over the beach for `secs` seconds each: how many
 * crossed and how many went down there. `cover` false: straight up the gully, by no cover. True: from
 * cover to cover as a careful man goes, off a spot the moment a gun sees him there. The bots of a
 * match wait on in its sight (WAIT_MAX) and seldom cross alone since GUN_HP is 3 (docs/ASSAULT.md).
 */
const lone = (rooms: number, secs: number, cover: boolean): [crossed: number, down: number] => {
  let [crossed, down] = [0, 0];
  for (let n = 0; n < rooms; n++) {
    const room = new Room({ mode: 'assault', bots: 9, map: 'landfall', botSkill: 2 + 2 * n });
    join(room, 'me');
    const all = () => [...room['peers'].values()] as Player[];
    const a = room.ctf.assault!;
    const wall = a.def.gullies[0][0] - 1;
    let on = false;
    for (let k = 0; k < secs * TICK_HZ; k++) {
      const [me] = all().filter(p => !p.bot);
      const reds = all().filter(p => p.bot && p.info.team === a.attack);
      [me, ...reds.slice(1)].forEach(p => (p.state.down = 999));
      const [run] = reds;
      if (run && !cover) {
        Object.assign(run.bot!, { landGoal: () => a.def.gullies[n % a.def.gullies.length] });
      }
      if (run && cover && run.bot!['coverIn']) {
        const { x, y, z } = run.state;
        if (seenBy(room.world, a.def, [x, y, z], manned(a))) {
          // As if he had waited there long enough.
          run.bot!['coverIn'] = 1;
        }
      }
      room.tick();
      if (!run) {
        continue;
      }
      const { x, down: lies } = run.state;
      if (on && (lies || x > wall)) {
        [crossed, down] = lies ? [crossed, down + 1] : [crossed + 1, down];
        on = false;
        run.state.down ||= 90;
      }
      on ||= !lies && x > FRAME.shore && x < 0;
    }
  }
  return [crossed, down];
};

describe('the beach under the guns (the user, 2026-12-22: "the main challenge of the map")', () => {
  it('is death to a man who runs straight up it', () => {
    const [crossed, down] = lone(3, 60, false);
    expect(down).toBeGreaterThanOrEqual(6);
    expect(crossed).toBeLessThanOrEqual(1);
  }, 60_000);

  // Six rooms since the trenches (2026-12-22): three gave 4 landings, too few to tell; over nine, 7 of 10
  // crossed with them and 8 of 11 before.
  it('lets a man through who goes from cover to cover and keeps hidden', () => {
    const [crossed, down] = lone(6, 80, true);
    expect(crossed).toBeGreaterThanOrEqual(down / 2);
    expect(crossed).toBeGreaterThanOrEqual(2);
  }, 60_000);
});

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
