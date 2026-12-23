// The vehicles' shared types: a side's vehicle as the tactics hold it, and the orders one takes.
import type { Vec3 } from '../../nav';

/** An order a seat gives one of its vehicles (createTactics().vehicleOrder()), as a room may receive it. */
export type VehicleOrder =
  /** Go to `at`: the jeep parks there, the plane holds over it. */
  | { kind: 'move'; at: Vec3 }
  /** Round `at`: the plane alone. */
  | { kind: 'patrol'; at: Vec3 }
  /** Go for enemy `foe`, a fighter or a vehicle's driver, one this seat sees through the fog. */
  | { kind: 'attack'; foe: number }
  /** Where it is, firing at what it sees; stopped, a plane holds its fire; back to its spot, a plane landing on it. */
  | { kind: 'hold' | 'stop' | 'retreat' };

/** What a vehicle was told: `at` where that takes it (a foe's last known place). */
export interface VehicleCommand {
  kind: VehicleOrder['kind'];
  at?: Vec3;
  foe?: number;
}

/** None yet, on its way (`due`), on the field, or destroyed: a jeep to be bought again. */
export type VehicleState = 'none' | 'due' | 'up' | 'lost';

export interface Vehicle {
  team: number;
  /** Its place in its side, its key for orders: 0 or 1 a jeep, LAST the plane (data.ts). */
  slot: number;
  /** JEEP or PLANE (data.ts VEHICLE_KINDS). */
  kind: number;
  state: VehicleState;
  /** Its place in Room.rovers and in every snapshot, for good. */
  index: number;
  /** Its crew's ids: the driver or the pilot, then the jeep's gunner. */
  crew: number[];
  /** The tick it arrives. */
  due: number;
  command: VehicleCommand;
}

/** A side's last chance come (chance.ts): its plane, and the squad brought back with it, its place in its side's and its kind (Squad.type). */
export interface LastChance {
  team: number;
  squad?: { n: number; type: number };
}
