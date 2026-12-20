// The requisition's maths (Claude's design, 2026-12-20): what a force costs, what may be added to
// it, what a type is bought back for, and the enemy commander's seeded pick. Pure, no DOM
// (force.test.ts); requisition.ts draws the screen on it.
import { BUDGET, ENEMY_FORCES, MAX_SQUADS, REBUY_SHARE, SQUAD_TYPES } from './data';

/** A force: the type (index into SQUAD_TYPES) of each of its squads, in order. */
export type Force = readonly number[];

/** Points a force costs. */
export const costOfForce = (force: Force): number =>
  force.reduce((sum, t) => sum + SQUAD_TYPES[t].cost, 0);

/** Points of the budget a force leaves unspent: they go to the bank at the drop. */
export const leftOf = (force: Force): number => BUDGET - costOfForce(force);

/** Whether a squad of `type` may join `force`: a free slot and the points for it. */
export const canAdd = (force: Force, type: number): boolean =>
  force.length < MAX_SQUADS && SQUAD_TYPES[type].cost <= leftOf(force);

/** The force with a squad of `type` added, or the same force when it cannot be. */
export const withType = (force: Force, type: number): Force =>
  canAdd(force, type) ? [...force, type] : force;

/** The force without the squad in slot `k`. */
export const without = (force: Force, k: number): Force => force.filter((_, i) => i !== k);

/** What buying a wiped squad of `type` back costs: REBUY_SHARE of its price, rounded. */
export const rebuyOf = (type: number): number => Math.round(SQUAD_TYPES[type].cost * REBUY_SHARE);

/** Whether `force` may be deployed: 1 to MAX_SQUADS squads of known types within the budget. */
export const valid = (force: Force): boolean =>
  force.length >= 1 &&
  force.length <= MAX_SQUADS &&
  force.every(t => Number.isInteger(t) && t >= 0 && t < SQUAD_TYPES.length) &&
  leftOf(force) >= 0;

/** The enemy commander's force for match `seed`: one of ENEMY_FORCES, the same each time for a seed. */
export const enemyForce = (seed: number): Force => {
  // A mulberry32 step: a seed's first draw, spread over the list.
  let z = (seed + 0x6d2b79f5) | 0;
  z = Math.imul(z ^ (z >>> 15), z | 1);
  z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
  const r = ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  return ENEMY_FORCES[Math.floor(r * ENEMY_FORCES.length)];
};
