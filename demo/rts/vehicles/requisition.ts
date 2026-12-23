// The vehicles' part of the requisition screen (the user, 2026-12-22), after the squads' (2026-12-23):
// the kinds for sale, each with its count between a − and a +, from the same points as the squads.
import type { Force, Shop } from '../../../src/shared/tactics/force';
import { MAX_VEHICLES } from '../../../src/shared/tactics/vehicles/data';
import { canAddVehicle } from '../../../src/shared/tactics/vehicles/shop';
import { iconOf } from './icons';

/** The vehicles `cars` (kinds) beside `force`: nothing where the shop sells none. */
export const carsHtml = (force: Force, cars: readonly number[], shop: Shop): string => {
  if (!shop.vehicles) {
    return '';
  }
  const cards = shop.vehicles
    .map((v, k) => {
      const n = cars.filter(c => c === k).length;
      const can = canAddVehicle(force, cars, k, shop);
      return (
        `<div class="card${can ? '' : ' off'}"><div class="add" data-car="${k}">${iconOf(k)}<b>${v.name}</b>` +
        `<small>${v.about} Its crew of ${v.crew} is included.</small></div>` +
        `<div class="step"><button data-park="${k}" title="Remove one" ${n ? '' : 'disabled'}>−</button>` +
        `<span><b>${n}</b> × ${v.cost} points</span>` +
        `<button data-car="${k}" title="Add one" ${can ? '' : 'disabled'}>+</button></div></div>`
      );
    })
    .join('');
  return `<h2>Vehicles<span>${cars.length} / ${MAX_VEHICLES} beside the squads</span></h2><div class="row">${cards}</div>`;
};
