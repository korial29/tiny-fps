// Where a vehicle of the tactics' frame stands, as the view, the controls and the radar read it
// (vehicles, the user, 2026-12-22). The frame's `at` is where its order takes it, so its place is
// read from its driver's body, seated in it; an enemy's frame `at` is its own place (its orders
// are his). No DOM.
import type { Vec3 } from '../../../src/shared/nav';
import type { TacticsVehicle } from '../../../src/shared/protocol/vehicles';
import type { PlayerState } from '../../../src/shared/types';

export const spotOf = (v: TacticsVehicle, alive: (id: number) => PlayerState | undefined): Vec3 => {
  const p = alive(v.driver);
  return p ? [p.x, p.y, p.z] : v.at;
};
