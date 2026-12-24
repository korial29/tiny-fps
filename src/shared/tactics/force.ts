// A side's force and what it costs (Claude's design, 2026-12-20). Since the user's 2026-12-24 nobody
// picks one: a side starts small (vehicles/shop.ts startOf()) and builds during the match; a force
// given is for the tests and the camera harness. Pure, no DOM (vehicles/shop.test.ts).
import { BUDGET, SQUAD_TYPES } from './data';
import type { Kinds } from './data';
import type { VehicleKind } from './vehicles/data';

/** A force: the kind (index into its side's Kinds, SQUAD_TYPES by default) of each of its squads, in order. */
export type Force = readonly number[];

/** What a side buys with: its budget and its kinds. */
export interface Shop {
  budget: number;
  kinds: Kinds;
  /** The vehicles it may buy too (vehicles/shop.ts stocked()): none on a map without motor pools. */
  vehicles?: readonly VehicleKind[];
}
/** The demo's: BUDGET points over SQUAD_TYPES, each side's. */
export const SHOP: Shop = { budget: BUDGET, kinds: SQUAD_TYPES };

/** Points a force costs. */
export const costOfForce = (force: Force, kinds: Kinds = SQUAD_TYPES): number =>
  force.reduce((sum, t) => sum + kinds[t].cost, 0);

/** The dearest of `kinds`: what the AI commander keeps in the bank beside a jeep's price (vehicles/ai.ts), for its next squad. */
export const reserveOf = (kinds: Kinds): number => Math.max(...kinds.map(t => t.cost));
