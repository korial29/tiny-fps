// The bunkers' and the nests' laser machine guns (docs/ASSAULT.md, issue #961): what the host and the client both
// run for a mounted body. The gunner stands at his gun's place, his look held in its arc, no other
// weapon; FIRE heats the gun until it overheats, and it cools when it does not fire. The heat goes
// by the gunner's inputs alone while he holds it, so that the client replays it from the snapshot
// exactly as the host ran it. The mount, the bolts and the release are the room's (room/gun.ts).
import { GUN_BOLT } from '../constants/guns';
import { forward, norm } from '../physics/maths';
import type { Flying } from '../plasma';
import { KEY, MODE, NOBODY } from '../types';
import type { Input, PlayerState } from '../types';
import {
  GUN_BACK,
  GUN_COOL,
  GUN_DOWN,
  GUN_FIRE,
  GUN_HEAT,
  GUN_HP,
  GUN_MUZZLE,
  GUN_PITCH,
  GUN_RANGE,
  GUN_REACH,
  GUN_UP,
  GUN_YAW,
} from './data';
import type { AssaultDef, Seat } from './types';

/** One of the landing's guns: the bunker it goes with, its seat, the way in to it, and whether it is an open nest's. */
export interface GunPlace {
  of: number;
  gun: Seat;
  door: [number, number, number];
  nest: boolean;
}

const places = new WeakMap<AssaultDef, GunPlace[]>();

/** Every gun of the landing, one list everywhere (rules, wire, bots, drawing): the bunkers' first, then the nests'. */
export const gunsOf = (def: AssaultDef): readonly GunPlace[] => {
  let all = places.get(def);
  if (!all) {
    all = [
      ...def.bunkers.map(({ gun, door }, of) => ({ of, gun, door, nest: false })),
      ...(def.nests ?? []).map(({ of, gun, door }) => ({ of, gun, door, nest: true })),
    ];
    places.set(def, all);
  }
  return all;
};

/** One gun's state: its gunner (NOBODY: none), its heat (0 to GUN_HEAT), overheated until it is cold. */
export interface GunHeat {
  by: number;
  heat: number;
  hot: boolean;
}

/** A gun with nobody on it, cold. */
export const coldGun = (): GunHeat => ({ by: NOBODY, heat: 0, hot: false });

/** The team that may mount a gun, by whether its bunker (GunPlace.of) fell: its defenders while it holds, its attackers once it fell. */
export const holderOf = (attack: number, fallen: boolean): number => (fallen ? attack : 1 - attack);

/** Where the gunner's feet are, float32: GUN_BACK behind the pivot along the seat's yaw, GUN_UP under it. */
export const gunSpot = ([x, y, z, yaw]: Seat): { x: number; y: number; z: number } => {
  const [fx, fz] = forward(yaw);
  return {
    x: Math.fround(x - fx * GUN_BACK),
    y: Math.fround(y - GUN_UP),
    z: Math.fround(z - fz * GUN_BACK),
  };
};

/** Feet `p` close enough to mount the gun on `seat`: within GUN_REACH of its gunner's place. */
export const nearGun = (seat: Seat, p: Pick<PlayerState, 'x' | 'y' | 'z'>): boolean => {
  const at = gunSpot(seat);
  return Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z) <= GUN_REACH;
};

/** The look `yaw`, `pitch` held in the gun's arc: ±GUN_YAW round the seat's yaw, GUN_PITCH up, GUN_DOWN down. */
export const arc = (seat: Seat, yaw: number, pitch: number): [yaw: number, pitch: number] => {
  const off = norm(yaw - seat[3] + Math.PI) - Math.PI;
  return [
    norm(seat[3] + Math.max(-GUN_YAW, Math.min(GUN_YAW, off))),
    Math.max(-GUN_DOWN, Math.min(GUN_PITCH, pitch)),
  ];
};

/** Puts `p` at the gun's place, still, on his feet, his look in its arc. */
export const sit = (p: PlayerState, seat: Seat, yaw = p.yaw, pitch = p.pitch): void => {
  [p.yaw, p.pitch] = arc(seat, yaw, pitch);
  Object.assign(p, gunSpot(seat), { vx: 0, vy: 0, vz: 0, mode: MODE.GROUND });
};

/**
 * One tick of the gun's heat: firing adds GUN_COOL, else it takes GUN_FIRE. Full, it is hot and
 * does not fire until it is cold again (GUN_COOL seconds from full). True: it fires this tick.
 */
export const heatUp = (g: GunHeat, fire: boolean): boolean => {
  const firing = fire && !g.hot;
  g.heat = firing ? Math.min(GUN_HEAT, g.heat + GUN_COOL) : Math.max(0, g.heat - GUN_FIRE);
  g.hot = g.heat >= GUN_HEAT || (g.hot && g.heat > 0);
  return firing;
};

/** What a gunner's step did: he left the gun, he fired, or neither. */
export type Manned = 'out' | 'fire' | '';

/**
 * A mounted body's step, the same on the host and the client: a press of USE gets him off (he
 * stands where he is, the gun free; the room's tick cools it from then on); else he stays at the gun's place, his look
 * held in its arc, and FIRE heats it (heatUp()) while `armed` (the match is on). Every other key is
 * ignored: no other weapon, no move.
 */
export const man = (
  p: PlayerState,
  i: Pick<Input, 'yaw' | 'pitch' | 'keys'>,
  seat: Seat,
  g: GunHeat,
  armed: boolean,
): Manned => {
  const out = (i.keys & KEY.USE) !== 0 && (p.held & KEY.USE) === 0;
  p.held = i.keys & (KEY.JUMP | KEY.DASH | KEY.USE);
  [p.ev, p.fall] = [0, 0];
  sit(p, seat, i.yaw, i.pitch);
  if (out) {
    g.by = NOBODY;
    return 'out';
  }
  return heatUp(g, armed && (i.keys & KEY.FIRE) !== 0) ? 'fire' : '';
};

/**
 * A bolt of the gun on `seat` by `by` of `team`, its look `yaw`, `pitch` (in the arc): from the
 * muzzles, GUN_MUZZLE ahead of the pivot along the look, a laser bolt (GUN_BOLT, at
 * GUN_BOLT_SPEED) flying GUN_RANGE metres, and taking GUN_HP. `id` names it.
 */
export const gunBolt = (
  seat: Seat,
  by: number,
  team: number,
  yaw: number,
  pitch: number,
  id: number,
): Flying => {
  const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
  const d = [-sy * cp, sp, -cy * cp];
  return {
    id: id & 255,
    by,
    team,
    x: seat[0] + d[0] * GUN_MUZZLE,
    y: seat[1] + d[1] * GUN_MUZZLE,
    z: seat[2] + d[2] * GUN_MUZZLE,
    dx: d[0],
    dy: d[1],
    dz: d[2],
    left: GUN_RANGE,
    burst: false,
    power: GUN_BOLT,
    hp: GUN_HP,
  };
};
