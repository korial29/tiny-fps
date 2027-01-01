// The player's state: its rest value, spawn and respawn, body size per mode, stumble and fall damage.
import { LYING } from '../gun/lying';
import {
  AIR_JUMPS,
  COYOTE_TICKS,
  DASH_COOLDOWN,
  DASH_TICKS,
  LOW_EYE,
  LOW_H,
  ROLL_DROP,
  STUMBLE_KNOCK,
  STUMBLE_TICKS,
} from '../constants/movement';
import { armLander } from '../assault/arms';
import { WIRE_SPEED } from '../assault/data';
import { sideOf, sidearm } from '../deathmatch';
import { EYE, SWIM_EYE, GRAVITY, JUMP_SPEED, PLAYER_H, RUN_SPEED } from '../constants/core';
import { CEILING, HP_MAX, FALL_HP, FALL_SAFE } from '../constants/health';
import { SHOCK_TICKS } from '../constants/blade';

import { EV, LIMB, MODE, SIDE } from '../types';
import type { PlayerState } from '../types';
import { KITS } from '../kit';
import { grant } from '../rank';
import { rearm } from '../caves/step';
import type { Kit } from '../kit';
import type { World } from '../world';
import { norm, f32, len } from './maths';

/** The movement fields of a player at rest on a floor, for a state built by hand. */
export const STILL = {
  vx: 0,
  vz: 0,
  mode: MODE.GROUND as number,
  t: 0,
  wall: SIDE.NONE as number,
  edge: 0,
  jumps: AIR_JUMPS,
  dashes: 1,
  dash: 0,
  stun: 0,
  coyote: COYOTE_TICKS,
  buffer: 0,
  tuck: 0,
  held: 0,
  hp: HP_MAX,
  armor: 0,
  ammo: -1,
  cool: 0,
  mag: 0,
  cap: 0,
  reload: 0,
  rack: false,
  down: 0,
  shots: 0,
  hits: 0,
  blade: false,
  wield: false,
  fists: false,
  side: -1,
  sideMag: 0,
  sided: false,
  swing: 0,
  cut: 0,
  zap: false,
  bump: false,
  ram: 0,
  lost: LIMB.NONE as number,
  shred: false,
  rail: -1,
  railed: false,
  rifle: -1,
  clip: 0,
  rifled: false,
  nades: 0,
  lob: 0,
  inRifle: false,
  flak: -1,
  shells: 0,
  flaked: false,
  inFlak: false,
  rockets: -1,
  tubes: 0,
  volley: 0,
  tight: false,
  loading: 0,
  rocketed: false,
  inRocket: false,
  inRail: false,
  zapping: false,
  slow: 0,
  daze: 0,
  rest: 0,
  fried: false,
  heavy: false,
  chain: false,
  guard: 0,
  tow: 0,
  ev: 0,
  fall: 0,
};

/** A player standing on spawn point n of a team (modulo the count): the red team's by default. */
export const spawn = (
  id: number,
  w: World,
  n: number,
  team = 0,
  kit: Kit = KITS[0],
): PlayerState => {
  // The infiltration's player starts, and comes back, outside the fort (infiltration/), the uprising's in his garrison (uprising/), here and at his page alike.
  // The caves' (caves/) comes back at his part's place, with what he has found.
  const caves = kit.captive && w.caves;
  const spawns = caves
    ? [caves.back ?? caves.def.parts[caves.part].back]
    : w.def.fort && !sideOf(team)
      ? [w.def.fort.start]
      : w.def.revolt && !sideOf(team)
        ? [w.def.revolt.start]
        : w.def.teams[sideOf(team)].spawns;
  const [x, y, z, yaw] = spawns[((n % spawns.length) + spawns.length) % spawns.length];
  const p: PlayerState = {
    id,
    x: f32(x),
    y: f32(y),
    z: f32(z),
    vy: 0,
    yaw: norm(yaw),
    pitch: 0,
    ground: true,
    ...STILL,
    // A ranked kit's (conquest) weapons come from its rank below, the deathmatch pistol with them.
    ...(kit.rank === undefined ? sidearm(team, kit) : {}),
    hp: kit.hp,
    // The Hunter too starts with his blades alone: he finds the rest on the racks (gun.ts step()).
    blade: !!kit.katana,
    wield: !!kit.katana,
    // Left out of everyone else's, as a snapshot leaves it.
    ...(kit.halberd && { halberd: true }),
  };
  // In a ranked room every weapon his rank has unlocked, full (rank/); no rack there.
  if (caves) {
    rearm(p, caves, kit);
  } else {
    grant(p, kit);
  }
  // The landing's (assault/): its own weapons at every spawn, in a room without ranks.
  if (w.def.assault && kit.rank === undefined) {
    armLander(p, kit);
  }
  return p;
};

