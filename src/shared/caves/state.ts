// How far he is in the caves (docs/CAVES.md), kept in the World as the weak spots are (weak/state.ts): his
// own steps move it on (step.ts), on the host and in his page's prediction alike, and the snapshot has the host's.
// Read by world.ts build(): no import of world.ts at run time here.
import type { Body } from '../physics/collision';
import { NOBODY } from '../types';
import type { PlayerState } from '../types';
import { BLOWS } from '../weak/data';
import type { WeakState, WeakWire } from '../weak/state';
import type { Spawn, WorldDef } from '../world';
import type { Duel } from './chief/state';
import { PART } from './types';
import type { CavesDef, Part, Zone } from './types';

/** What a snapshot carries of it (Snapshot.caves). */
export interface CavesWire {
  part: Part;
  /** The weapons found (data.ts FOUND). */
  found: number;
  /** The packs taken this life: a bit for each of CavesDef.finds, by its place. */
  taken: number;
  /** The ticks before each of CavesDef.supplies is there again, in its order: 0, it is. */
  gone: readonly number[];
  /** The ambushes over: a bit for each of CavesDef.ambushes, by its place. */
  done: number;
  /** The health each egg of CavesDef.wall has lost, in its order: BLOWS.egg (weak/data.ts), it is gone. None without a wall. */
  eggs: readonly number[];
  /** His own side has called him to the ship (CavesDef.call), once a match. */
  called: boolean;
  /** The ticks since then and since the last of the guards fell (beaten()), data.ts LAND.LONG at most: the ship comes down by them (land.ts), 0 while it is not on its way. */
  came: number;
  /** The rock has come down behind him (rockfall.ts), once a match. */
  fell: boolean;
  /** His last man down, the guards' chief is alone: the `third` of the finds is there to be taken. Until his next death. */
  offered: boolean;
  /** The scene that plays, its place in CavesDef.scenes, and the ticks it has; -1 for none. */
  scene: number;
  t: number;
  /** The one of the brood about to drop on him off the ceiling, NOBODY for none, and the ticks before it does (data.ts ALOFT.WARN). */
  diver: number;
  dive: number;
  /** The chief of the guards, his men down, while he comes at him: his bar and his special attacks (chief/). Absent, he does not. */
  chief?: Duel;
}

export interface CavesState extends Omit<CavesWire, 'eggs' | 'chief' | 'gone'> {
  /** Its own: his steps count it down (step.ts). */
  gone: number[];
  readonly def: CavesDef;
  /** The eggs of CavesDef.wall as the world has them (World.weak). */
  readonly wall: readonly WeakState[];
  /** His spawns so far, for the host to see him come back. */
  returns: number;
  /** The host's: where a scene has him come back from now on (SceneDef.back). */
  back?: Spawn;
}

/** A new world's, at the first part with nothing found; undefined on every other map. */
export const cavesOf = (def: WorldDef, wall: readonly WeakState[] = []): CavesState | undefined =>
  def.caves && {
    def: def.caves,
    wall,
    part: PART.PIT,
    found: 0,
    taken: 0,
    gone: (def.caves.supplies ?? []).map(() => 0),
    done: 0,
    called: false,
    came: 0,
    fell: false,
    offered: false,
    scene: -1,
    t: 0,
    diver: NOBODY,
    dive: 0,
    returns: 0,
  };

/** The caves of a world as a snapshot has them, but the eggs: they are the world's (weak/ takeWeak(), eggsOf()). */
export const takeCaves = (
  s: CavesState | undefined,
  wire: Omit<CavesWire, 'eggs' | 'chief'> | undefined,
): void => {
  if (s && wire) {
    // A copy: his page's steps over again count it down.
    const gone = [...wire.gone];
    const { part, found, taken, done, called, came, fell, offered, scene, t, diver, dive } = wire;
    Object.assign(s, { part, found, taken, gone, done, called, came, fell, offered });
    Object.assign(s, { scene, t, diver, dive });
  }
};

/** A snapshot's eggs as the world's weak spots. */
export const eggsOf = (wire: CavesWire | undefined): WeakWire[] | undefined =>
  wire?.eggs.map(blows => ({ blows, open: blows >= BLOWS.egg }));

/** Whether an egg of the wall still stands: the world's, or as a snapshot has them. */
export const walled = (s: Pick<CavesState, 'wall'>): boolean => s.wall.some(e => !e.open);
export const uncleared = ({ eggs }: Pick<CavesWire, 'eggs'>): boolean =>
  eggs.some(n => n < BLOWS.egg);

/** Bit `i` of the mask `m`, and `m` with it. */
export const has = (m: number, i: number): boolean => ((m >>> i) & 1) === 1;
export const plus = (m: number, i: number): number => (m | (1 << i)) >>> 0;

/** Whether his feet are in `z`. */
export const inZone = ({ min, max }: Zone, { x, y, z }: Pick<PlayerState, 'x' | 'y' | 'z'>) =>
  x >= min[0] && x <= max[0] && y >= min[1] && y <= max[1] && z >= min[2] && z <= max[2];

/** Whether part `k` is shut: the wall of eggs stands in a part before it. */
export const shut = (s: CavesState, k: number): boolean =>
  !!s.def.wall && s.def.wall.part < k && walled(s);

/** Whether the Dictator's guards in his way are all beaten, their chief gone: the ship comes from then on (land.ts). */
export const beaten = (s: Pick<CavesState, 'def' | 'done'>): boolean =>
  s.def.ambushes.every((a, i) => a.kind !== 'guard' || has(s.done, i));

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

const gates = new WeakMap<CavesDef, readonly Body[]>();
const NONE: readonly Body[] = [];

/** What stands across the way while the wall of eggs does (EggWall.gate): a step's bodies, the host's and his page's. */
export const gatesOf = (s: CavesState | undefined): readonly Body[] => {
  if (!s?.def.wall || !walled(s)) {
    return NONE;
  }
  let all = gates.get(s.def);
  if (!all) {
    gates.set(s.def, (all = [bodyOf(s.def.wall.gate)]));
  }
  return all;
};
