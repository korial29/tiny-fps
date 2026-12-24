// The landing's bunker guns on the shots page (Fly.gun, src/client/assault/gunpost.ts): the gun of
// bunker `k` turned `aim` degrees off its seat (yaw to the left, pitch up), `heat` of the way to
// overheating, manned by the page's runner when `man` (round its pivot, his hands on its grips,
// his own eye behind its slot in first person), else drooping in its seat.
import { GUN_COOL, GUN_FIRE, GUN_HEAT, GUN_RANGE } from '../src/shared/assault/data';
import * as guns from '../src/shared/assault/gun';
import type { AssaultDef } from '../src/shared/assault/types';
import { NOBODY } from '../src/shared/types';
import type { AssaultState, PlayerState } from '../src/shared/types';
import type { World } from '../src/shared/world';
import type { Seat } from '../src/shared/assault/types';
import { EYE } from '../src/shared/constants/core';
import { createGunPost } from '../src/client/assault/gunpost';
import type { Shake } from '../src/client/assault/shake';
import type { Tracer } from '../src/client/beams/types';
import { TRAIL } from '../src/client/combat/balls';
import { basis } from '../src/client/mesh';
import type { Vec3 } from '../src/client/mesh';
import * as arms from '../src/shared/constants/guns';
import type { Pieces } from '../src/client/render/store';
import type { Out } from '../src/client/verts';
import { st } from './shots/state';
import type { Fly } from './shots-types';

const { gunSpot } = guns;
/** A ref older than the nests (--ref) has the bunkers' guns only, and no gunsOf(). */
const gunsOf = (def: AssaultDef) =>
  'gunsOf' in guns
    ? guns.gunsOf(def)
    : def.bunkers.map(({ gun, door }, of) => ({ of, gun, door, nest: false }));

/** The guns' bolt and its speed: a ref from before 2026-12-24 has the vehicles'. */
const [KIND, SPEED] =
  'GUN_BOLT' in arms ? [arms.GUN_BOLT, arms.GUN_BOLT_SPEED] : [arms['BOLT'], arms['BOLT_SPEED']];

type Gun = NonNullable<Fly['gun']>;

/**
 * The gunner as drawn (rider.ts), where the tree has it; a tree from before (the placeholder gun)
 * leaves him at the gun's place with his weapon, his eye his own.
 */
const rider = Object.values(
  import.meta.glob<{
    gunEye: (seat: Seat, yaw: number, pitch: number) => Vec3;
    mounted: (p: PlayerState, k: number, seat: Seat, warmth?: number) => PlayerState;
  }>('../src/client/assault/gun/rider.ts', { eager: true }),
)[0];

/** A played camera's aim (Fly.gun.play) at the page's clock, degrees. */
const playedAt = (keys: [number, number, number][]): number[] => {
  const t = st.elapsed;
  const i = keys.findIndex(k => k[0] > t);
  if (i < 1) {
    return keys.at(i)!.slice(1);
  }
  const [a, b] = [keys[i - 1], keys[i]];
  const u = (t - a[0]) / (b[0] - a[0]);
  return [1, 2].map(j => a[j] + (b[j] - a[j]) * u * u * (3 - 2 * u));
};
/** The gun's heat: the camera's own, or its burst's so far, cooling after it (assault/gun.ts heatUp()). */
const heatOf = ({ heat = 0, play }: Gun): number => {
  if (!play) {
    return heat * GUN_HEAT;
  }
  const [from, to] = play.burst;
  const t = st.elapsed;
  const up = Math.max(0, Math.min(t, to) - from) / GUN_FIRE;
  return Math.round(GUN_HEAT * Math.max(0, up - Math.max(0, t - to) / GUN_COOL));
};

