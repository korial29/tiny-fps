// The places of an infiltration (Rules.infiltration, docs/INFILTRATION.md): what the fort's map
// (fort/) gives to the rules, the guards and the officer. Types alone, shared by the map, the room
// and the bots.
import type { Spawn, Vec3 } from '../world';

/** A guard's round: feet on the floor in order, walked in a loop; one point is a post he stands at. */
export interface Round {
  points: Vec3[];
  /** The yaw he watches along at a one-point post. Absent: the way he walks. */
  yaw?: number;
}

/** One way into the fort. */
export interface Entry {
  name: 'gate' | 'breach' | 'sewer' | 'roofs';
  /** Outside, on the floor in front of it, and inside, on the floor behind it. */
  from: Vec3;
  to: Vec3;
}

export interface FortDef {
  /** Where the player starts and comes back after a death: outside, out of every guard's sight. */
  start: Spawn;
  entries: Entry[];
  /** The officer's places in the calm, one drawn by the match's seed. */
  posts: Spawn[];
  /** Where he shuts himself in during an alarm, with his two bodyguards. */
  shelter: Vec3;
  /** At least 12 rounds: the seed draws 8 of them, one a guard. */
  rounds: Round[];
}
