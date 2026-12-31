// The places of the caves, the conquest's first level (Rules.escape, docs/CAVES.md): what the map gives
// to its rules, the brood's bots and the page. Types, shared by the map, the room and the page.
import type { Weak } from '../infiltration/types';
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
  /** `first`, `second`: the class's weapons; `third`: one more, there from when the guards' chief is alone (CavesWire.offered); `ammo`, `health`: a pack's worth, once. */
  kind: 'first' | 'second' | 'third' | 'ammo' | 'health';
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
  kind: 'xeno' | 'crawler' | 'zombie' | 'guard';
  /** How many come in all, each from the next lair, `every` seconds apart. */
  count: number;
  every: number;
  lairs: Lair[];
  /** The first of them is their chief, who holds his place while one of the others stands and fights last (PlayerInfo.chief, room/caves/chief.ts). */
  chief?: true;
  /** The guards alone, who are all there from the start (room/caves/guards.ts): how many of the chief's men attack first. Absent: all. */
  first?: number;
  /** The ground they fight on and do not leave, their chief at its centre: what is done to them from outside does nothing (room/caves/ward.ts). */
  arena?: Arena;
}

/** An open ground: its centre, and metres from there to its edge, east and west then north and south. */
export interface Arena {
  at: Vec3;
  r: readonly [x: number, z: number];
}

/** A pack that lies on open ground, no body by it, and is back a while after it was taken (data.ts BACK_IN). */
export interface Supply {
  kind: 'ammo' | 'health';
  at: Vec3;
}

/**
 * A wall of eggs across a part's way on (the user, 2026-12-29: "a wall of eggs to destroy, the way behind it. Once they
 * are destroyed, no enemy is left in the room"): the next part is shut while one stands; the brood dies with the last.
 */
export interface EggWall {
  part: Part;
  /** The box across the way, solid to bodies while an egg stands (2 m high or more, 0.6 m thick or more): nobody goes by between two. */
  gate: Zone;
  /** Each egg's own box, `egg` of the world's weak spots (weak/): it stops bodies, shots and sight until it bursts. */
  eggs: Weak[];
}

/** A scene played before him in the level, once. */
export interface SceneDef {
  /** `latched`: a crawler takes a marine's head and he rises; `ceiling`: xenomorphs cross the ceiling; `threat`: the Dictator's guards are in his way; `escape`: their chief, beaten, gets away; `leave`: the ship takes him. No zone starts the last two. */
  kind: 'latched' | 'ceiling' | 'threat' | 'escape' | 'leave';
  part: Part;
  on: Zone;
  /** Where its actors go, in order: the marine then the crawler's way, or the xenomorphs' way. */
  path: Vec3[];
  /** Where the camera stands and looks for a cinematic. Absent: he keeps his eyes and his hands. */
  camera?: { at: Vec3; to: Vec3 };
  /** The rock comes down behind him as it starts, and stays (rockfall.ts). */
  seals?: true;
  /** Where a death puts him back once it has played, in place of his part's. */
  back?: Spawn;
}

export interface CavesDef {
  /** One for each PART, in its order. */
  parts: PartDef[];
  finds: Find[];
  /** Those of a fight, which come back; SUPPLIES_MOST at most (protocol/caves.ts). */
  supplies?: Supply[];
  ambushes: Ambush[];
  scenes: SceneDef[];
  /** The eggs across the nest's way out. Absent in the tests' caves. */
  wall?: EggWall;
  /** The evacuation ship in the clearing: the middle of its soles, its yaw (0: its nose to -z), a quarter turn's. Solid as ship.ts has it. */
  ship: { at: Vec3; yaw: number };
  /** Where the ship's radio call reaches him, in the ASCENT, once: in the canyon, the sky it comes down from before him (land.ts). */
  call: Zone;
  /** The ship's bay, up its ramp: he wins by stepping into it in the ASCENT, once the ramp is down. */
  exit: Zone;
}
