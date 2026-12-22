// The landing's bunker guns on the shots page (Fly.gun, src/client/assault/gunpost.ts): the gun of
// bunker `k` turned `aim` degrees off its seat (yaw to the left, pitch up), `heat` of the way to
// overheating, manned by the page's runner when `man` (round its pivot, his hands on its grips,
// his own eye behind its slot in first person), else drooping in its seat.
import { GUN_HEAT } from '../src/shared/assault/data';
import * as guns from '../src/shared/assault/gun';
import type { AssaultDef } from '../src/shared/assault/types';
import { NOBODY } from '../src/shared/types';
import type { AssaultState, PlayerState } from '../src/shared/types';
import type { World } from '../src/shared/world';
import type { Seat } from '../src/shared/assault/types';
import { EYE } from '../src/shared/constants/core';
import { createGunPost } from '../src/client/assault/gunpost';
import type { Vec3 } from '../src/client/mesh';
import type { Pieces } from '../src/client/render/store';
import type { Out } from '../src/client/verts';
import type { Fly } from './shots-types';

const { gunSpot } = guns;
/** A ref older than the nests (--ref) has the bunkers' guns only, and no gunsOf(). */
const gunsOf = (def: AssaultDef) =>
  'gunsOf' in guns
    ? guns.gunsOf(def)
    : def.bunkers.map(({ gun, door }, of) => ({ of, gun, door, nest: false }));

type Gun = NonNullable<Fly['gun']>;

/**
 * The gunner as drawn (rider.ts), where the tree has it; a tree from before (the placeholder gun)
 * leaves him at the gun's place with his weapon, his eye his own.
 */
const rider = Object.values(
  import.meta.glob<{
    gunEye: (seat: Seat, yaw: number, pitch: number) => Vec3;
    mounted: (p: PlayerState, k: number, seat: Seat) => PlayerState;
  }>('../src/client/assault/gun/rider.ts', { eager: true }),
)[0];

export const createGunShots = (world: World) => {
  const def = world.def.assault;
  const post = def && createGunPost(document.createElement('div'), world);
  // A nest's camera against a ref with none: the bunker's gun.
  const seatOf = (g: Gun) => (gunsOf(def!)[g.k] ?? gunsOf(def!)[0]).gun;
  /** The cradle's yaw and pitch, radians. */
  const lookOf = (g: Gun): [number, number] => {
    const [ay, ap] = (g.aim ?? [0, 0]).map(d => (d * Math.PI) / 180);
    return [seatOf(g)[3] + ay, ap];
  };
  const stateOf = (g: Gun, id: number): AssaultState => ({
    round: 1,
    attack: 0,
    t: 0,
    bunkers: def!.bunkers.map(() => ({ held: 0, fallen: false })),
    guns: gunsOf(def!).map((_, k) => ({
      gunner: g.man && k === g.k ? id : NOBODY,
      heat: k === g.k ? (g.heat ?? 0) * GUN_HEAT : 0,
      hot: false,
    })),
    lanes: [],
    shells: [],
    locked: true,
    summit: 0,
    first: -1,
    firstFell: 0,
    owed: false,
  });
  return {
    /** The runner at the gun's place, his look on its aim (as the room's sit() puts him). */
    seat(me: PlayerState, g: Gun) {
      const [yaw, pitch] = lookOf(g);
      Object.assign(me, gunSpot(seatOf(g)), { yaw, pitch, vx: 0, vy: 0, vz: 0 });
    },
    /** The runner as drawn on the gun. */
    drawn: (me: PlayerState, g: Gun) => rider?.mounted(me, g.k, seatOf(g)) ?? me,
    /** His own eye on the gun, and his look. */
    eye(g: Gun): [Vec3, number, number] {
      const [yaw, pitch] = lookOf(g);
      const seat = seatOf(g);
      const own = gunSpot(seat);
      return [rider?.gunEye(seat, yaw, pitch) ?? [own.x, own.y + EYE, own.z], yaw, pitch];
    },
    /** The guns, the held one turned to its gunner: Renderer.frame()'s `more`. */
    more: (g: Gun, eye: () => Vec3, me: PlayerState | undefined) => (v: Out, pieces: Pieces) =>
      post?.draw(v, eye(), me && g.man ? [me] : [], stateOf(g, me?.id ?? NOBODY), pieces),
  };
};
