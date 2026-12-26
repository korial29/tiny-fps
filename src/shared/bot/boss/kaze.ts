// The bots of Kazehime's fight (docs/KAZEHIME.md; bot/boss/goal.ts turns this into keys). Her priests keep their shrines.
// Red's hunt the priests, then break the shrines; they keep inside the eye, ride the updrafts up to her with
// their blades, and get out of what she tells, seen the bot's Persona's reaction after it is told and heeded or
// not, weighed once a throw: over the flat blades, aside from the upright ones, into the wheel's door, off her lane.
import { ACT, PHASE } from '../../boss/data';
import type { Lair } from '../../boss/data';
import { DIVE, DRAFT, GALE, KAZE_BOX, WHEEL } from '../../boss/kaze/data';
import { cutOf, doorOff, galeMeets, reachOf, waysOf } from '../../boss/kaze/gales';
import type { Kaze } from '../../boss/kaze/state';
import { lifts } from '../../boss/kaze/wind';
import { PLAYER_R } from '../../constants/core';
import { CUTS } from '../../constants/blade';
import type { Vec3 } from '../../nav';
import { forward, norm } from '../../physics/maths';
import { heightOf } from '../../physics/state';
import { CUT } from '../../types';
import type { Gale, PlayerState } from '../../types';
import { FIRE, FORWARD, JUMP } from '../constants';
import { at, flat, toward } from '../geometry';
import type { Intent, Seen } from '../types';
import { closeIn, ringSpot, standoff, waitSpot } from '.';
import {
  EYE_BLADES,
  EYE_GUNS,
  EYE_IN,
  GALE_JUMP,
  GALE_SIDE,
  PRIEST_FAR,
  RIDE_UP,
  STANDOFF,
} from './data';
import { lineDodge } from './dodge';
import type { Reflex } from './dread';

/** What the bots see of her. */
export interface Goddess {
  phase: number;
  act: number;
  lair: Lair;
  kaze: Pick<Kaze, 'shrines' | 'gales' | 'eye' | 'drafts' | 'lane' | 'round'>;
}

const nearest = (p: PlayerState, all: readonly Seen[]): Seen | undefined =>
  all
    .filter(o => !o.state.down)
    .reduce<Seen | undefined>(
      (a, o) =>
        !a || flat(p.x, p.z, o.state.x, o.state.z) < flat(p.x, p.z, a.state.x, a.state.z) ? o : a,
      undefined,
    );

/** A priest's way: at the nearest red within PRIEST_FAR of his post, else back to it. */
export const priestSpot = (me: Seen, post: Vec3, reds: readonly Seen[]): Vec3 => {
  const foe = nearest(
    me.state,
    reds.filter(o => flat(o.state.x, o.state.z, post[0], post[2]) < PRIEST_FAR),
  );
  return foe ? at(foe.state) : post;
};

/** Red's bot `me` behind her shrines: at the nearest of what can fall, a priest or a shrine that lost his; `foes` those the room shows it. */
export const shrineSpot = (me: Seen, foes: readonly Seen[]): Vec3 | undefined => {
  const foe = nearest(me.state, foes);
  if (!foe) {
    return undefined;
  }
  return closeIn(me.state) ? at(foe.state) : standoff(me, foe, STANDOFF);
};

/** `spot` kept EYE_IN inside the eye. */
const inEye = ({ kaze: { eye } }: Goddess, [x, y, z]: Vec3): Vec3 => {
  const d = eye ? flat(x, z, eye.x, eye.z) : 0;
  const most = eye ? Math.max(1, eye.r - EYE_IN) : Infinity;
  return d <= most
    ? [x, y, z]
    : [eye!.x + ((x - eye!.x) * most) / d, y, eye!.z + ((z - eye!.z) * most) / d];
};

/** Where red's bot `me` stands once she can be touched: round her when she is low, at an updraft with its blade, round the eye else. */
export const kazeSpot = (
  me: Seen,
  reds: readonly Seen[],
  him: Seen,
  b: Goddess,
  home: Vec3,
): Vec3 => {
  const y = b.lair.arena[1];
  const { eye, drafts } = b.kaze;
  const p = me.state;
  const low = him.state.y - y < 1.5;
  const under: Seen = { ...him, state: { ...him.state, y } };
  if (low || !eye) {
    return inEye(b, ringSpot(me, reds, under, home));
  }
  const up = drafts.filter(d => d.t < DRAFT.wind + DRAFT.up);
  if (closeIn(p) && up.length) {
    const d = up.reduce((a, o) => (flat(p.x, p.z, o.x, o.z) < flat(p.x, p.z, a.x, a.z) ? o : a));
    return [d.x, y, d.z];
  }
  return inEye(b, waitSpot(me, reds, [eye.x, y, eye.z], home, closeIn(p) ? EYE_BLADES : EYE_GUNS));
};

