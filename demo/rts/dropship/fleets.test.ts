import { describe, expect, it, vi } from 'vitest';
import { offensiveOf } from '../../../src/client/conquest/offensive/army';
import * as hyoko from '../../../src/client/dropship/hyoko/model';
import * as krigare from '../../../src/client/dropship/krigare/model';
import * as terran from '../../../src/client/dropship/model';
import { ROLE } from '../../../src/shared/kit';
import { SQUAD_TYPES } from '../../../src/shared/tactics/data';
import { SHOP } from '../../../src/shared/tactics/force';
import { sample } from '../../conquest/sample';
import { socketLink } from '../link/remote';
import { hostLink } from '../link/host';
import { tacticsDef } from '../../../src/shared/tactics/match';
import { HYOKO, KRIGARE, TERRAN } from '../voice-lines';
import { createFleets, factionOf } from './fleets';
import type { Loaders } from './fleets';

const FACTIONS = [
  { role: ROLE.MARINE, name: 'terran', faction: TERRAN, ...terran },
  { role: ROLE.NINJA, name: 'hyoko', faction: HYOKO, ...hyoko },
  { role: ROLE.HUNTER, name: 'krigare', faction: KRIGARE, ...krigare },
];
const of = (role: number) => SQUAD_TYPES.map(k => ({ ...k, role }));
const loaders = () => ({
  [HYOKO]: vi.fn<Loaders[typeof HYOKO]>(() => Promise.resolve(hyoko)),
  [KRIGARE]: vi.fn<Loaders[typeof KRIGARE]>(() => Promise.resolve(krigare)),
});

describe('the faction of a side', () => {
  it.each(FACTIONS)('is its one class’s: role $role', ({ role, faction }) => {
    expect(factionOf(of(role))).toBe(faction);
  });

  it('is the Terrans’ when the army mixes classes', () => {
    expect(factionOf(SQUAD_TYPES)).toBe(TERRAN);
    expect(factionOf(SHOP.kinds)).toBe(TERRAN);
  });

  it.each(FACTIONS)(
    'is each side’s own in a conquest offensive on the page: the $name player',
    ({ name, faction }) => {
      const c = sample('offensive', name).c!;
      const { player, enemy } = offensiveOf(c, 0);
      const link = hostLink({ map: 'highline', player, enemy });
      expect(factionOf(link.shop.kinds)).toBe(faction);
      expect(factionOf(link.foe)).toBe(factionOf(of(c.pending!.enemy!)));
      expect(factionOf(link.foe)).not.toBe(faction);
      link.destroy();
    },
  );

  it('is the Terrans’ for both sides in the plain Battle', () => {
    const link = hostLink({ map: 'highline' });
    expect([factionOf(link.shop.kinds), factionOf(link.foe)]).toEqual([TERRAN, TERRAN]);
    link.destroy();
  });

  it('is the Terrans’ for both commanders on a server’s room', () => {
    const ws = {
      binaryType: 'arraybuffer',
      onopen: null,
      onclose: null,
      onmessage: null,
      send: () => {},
      close: () => {},
    };
    const played = tacticsDef('highline', undefined, undefined, undefined);
    const link = socketLink({ ws, map: 'highline', open: 1, print: 7, played });
    expect([factionOf(link.shop.kinds), factionOf(link.foe)]).toEqual([TERRAN, TERRAN]);
    link.destroy();
  });
});

describe('the ships of a match', () => {
  const cases = FACTIONS.flatMap(a => FACTIONS.map(b => ({ a, b, us: a.role, them: b.role })));

  it.each(cases)(
    'warm exactly what the sides can show: $us against $them',
    async ({ a, b, us, them }) => {
      const load = loaders();
      const fleets = createFleets(of(us), of(them), load);
      for (const our of [0, 1]) {
        const built = (await fleets.warmups(our)).map(w => w());
        const shown = [a.shipOf, b.shipOf].flatMap((shipOf, side) =>
          [0, 2].map(lod => shipOf(lod, side ? 1 - our : our)),
        );
        expect(built).toHaveLength(4);
        built.forEach((ship, k) => expect(ship).toBe(shown[k]));
        expect(fleets.shipOf(our, our)).toBe(a.shipOf);
        expect(fleets.shipOf(1 - our, our)).toBe(b.shipOf);
      }
      for (const f of [HYOKO, KRIGARE] as const) {
        expect(load[f]).toHaveBeenCalledTimes([a.faction, b.faction].includes(f) ? 1 : 0);
      }
    },
  );

  it('send the Terran ship while a faction’s has not come, or never does', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const fleets = createFleets(of(ROLE.HUNTER), of(ROLE.NINJA), {
      ...loaders(),
      [KRIGARE]: () => Promise.reject(new Error('offline')),
    });
    expect(fleets.shipOf(1, 0)).toBe(terran.shipOf);
    await fleets.warmups(0);
    expect(fleets.shipOf(0, 0)).toBe(terran.shipOf);
    expect(fleets.shipOf(1, 0)).toBe(hyoko.shipOf);
    vi.restoreAllMocks();
  });
});
