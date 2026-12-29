// Whose ship brings each side's reinforcements (#1221): the faction of its class (the user,
// 2026-12-29), marine Terran, hunter Krigare, ninja Hyoko. A side whose army mixes classes (SHOP,
// the plain Battle's and a server's) has the Terran transport. The Terrans' meshes come with the
// tactics' chunk; the others' load on demand, a faction's only when a side of the match has it.
import { shipOf as terran } from '../../../src/client/dropship/model';
import type { Ship } from '../../../src/client/dropship/fleet';
import type { Kinds } from '../../../src/shared/tactics/data';
import { twice } from '../../../src/shared/twice';
import { FACTION_OF_ROLE, HYOKO, KRIGARE, TERRAN } from '../voice-lines';
import type { Faction } from '../voice-lines';

/** A faction's ship at a level of detail in a team's colour (fleet.ts fleetOf()). */
export type ShipOf = (lod: number, team: number) => Ship;
export type Loaders = Record<typeof HYOKO | typeof KRIGARE, () => Promise<{ shipOf: ShipOf }>>;

const LOADERS: Loaders = {
  [HYOKO]: () => twice(() => import('../../../src/client/dropship/hyoko/model')),
  [KRIGARE]: () => twice(() => import('../../../src/client/dropship/krigare/model')),
};

/** The faction of a side that buys `kinds`: its one class's, the Terrans' when they mix classes. */
export const factionOf = (kinds: Kinds): Faction => {
  const roles = new Set(kinds.map(k => k.role));
  return (roles.size === 1 ? FACTION_OF_ROLE.get(kinds[0].role) : undefined) ?? TERRAN;
};

/** The ships of a match: our side buys `mine`, the enemy `foe`. */
export const createFleets = (mine: Kinds, foe: Kinds, load: Loaders = LOADERS) => {
  const [us, them] = [factionOf(mine), factionOf(foe)];
  const loaded = new Map<Faction, ShipOf>([[TERRAN, terran]]);
  const ready = Promise.all(
    [...new Set([us, them])].map(async f => {
      if (f === TERRAN) {
        return;
      }
      try {
        loaded.set(f, (await load[f]()).shipOf);
      } catch (e) {
        // Its drops come in the Terran ship.
        console.error(e);
      }
    }),
  );
  return {
    /** The ship of `team`'s drops, `our` our team: the Terran one while its own has not come. */
    shipOf: (team: number, our: number): ShipOf => loaded.get(team === our ? us : them) ?? terran,
    /**
     * Once the factions' meshes have come, a build for each ship the two sides can show, `our` our
     * team: each side's in its colour, at both levels of detail, to run ahead in idle time.
     */
    async warmups(our: number): Promise<(() => Ship)[]> {
      await ready;
      return [
        [us, our],
        [them, 1 - our],
      ].flatMap(([f, team]) => {
        const shipOf = loaded.get(f as Faction);
        return shipOf ? [0, 2].map(lod => () => shipOf(lod, team)) : [];
      });
    },
  };
};
