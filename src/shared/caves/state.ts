// How far he is in the caves (docs/CAVES.md), kept in the World as the weak spots are (weak/state.ts): his
// own steps move it on (step.ts), on the host and in his page's prediction alike, and the snapshot has the host's.
// Read by world.ts build(): no import of world.ts at run time here.
import type { Body } from '../physics/collision';
import { NOBODY } from '../types';
import type { PlayerState } from '../types';
import type { WorldDef } from '../world';
import { PART } from './types';
import type { CavesDef, Part, Zone } from './types';

/** What a snapshot carries of it (Snapshot.caves). */
export interface CavesWire {
  part: Part;
  /** The weapons found (data.ts FOUND). */
  found: number;
  /** The packs taken this life: a bit for each of CavesDef.finds, by its place. */
  taken: number;
  /** The ambushes over: a bit for each of CavesDef.ambushes, by its place. */
  done: number;
  /** One that holds the way on (Ambush.hold) is under way. */
  held: boolean;
  /** His own side has called him to the ship (CavesDef.call), once a match. */
  called: boolean;
  /** The ticks since then, data.ts LAND.LONG at most: the ship comes down by them (land.ts). */
  came: number;
  /** The scene that plays, its place in CavesDef.scenes, and the ticks it has; -1 for none. */
  scene: number;
  t: number;
  /** The one of the brood about to drop on him off the ceiling, NOBODY for none, and the ticks before it does (data.ts ALOFT.WARN). */
  diver: number;
  dive: number;
}

export interface CavesState extends CavesWire {
  readonly def: CavesDef;
  /** His spawns so far, for the host to see him come back. */
  returns: number;
}

/** A new world's, at the first part with nothing found; undefined on every other map. */
export const cavesOf = (def: WorldDef): CavesState | undefined =>
  def.caves && {
    def: def.caves,
    part: PART.PIT,
    found: 0,
    taken: 0,
    done: 0,
    held: false,
    called: false,
    came: 0,
    scene: -1,
    t: 0,
    diver: NOBODY,
    dive: 0,
    returns: 0,
  };

/** The caves of a world as a snapshot has them. */
export const takeCaves = (s: CavesState | undefined, wire: CavesWire | undefined): void => {
  if (s && wire) {
    const { part, found, taken, done, held, called, came, scene, t, diver, dive } = wire;
    Object.assign(s, { part, found, taken, done, held, called, came, scene, t, diver, dive });
  }
};

/** Bit `i` of the mask `m`, and `m` with it. */
export const has = (m: number, i: number): boolean => ((m >>> i) & 1) === 1;
export const plus = (m: number, i: number): number => (m | (1 << i)) >>> 0;

/** Whether his feet are in `z`. */
export const inZone = ({ min, max }: Zone, { x, y, z }: Pick<PlayerState, 'x' | 'y' | 'z'>) =>
  x >= min[0] && x <= max[0] && y >= min[1] && y <= max[1] && z >= min[2] && z <= max[2];

/** Whether part `k` is shut: an ambush that holds the way is not over in a part before it. */
export const shut = ({ def, done }: CavesState, k: number): boolean =>
  def.ambushes.some((a, i) => !!a.hold && a.part < k && !has(done, i));

/** Whether a cinematic holds the world still: his page draws it, and no step of his counts. */
export const frozen = (s: CavesState | undefined): boolean =>
  !!s && s.scene >= 0 && !!s.def.scenes[s.scene]?.camera;

/** Whether he is aboard: the ship leaves with him, or has (`leave`). */
export const boarded = (s: CavesState | undefined): boolean =>
  !!s && s.def.scenes[s.scene]?.kind === 'leave';

/** A gate's box as a body, along its longer side. */
const bodyOf = ({ min, max }: Zone): Body => {
  const [w, d] = [max[0] - min[0], max[2] - min[2]];
  const r = Math.min(w, d) / 2;
  const [x, z] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
  const [u, v] = [w / 2 - r, d / 2 - r];
  return {
    a: [x - u, min[1], z - v],
    b: [x + u, min[1], z + v],
    r,
    h: max[1] - min[1],
  };
};

const gates = new WeakMap<CavesDef, (Body | undefined)[]>();
const NONE: readonly Body[] = [];

/** What stands across the way while its ambush is not over (Ambush.gate): a step's bodies, the host's and his page's. */
export const gatesOf = (s: CavesState | undefined): readonly Body[] => {
  if (!s) {
    return NONE;
  }
  let all = gates.get(s.def);
  if (!all) {
    gates.set(s.def, (all = s.def.ambushes.map(a => a.gate && bodyOf(a.gate))));
  }
  return all.filter((b, i): b is Body => !!b && !has(s.done, i));
};
