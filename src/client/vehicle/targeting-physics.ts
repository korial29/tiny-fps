import { BOLT_SPEED } from '../../shared/constants/guns';
import { girthOf, tallOf } from '../../shared/survival/crawler/body';
import { cylinder } from '../../shared/plasma';
import { aimOf } from '../../shared/rover/guns';
import { homeOf } from '../../shared/rover/park';
import { struck } from '../../shared/rover/hits';
import { SHIP, SHIP_GUNS } from '../../shared/ship/constants';
import { point } from '../../shared/ship/axes';
import { MODE, NOBODY } from '../../shared/types';
import type { Rover } from '../../shared/types';
import { hidden, ray } from '../../shared/world';

// Keep the vehicle HUD chunk from splitting core simulation code into another initial download.
export const targetingPhysics = {
  BOLT_SPEED,
  range: SHIP.GUN_RANGE,
  MODE,
  NOBODY,
  aimOf,
  cylinder,
  girthOf,
  tallOf,
  homeOf,
  hidden,
  ray,
  struck,
  // The port and starboard guns share the same height and forward offset.
  muzzleOf: (ship: Rover) => point(ship, 0, SHIP_GUNS[0][1], SHIP_GUNS[0][2]),
};
