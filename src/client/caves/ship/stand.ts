// The ship that waits for him in the clearing (docs/CAVES.md, The way out): his faction's alone, fetched and built a
// part at a time once the caves are drawn, long before he sees it; its ramp down, its rotors turning.
import type { CavesDef } from '../../../shared/caves/types';
import { ROLE } from '../../../shared/kit';
import type { Vec3 } from '../../mesh';
import type { RackSet } from '../../render/props';
import type { Pieces } from '../../render/store';
import { drive } from '../../render/tasks';
import { loadShips } from './load';
import { SPIN } from './flight.data';
import type { Berth, Motion } from './index';
import type { StoredShip, layShip } from './pieces';

/** Whose ship by the own class's racks (render/props.ts rackSetOf()); the Terrans' when nobody plays. */
const roleOf = (set: RackSet | undefined) =>
  set === 'hunter' ? ROLE.HUNTER : set === 'ninja' ? ROLE.NINJA : ROLE.MARINE;
/** It is in sight from the last way's end on alone: over this height, past this x. */
const SEEN = { x: -9, y: 33.6 } as const;

/** The ships in the store, by role: the store keeps them from one match to the next. */
const ships = new Map<number, Promise<void>>();
const stored = new Map<number, StoredShip & { lay: typeof layShip }>();

/** Fetches and builds the ship of `role`; done once it may be drawn. */
export const readyShip = (role: number): Promise<void> => {
  let p = ships.get(role);
  if (!p) {
    p = loadShips().then(async kit => {
      const ship = await drive(kit.buildShip(role));
      stored.set(role, { ...kit.storeShip(role, ship), lay: kit.layShip });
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

/** What draws it, made once a match: nothing while it is `flown`. */
export const createStand =
  (berth: CavesDef['ship']) =>
  (pieces: Pieces, eye: Vec3, t: number, set?: RackSet, flown = false) => {
    const role = (whose = roleOf(set));
    void readyShip(role);
    const ship = stored.get(role);
    if (ship && !flown && eye[1] > SEEN.y && eye[0] > SEEN.x) {
      ship.lay(pieces, ship, berth, { ramp: 1, turns: SPIN.idle * t });
    }
  };
