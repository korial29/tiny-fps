// Red's bots against the Dreadnought (docs/DREADNOUGHT.md; bot/boss/goal.ts turns this into keys): round to
// its back, in to its hull when it is open, and out of what it tells, seen the bot's Persona's reaction after
// it is told and heeded or not, weighed once: ahead of the gun's line or behind a cover, off the missiles'
// marks, back from the foot, aside from the charge, over the ring and under the beam.
import { ACT } from '../../boss/data';
import { BEAM, GUN, MISSILES, SLAM, STOMP } from '../../boss/dread/data';
import { ringMeets } from '../../boss/dread/ring';
import type { Dread } from '../../boss/dread/state';
import type { Vec3 } from '../../nav';
import { forward, norm } from '../../physics/maths';
import { heightOf } from '../../physics/state';
import { KEY } from '../../types';
import type { PlayerState, Strike } from '../../types';
import { hidden } from '../../world';
import type { World } from '../../world';
import { JUMP } from '../constants';
import { flat, toward, turn } from '../geometry';
import type { Seen } from '../types';
import { closeIn, ringSpot, skirt } from '.';
import {
  AWAY_PAST,
  DODGE_SHARE,
  DREAD_BLADES,
  DREAD_GUNS,
  DREAD_OUT,
  DUCK_AHEAD,
  DUCK_PAST,
  DWELT,
  ORB_JUMP,
} from './data';
import { boltDodge, lineDodge } from './dodge';
import type { Wits } from './jarl';

/** The threat an act is a part of: 0 for none. The bot weighs each once; the rings on the floor are RING. */
const [GUNFIRE, FOOT, CHARGE, LASER, RING] = [1, 2, 3, 4, 5];
const THREAT: Readonly<Record<number, number>> = {
  [ACT.SPIN]: GUNFIRE,
  [ACT.SPRAY]: GUNFIRE,
  [ACT.STOMP_WIND]: FOOT,
  [ACT.RAM_WIND]: CHARGE,
  [ACT.RAM]: CHARGE,
  [ACT.BEAM_WIND]: LASER,
  [ACT.BEAM]: LASER,
};

/** What red's bots see of it. */
export interface Machine {
  act: number;
  t: number;
  dread: Pick<Dread, 'line' | 'arc' | 'turn' | 'twin' | 'rings' | 'dwell'>;
}

/**
 * Where red's bot `me` stands: behind it, its blades at its hull, its guns DREAD_GUNS off, round it and
 * never through it. While its laser turns the blades stay out with the guns,
 * and they step out of its foot's reach before it stamps.
 */
export const dreadSpot = (
  me: Seen,
  reds: readonly Seen[],
  him: Seen,
  { act, dread }: Machine,
): Vec3 => {
  const q = him.state;
  const [bx, bz] = forward(q.yaw + Math.PI);
  // ringSpot() deals the guns about the way to `home`: here its back.
  const back: Vec3 = [q.x + bx * DREAD_GUNS, q.y, q.z + bz * DREAD_GUNS];
  const out = act === ACT.BEAM || act === ACT.BEAM_WIND;
  const near = (dread.dwell.get(me.id) ?? 0) > DWELT ? DREAD_OUT : DREAD_BLADES;
  const spot = ringSpot(me, reds, him, back, out ? DREAD_GUNS : near);
  if (closeIn(me.state)) {
    return skirt(me.state, spot, [q.x, q.y, q.z], me.id);
  }
  const [dx, dz] = [spot[0] - q.x, spot[2] - q.z];
  const k = DREAD_GUNS / (Math.hypot(dx, dz) || 1);
  return skirt(me.state, [q.x + dx * k, q.y, q.z + dz * k], [q.x, q.y, q.z], me.id);
};

/** The ways tried from `way`, the nearest first. */
const TRIED = [0, 0.7, -0.7, 1.3, -1.3] as const;