export const createGunShots = (world: World) => {
  const def = world.def.assault;
  const post = def && createGunPost(document.createElement('div'), world);
  // A nest's camera against a ref with none: the bunker's gun.
  const seatOf = (g: Gun) => (gunsOf(def!)[g.k] ?? gunsOf(def!)[0]).gun;
  /** The cradle's yaw and pitch, radians. */
  const lookOf = (g: Gun): [number, number] => {
    const [ay, ap] = (g.play ? playedAt(g.play.aim) : (g.aim ?? [0, 0])).map(
      d => (d * Math.PI) / 180,
    );
    return [seatOf(g)[3] + ay, ap];
  };
  const stateOf = (g: Gun, id: number): AssaultState => ({
    round: 1,
    attack: 0,
    t: 0,
    bunkers: def!.bunkers.map(() => ({ held: 0, fallen: false })),
    guns: gunsOf(def!).map((_, k) => ({
      gunner: g.man && k === g.k ? id : NOBODY,
      heat: k === g.k ? heatOf(g) : 0,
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
  /** The guns' kick at the page's clock (assault/shake.ts), once a frame; a tree from before has none. */
  let kicked = -1;
  let bolts: { from: Vec3; d: Vec3; s: number }[] = [];
  let jolt: Shake | undefined;
  const kick = (g: Gun, id: number) => {
    if (st.now < kicked) {
      bolts = [];
    }
    if (post && kicked !== st.now) {
      kicked = st.now;
      const held = { k: g.k, heat: heatOf(g), hot: false };
      jolt = (post as Partial<typeof post>).shake?.(held, stateOf(g, id), st.dt, 0);
    }
    return jolt;
  };
  return {
    /** The burst's flashes and bolts on `tracer`, after kick() (assault/muzzle.ts): the bolts as the host flies them. */
    fire(tracer: Tracer, g: Gun, me: PlayerState) {
      const p = post as Partial<typeof post>;
      if (!g.play || !p?.fire) {
        return;
      }
      tracer.update(st.dt);
      const [yaw, pitch] = lookOf(g);
      p.fire(tracer, [{ ...me, yaw, pitch }], stateOf(g, me.id));
      const [, , d] = basis(yaw, pitch);
      const tip = tracer.guns.get(me.id);
      if (tip && jolt?.shot) {
        bolts.push({ from: tip, d, s: 0 });
      }
      bolts = bolts.filter(b => (b.s += SPEED * st.dt) < GUN_RANGE);
      tracer.orbs(
        bolts.map(b => ({
          p: b.from.map((v, i) => v + b.d[i] * b.s) as Vec3,
          d: b.d,
          tail: Math.min(b.s, TRAIL),
          power: KIND,
        })),
      );
    },
    /** The own gun's kick, for his own eyes. */
    kick,
    /** The runner at the gun's place, his look on its aim (as the room's sit() puts him). */
    seat(me: PlayerState, g: Gun) {
      const [yaw, pitch] = lookOf(g);
      Object.assign(me, gunSpot(seatOf(g)), { yaw, pitch, vx: 0, vy: 0, vz: 0 });
    },
    /** The runner as drawn on the gun. */
    drawn: (me: PlayerState, g: Gun) => rider?.mounted(me, g.k, seatOf(g), heatOf(g)) ?? me,
    /** His own eye on the gun, and his look. */
    eye(g: Gun): [Vec3, number, number] {
      const [yaw, pitch] = lookOf(g);
      const seat = seatOf(g);
      const own = gunSpot(seat);
      return [rider?.gunEye(seat, yaw, pitch) ?? [own.x, own.y + EYE, own.z], yaw, pitch];
    },
    /** The guns, the held one turned to its gunner: Renderer.frame()'s `more`. */
    more: (g: Gun, eye: () => Vec3, me: PlayerState | undefined) => (v: Out, pieces: Pieces) => {
      kick(g, me?.id ?? NOBODY);
      post?.draw(v, eye(), me && g.man ? [me] : [], stateOf(g, me?.id ?? NOBODY), pieces);
    },
  };
};
