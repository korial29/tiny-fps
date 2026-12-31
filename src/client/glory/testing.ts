// A move played whole for its test and for tuning: in its killer's eyes and from outside, on any foe.
import { EXEC } from '../../shared/constants/health';
import type { PlayerState } from '../../shared/types';
import { ends } from '../katana/sword';
import { hunterPose } from '../hunter/animation';
import type { Vec3 } from '../mesh';
import { JOINT as J, RESTS, SKELETON, rest, solve } from '../rig';
import type { Pose, Quat } from '../rig';
import { LED } from './data';
import { createGlory } from './glory';
import type { View } from './glory';
import { played, seen, trophyAt } from './played';
import type { Drawn, Played } from './played';
import { armed, force } from './moves';
import { sabreEnds } from './sabre/grip';
import { longOf, ownBlades, seenBlades } from './steel';
import { at } from './track';
import type { Held } from './trophy';
import type { Kin, Move } from './types';

export const FOES = ['marine', 'hunter', 'xeno'] as const;
export type FoeRole = (typeof FOES)[number];
type Solved = ReturnType<typeof solve>;

/** The blade in the right hand of a solved body, from its root to its point. */
const sword = (move: Move, e: number, s: Solved) =>
  move.hilt?.lean
    ? sabreEnds(s, at(move.hilt.lean, e)[0])
    : (ends(s.pos[J.HAND_R], s.rot[J.HAND_R]) as [Vec3, Vec3]);

export const KIN: Record<FoeRole, Kin> = { marine: 'man', hunter: 'hunter', xeno: 'xeno' };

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
  /** The foe's cut head in his killer's hand. */
  head?: Held;
}

/** Whose kill it is: the move, the metres the host stops its killer at, whether he is a Hunter. */
export interface Bout {
  move: Move;
  near: number;
  hunter: boolean;
  /** His body: 0 a man's unless told, 1 a woman's. */
  build?: number;
}

const two = (e: number, hits: number, near: number, wield: boolean) => {
  const lock = Math.max(EXEC.TICKS - e, 0);
  const on = lock > 0;
  const off = 2.1 + (near - 2.1) * Math.min(e / 20, 1);
  const me = player({ id: 1, z: off, hits, lock, foe: 2, exec: on ? EXEC.KILLER : 0, wield });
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

const inEyes = (
  { move, near, hunter, build = 0 }: Bout,
  role: FoeRole,
  hits: number,
  until: number,
): Shot[] => {
  const g = createGlory(
    id => hunter && id === 1,
    undefined,
    () => !!move.with?.includes('sabre'),
  );
  const out: Shot[] = [];
  const drawn = boned(role);
  for (let e = 0; e <= until; e++) {
    const { me, foe } = two(e, hits, near, armed(move));
    g.frame(me, [foe], 1 / 60);
    const [, laid, , head] = g.pins()[0];
    const pose = laid!(bodyOf(role), drawn);
    const s = solve(pose);
    const own = { ...rest([me.x, me.y, me.z]), rest: RESTS[build] };
    const mine = solve(g.laid()?.pose(own) ?? own);
    out.push({
      e,
      mine,
      shown: mine.pos,
      his: { pos: drawn?.(s, pose) ?? s.pos, rot: s.rot },
      blades: hunter ? ownBlades(mine, longOf(move, e, KIN[role])) : sword(move, e, mine),
      view: g.view({ at: [me.x, 1.6, me.z], yaw: 0, pitch: 0, roll: 0, fov: 0 }),
      head,
    });
  }
  return out;
};

const fromOutside = (
  { move, near, hunter, build = 0 }: Bout,
  role: FoeRole,
  hits: number,
  until: number,
): Shot[] => {
  const drawn = boned(role);
  const out: Shot[] = [];
  let k: Played | undefined;
  let his: Played | undefined;
  const sabre = () => !!move.with?.includes('sabre');
  for (let e = 0; e <= until; e++) {
    const { me, foe } = two(e, hits, near, armed(move));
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
      id => hunter && id === 1,
      undefined,
      undefined,
      sabre,
    );
    his = played(
      his,
      foe,
      find,
      1 / 60,
      undefined,
      undefined,
      undefined,
      id => hunter && id === 1,
      undefined,
      undefined,
      sabre,
    );
    const own = { ...rest([me.x, me.y, me.z]), rest: RESTS[build] };
    const kin: Drawn = (s, q) => hunterPose(s.pos, s.rot, [me.x, me.y, me.z], q.yaw);
    const pose = k ? seen(own, k, hunter ? kin : undefined) : own;
    const mine = solve(pose);
    const fell = his ? seen(bodyOf(role), his, drawn) : bodyOf(role);
    const s = solve(fell);
    const shown = hunter ? [...kin(mine, pose)] : mine.pos;
    out.push({
      e,
      mine,
      shown,
      his: { pos: drawn?.(s, fell) ?? s.pos, rot: s.rot },
      blades: hunter
        ? seenBlades({ pos: shown, rot: mine.rot }, longOf(move, e, KIN[role]))
        : sword(move, e, mine),
      head: trophyAt(his, bodyOf(role), drawn),
    });
  }
  return out;
};

/** The bout's own move, whichever its seed picks. */
const forced = (of: typeof inEyes) => {
  return (bout: Bout, role: FoeRole, hits = 0, until: number = LED.LIES): Shot[] => {
    force(bout.move.name);
    try {
      return of(bout, role, hits, until);
    } finally {
      force();
    }
  };
};
/** In his killer's eyes. */
export const eyesOf = forced(inEyes);
/** As the others see it. */
export const outsideOf = forced(fromOutside);
