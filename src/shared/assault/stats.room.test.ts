// The bench's numbers of a landing (test/landing-stats.ts), on rounds played by hand: the attackers'
// deaths by their cause and their place, their way from the ramp to the cliff's foot, the rounds.
import { describe, expect, it } from 'vitest';
import { landingStats, placeOf } from '../../../test/landing-stats';
import { LANDING, NESTED } from '../../../test/assault';
import { join, ticks } from '../../../test/room';
import { Room } from '../room';
import { FRAG } from '../protocol/text';
import { TICK_HZ } from '../constants/core';
import { LEAD_TICKS, RUN_TICKS, roundTicks } from '.';
import { LEAD } from './data';

describe('the landing’s bench', () => {
  it('tells the beach, the cliff and the top by the map’s own places', () => {
    const def = { ...LANDING, bunkers: LANDING.bunkers.map(b => ({ ...b })) };
    def.bunkers.forEach(b => (b.gun = [20, 31.4, b.gun[2], b.gun[3]]));
    expect(placeOf(def, { x: -20, y: 1 })).toBe('beach');
    expect(placeOf(def, { x: 5, y: 12 })).toBe('cliff');
    expect(placeOf(def, { x: 15, y: 30 })).toBe('top');
  });

  it('counts a round: deaths by cause, the way over the beach, what fell and when', () => {
    const room = new Room({ mode: 'assault', bots: 0 }, NESTED);
    const [red, blue] = ['r', 'b'].map(n => room['peers'].get(join(room, n))!);
    const stats = landingStats(room)!;
    const run = (n: number) => {
      for (let k = 0; k < n; k++) {
        ticks(room, 1);
        stats.tick();
      }
    };
    const a = room.ctf.assault!;
    run(1);
    [a.shots, a.last] = [1, Infinity];
    run(LEAD_TICKS + RUN_TICKS + 10);
    // Off the ramp, then at the cliff's foot three seconds later.
    Object.assign(red.state, { x: -30, y: 1 });
    run(3 * TICK_HZ);
    Object.assign(red.state, { x: 1, y: 1 });
    run(1);
    const down = (...how: [typeof blue | undefined, number?]) => {
      red.state.down = 0;
      room.harm(red, 100, ...how);
    };
    a.guns[3].by = blue.info.id;
    Object.assign(blue.state, { x: 20, y: 1, z: 42 });
    run(1);
    down(blue, FRAG.GUN);
    a.guns[3].by = 255;
    down(undefined, FRAG.NADE);
    red.wire = 60;
    down(undefined);
    a.fallen[0] = true;
    run(1);
    a.t = roundTicks() - 1;
    run(2);
    const { rounds } = stats.report();
    expect(rounds[0]).toMatchObject({
      round: 1,
      attack: 0,
      ended: true,
      summitAt: null,
      deaths: 3,
      by: { bunkerGun: 0, nestGun: 1, shell: 1, wire: 1, other: 0 },
      landed: 1,
      crossed: 1,
    });
    expect(rounds[0].crossing).toBeCloseTo(3, 0);
    // Told from the round's first tick, the first barges' longer run in it.
    expect(rounds[0].bunkerAt).toBeGreaterThan(LEAD + 9);
    expect(rounds[1]).toMatchObject({ round: 2, attack: 1, ended: false, deaths: 0 });
  });
});
