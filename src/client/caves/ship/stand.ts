// The ship that waits for him in the clearing (docs/CAVES.md, The way out): his faction's alone, fetched and built
// behind the loading bar (play/match.ts readyShip()). It is nowhere until his side calls him, comes down before him
// (arrival.ts; the user, 2026-12-29), then stands with its ramp down, its rotors turning.
import { CAVES_PLACES } from '../../../shared/caves/places';
import type { CavesWire } from '../../../shared/caves/state';
import type { CavesDef } from '../../../shared/caves/types';
import { ROLE } from '../../../shared/kit';
import type { Vec3 } from '../../mesh';
import type { RackSet } from '../../render/props';
import type { Pieces } from '../../render/store';
import { drive } from '../../render/tasks';
import type { Out } from '../../verts';
import { arriveAt, createSince, washOf } from './arrival';
import { loadShips } from './load';
import { seenFrom } from './flight';
import type { Berth, Motion } from './index';
import type { StoredShip, layShip } from './pieces';

/** Whose ship by the own class's racks (render/props.ts rackSetOf()); the Terrans' when nobody plays. */
const roleOf = (set: RackSet | undefined) =>
  set === 'hunter' ? ROLE.HUNTER : set === 'ninja' ? ROLE.NINJA : ROLE.MARINE;
/** It is in sight from the last way's end on alone: over this height, past this x. */
const SEEN = { x: -9, y: 33.6 } as const;

/** The ships in the store, by role: the store keeps them from one match to the next. */
const ships = new Map<number, Promise<void>>();
/** With what its landing blows off the ground, worked out with it: nothing is left for the frame of the call. */
type Ready = StoredShip & { lay: typeof layShip; wash: ReturnType<typeof washOf> };
const stored = new Map<number, Ready>();

/** Fetches and builds the ship of `role`; done once it may be drawn. */
export const readyShip = (role: number): Promise<void> => {
  let p = ships.get(role);
  if (!p) {
    p = loadShips().then(async kit => {
      await kit.loadShip(role);
      const ship = await drive(kit.buildShip(role));
      stored.set(role, {
        ...kit.storeShip(role, ship),
        lay: kit.layShip,
        wash: washOf(CAVES_PLACES.ship, role),
      });
    });
    ships.set(role, p);
  }
  return p;
};

/** Whose the one that waits is: the same leaves with him. */
let whose: number = ROLE.MARINE;
export const whoseShip = (): number => whose;

/** Draws it off its place: the scene `leave` (flight.ts), which plays in its stead. */
export const layFlown = (pieces: Pieces, berth: Berth, motion: Motion): void => {
  const ship = stored.get(whose);
  ship?.lay(pieces, ship, berth, motion);
};

/**
 * What draws it, made once a match, by the last snapshot's caves: nothing until the call, nor while it is `flown`. Without
 * caves (a still picture's) it stands there.
 */
export const createStand = (berth: CavesDef['ship']) => {
  const since = createSince();
  return (
    out: Out,
    pieces: Pieces,
    eye: Vec3,
    t: number,
    now: CavesWire | undefined,
    set?: RackSet,
    flown = false,
  ) => {
    const role = (whose = roleOf(set));
    void readyShip(role);
    const ship = stored.get(role);
    const s = now ? since(now, t) : Infinity;
    if (ship && s !== undefined && !flown && eye[1] > SEEN.y && eye[0] > SEEN.x) {
      const { berth: at, motion } = arriveAt(berth, s, role, t);
      ship.lay(pieces, ship, seenFrom(eye, at), motion);
      ship.wash(out, eye, s);
    }
  };
};