/** Out of the gun's line: behind a cover a few steps off, else on ahead of it, as long as it comes at `p`. */
const fromGun = (
  w: World,
  p: PlayerState,
  him: PlayerState,
  { line, arc, turn: pace }: Machine['dread'],
  open: (yaw: number) => boolean,
): number | undefined => {
  const muzzle: Vec3 = [him.x, him.y + GUN.y, him.z];
  const chest = p.y + heightOf(p) * 0.6;
  const d = flat(p.x, p.z, him.x, him.z);
  const way = Math.sign(arc);
  // How far it still is from him, the way it turns; a body's width past, it is gone.
  const to = way * turn(line, toward(him.x, him.z, p.x, p.z));
  const wide = 1 / Math.max(1, d);
  if (
    !pace ||
    to < -wide ||
    to > Math.abs(arc) + 2 * wide ||
    hidden(w, muzzle, [p.x, chest, p.z])
  ) {
    return undefined;
  }
  for (const far of [2, 4]) {
    for (let k = 0; k < 8; k++) {
      const yaw = (k * Math.PI) / 4;
      const [fx, fz] = forward(yaw);
      if (open(yaw) && hidden(w, muzzle, [p.x + fx * far, chest, p.z + fz * far])) {
        return yaw;
      }
    }
  }
  const [fx, fz] = forward(toward(him.x, him.z, p.x, p.z) + (way * Math.PI) / 2);
  return toward(0, 0, fx, fz);
};

/** Whether one of its beams passes over `p` within DUCK_AHEAD ticks, or has just. */
export const beamNear = (
  p: PlayerState,
  him: PlayerState,
  { line, turn: pace, twin }: Machine['dread'],
): boolean => {
  const d = flat(p.x, p.z, him.x, him.z);
  if (!pace || d > BEAM.range) {
    return false;
  }
  const at = toward(him.x, him.z, p.x, p.z);
  const wide = 0.6 / Math.max(1, d);
  return (twin ? [line, line + Math.PI] : [line]).some(a => {
    const to = Math.sign(pace) * turn(norm(a), at);
    return to > -wide - DUCK_PAST * Math.abs(pace) && to < wide + DUCK_AHEAD * Math.abs(pace);
  });
};

/** What a red bot does at once about what it tells: the way it runs, and the keys it holds with it. */
export interface Reflex {
  way?: number;
  keys: number;
}

export const dreadDodge = (
  mind: Wits,
  w: World,
  p: PlayerState,
  him: PlayerState,
  { act, dread }: Machine,
  now: number,
  { react, duck }: { react: number; duck: number },
  r: () => number,
  open: (yaw: number) => boolean,
): Reflex => {
  const threat = THREAT[act] || (dread.rings.length ? RING : 0);
  if (threat !== mind.threat) {
    [mind.threat, mind.since] = [threat, now];
    mind.heeds = !!threat && r() < DODGE_SHARE + duck;
  }
  if (!threat || !mind.heeds || now - mind.since < react) {
    return { keys: 0 };
  }
  if (threat === RING) {
    const comes = dread.rings.some(o => ringMeets(o, o.t + ORB_JUMP, { ...p, y: o.y }));
    const low = dread.rings.some(o => p.y < o.y + SLAM.h);
    return { keys: comes && low && p.ground && !(p.held & JUMP) ? JUMP : 0 };
  }
  if (threat === LASER) {
    return { keys: act === ACT.BEAM && beamNear(p, him, dread) ? KEY.CROUCH : 0 };
  }
  let way: number | undefined;
  if (threat === GUNFIRE) {
    way = fromGun(w, p, him, dread, open);
  } else if (threat === CHARGE) {
    way = lineDodge(p, him, dread.line, true);
  } else if (flat(p.x, p.z, him.x, him.z) < STOMP.from + AWAY_PAST) {
    way = toward(him.x, him.z, p.x, p.z);
  }
  if (way === undefined) {
    return { keys: 0 };
  }
  const from = way;
  return { way: TRIED.map(k => norm(from + k)).find(open), keys: 0 };
};

/** The way off its missiles' marks, `strikes` those the bot heeds. */
export const missileDodge = (
  p: PlayerState,
  strikes: readonly Strike[],
  { act, t }: Machine,
  react: number,
  open: (yaw: number) => boolean,
): number | undefined =>
  act === ACT.MISSILES && t > MISSILES.ticks - react
    ? undefined
    : boltDodge(p, strikes, 0, open, MISSILES.r, Infinity);