/** Red's bot in the air with its blade: up its updraft, then at her, striking; undefined when it has nothing to do there. */
export const ride = (p: PlayerState, him: PlayerState, b: Goddess): Intent | undefined => {
  if (b.phase !== PHASE.EYE || p.ground || !closeIn(p)) {
    return undefined;
  }
  const up = p.y - b.lair.arena[1];
  const on = b.kaze.drafts.some(d => lifts(d) && flat(p.x, p.z, d.x, d.z) <= DRAFT.r);
  if (!on && up < 1) {
    return undefined;
  }
  const yaw = toward(p.x, p.z, him.x, him.z);
  const d = flat(p.x, p.z, him.x, him.z) - KAZE_BOX[0];
  const level = p.y < him.y + KAZE_BOX[1] && him.y < p.y + heightOf(p);
  const near = d < CUTS[CUT.SLASH].reach - 0.3;
  return {
    keys:
      (near || (on && up < RIDE_UP) ? 0 : FORWARD) |
      (near && level && !p.swing && !(p.held & FIRE) ? FIRE : 0),
    yaw,
    pitch: 0,
  };
};

/** Whether (x, z) is clear of every upright blade of `g` still to pass it. */
const clearOf = (g: Gale, x: number, z: number): boolean => {
  const [dx, dz] = [x - g.x, z - g.z];
  const wide = cutOf(g.kind).half + PLAYER_R + GALE_SIDE;
  return waysOf(g).every(a => {
    const [fx, fz] = forward(a);
    return (
      Math.abs(dx * fz - dz * fx) >= wide || dx * fx + dz * fz < reachOf(g.kind, g.t) - PLAYER_R
    );
  });
};

/** The way a red leaves the blades of `g`, to the nearest gap; undefined when it stands clear. */
const aside = (g: Gale, p: PlayerState): number | undefined => {
  if (clearOf(g, p.x, p.z)) {
    return undefined;
  }
  const away = toward(g.x, g.z, p.x, p.z);
  for (let r = 0.25; r <= 4; r += 0.25) {
    for (const s of [1, -1]) {
      const [fx, fz] = forward(away + (s * Math.PI) / 2);
      if (clearOf(g, p.x + fx * r, p.z + fz * r)) {
        return norm(away + (s * Math.PI) / 2);
      }
    }
  }
  return undefined;
};

/** The way to the wheel's nearest door, while its ring has not passed; undefined in one. */
const door = (g: Gale, p: PlayerState): number | undefined => {
  const from = toward(g.x, g.z, p.x, p.z);
  const off = doorOff(g, from);
  return Math.abs(off) < WHEEL.open / 2 - 0.12 ||
    flat(p.x, p.z, g.x, g.z) < reachOf(g.kind, g.t) - 2 * PLAYER_R
    ? undefined
    : norm(from + (Math.sign(off) * Math.PI) / 2);
};

/** What a red does about her blades `gales`, those it heeds, about her lane when it `wary` of it, and about the storm. */
export const kazeDodge = (
  p: PlayerState,
  b: Goddess,
  gales: readonly Gale[],
  wary: boolean,
  open: (yaw: number) => boolean,
): Reflex => {
  const floor = b.lair.arena[1];
  const { lane, eye } = b.kaze;
  let keys = 0;
  let way: number | undefined;
  if (lane && wary && (b.act === ACT.DIVE_WIND || b.act === ACT.DIVE)) {
    way =
      flat(p.x, p.z, lane.x, lane.z) < lane.run + DIVE.r
        ? lineDodge(p, lane, lane.yaw, true)
        : undefined;
  }
  for (const g of gales) {
    if (g.kind === GALE.FLAT) {
      const comes = galeMeets(g, g.t + GALE_JUMP, floor, { x: p.x, y: floor, z: p.z }, heightOf(p));
      keys |= comes && p.ground && !(p.held & JUMP) ? JUMP : 0;
    } else {
      way ??= g.kind === GALE.WHEEL ? door(g, p) : aside(g, p);
    }
  }
  if (way !== undefined && !open(way)) {
    way = open(way + Math.PI) ? norm(way + Math.PI) : undefined;
  }
  if (way === undefined && eye && flat(p.x, p.z, eye.x, eye.z) > eye.r - 0.5) {
    const home = toward(p.x, p.z, eye.x, eye.z);
    way = [0, 0.7, -0.7, 1.4, -1.4].map(k => norm(home + k)).find(open);
  }
  return { way, keys };
};
