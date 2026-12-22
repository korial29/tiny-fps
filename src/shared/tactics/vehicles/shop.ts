// The vehicles' part of the requisition's maths (the user, 2026-12-22): what a side's vehicles cost
// from the same budget as its squads, and the enemy commander's seeded pick. Only a map with motor
// pools (WorldDef.open) sells any: elsewhere Shop.vehicles is unset. Pure, no DOM (shop.test.ts).
import { GENERATOR_CUT, REBUY_SHARE } from '../data';
import { enemyForce, leftOf, valid } from '../force';
import type { Force, Shop } from '../force';
import type { WorldDef } from '../../world';
import { MAX_VEHICLES, TAKES, VEHICLE_KINDS } from './data';

/** `shop` with the vehicles for sale on `def`: none without motor pools. */
export const stocked = (shop: Shop, def: WorldDef): Shop =>
  def.open?.pools ? { ...shop, vehicles: VEHICLE_KINDS } : shop;

/** Points the vehicles `list` (kinds) cost. */
export const costOfVehicles = (list: readonly number[], shop: Shop): number =>
  list.reduce((sum, k) => sum + (shop.vehicles?.[k]?.cost ?? Infinity), 0);

/** Points of the budget `force` and `vehicles` leave unspent: the bank at the drop. */
export const leftWith = (force: Force, vehicles: readonly number[], shop: Shop): number =>
  leftOf(force, shop) - costOfVehicles(vehicles, shop);

/** Whether a vehicle of `kind` may join them: a free place and the points for it. */
export const canAddVehicle = (
  force: Force,
  vehicles: readonly number[],
  kind: number,
  shop: Shop,
): boolean =>
  vehicles.length < MAX_VEHICLES &&
  (shop.vehicles?.[kind]?.cost ?? Infinity) <= leftWith(force, vehicles, shop);

/** Whether `force` with `vehicles` may be deployed: valid() squads, 2 vehicles at most, within the budget. */
export const validWith = (force: Force, vehicles: readonly number[], shop: Shop): boolean =>
  valid(force, shop) && vehicles.length <= MAX_VEHICLES && leftWith(force, vehicles, shop) >= 0;

/** What a vehicle of `kind` costs during the match: a lost one bought `again` at the squads' share, the generator's cut off. */
export const vehicleCost = (kind: number, shop: Shop, again: boolean, generator: boolean): number =>
  Math.round(
    (shop.vehicles?.[kind]?.cost ?? Infinity) *
      (again ? REBUY_SHARE : 1) *
      (generator ? 1 - GENERATOR_CUT : 1),
  );

/**
 * The enemy commander's requisition for match `seed`: TAKES of the time a vehicle, either kind as
 * often (two AIs draw apart, `team`), with the force the rest of the budget pays (two squads at least), else no vehicle.
 */
export const enemyPick = (
  seed: number,
  shop: Shop,
  team = 0,
): { force: Force; vehicles: number[] } => {
  // Two draws of a multiplicative hash of the seed, apart from enemyForce()'s.
  const r = (k: number) => {
    const z = Math.imul((seed + k + 7 * team) ^ 0x9e3779b9, 0x85ebca6b);
    return (Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 8) / 2 ** 24;
  };
  const kinds = shop.vehicles?.length ?? 0;
  if (kinds && r(1) < TAKES) {
    const kind = Math.floor(r(2) * kinds);
    const rest = { ...shop, budget: shop.budget - shop.vehicles![kind].cost };
    const force = enemyForce(seed, rest);
    if (force.length > 1 && validWith(force, [kind], shop)) {
      return { force, vehicles: [kind] };
    }
  }
  return { force: enemyForce(seed, shop), vehicles: [] };
};
