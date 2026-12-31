// `escape` (docs/CAVES.md "He gets away"; the user, 2026-12-31): the guards' chief, beaten, defies him one last time and teleports
// away. The room's own chief plays it, wherever in the plain the last blow found him; an actor where there is no room.
import type { PlayerState } from '../../../shared/types';
import { eyeHeight } from '../../../shared/physics';
import { floorAt } from '../../../shared/physics/collision';
import { ray } from '../../../shared/world';
import type { World } from '../../../shared/world';
import { GOING } from '../../guards/data/going';
import { folded, goingLight, tellGoing } from '../../guards/going/state';
import { setParts } from '../../guards/stage';
import type { Part } from '../../guards/stage';
import { isChief } from '../../guards/state';
import { mix } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { FOV_DEG } from '../../render/constants';
import type { Runner } from '../../soldier/types';
import { arms } from '../../weapons/kit';
import { castKin } from '../../survival/crawler/kin';
import { bushesOn } from '../day/bushes';
import { beaten, comesRound } from './beaten';
import { ASIDE, CAMERA, FALLS, RAIL, ROOM, SEEN, STOPS, VANISH } from './escape.data';
import { GUARDS, HOST_LOOK, KIN, UP } from './host';
import { PLACES } from './threat';
import { through } from './track';
import type { Act, View } from './types';

type Spot = Pick<PlayerState, 'x' | 'y' | 'z' | 'yaw'>;
const DEG = 180 / Math.PI;

/** Whether nothing of the world stands between `a` and `b`. */
const free = (world: World, a: Vec3, b: Vec3): boolean => {
  const d = b.map((v, i) => v - a[i]);
  const far = Math.hypot(...d) || 1;
  return ray(world, a, d.map(v => v / far) as Vec3, far) >= far - 1e-3;
};

/** The camera's way: from where round him and how far off (indices of CAMERA), and what it goes round. */
export interface Rail {
  round: number;
  far: number;
  x: number;
  z: number;
  /** The ground under him; the way he faces, radians from +z to +x. */
  feet: number;
  side: number;
}

const placeAt = ({ round, far, x, z, feet, side }: Rail, t: number): Vec3 => {
  const [near, on, up] = through(RAIL, t);
  const turn = CAMERA.round[round];
  const a = side + turn + Math.sign(turn) * on;
  const d = CAMERA.far[far] + (CAMERA.near - CAMERA.far[far]) * near;
  return [x + d * Math.sin(a), feet + up, z + d * Math.cos(a)];
};

/** How much of what the camera needs at `at` it lacks: 0, he is in full view and it is clear of all. */
const lacks = (world: World, at: Vec3, { x, z, feet }: Rail): number => {
  const r = ROOM;
  const round: Vec3[] = [
    at,
    ...([
      [r, 0, 0],
      [-r, 0, 0],
      [0, 0, r],
      [0, 0, -r],
      [0, -r, 0],
      [0, r, 0],
    ].map(o => o.map((v, i) => at[i] + v)) as Vec3[]),
  ];
  return SEEN.flatMap(h => round.filter(to => !free(world, [x, feet + h, z], to))).length;
};

/** What the whole of `rail` lacks, no further once it is `most`; a bush before him is better than a rock, a few leaves better than his profile. */
const blocked = (world: World, rail: Rail, most = Infinity): number => {
  let n = 0;
  for (const t of STOPS) {
    n += n < most ? lacks(world, placeAt(rail, t), rail) : 0;
  }
  const [x, , z] = placeAt(rail, 0);
  const aside = Math.max(0, Math.abs(CAMERA.round[rail.round]) - ASIDE.from) * ASIDE.by;
  return n + Math.min(0.9, bushesOn([rail.x, rail.z], [x, z]) + aside);
};

/** The camera's way round `chief`, who faces `man`: the same for the same places; `was`, kept as long as it is clear, or it would jump. */
export const railOf = (world: World, chief: Spot, man?: Spot, was?: Rail): Rail => {
  const on = {
    ...{ x: chief.x, z: chief.z },
    // The ground under him: the frame may have him in the air still, as the last blow found him.
    feet: floorAt(world, chief.x, chief.z, chief.y + 0.01),
    side: man ? Math.atan2(man.x - chief.x, man.z - chief.z) : chief.yaw + Math.PI,
  };
  if (was) {
    const kept = { ...on, round: was.round, far: was.far };
    if (blocked(world, kept, 1) < 1) {
      return kept;
    }
  }
  let [best, least] = [undefined as Rail | undefined, Infinity];
  for (let round = 0; round < CAMERA.round.length; round++) {
    for (let far = 0; least && far < CAMERA.far.length; far++) {
      const rail = { ...on, round, far };
      const n = blocked(world, rail, least);
      if (n < least) {
        [best, least] = [rail, n];
      }
    }
  }
  return best!;
};

