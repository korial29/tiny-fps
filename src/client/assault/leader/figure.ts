// The leader drawn on his barge (docs/ASSAULT.md "The leader's words"): a runner of his class posed by pose.ts and carried by the hull,
// for whoever crossed with him; no body to the host, no name, nothing on the wire. Brought by the landing's map's chunk with the barges
// (barge/draw.ts), built while the match loads (warmLeader()).
import { TICK_HZ } from '../../../shared/constants/core';
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { kit } from '../../classes/kit';
import type { Vec3 } from '../../mesh';
import { outfit } from '../../render/shots';
import type { Step } from '../../render/shots';
import type { Pieces } from '../../render/store';
import { asked } from '../../render/late/asked';
import { BUILD, JOINT, solve, turn } from '../../rig';
import { ease, span } from '../../shape/ease';
import { sliced } from '../../shape/slices';
import { quatOf } from '../../shape/vec';
import type { Runner } from '../../soldier/types';
import { scratch } from '../../verts';
import type { Out } from '../../verts';
import type { Leader } from '../../voice/leader/chief';
import { arms } from '../../weapons/kit';
import { BLADES, PLACE, SEEN, WHO } from './data';
import { GESTURES } from './gestures';
import { leaderKit } from './kit';
import { leading, placed } from './pose';
import type { Own } from './hands';
import type { Burst } from './pose';
import { sayAt, strongAt } from './score';
import { facing } from './speech';

/** The leader of the own side's first barge, as the frame knows him (crew.ts): his faction, his lane, his side's colour, and his words' clock. */
export interface LeaderScene {
  faction: Leader;
  lane: number;
  color: number[];
  /** The round's tick his words started at, and the one they were cut at; none while he says nothing. */
  from?: number;
  cut?: number;
  bursts?: readonly Burst[];
}

const men = new Map<Leader, Runner>();
/** His runner, made once. */
const manOf = (who: Leader): Runner => {
  let r = men.get(who);
  if (!r) {
    const { id, build, look } = WHO[who];
    const p: PlayerState = {
      ...STILL,
      ...{ id, x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: 0, ground: true, fists: true },
    };
    r = arms.createRunner(p, undefined, build, look, true, true);
    r.noCigar = true;
    men.set(who, r);
  }
  return r;
};

/** The hull's frame (barge/draw.ts frameOf()): its axes in the world, and the world's place of a point of its model. */
export interface Hull {
  axes: Vec3[];
  world(p: Vec3): Vec3;
}

const own: Own = (s, q) => kit.hunter.hunterPose(s.pos, s.rot, q.at, q.yaw);

/** Draws him on the barge whose frame is `hull` at the round's tick `t`, seen from `eye`. */
export const drawLeader = (
  out: Out,
  m: LeaderScene,
  { axes, world }: Hull,
  t: number,
  eye: Vec3,
  pieces?: Pieces,
): void => {
  const at = world([0, 1.2, PLACE.back]);
  const d = Math.hypot(...at.map((v, i) => v - eye[i]));
  if (d > SEEN.far) {
    return;
  }
  const r = manOf(m.faction);
  const { pose, curls } = leading({ ...m, t }, m.faction === 'krigare' ? own : undefined);
  const q = placed(pose, world, quatOf(axes));
  // His eyes go with his head.
  const nose = turn(solve(q).rot[JOINT.HEAD], [0, 0, -1]);
  Object.assign(r.p, {
    ...{ x: q.at[0], y: q.at[1], z: q.at[2] },
    ...{
      yaw: Math.atan2(-nose[0], -nose[2]),
      pitch: Math.asin(Math.max(-1, Math.min(1, nose[1]))),
    },
  });
  const s = t / TICK_HZ;
  r.dt = Math.min(Math.max(s - r.t, 0), 0.1);
  r.t = s;
  r.pin = () => q;
  r.curls = curls;
  r.acted = facing({ ...m, t });
  // The Krigare's blades come out as he throws up his fist, and stay out.
  const { strong } = GESTURES[m.faction];
  r.sheath = strong
    ? 1 - ease(span(sayAt({ ...m, t }) - strongAt(strong.from, m.faction), 0, BLADES.out))
    : r.sheath;
  arms.soldier(out, r, m.color, d < SEEN.close ? 3 : +(d < SEEN.near), false, true, pieces);
};

leaderKit.draw = drawLeader;

/** The steps that build the leader `who` in his side's colour, a piece a slice, for the match's load. */
export const warmLeader = (who: Leader, color: number[]): Step[] => {
  const still: Hull = {
    axes: [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, -1],
    ],
    world: p => p,
  };
  const { build, look } = WHO[who];
  return [
    ...(build === BUILD.FEMALE ? outfit(build) : []),
    ...(look.bare ? [() => void kit.hunter.bareHead(1)] : []),
    ...[(SEEN.far + SEEN.near) / 2, (SEEN.near + SEEN.close) / 2, SEEN.close / 2].map(d => {
      const eye: Vec3 = [0, d, 0];
      const draw = () =>
        void scratch(v => drawLeader(v, { faction: who, lane: 1, color }, still, 0, eye, []));
      return sliced(function* () {
        for (const make of asked(draw)) {
          yield;
          yield* make();
        }
        yield;
        draw();
      });
    }),
  ];
};
