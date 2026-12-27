// The stab played whole for its test and for tuning: in its killer's eyes and from outside, on any foe.
import { EXEC } from '../../../shared/constants/health';
import type { PlayerState } from '../../../shared/types';
import { hunterPose } from '../../hunter/animation';
import { add, dot, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, RESTS, SKELETON, rest, solve, turn } from '../../rig';
import type { Pose, Quat } from '../../rig';
import { LED } from '../data';
import { createGlory } from '../glory';
import type { View } from '../glory';
import { played, seen } from '../played';
import type { Drawn, Played } from '../played';
import { longOf, ownBlades, seenBlades } from '../steel';
import { TEMPLE } from './temple';
import { STEEL } from './data/touch';

export const FOES = ['marine', 'hunter', 'xeno'] as const;
export type FoeRole = (typeof FOES)[number];
type Solved = ReturnType<typeof solve>;

const player = (o: Partial<PlayerState>) =>
  ({ x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, pitch: 0, hits: 0, ...o }) as PlayerState;

/** One frame: both bodies as drawn, the blades from heel to point, and the picture. */
export interface Shot {
  e: number;
  mine: Solved;
  /** His own bones, as drawn. */
  shown: Vec3[];
  his: { pos: Vec3[]; rot: Quat[] };
  blades: [Vec3, Vec3];
  view?: View;
}

const two = (e: number, hits: number) => {
  const lock = Math.max(EXEC.TICKS - e, 0);
  const on = lock > 0;
  const off = 2.1 + (0.85 - 2.1) * Math.min(e / 20, 1);
  const me = player({ id: 1, z: off, hits, lock, foe: 2, exec: on ? EXEC.KILLER : 0, wield: true });
  const foe = player({
    id: 2,
    yaw: Math.PI,
    lock,
    foe: 1,
    exec: on ? EXEC.VICTIM : 0,
    down: on ? 0 : 300,
  });
  return { me, foe };
};
const bodyOf = (role: FoeRole): Pose => {
  const own = rest([0, 0, 0], Math.PI);
  return role === 'xeno' ? { ...own, rest: RESTS[SKELETON.XENO] } : own;
};
const boned = (role: FoeRole): Drawn | undefined =>
  role === 'hunter' ? (s, q) => hunterPose(s.pos, s.rot, q.at, q.yaw) : undefined;

/** In his killer's eyes. */
export const eyes = (role: FoeRole, hits = 0, until: number = LED.LIES): Shot[] => {
  const g = createGlory(id => id === 1);
  const out: Shot[] = [];
  const drawn = boned(role);
  for (let e = 0; e <= until; e++) {
    const { me, foe } = two(e, hits);
    g.frame(me, [foe], 1 / 60);
    const pose = g.pins()[0][1]!(bodyOf(role), drawn);
    const s = solve(pose);
    const own = rest([me.x, me.y, me.z]);
    const mine = solve(g.laid()?.pose(own) ?? own);
    out.push({
      e,
      mine,
      shown: mine.pos,
      his: { pos: drawn?.(s, pose) ?? s.pos, rot: s.rot },
      blades: ownBlades(mine, longOf(TEMPLE, e, KIN[role])),
      view: g.view({ at: [me.x, 1.6, me.z], yaw: 0, pitch: 0, roll: 0, fov: 0 }),
    });
  }
  return out;
};

/** As the others see it. */
export const outside = (role: FoeRole, hits = 0, until: number = LED.LIES): Shot[] => {
  const drawn = boned(role);
  const out: Shot[] = [];
  let k: Played | undefined;
  let his: Played | undefined;
  for (let e = 0; e <= until; e++) {
    const { me, foe } = two(e, hits);
    const find = (id: number) => (id === 1 ? me : foe);
    const bones = () => bodyOf(role).rest ?? RESTS[0];
    k = played(
      k,
      me,
      find,
      1 / 60,
      bones,
      undefined,
      () => drawn,
      id => id === 1,
    );
    his = played(his, foe, find, 1 / 60, undefined, undefined, undefined, id => id === 1);
    const own = rest([me.x, me.y, me.z]);
    const kin: Drawn = (s, q) => hunterPose(s.pos, s.rot, [me.x, me.y, me.z], q.yaw);
    const pose = k ? seen(own, k, kin) : own;
    const mine = solve(pose);
    const fell = his ? seen(bodyOf(role), his) : bodyOf(role);
    const s = solve(fell);
    const shown = [...kin(mine, pose)];
    out.push({
      e,
      mine,
      shown,
      his: { pos: drawn?.(s, fell) ?? s.pos, rot: s.rot },
      blades: seenBlades({ pos: shown, rot: mine.rot }, longOf(TEMPLE, e, KIN[role])),
    });
  }
  return out;
};

/** Half the width of his skull at the temples, metres. */
export const HALF = { marine: 0.08, hunter: 0.16, xeno: 0.09 } as const;
const KIN = { marine: 'man', hunter: 'hunter', xeno: 'xeno' } as const;

/** How the blades cross his skull: how far off each temple they pass, and how far past the far one the points are. */
export const crossing = ({ his, blades }: Shot, role: FoeRole) => {
  const [o, q] = [his.pos[J.HEAD], his.rot[J.HEAD]];
  const spot = STEEL!.at[KIN[role]];
  const temple = (s: number) => add(o, turn(q, [s * HALF[role], spot[1], spot[2]])) as Vec3;
  const across = turn(q, [1, 0, 0]);
  const [heel, point] = blades;
  const way = sub(point, heel);
  /** Off a temple, on the plane of it. */
  const off = (s: number) => {
    const t = temple(s);
    const u = dot(sub(t, heel), across) / dot(way, across);
    return Math.hypot(...sub(add(heel, way.map(v => v * u) as Vec3), t));
  };
  return { into: off(-1), out: off(1), past: dot(sub(point, temple(1)), unit(way)) };
};
/** Degrees his face is off the eye. */
export const facing = ({ his, view }: Shot, role: FoeRole) => {
  const [o, q] = [his.pos[J.HEAD], his.rot[J.HEAD]];
  const spot = STEEL!.at[KIN[role]];
  const to = unit(sub(view!.at, add(o, turn(q, [0, spot[1], spot[2]]))));
  return (Math.acos(Math.min(dot(turn(q, [0, 0, -1]), to), 1)) * 180) / Math.PI;
};
