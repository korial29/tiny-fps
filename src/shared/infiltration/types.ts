// The places of an infiltration (Rules.infiltration, docs/INFILTRATION.md): what the fort's map
// (fort/) gives to the rules, the guards and the officer. Types, shared by the map, the room
// and the bots.
import type { WeakWire } from '../weak/state';
import type { Spawn } from '../world';

/** A point of the map: x, y (up), z, in metres. */
export type Vec3 = [number, number, number];

/** A guard's round: feet on the floor in order, walked in a loop; one point is a post he stands at. */
export interface Round {
  points: Vec3[];
  /** The yaw he watches along at a one-point post. Absent: the way he walks. */
  yaw?: number;
  /** Walked whatever the seed: what keeps a way in from being the easy one. */
  always?: true;
}

/** One way into the fort. */
export interface Entry {
  name: 'gate' | 'wall' | 'sewer' | 'window';
  /** Outside, on the floor in front of it, and inside, on the floor behind it. */
  from: Vec3;
  to: Vec3;
}

/** What closes a way in until the player breaks it (docs/INFILTRATION.md, The weak spots). */
export interface Weak {
  /** `egg`: one of the wall of eggs across the caves' nest (caves/wall.ts), no fort's. `relay`, `gate`: an uprising's (uprising/types.ts), which weak/state.ts names. */
  kind: 'wall' | 'window' | 'grate' | 'egg' | 'relay' | 'gate';
  /** The box it fills while closed. */
  min: Vec3;
  max: Vec3;
}

/** A watchtower's searchlight: its pool of light goes back and forth over the ground, and the player must keep out of it. */
export interface Searchlight {
  /** The lamp's head, on its tower. */
  at: Vec3;
  /** Where the middle of the pool goes, on the floor, from the first point to the last and back. */
  sweep: Vec3[];
  /** Metres from the middle of the pool to its edge. */
  r: number;
  /** The sentry's place beside the lamp, and the yaw he watches along. */
  post: Spawn;
}

export interface FortDef {
  /** Where the player starts and comes back after a death: outside, out of every guard's sight. */
  start: Spawn;
  entries: Entry[];
  /** The officer's places in the calm, one drawn by the match's seed. */
  posts: Spawn[];
  /** Where he shuts himself in during an alarm, with his two bodyguards. */
  shelter: Vec3;
  /** At least 12 rounds: the seed draws 8 of them, one a guard, less one a searchlight, the `always` ones first. */
  rounds: Round[];
  /** The watchtowers' searchlights, a sentry each. Absent: none. */
  searchlights?: Searchlight[];
  /** The closed ways in, at most 8. Absent: none. */
  weak?: Weak[];
}

/** How the garrison stands (SneakState.alert). */
export const ALERT = { CALM: 0, SEARCHING: 1, ALARM: 2 } as const;

/** What a snapshot carries of an infiltration (protocol/infiltration.ts): the player's signs. */
export interface SneakState {
  /** ALERT. */
  alert: number;
  /** Lives left, the one played counted. */
  lives: number;
  /** The player has seen the officer: his mark shows from then on. */
  seen: boolean;
  /** The guards' most filled doubt, 0 to 1, and whose it is: -1 for none. */
  doubt: number;
  by: number;
  /** The guards who know he is there, a bit an id (16 at most): no silent kill of those. */
  aware: number;
  /** Each searchlight of FortDef.searchlights (lamps.ts). Absent: the fort has none. */
  lamps?: LampState[];
  /** Each weak spot of FortDef.weak: the melee blows it took and whether it is open (weak/). Absent: the fort has none. */
  weak?: WeakWire[];
}

/** A searchlight: the middle of its pool on the floor, metres (the wire keeps the centimetre), and whether it still shines. */
export interface LampState {
  x: number;
  y: number;
  z: number;
  lit: boolean;
}