/**
 * Puts the player back at the spawn of his id in his team, looking where he looked, with full
 * health and the gun he comes in with, if any (EV.RESPAWN). The shot and hit counters go on: a reset would read as a shot.
 */
export const respawn = (p: PlayerState, w: World, team: number, kit: Kit = KITS[0]): void => {
  const { yaw, pitch, id, shots, hits } = p;
  Object.assign(p, spawn(id, w, id, team, kit), { yaw, pitch, shots, hits, ev: p.ev | EV.RESPAWN });
};

/**
 * Capture the flag's fall under the kill floor (World.camps; the user, 2026-12-23): instead of coming
 * back at once he lies there, out of his seat, on host and client at the same step. The host then
 * counts it as any other death (Room.plunge()) and brings him back in his camp.
 */
export const sink = (p: PlayerState, w: World): void => {
  Object.assign(p, { y: f32(w.def.floor), vx: 0, vy: 0, vz: 0 });
  if (!p.down) {
    Object.assign(p, LYING, { fell: 0 });
  }
  if (p.mode === MODE.RIDE) {
    Object.assign(p, { mode: MODE.AIR, t: 0, coyote: 0 });
  }
};

/** The modes with the feet on a floor: ground, slide, crouch, and a big drop's roll or hard landing. */
export const onFloor = (m: number): boolean =>
  m === MODE.GROUND || m === MODE.SLIDE || m === MODE.CROUCH || m === MODE.ROLL || m === MODE.HARD;

/** The low modes: the slide, the crouch and the roll. */
const low = (m: number): boolean => m === MODE.SLIDE || m === MODE.CROUCH || m === MODE.ROLL;

/** What tells how a body is held: its mode, and the side it clings to. */
type Held = Pick<PlayerState, 'mode'> & Partial<Pick<PlayerState, 'wall'>>;

/** Whether it holds to a ceiling (physics/ceiling.ts): flat under it, `y` CEILING.H below the rock. */
export const overhead = (p: Partial<Held>): boolean =>
  p.mode === MODE.CLING && p.wall === SIDE.CEILING;

/** The height of the cylinder in this mode. */
export const heightOf = (p: Held): number =>
  low(p.mode) ? LOW_H : overhead(p) ? CEILING.H : PLAYER_H;

/** The camera height above the feet in this mode. */
export const eyeHeight = (p: Held): number =>
  p.mode === MODE.SWIM ? SWIM_EYE : low(p.mode) ? LOW_EYE : overhead(p) ? CEILING.EYE : EYE;

/** Horizontal speed, m/s. */
export const speedOf = (p: Pick<PlayerState, 'vx' | 'vz'>): number => len(p.vx, p.vz);

/** Running faster than a walk on the ground: the sprint, for the animation to pump the arms. */
export const sprinting = (p: Pick<PlayerState, 'mode' | 'vx' | 'vz'>): boolean =>
  p.mode === MODE.GROUND && len(p.vx, p.vz) > RUN_SPEED + 0.5;

/** The health a landing at `fall` m/s takes (PlayerState.fall): none up to FALL_SAFE. */
export const bruise = (fall: number): number =>
  fall > FALL_SAFE ? Math.ceil((fall - FALL_SAFE) / FALL_HP) : 0;

/** The world's gravity: GRAVITY times the map's share (the moon's half gravity, the user, 2026-11-09). */
export const gravity = (w: World): number => GRAVITY * (w.def.gravity ?? 1);

