// One step of the player: the entry point of the movement.
import {
  DASH_COOLDOWN,
  DASH_EXIT_SPEED,
  DASH_TICKS,
  JUMP_BUFFER_TICKS,
  ROLL_WINDOW,
  SPRINT_SPEED,
} from '../constants/movement';
import { wireAt } from '../assault/wire';
import { MAX_PITCH } from '../constants/core';
import { SLOW_SPEED } from '../constants/guns';
import { DAZE_SPEED, DAZE_TICKS, GUARD_PACE } from '../constants/blade';
import { guarding } from '../gun/guard';
import { KEY, MODE, SIDE } from '../types';
import type { Input, PlayerState } from '../types';
import { KITS } from '../kit';
import type { Kit } from '../kit';
import type { World } from '../world';
import { norm, forward, f32, len } from './maths';
import { respawn, sink, onFloor, floored, snag } from './state';
import type { Body } from './collision';
import { cap } from './control';
import type { Ctl } from './control';
import { hang, climb } from './ledge';
import { cling } from './wall';
import { hangUnder } from './ceiling';
import { free, wade, swim } from './modes';
import { tow } from './tow';
import { vault, vaultAt } from './vault';

/**
 * Applies one input for 1 / TICK_HZ s, in place: yaw and pitch from the input (pitch clamped to
 * MAX_PITCH), then the step of the current mode (see the top of the file). Feet under the world's
 * kill floor put the player back at a spawn of his `team` (EV.RESPAWN), or stop him there in capture
 * the flag (sink()). `bodies` are the rovers'
 * (hull(), rover.ts) as they stand when the step runs: walls and floors for this step alone.
 */
export const move = (
  p: PlayerState,
  i: Input,
  w: World,
  team = 0,
  bodies: readonly Body[] = [],
  kit: Kit = KITS[0],
): void => {
  p.yaw = norm(i.yaw);
  p.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, i.pitch));

  const f = (i.keys & KEY.FORWARD ? 1 : 0) - (i.keys & KEY.BACK ? 1 : 0);
  const s = (i.keys & KEY.RIGHT ? 1 : 0) - (i.keys & KEY.LEFT ? 1 : 0);
  // Floored, the keys move him no more.
  const n = floored(p) ? Infinity : len(f, s) || 1;
  const [fx, fz] = forward(p.yaw);
  const pressed = (bit: number): boolean => (i.keys & bit) !== 0 && (p.held & bit) === 0;
  // A stumble (STUMBLE_TICKS steps from the tackle) drops the jump and dash presses.
  const stumbling = p.stun > 0;
  // Seated in a rover: it carries him (seat(), rover.ts) and the keys are its own.
  const riding = p.mode === MODE.RIDE;
  // In the landing's barbed wire: no jump, no dash, no slide, no hold on a wall (assault/wire.ts).
  const caught = !!w.def.assault?.wires && !riding && !!wireAt(w, p);
  const c: Ctl = {
    // No sprint behind the katana's guard.
    keys: guarding(p) ? i.keys & ~KEY.SPRINT : i.keys,
    stumble: stumbling,
    jump: !stumbling && !riding && !caught && pressed(KEY.JUMP),
    dash: !stumbling && !riding && !caught && !kit.zombie && pressed(KEY.DASH),
    fwd: f > 0,
    wx: (fx * f - fz * s) / n,
    wz: (fz * f + fx * s) / n,
    fx,
    fz,
    bodies,
    kit,
    caught,
    // A gun in hand: one carried, and the katana not in hand (gun.ts's choice at the last step).
    // The ninja's weapons are light: only drawing his bow (the gun's slot, a charge) slows him.
    pace: guarding(p)
      ? GUARD_PACE
      : kit.ninja
        ? !p.wield && !p.sided && !p.railed && !p.rifled && (p.charge ?? 0) > 0
          ? kit.slow
          : 1
        : !p.fists && !p.wield && (p.ammo >= 0 || (p.rail ?? -1) >= 0 || (p.rifle ?? -1) >= 0)
          ? kit.slow
          : 1,
  };

  const before = p.mode;
  p.ev = 0;
  p.fall = 0;
  if (c.jump) {
    // The press tick uses one: a press stays good for JUMP_BUFFER_TICKS steps after it.
    p.buffer = JUMP_BUFFER_TICKS + 1;
  }
  // Crouch held in the air keeps a big drop's roll ready; let go, it stays so ROLL_WINDOW ticks.
  if (p.mode === MODE.AIR && i.keys & KEY.CROUCH) {
    p.tuck = ROLL_WINDOW + 1;
  }
  if (stumbling) {
    p.stun--;
  }
  if (p.dash > 0) {
    p.dash--;
    // The burst is over: the speed falls from DASH_EXIT_SPEED to the top speed.
    if (p.dash === DASH_COOLDOWN - DASH_TICKS) {
      cap(p, DASH_EXIT_SPEED);
    }
  }

  if (caught) {
    snag(p);
  }

  if (p.mode === MODE.HANG) {
    hang(p, w, c);
  }
  if (p.mode === MODE.CLING) {
    if (p.wall === SIDE.CEILING) {
      hangUnder(p, w, c);
    } else {
      cling(p, w, c);
    }
  }
  if (p.mode === MODE.TOW || p.mode === MODE.DANGLE) {
    tow(p, w, c);
  } else if (p.mode === MODE.SWIM) {
    swim(p, w, c);
  } else if (p.mode === MODE.CLIMB) {
    climb(p, w, c);
  } else if (p.mode === MODE.VAULT || vaultAt(p, w, c)) {
    vault(p, w, c);
  } else if (p.mode !== MODE.HANG && p.mode !== MODE.CLING && !riding) {
    free(p, w, c);
  }

  wade(p, w);

  // Drained by the rail gun's ring: slowed on the floor plane, once its throw is over.
  if (p.slow) {
    p.slow--;
    if (!p.stun) {
      cap(p, SLOW_SPEED);
    }
  }
  // Dazed by a melee hit: the cap climbs back to the sprint as the steps run out, once the stumble is over.
  if (p.daze && !p.stun) {
    p.daze--;
    const back = DAZE_TICKS - p.daze;
    cap(p, DAZE_SPEED + ((SPRINT_SPEED - DAZE_SPEED) * back) / DAZE_TICKS);
  }
  if (p.y < w.def.floor && p.mode !== MODE.SWIM) {
    // Fallen off the roofs: back at the spawn of the player's id in his team, but in capture the
    // flag, where he lies his time as any other death (sink()).
    if (w.camps) {
      sink(p, w);
    } else {
      respawn(p, w, team, kit);
    }
  }
  p.t = p.mode === before ? Math.min(255, p.t + 1) : p.t;
  p.buffer = Math.max(0, p.buffer - 1);
  p.tuck = Math.max(0, (p.tuck ?? 0) - 1);
  if (p.mode === MODE.AIR && before === MODE.AIR) {
    p.coyote = Math.max(0, p.coyote - 1);
  }
  p.held = i.keys & (KEY.JUMP | KEY.DASH | KEY.USE);
  p.ground = onFloor(p.mode);
  // Host and client then hold identical values and the snapshot carries them exactly, so the
  // replay is exact (barring Math.sin / Math.cos differences between JS engines).
  p.x = f32(p.x);
  p.y = f32(p.y);
  p.z = f32(p.z);
  p.vx = f32(p.vx);
  p.vy = f32(p.vy);
  p.vz = f32(p.vz);
  p.edge = f32(p.edge);
};