/** What the camera on `rail` sees at `t`. */
export const seenAt = (rail: Rail, t: number): View => {
  const at = placeAt(rail, t);
  const { x, z, feet, side } = rail;
  const [, , up, close] = through(RAIL, t);
  const { whole, face } = CAMERA;
  const [s, c] = [Math.sin(side), Math.cos(side)];
  // His right is to the camera's left.
  const head: Vec3 = [
    x + face.ahead * s - face.aside * c,
    feet + face.up,
    z + face.ahead * c + face.aside * s,
  ];
  const to = mix([x, 0, z], head, close);
  const away = Math.hypot(x - at[0], z - at[2]);
  const [low, high] = [
    -Math.atan2(up, Math.max(0.2, away - whole.before)),
    Math.atan2(whole.tall - up, away),
  ];
  const onFace = Math.atan2(head[1] - at[1], Math.hypot(head[0] - at[0], head[2] - at[2]));
  const wide = (high - low) * DEG + whole.spare - FOV_DEG;
  return {
    at,
    yaw: Math.atan2(at[0] - to[0], at[2] - to[2]),
    pitch: (low + high) / 2 + (onFace - (low + high) / 2) * close,
    roll: 0,
    fov: wide + (face.fov - wide) * close,
  };
};

/** His part at `t`, he being at `p`: at the end he falls in on himself. */
const goes = (t: number, { x, y, z }: Spot, watch?: Vec3): Part => ({
  ...beaten(t, watch),
  folds: folded(t - VANISH),
  heart: [x, y + GOING.heart, z],
});

export const createEscape = (world: World): Act => {
  const book = new Map<number, Runner>();
  const { at, yaw } = PLACES[0];
  let chief: Spot = { x: at[0], y: at[1], z: at[2], yaw };
  let [key, rail] = ['', undefined as Rail | undefined];
  /** How the last blow found him, at `t`. */
  let found: { t: number; yaw: number; y: number; vy: number } | undefined;
  /** The player, as last told. */
  let stood: PlayerState | undefined;
  const look = (me?: PlayerState): Rail => {
    stood = me ?? stood;
    const now = [chief, me].map(p => p && [p.x, p.y, p.z].join()).join();
    if (now !== key || !rail) {
      [key, rail] = [now, railOf(world, chief, me, rail)];
    }
    return rail;
  };
  /** His eyes: on the player's, but into the camera while it has his face, which stands almost between the two. */
  const watch = (t: number, me?: PlayerState): Vec3 | undefined => {
    const on = look(me);
    const { at: lens } = seenAt(on, t);
    const his = me && ([me.x, me.y + eyeHeight(me), me.z] as Vec3);
    return his && Math.abs(CAMERA.round[on.round]) < 1 ? mix(his, lens, through(RAIL, t)[3]) : his;
  };
  /** Where he is, before any camera has been asked for. */
  const standing = () => ({ x: chief.x, z: chief.z, feet: chief.y, side: chief.yaw + Math.PI });
  return {
    view(t, me, others) {
      chief = others?.find(p => isChief(p.id) && !p.down) ?? chief;
      return seenAt(look(me), t);
    },
    direct(t, others, me) {
      const p = others.find(q => isChief(q.id) && !q.down);
      if (!p) {
        return;
      }
      // The frame has him a little behind the last snapshot: from how he is drawn as the scene starts, whatever that is.
      found ??= { t, yaw: p.yaw, y: p.y, vy: Math.min(0, p.vy) };
      const { feet, side } = look(me);
      const since = t - found.t;
      p.yaw = me ? comesRound(found.yaw, side + Math.PI, since) : found.yaw;
      p.y = Math.max(feet, found.y + found.vy * since - (FALLS / 2) * since * since);
      [p.swing, p.charge, p.pitch, p.ground] = [0, 0, 0, true];
      setParts(new Map([[p.id, goes(t, p, watch(t, me))]]));
    },
    // His own body would stand in the camera's way, or his gun at the edge of the frame.
    self: () => undefined,
    hides: (t, p) => t >= VANISH && isChief(p.id),
    light(t) {
      const { x, z, feet, side } = rail ?? standing();
      return goingLight(t - VANISH, x, feet, z, side);
    },
    draw({ v, pieces, t, dt, others }) {
      const { x: at, z: by, feet: on } = rail ?? standing();
      tellGoing(t - VANISH, at, on, by);
      if (others || t >= VANISH) {
        return;
      }
      if (!book.size) {
        castKin(KIN);
      }
      const { x, y, z, yaw } = chief;
      const id = GUARDS[0];
      const p = { ...UP, id, x, y, z, yaw, blade: true, wield: true, halberd: true, shots: 0 };
      const { feet, side } = rail ?? standing();
      const eyes: Vec3 = [x + 3 * Math.sin(side), feet + 1.6, z + 3 * Math.cos(side)];
      setParts(new Map([[id, goes(t, p, stood ? watch(t, stood) : eyes)]]));
      arms.animate(book, [p], dt, world, undefined, [], undefined, new Map([[id, HOST_LOOK]]));
      arms.soldier(v, book.get(id)!, [1, 1, 1], 3, false, false, pieces);
    },
  };
};
