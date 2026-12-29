// The places of the caves, the conquest's first level (Rules.escape, docs/CAVES.md): what the map gives
// to its rules, the brood's bots and the page. Types, shared by the map, the room and the page.
import type { Spawn } from '../world';

/** A point of the map: x, y (up), z, in metres. */
export type Vec3 = [number, number, number];

/** A box his feet are in. */
export interface Zone {
  min: Vec3;
  max: Vec3;
}

/** The parts of the way up, in their order; he only goes forward. */
export const PART = { PIT: 0, TUNNELS: 1, RIVER: 2, CRYSTALS: 3, NEST: 4, ASCENT: 5 } as const;
export type Part = (typeof PART)[keyof typeof PART];

export interface PartDef {
  /** Reached by stepping into it. The first part has none. */
  enter?: Zone;
  /** Where a death puts him back while this part is the current one. */
  back: Spawn;
  /** What the objective's mark points at. */
  goal: Vec3;
}

/** What lies on a dead marine, taken by walking onto it. */
export interface Find {
  /** `first`, `second`: the class's weapons; `ammo`, `health`: a pack's worth, once. */
  kind: 'first' | 'second' | 'ammo' | 'health';
  at: Vec3;
  /** The way his body lies. */
  yaw: number;
}

/** Where one of the brood waits or comes in. */
export interface Lair {
  /** Its feet: on the floor, on the wall or on the ceiling it holds to. */
  at: Vec3;
  yaw: number;
  on: 'floor' | 'wall' | 'ceiling';
}

/** The brood that comes when he steps into `on`, once. */
export interface Ambush {
  part: Part;
  on: Zone;
  kind: 'xeno' | 'crawler' | 'zombie';
  /** How many come in all, each from the next lair, `every` seconds apart. */
  count: number;
  every: number;
  lairs: Lair[];
  /** The way on stays shut until they are all dead. Absent: he may run past them. */
  hold?: true;
  /** With `hold`: the box across the way on, solid until they are all dead (2 m high or more, 0.6 m thick or more). Absent: only the next part waits. */
  gate?: Zone;
}

/** A scene played before him in the level, once. */
export interface SceneDef {
  /** `latched`: a crawler takes a marine's head and he rises; `ceiling`: xenomorphs cross the ceiling. */
  kind: 'latched' | 'ceiling' | 'leave';
  part: Part;
  on: Zone;
  /** Where its actors go, in order: the marine then the crawler's way, or the xenomorphs' way. */
  path: Vec3[];
  /** Where the camera stands and looks for a cinematic. Absent: he keeps his eyes and his hands. */
  camera?: { at: Vec3; to: Vec3 };
}

export interface CavesDef {
  /** One for each PART, in its order. */
  parts: PartDef[];
  finds: Find[];
  ambushes: Ambush[];
  scenes: SceneDef[];
  /** The evacuation ship in the clearing: the middle of its soles, its yaw (0: its nose to -z), a quarter turn's. Solid as ship.ts has it. */
  ship: { at: Vec3; yaw: number };
  /** Where the ship's radio call reaches him, in the ASCENT, once: in the canyon, the sky it comes down from before him (land.ts). */
  call: Zone;
  /** The ship's bay, up its ramp: he wins by stepping into it in the ASCENT, once the ramp is down. */
  exit: Zone;
}
