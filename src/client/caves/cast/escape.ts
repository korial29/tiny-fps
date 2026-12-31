// `escape` (docs/CAVES.md "He gets away"; the user, 2026-12-31): the guards' chief, beaten, defies him one last time and teleports
// away. The room's own chief plays it, wherever in the plain the last blow found him; an actor where there is no room.
import type { PlayerState } from '../../../shared/types';
import { floorAt } from '../../../shared/physics/collision';
import { ray } from '../../../shared/world';
import type { World } from '../../../shared/world';
import { isChief } from '../../guards/state';
import type { Vec3 } from '../../mesh';
import type { Runner } from '../../soldier/types';
import { arms } from '../../weapons/kit';
import { castKin } from '../../survival/crawler/kin';
import { CAMERA, ROOM, SEEN, VANISH } from './escape.data';
import { GUARDS, HOST_LOOK, KIN, UP } from './host';
import { PLACES } from './threat';
import type { Act, View } from './types';

type Spot = Pick<PlayerState, 'x' | 'y' | 'z' | 'yaw'>;

/** Whether nothing of the world stands between `a` and `b`. */
const free = (world: World, a: Vec3, b: Vec3): boolean => {
  const d = b.map((v, i) => v - a[i]);
  const far = Math.hypot(...d) || 1;
  return ray(world, a, d.map(v => v / far) as Vec3, far) >= far - 1e-3;
};

/** How far (x, z) is from the line from `a` to `b` on the floor plane. */
const aside = ({ x, z }: Spot, a: Vec3, b: Vec3): number => {
  const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
  const u = ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1);
  const k = Math.max(0, Math.min(1, u));
  return Math.hypot(x - a[0] - k * dx, z - a[2] - k * dz);
};

/** How much of what a place `at` of the camera needs it lacks, `feet` the ground under him: 0, he is in full view and it is clear of all. */
const lacks = (
  world: World,
  at: Vec3,
  chief: Spot,
  feet: number,
  man: Spot | undefined,
): number => {
  const r = ROOM.camera;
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
  const blind = SEEN.flatMap(h =>
    round.filter(to => !free(world, [chief.x, feet + h, chief.z], to)),
  ).length;
  return blind + (man && aside(man, at, [chief.x, feet, chief.z]) < ROOM.man ? 30 : 0);
};

/** The camera on `chief`, the player being `man`: the same for the same places. */
export const seenAt = (world: World, chief: Spot, man?: Spot): View => {
  // The ground under him: the frame may have him in the air still, as the last blow found him.
  const feet = floorAt(world, chief.x, chief.z, chief.y + 0.01);
  const side = man ? Math.atan2(man.x - chief.x, man.z - chief.z) : chief.yaw + Math.PI;
  let [best, least] = [undefined as Vec3 | undefined, Infinity];
  for (const round of CAMERA.round) {
    for (const far of CAMERA.far) {
      const at: Vec3 = [
        chief.x + far * Math.sin(side + round),
        feet + CAMERA.up,
        chief.z + far * Math.cos(side + round),
      ];
      const n = least && lacks(world, at, chief, feet, man);
      if (n < least) {
        [best, least] = [at, n];
      }
    }
  }
  const at = best!;
  const [dx, dy, dz] = [chief.x - at[0], feet + CAMERA.to - at[1], chief.z - at[2]];
  return {
    at,
    yaw: Math.atan2(-dx, -dz),
    pitch: Math.atan2(dy, Math.hypot(dx, dz)),
    roll: 0,
    fov: CAMERA.fov,
  };
};

export const createEscape = (world: World): Act => {
  const book = new Map<number, Runner>();
  const { at, yaw } = PLACES[0];
  let chief: Spot = { x: at[0], y: at[1], z: at[2], yaw };
  let [key, seen] = ['', undefined as View | undefined];
  return {
    view(_, me, others) {
      chief = others?.find(p => isChief(p.id) && !p.down) ?? chief;
      const now = [chief, me].map(p => p && [p.x, p.y, p.z].join()).join();
      if (now !== key || !seen) {
        [key, seen] = [now, seenAt(world, chief, me)];
      }
      return seen;
    },
    self: (_, me) => ({
      ...me,
      yaw: Math.atan2(me.x - chief.x, me.z - chief.z),
      pitch: 0,
    }),
    hides: (t, p) => t >= VANISH && isChief(p.id),
    draw({ v, pieces, t, dt, others }) {
      if (others || t >= VANISH) {
        return;
      }
      if (!book.size) {
        castKin(KIN);
      }
      const { x, y, z, yaw } = chief;
      const id = GUARDS[0];
      const p = { ...UP, id, x, y, z, yaw, blade: true, wield: true, halberd: true, shots: 0 };
      arms.animate(book, [p], dt, world, undefined, [], undefined, new Map([[id, HOST_LOOK]]));
      arms.soldier(v, book.get(id)!, [1, 1, 1], 3, false, false, pieces);
    },
  };
};
