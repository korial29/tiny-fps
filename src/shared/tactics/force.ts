// The requisition's maths (Claude's design, 2026-12-20): what a force costs, what may be added to
// it, what a type is bought back for, and the enemy commander's seeded pick. Pure, no DOM
// (force.test.ts); requisition.ts draws the screen on it.
import { BUDGET, ENEMY_FORCES, MAX_SQUADS, REBUY_SHARE, SMALL_FORCES, SQUAD_TYPES } from './data';
import type { Kinds } from './data';
import type { VehicleKind } from './vehicles/data';

/** A force: the kind (index into its side's Kinds, SQUAD_TYPES by default) of each of its squads, in order. */
export type Force = readonly number[];

/** What a side requisitions with: its budget and the kinds it picks from. */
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

/** Points of the budget a force leaves unspent: they go to the bank at the drop. */
export const leftOf = (force: Force, shop: Shop = SHOP): number =>
  shop.budget - costOfForce(force, shop.kinds);

/** Whether a squad of `type` may join `force`: a free slot and the points for it. */
export const canAdd = (force: Force, type: number, shop: Shop = SHOP): boolean =>
  force.length < MAX_SQUADS && shop.kinds[type].cost <= leftOf(force, shop);

/** The force with a squad of `type` added, or the same force when it cannot be. */
export const withType = (force: Force, type: number, shop: Shop = SHOP): Force =>
  canAdd(force, type, shop) ? [...force, type] : force;

/** The force without the squad in slot `k`. */
export const without = (force: Force, k: number): Force => force.filter((_, i) => i !== k);

/** What buying a wiped squad of `type` back costs: REBUY_SHARE of its price, rounded. */
export const rebuyOf = (type: number, kinds: Kinds = SQUAD_TYPES): number =>
  Math.round(kinds[type].cost * REBUY_SHARE);

/** The dearest rebuy of `kinds`: what a top-up keeps in the bank (commander.ts, data.ts RESERVE). */
export const reserveOf = (kinds: Kinds): number =>
  Math.max(...kinds.map((_, t) => rebuyOf(t, kinds)));

/** Whether `force` may be deployed: 1 to MAX_SQUADS squads of known kinds within the budget. */
export const valid = (force: Force, shop: Shop = SHOP): boolean =>
  force.length >= 1 &&
  force.length <= MAX_SQUADS &&
  force.every(t => Number.isInteger(t) && t >= 0 && t < shop.kinds.length) &&
  leftOf(force, shop) >= 0;

/**
 * The enemy commander's force for match `seed`: one of ENEMY_FORCES the shop allows (all of them
 * with the demo's), else of SMALL_FORCES, the same each time for a seed; with none, as many of the cheapest kind as the
 * budget pays (one at least).
 */
export const enemyForce = (seed: number, shop: Shop = SHOP): Force => {
  // A mulberry32 step: a seed's first draw, spread over the list.
  let z = (seed + 0x6d2b79f5) | 0;
  z = Math.imul(z ^ (z >>> 15), z | 1);
  z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
  const r = ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  const pays = (f: Force) => valid(f, shop);
  const big = ENEMY_FORCES.filter(pays);
  const list = big.length ? big : SMALL_FORCES.filter(pays);
  if (list.length) {
    return list[Math.floor(r * list.length)];
  }
  const cheap = shop.kinds.reduce((k, t, i) => (t.cost < shop.kinds[k].cost ? i : k), 0);
  const n = Math.floor(shop.budget / shop.kinds[cheap].cost);
  return Array.from({ length: Math.max(1, Math.min(MAX_SQUADS, n)) }, () => cheap);
};
