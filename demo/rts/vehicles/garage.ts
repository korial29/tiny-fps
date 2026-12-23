// What a jeep costs our seat during the match, read from the frame's vehicles as the room's fleet
// reads its own (fleet.ts priceOf()): a lost one bought again at its share, else a new one while a
// place is free. The plane is never for sale. No DOM.
import type { TacticsVehicle } from '../../../src/shared/protocol/vehicles';
import type { Shop } from '../../../src/shared/tactics/force';
import { JEEP, MAX_VEHICLES } from '../../../src/shared/tactics/vehicles/data';
import { vehicleCost } from '../../../src/shared/tactics/vehicles/shop';

/** The price of a jeep for `team`, Infinity with two on the field or on their way. */
export const jeepPrice = (
  vehicles: readonly TacticsVehicle[],
  team: number,
  shop: Shop,
  generator: boolean,
): number => {
  const jeeps = vehicles.filter(v => v.team === team && v.kind === JEEP);
  const again = jeeps.some(v => v.state === 'lost');
  return again || jeeps.length < MAX_VEHICLES
    ? vehicleCost(JEEP, shop, again, generator)
    : Infinity;
};
