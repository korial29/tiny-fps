import { describe, expect, it } from 'vitest';
import { Room } from '../room';
import { join } from '../../../test/bot';
import type { Kinds } from './data';
import { landingOf } from './reinforce';
import { createTactics } from './tactics';
import type { TacticsSetup } from './setup';

/** One class for every kind (a Terran army): three marine squads told apart by their loadout. */
const TERRAN: Kinds = [
  { name: 'Rifles', role: 0, size: 4, cost: 80, about: '', rank: 2, weapons: ['pistol', 'rifle'] },
  { name: 'Shotguns', role: 0, size: 3, cost: 60, about: '', rank: 5, weapons: ['flak'] },
  { name: 'Rails', role: 0, size: 4, cost: 110, about: '', rank: 6, weapons: ['rail'] },
];

const setUp = (o: TacticsSetup, force?: number[]) => {
  const room = new Room({ map: 'highline', bots: 24, maxPlayers: 24, botSkill: 4 });
  join(room, 'hero');
  const t = createTactics(room, 'highline', 7, o);
  t.setup(room.players().find(p => !p.bot)!.info.id, force);
  return { room, t };
};

describe('what a match is played with', () => {
  it('fields one class in every kind, each kind with its own loadout', () => {
    const { room, t } = setUp({ mine: { budget: 300, kinds: TERRAN } }, [0, 1, 2]);
    const mine = t.squads().filter(s => s.team === t.team());
    expect(mine.map(s => s.role)).toEqual([0, 0, 0]);
    expect(mine.map(s => t.kindOf(s).name)).toEqual(['Rifles', 'Shotguns', 'Rails']);
    const state = (id: number) => room.players().find(p => p.info.id === id)!.state;
    const [rifles, shotguns, rails] = mine.map(s => s.ids.map(state));
    // Each weapon's count: -1 for one not carried.
    const has = (p: (typeof rifles)[number]) => [p.rifle ?? -1, p.flak ?? -1, p.rail ?? -1];
    expect(rifles.map(p => has(p).map(n => n >= 0))).toEqual(
      rifles.map(() => [true, false, false]),
    );
    expect(shotguns.map(p => has(p).map(n => n >= 0))).toEqual(
      shotguns.map(() => [false, true, false]),
    );
    expect(rails.map(p => has(p).map(n => n >= 0))).toEqual(rails.map(() => [false, false, true]));
    // The rank's armour comes with the kind's rank: the helmet at 2, the chest plate at 5.
    expect([rifles[0].armor, shotguns[0].armor]).toEqual([1, 2]);
  });

  it('gives each side its budget, and the enemy the force it is told', () => {
    const { t } = setUp(
      {
        mine: { budget: 500, kinds: TERRAN },
        foe: { budget: 200, kinds: TERRAN },
        forces: [undefined, [1]],
      },
      [2],
    );
    const foe = 1 - t.team();
    expect(t.forces()[foe]).toEqual([1]);
    expect(t.bank()[t.team()]).toBe(500 - 110);
    expect(t.bank()[foe]).toBe(200 - 60);
  });

  it('lets the defender start on the point nearest its landing zone, the others neutral', () => {
    const { room, t } = setUp({ defend: true });
    const team = t.team();
    const zone = landingOf(room.world, team);
    const d = (at: number[]) => Math.hypot(at[0] - zone[0], at[2] - zone[2]);
    const near = [...t.points()].sort((a, b) => d(a.at) - d(b.at))[0];
    expect(near.owner).toBe(team);
    expect(Math.abs(near.bar)).toBe(1);
    expect(
      t
        .points()
        .filter(p => p !== near)
        .every(p => p.owner === -1),
    ).toBe(true);
    expect(
      setUp({})
        .t.points()
        .every(p => p.owner === -1),
    ).toBe(true);
  });
});
