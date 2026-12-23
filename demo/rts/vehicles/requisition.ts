// The vehicles' part of the requisition screen (the user, 2026-12-22), after the squads' (2026-12-23):
// the kinds for sale in the squads' own style and density, from the same points as the squads.
import type { Force, Shop } from '../../../src/shared/tactics/force';
import { MAX_VEHICLES } from '../../../src/shared/tactics/vehicles/data';
import { canAddVehicle } from '../../../src/shared/tactics/vehicles/shop';
import { carFace } from './icons';
import type { CarArt } from './pictures';

/**
 * The vehicles `cars` (kinds) beside `force`, in the squads' own parts: a card with its count
 * between a − and a +, then a place for each that may be had, a cross on each one taken (`fresh`:
 * the one just added). Nothing where the shop sells none.
 */
export const carsHtml = (
  force: Force,
  cars: readonly number[],
  shop: Shop,
  art: CarArt = () => undefined,
  fresh = false,
): string => {
  if (!shop.vehicles) {
    return '';
  }
  const cards = shop.vehicles
    .map((v, k) => {
      const n = cars.filter(c => c === k).length;
      const can = canAddVehicle(force, cars, k, shop);
      return (
        `<div class="card${can ? '' : ' off'}"><div class="add" data-car="${k}">${carFace(k, art)}<b>${v.name}</b>` +
        `<small>${v.about} Its crew of ${v.crew} is included.</small></div>` +
        `<div class="step"><button data-park="${k}" title="Remove one" ${n ? '' : 'disabled'}>−</button>` +
        `<span><b>${n}</b> × ${v.cost} points</span>` +
        `<button data-car="${k}" title="Add one" ${can ? '' : 'disabled'}>+</button></div></div>`
      );
    })
    .join('');
  const places = Array.from({ length: MAX_VEHICLES }, (_, k) => {
    const v = cars[k] === undefined ? undefined : shop.vehicles![cars[k]];
    return v
      ? `<div class="slot${fresh && k === cars.length - 1 ? ' new' : ''}">${carFace(cars[k], art)}<div><b>${v.name}</b><small>crew of ${v.crew}</small></div>` +
          `<button data-unpark="${k}" title="Remove">✕</button></div>`
      : `<div class="slot empty">free place</div>`;
  }).join('');
  return `<h2>Vehicles<span>${cars.length} / ${MAX_VEHICLES} beside the squads</span></h2><div class="row motor">${cards}${places}</div>`;
};
