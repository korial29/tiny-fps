// What a side starts a match with, and what its vehicles cost (the user, 2026-12-22 and 24). Only a
// map with motor pools (WorldDef.open) sells any: elsewhere Shop.vehicles is unset. Pure, no DOM
// (shop.test.ts).
import { FIRST, GENERATOR_CUT } from '../data';
import { costOfForce } from '../force';
import type { Force, Shop } from '../force';
import type { WorldDef } from '../../world';
import { AGAIN_SHARE, JEEP, VEHICLE_KINDS } from './data';

/** `shop` with the vehicles for sale on `def`: none without motor pools. */
export const stocked = (shop: Shop, def: WorldDef): Shop =>
  def.open?.pools ? { ...shop, vehicles: VEHICLE_KINDS } : shop;

/** What a side starts with: its squads and its vehicles, by kind. */
export interface Start {
  force: Force;
  vehicles: readonly number[];
}

/**
 * Every side's start, a person's or the AI's (the user, 2026-12-24, as in Dune 2000: no troops picked
 * before the match, they are bought during it): a squad of its kind named FIRST, its cheapest without
 * one, and a jeep where the map has motor pools.
 */
export const startOf = (shop: Shop): Start => {
  const named = shop.kinds.findIndex(k => k.name === FIRST);
  const cheapest = shop.kinds.reduce((k, t, i) => (t.cost < shop.kinds[k].cost ? i : k), 0);
  return { force: [named < 0 ? cheapest : named], vehicles: shop.vehicles ? [JEEP] : [] };
};

/** Points of the budget a start leaves at list price: the bank from the first tick. */
export const leftWith = ({ force, vehicles }: Start, shop: Shop): number =>
  shop.budget -
  costOfForce(force, shop.kinds) -
  vehicles.reduce((sum, k) => sum + (shop.vehicles?.[k]?.cost ?? 0), 0);

/** What a vehicle of `kind` costs during the match: a lost one bought `again` at AGAIN_SHARE, the generator's cut off. */
export const vehicleCost = (kind: number, shop: Shop, again: boolean, generator: boolean): number =>
  Math.round(
    (shop.vehicles?.[kind]?.cost ?? Infinity) *
      (again ? AGAIN_SHARE : 1) *
      (generator ? 1 - GENERATOR_CUT : 1),
  );
