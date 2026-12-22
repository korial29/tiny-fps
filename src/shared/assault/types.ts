// The landing's places on its map (mode 'assault', docs/ASSAULT.md, the user, 2026-12-19): the
// barges' lanes, the two bunkers and their guns, the summit, the defenders' rear and the band the
// shells fall in. Types only, so the map (its level design) and the rules (the room) build apart.

type Vec3 = [number, number, number];

/** A point and a heading: x, y (up), z in metres, yaw in radians (zero faces -z). */
export type Seat = [x: number, y: number, z: number, yaw: number];

/** A zone held by standing in it: its foot and its radius sideways, in metres. */
export interface HoldZone {
  at: Vec3;
  r: number;
}

/** One landing barge's lane: where it sets out at sea and where it grounds, bow first. */
export interface BargeLane {
  from: Vec3;
  to: Vec3;
}

/** One bunker: the zone the attackers hold to take it, and its laser machine gun's mount. */
export interface BunkerDef {
  zone: HoldZone;
  /** The gunner's seat: the gun's pivot and the middle of its arc. */
  gun: Seat;
  /**
   * The way in to the gun, on the ground: a point outside its back door, from which the gunner's
   * place is a straight walk. The bots go by it (bot/assault/): the mesh's way over the berm ends
   * on the roof.
   */
  door: Vec3;
  /**
   * The attackers' forward spawn once the bunker fell: seats inside it and behind it, facing up the
   * hill, where the dead come back at each wave in place of the barges (room/assault.ts).
   */
  forward: Seat[];
}

/**
 * One run of barbed wire (the user, 2026-12-22: "barbed wire, so that the attackers do not get into
 * the bunker too easily"): a straight strip on the ground from `a` to `b` (each a point on the
 * ground), `half` m either side of that line and `high` m over the ground between them. No box: a
 * body goes into it, held back and cut (WIRE_* in data.ts), and the bots walk round it.
 */
export interface WireRun {
  a: Vec3;
  b: Vec3;
  half: number;
  high: number;
}

/**
 * One more machine gun out of the casemates (the user, 2026-12-22: "add 2 machine guns"): an open
 * nest on the clifftop. It goes with bunker `of` (its index): its defenders' while that bunker
 * holds, the attackers' once it fell.
 */
export interface NestDef {
  of: number;
  /** The gunner's seat, as BunkerDef.gun. */
  gun: Seat;
  /** The way in to the gun, on the ground: a point from which the gunner's place is a straight walk, as BunkerDef.door. */
  door: Vec3;
}

/** The landing's places. */
export interface AssaultDef {
  barges: BargeLane[];
  bunkers: BunkerDef[];
  /** The command post: the last zone, locked while every bunker holds. */
  summit: HoldZone;
  /** The defenders' spawns, behind the crest, out of sight of the beach. */
  rear: Seat[];
  /**
   * The attack's ways up the hill, one a gully: a point on the ground just past the seawall's gap
   * that faces it. The attackers' bots spread over them (bot/assault/).
   */
  gullies: Vec3[];
  /** The band the shells fall in, x0, z0, x1, z1: the beach and the slope's foot. */
  shells: [x0: number, z0: number, x1: number, z1: number];
  /**
   * The hollows of the ground a runner shelters in, x, z and radius: the shell holes in the sand (the
   * user, 2026-12-22: no random shell falls where there is cover). They have no brush, so the shells'
   * draw takes them from here (shells.ts). Absent: none.
   */
  hollows?: readonly (readonly [x: number, z: number, r: number])[];
  /** The open machine gun nests, beside the bunkers' guns. Absent: none. */
  nests?: readonly NestDef[];
  /** The barbed wire round the bunkers. Absent: none. */
  wires?: readonly WireRun[];
}
