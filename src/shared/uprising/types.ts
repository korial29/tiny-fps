// The places and the state of an uprising (Rules.uprising, docs/UPRISING.md): what the insurgent
// city's map (revolt/) gives to the rules and the bots. Types, shared by the map, the room and the client.
import type { Weak, Vec3 } from '../infiltration/types';
import type { Spawn } from '../world';
import type { WeakWire } from '../weak/state';

/** A rebels' transmitter: while it is up, the rebels of its quarter come back. */
export interface Relay {
  /** The box the player breaks with melee blows; its middle is the relay's place. */
  box: Weak;
  /** The top of its mast, whose red light is seen over the roofs. */
  mast: Vec3;
  /** Where its rebels come in, out of sight of the ways to the relay: REBELS_EACH at least. */
  spawns: Spawn[];
  /** Posts on the floor and on the roofs round it, each held by one rebel: REBELS_EACH at least. */
  posts: Spawn[];
}

export interface RevoltDef {
  /** The player's garrison: where he starts and comes back after a death. */
  start: Spawn;
  /** Three, in no order. */
  relays: Relay[];
  /** The gate of the leader's hall, on the square: shut until the last relay falls. Never broken by blows. */
  gate: Weak;
  /** The leader's place in his hall, then the place on the square he comes out to. */
  leader: Spawn;
  square: Vec3;
}

/** What a snapshot carries of an uprising. */
export interface RevoltState {
  /** Lives left, the one played counted. */
  lives: number;
  /** The relays in RevoltDef.relays order, then the gate. */
  weak: WeakWire[];
}
