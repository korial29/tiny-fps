// The caves' brood under a ceiling (xeno/hang/, docs/CAVES.md "Walls and ceiling") as moves: played by the real
// rules (shared/gun.ts, which moves it too) with the brood's kit, looking where its bot does, on its own stretch
// of the yard (yard.ts CAVE) or anywhere in a map (demo/shots-hang.ts).
import { TICK_HZ } from '../../../shared/constants/core';
import { CEILING } from '../../../shared/constants/health';
import { DOWN_TICKS } from '../../../shared/constants/guns';
import { ALOFT } from '../../../shared/caves/data';
import { diveAt } from '../../../shared/bot/caves/dive';
import { step as arm } from '../../../shared/gun';
import { KITS, ROLE } from '../../../shared/kit';
import { eyeHeight, gravity } from '../../../shared/physics';
import { HANG } from '../../../shared/physics/ceiling';
import { KEY, MODE, SIDE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import type { World } from '../../../shared/world';
import { arc } from '../../gait/maths';
import { setDive } from '../../xeno/hang/dive';
import type { Move } from './moves';
import { yard } from './yard';

const { FORWARD, SPRINT, JUMP, FIRE } = KEY;
const KIT = { ...KITS[ROLE.XENO], ceiling: HANG };
const TOP_YAW = -Math.PI / 2;

/** What it does, one after another: up the wall to its east, over the ceiling through these points (x, z) at a walk or a run, still, its warning, its drop on him, put down where it is. */
export type Beat =
  | { climb: number }
  | { cross: [number, number][]; runs?: boolean }
  | { wait: number }
  | { warn: true }
  | { drop: number }
  | { killed: number };

export interface Hung {
  /** Where it starts: under the ceiling, or on this wall under it; its yaw. */
  from: [number, number, number];
  yaw?: number;
  wall?: number;
  /** Where he stands whom it hunts. */
  prey: [number, number, number];
  beats: Beat[];
}

const flat = (p: PlayerState, x: number, z: number) => Math.hypot(x - p.x, z - p.z);

/** The most it turns, radians a tick: on a wall or a rock, and once it has let go. */
const SPUN = [0.16, 0.06];

/** Plays `h` in `world` on the player `p` it is given at each tick, from tick 0. */
export const hunting = (h: Hung, world: World) => {
  let own: PlayerState | undefined;
  let [beat, since, point, struck] = [0, 0, 0, false];
  const prey = { x: h.prey[0], y: h.prey[1], z: h.prey[2], vx: 0, vz: 0 } as PlayerState;
  return (k: number, p: PlayerState): void => {
    if (!k || !own) {
      const [x, y, z] = h.from;
      own = {
        ...p,
        x,
        y,
        z,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: h.yaw ?? p.yaw,
        pitch: 0,
        ground: false,
      };
      Object.assign(own, { mode: MODE.CLING, wall: h.wall ?? SIDE.CEILING, t: 0 });
      [beat, since, point, struck] = [0, 0, 0, false];
      setDive(-1, 0);
      Object.assign(p, own);
      return;
    }
    const at = (x: number, z: number) => Math.atan2(own!.x - x, own!.z - z);
    const d = flat(own, prey.x, prey.z);
    let [keys, yaw] = [0, d > 0.2 ? at(prey.x, prey.z) : own.yaw];
    let pitch = Math.atan2(prey.y + 1.1 - own.y - eyeHeight(own), Math.max(d, 0.1));
    const b = h.beats[beat];
    let over = false;
    if (b && 'climb' in b) {
      [keys, yaw, pitch] = [FORWARD | SPRINT, h.yaw ?? 0, 0];
      over = own.mode === MODE.CLING && own.wall === SIDE.CEILING;
    } else if (b && 'cross' in b) {
      const [x, z] = b.cross[point];
      [keys, yaw] = [FORWARD | (b.runs ? SPRINT : 0), at(x, z)];
      if (flat(own, x, z) < 0.35) {
        point++;
        over = point === b.cross.length;
        point = over ? 0 : point;
      }
    } else if (b && 'wait' in b) {
      over = since >= b.wait * TICK_HZ;
    } else if (b && 'warn' in b) {
      setDive(p.id, ALOFT.WARN - since);
      over = since >= ALOFT.WARN - 1;
    } else if (b && 'drop' in b) {
      if (!since) {
        setDive(-1, 0);
        [keys, { yaw, pitch }] = [JUMP, diveAt(own, prey, gravity(world))];
      } else if (own.mode === MODE.AIR && !struck && d < 2.4 && own.y - prey.y < 2.6) {
        [keys, struck] = [FIRE, true];
      }
      over = since >= b.drop * TICK_HZ;
    } else if (b) {
      own.down = Math.max(1, DOWN_TICKS - since);
      own.hp = 0;
      [yaw, pitch] = [own.yaw, own.pitch];
    }
    // It turns to him no faster than a hunter does, off the rock least of all: he is under it, it goes over him.
    const most = b && 'drop' in b ? SPUN[1] : SPUN[0];
    yaw = own.yaw + Math.max(-most, Math.min(most, arc(own.yaw, yaw)));
    arm(own, { seq: 0, keys, yaw, pitch }, world, 0, !own.down, [], KIT);
    [beat, since] = over ? [beat + 1, 0] : [beat, since + 1];
    Object.assign(p, own);
  };
};

/** The yard's ceiling (CAVE), 4.6 m up, 5 past x = 212, over him in its middle. */
const Y = 4.6 - CEILING.H;
const Q: [number, number, number] = [222, 0, -40];

const hung = (secs: number, h: Hung, once = false, judged = 0): Move => {
  const { from, yaw = 0 } = h;
  return {
    secs,
    at: from,
    yaw,
    speed: 0,
    keys: () => 0,
    host: hunting(h, yard),
    once,
    from: judged,
  };
};

/** Over on the ceiling, the last of the wall's own pose gone out of it: 0.1 s after it leaves the wall. */
const OVER = 0.8;

export const HANG_MOVES: Record<string, Move> = {
  hangwait: hung(9, { from: [225, Y, -38.5], yaw: 1.2, prey: Q, beats: [{ wait: 20 }] }),
  hangcrawl: hung(3.6, {
    ...{ from: [233, Y, -30], yaw: 1.1, prey: [204, 0, -44] },
    beats: [
      {
        cross: [
          [227, -33.5],
          [221, -35.5],
          [214, -39.5],
          [208, -41.5],
        ],
      },
      { wait: 9 },
    ],
  }),
  hangrun: hung(2.2, {
    ...{ from: [234, Y, -28], yaw: 1.1, prey: [200, 0, -50] },
    beats: [
      {
        runs: true,
        cross: [
          [226, -32],
          [215, -37.5],
          [204, -45],
          [200, -47],
        ],
      },
      { wait: 9 },
    ],
  }),
  // Short of him and round again, a bend at every other stride.
  hangzig: hung(
    3,
    {
      ...{ from: [233, Y, -30], yaw: 1, prey: [204, 0, -44] },
      beats: [
        {
          runs: true,
          cross: [
            [226, -32],
            [219, -40],
            [210, -38],
            [204, -46],
            [212, -54],
            [226, -52],
          ],
        },
        { wait: 9 },
      ],
    },
    true,
  ),
  hangturn: hung(
    3,
    {
      ...{ from: [234.64, 1.2, -40], yaw: TOP_YAW, wall: SIDE.EAST, prey: Q },
      beats: [{ climb: 1 }, { cross: [[228.5, -42]] }, { wait: 9 }],
    },
    true,
    OVER,
  ),
  hangdrop: hung(
    2.1,
    {
      ...{ from: [225, Y, -39], yaw: 1.3, prey: Q },
      beats: [{ wait: 0.7 }, { warn: true }, { drop: 9 }],
    },
    true,
  ),
  hangkill: hung(
    2.6,
    {
      ...{ from: [231, Y, -34], yaw: 1, prey: Q },
      beats: [{ cross: [[226, -38]] }, { killed: 9 }],
    },
    true,
  ),
  // The whole of it: up the wall and over, across to him, its wait, its warning, its drop.
  hangwhole: hung(
    8.2,
    {
      ...{ from: [234.64, 1.2, -46], yaw: TOP_YAW, wall: SIDE.EAST, prey: Q },
      beats: [
        { climb: 1 },
        {
          cross: [
            [230, -47],
            [226.5, -43],
            [224.8, -39.5],
          ],
        },
        { wait: 2.4 },
        { warn: true },
        { drop: 9 },
      ],
    },
    true,
    OVER,
  ),
};