/**
 * Whether a landing at `hit` m/s ends a big drop: from ROLL_DROP m or higher, the height scaled by
 * the square of the class's `jump` speed (a higher jumper's own jumps never reach it), under the
 * map's pull.
 */
export const big = (hit: number, w: World, jump: number): boolean => {
  const k = jump / JUMP_SPEED;
  return hit * hit > 2 * gravity(w) * ROLL_DROP * k * k;
};

/** Whether an arc of energy floored `p` (FLOOR_TICKS): he lies down for the stun's ticks over SHOCK_TICKS, and does not move. */
export const floored = (p: Pick<PlayerState, 'zap' | 'stun'>): boolean =>
  !!p.zap && p.stun > SHOCK_TICKS;

/**
 * Changes the mode, and starts counting the time in it. Off a ceiling the body is its full height
 * again, its head where the rock was: whatever ends the hold (a drop, an edge, a stumble) passes here.
 */
export const enter = (p: PlayerState, mode: number): void => {
  if (p.wall === SIDE.CEILING) {
    p.y = f32(p.y + CEILING.H - PLAYER_H);
    p.wall = SIDE.NONE;
  }
  p.mode = mode;
  p.t = 0;
};

/**
 * The barbed wire holds the player (move(), assault/wire.ts): his speed on the floor plane cut to
 * WIRE_SPEED, the slide with it, a jump press and a dash's burst dropped, his hold on a wall and the
 * ninja's pull let go. A ledge he hangs from or climbs, a top he vaults over: his hands carry him on.
 */
export const snag = (p: PlayerState): void => {
  if (p.mode === MODE.HANG || p.mode === MODE.CLIMB || p.mode === MODE.VAULT) {
    return;
  }
  const s = len(p.vx, p.vz);
  if (s > WIRE_SPEED) {
    p.vx *= WIRE_SPEED / s;
    p.vz *= WIRE_SPEED / s;
  }
  p.dash = Math.min(p.dash, DASH_COOLDOWN - DASH_TICKS);
  p.buffer = 0;
  if (
    p.mode === MODE.WALLRUN ||
    p.mode === MODE.CLING ||
    p.mode === MODE.TOW ||
    p.mode === MODE.DANGLE
  ) {
    p.ev |= p.mode === MODE.WALLRUN ? EV.WALLRUN_END : 0;
    p.vy = Math.min(p.vy, 0);
    p.edge = 0;
    enter(p, MODE.AIR);
  }
};

/**
 * A tackle lands on the player: he stumbles for `ticks` (STUMBLE_TICKS) and is thrown `knock`
 * (STUMBLE_KNOCK) m/s along (dx, dz), a unit vector (the tackler's way). It ends a dash, a wall-run,
 * a hang, a climb, a vault and the ninja's pull to a wall, and clears a jump press and the coyote window. For the host to call between
 * two steps. The katana's shock calls it with its own ticks and knock.
 */
export const stumble = (
  p: PlayerState,
  dx: number,
  dz: number,
  ticks = STUMBLE_TICKS,
  knock = STUMBLE_KNOCK,
): void => {
  p.stun = ticks;
  // A stumble of another kind ends a bump's: the hands work in it (the bump sets it again after).
  if (p.bump) {
    p.bump = false;
  }
  p.vx = f32(dx * knock);
  p.vz = f32(dz * knock);
  p.dash = Math.min(p.dash, DASH_COOLDOWN - DASH_TICKS);
  p.coyote = 0;
  p.buffer = 0;
  const towed = p.mode === MODE.TOW || p.mode === MODE.DANGLE;
  if (p.mode === MODE.HANG || p.mode === MODE.CLIMB || towed) {
    p.vy = 0;
  }
  if (
    towed ||
    p.mode === MODE.HANG ||
    p.mode === MODE.CLIMB ||
    p.mode === MODE.WALLRUN ||
    p.mode === MODE.CLING ||
    p.mode === MODE.RIDE ||
    p.mode === MODE.VAULT
  ) {
    enter(p, MODE.AIR);
    p.edge = 0;
  }
};
