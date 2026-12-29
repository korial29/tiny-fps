import {
  HUNTER_LASER_HP,
  HUNTER_LASER_LOCK,
  FIRE_HP,
  FIRE_TICKS,
  RAIL_RANGE,
  RAIL_TICKS,
  RING_H,
  RING_KNOCK,
  RING_R,
  HUNTER_LASER_RANGE,
  RIFLE_SPEED,
} from '../constants/guns';
import { PLAYER_H, PLAYER_R, TICK_HZ } from '../constants/core';
import { SHOCK_TICKS } from '../constants/blade';
import { GLORY_DASH, EXEC, GLORY_TICKS } from '../constants/health';
import { onScreen } from '../gun';
import { PLASMA_LAG } from '../plasma';
import { lookAt, round } from '../repeater/rounds';
import { eyeHeight, forward, stumble } from '../physics';
import { ARM } from '../protocol/arm';
import { FRAG } from '../protocol/text';
import { beam } from '../rail';
import { shred } from '../survival/limbs';
import { glory } from '../tackle';
import { MODE } from '../types';
import type { PlayerState } from '../types';
import { hidden } from '../world';
import { mayTake } from './boss/execute';
import { weigh } from './infiltration';
import { FREE } from './shared';
import { aimedAt, girthOf } from '../survival/crawler/body';
import type { Player } from './shared';
import type { Room } from '../room';

/** The Hunter's kit: shoulder laser, wrist laser, ring, scorch, fry and feast. */
export const hunting = {
  /** The shoulder laser's assisted target, kept inside a narrow forward cone and clear line of sight. */
  shoulderTarget(this: Room, p: Player, view: number | undefined): PlayerState | undefined {
    const foes = this.enemies(p, view);
    const origin: [number, number, number] = [p.state.x, p.state.y + eyeHeight(p.state), p.state.z];
    const cp = Math.cos(p.state.pitch);
    const look: [number, number, number] = [
      -Math.sin(p.state.yaw) * cp,
      Math.sin(p.state.pitch),
      -Math.cos(p.state.yaw) * cp,
    ];
    let target: PlayerState | undefined;
    let best = 0.985;
    for (const foe of foes) {
      const point: [number, number, number] = [
        foe.x,
        foe.y + aimedAt(foe, eyeHeight(foe) * 0.65),
        foe.z,
      ];
      const delta = point.map((v, i) => v - origin[i]);
      const distance = Math.hypot(...delta);
      const alignment = distance
        ? delta.reduce((sum, v, i) => sum + (v / distance) * look[i], 0)
        : 1;
      if (distance < HUNTER_LASER_RANGE && alignment > best && !hidden(this.world, origin, point)) {
        best = alignment;
        target = foe;
      }
    }
    return target;
  },

  /** The enemy `id` as `p` saw him at `view`, while he is up, in range and on p's screen (onScreen()). */
  lockedOn(this: Room, p: Player, id: number, view: number | undefined): PlayerState | undefined {
    const foe = this.enemies(p, view).find(q => q.id === id);
    const eye = [p.state.x, p.state.y + eyeHeight(p.state), p.state.z];
    const point = foe && [foe.x, foe.y + aimedAt(foe, eyeHeight(foe) * 0.65), foe.z];
    return foe &&
      point &&
      !foe.down &&
      Math.hypot(...point.map((v, i) => v - eye[i])) < HUNTER_LASER_RANGE &&
      onScreen(eye, p.state.yaw, p.state.pitch, point)
      ? foe
      : undefined;
  },

  /**
   * A shot of the shoulder cannon (gun.ts paces them). The first enemy in its line takes
   * HUNTER_LASER_HP, and one it puts down is torn apart.
   */
  shoulder(this: Room, p: Player, view: number | undefined): void {
    const foe = this.guided(p, view, HUNTER_LASER_HP);
    if (foe) {
      shred(foe.state, false);
    }
  },

  /**
   * A shot of the wrist laser (repeater/trigger.ts paces them): a round like the laser rifle's, down
   * the look, or at the foe locked on, ahead of him by the way he goes while it flies.
   */
  pulse(this: Room, p: Player, view = 0): void {
    const id = this.lockedFoe(p, view)?.id;
    const foe = this.players().find(q => q.info.id === id)?.state;
    let from = p.state;
    if (foe) {
      // The host flies it on by his lag at once (shoot()).
      const lag = (this.ticks - view + 0x10000) % 0x10000;
      const late = lag < 0x8000 ? Math.min(lag, PLASMA_LAG) / TICK_HZ : 0;
      const t = Math.max(
        0,
        Math.hypot(foe.x - from.x, foe.y - from.y, foe.z - from.z) / RIFLE_SPEED - late,
      );
      const chest = foe.y + aimedAt(foe, eyeHeight(foe) * 0.65);
      const at = [foe.x + foe.vx * t, chest + foe.vy * t, foe.z + foe.vz * t];
      from = { ...from, ...lookAt(from, at) };
    }
    this.shoot(p, view, round(from, p.info.team));
  },

  /** The foe `p` has been locked on for HUNTER_LASER_LOCK, as he saw him at `view`. */
  lockedFoe(this: Room, p: Player, view: number | undefined): PlayerState | undefined {
    const lock = this.hunterLocks.get(p.info.id);
    return lock && this.ticks - lock.since >= HUNTER_LASER_LOCK
      ? this.lockedOn(p, lock.target, view)
      : undefined;
  },

  /**
   * A guided shot of `p`: at the foe locked on, else straight down the look. The first enemy in its
   * line takes `hp`; returned when that puts him down.
   */
  guided(this: Room, p: Player, view: number | undefined, hp: number): Player | undefined {
    const target = this.lockedFoe(p, view);
    const aim = target
      ? {
          ...p.state,
          ...lookAt(p.state, [
            target.x,
            target.y + aimedAt(target, eyeHeight(target) * 0.65),
            target.z,
          ]),
        }
      : p.state;
    // The thin look: the seeking margin is the rail gun's bolt alone.
    const aimed = beam(this.world, aim, this.enemies(p, view), RAIL_RANGE, [0, 0], false);
    const foe = this.players().find(q => q.info.id === aimed.hit?.id);
    if (foe) {
      p.state.hits = (p.state.hits + 1) & 255;
      if (this.shot(foe, hp, p, aimed.d[0], aimed.d[2], FRAG.GUN, false, ARM.CANNON)) {
        return foe;
      }
    }
    return undefined;
  },

  /**
   * The rail gun's ring of `p` at the view tick `view`: every enemy within RING_R of him as `p` drew
   * him, within RING_H of his height and in sight of his chest, is electrocuted for RAIL_TICKS (a
   * first hp at once, slowed) and, still up and in no lock, shocked out of the ring. One hit for `p`.
   */
  ring(this: Room, p: Player, view: number | undefined): void {
    const me = p.state;
    const c: [number, number, number] = [me.x, me.y + 1, me.z];
    let hit = false;
    for (const seen of this.enemies(p, view)) {
      const foe = this.players().find(q => q.info.id === seen.id);
      const [dx, dz] = [seen.x - me.x, seen.z - me.z];
      const d = Math.hypot(dx, dz);
      if (
        !foe ||
        d > RING_R + girthOf(seen) ||
        Math.abs(seen.y - me.y) > RING_H ||
        hidden(this.world, c, [seen.x, seen.y + aimedAt(seen, 1), seen.z])
      ) {
        continue;
      }
      hit = true;
      [foe.burn, foe.railer, foe.state.slow] = [0, p, RAIL_TICKS];
      this.fry(foe);
      if (!foe.state.down && !foe.state.lock) {
        stumble(foe.state, dx / (d || 1), dz / (d || 1), SHOCK_TICKS, RING_KNOCK);
        foe.state.zap = true;
        foe.by = p.info.id;
      }
    }
    if (hit) {
      me.hits = (me.hits + 1) & 255;
    }
  },

  /** The map's flames (WorldDef.fires) burn a body in them: FIRE_HP on the first tick, then each FIRE_TICKS, nobody's hit. */
  scorch(this: Room, p: Player): void {
    const { x, y, z, hp } = p.state;
    const fires = this.world.def.fires;
    const lit =
      hp > 0 &&
      fires?.some(
        ([fx, fy, fz, r, h]) =>
          Math.hypot(x - fx, z - fz) < r + PLAYER_R && y < fy + h && y + PLAYER_H > fy,
      );
    p.scorch = lit ? (p.scorch ?? 0) + 1 : 0;
    if (p.scorch % FIRE_TICKS === 1) {
      this.harm(p, FIRE_HP);
    }
  },

  /** `hp` of the rail gun's lightning to `foe` from `by`; if it puts him down he is disintegrated (`fried`). */
  fry(this: Room, foe: Player, by = foe.railer, hp = 1): void {
    const r = by?.state ?? foe.state;
    foe.state.fried = this.shot(foe, hp, by, foe.state.x - r.x, foe.state.z - r.z, FRAG.RAIL);
  },

  /**
   * E pressed by `p`: the nearest enemy who is up, within GLORY_ARC of its look where `p` drew him,
   * and in no lock, is glory killed (glory()): within GLORY_REACH, with GLORY_HP or less, the
   * xeno's in sight, at any health (the user, 2026-11-16). The two are locked (`lock`, `foe`),
   * his flag dropped, `p` dashing in front of him: the xeno to a metre for GLORY_TICKS (the
   * user, 2026-11-16), anyone else for an execution of EXEC.TICKS (`exec`, the user 2026-11-17: no
   * longer at once), to EXEC.REACH with the katana in hand, else to EXEC.FIST with the fists (the
   * user, 2026-11-17: a glory kill for everyone); duel() ends it. True when it happened.
   */
  feast(this: Room, p: Player, view: number | undefined): boolean {
    const me = p.state;
    const xeno = this.kit(p).xeno;
    // A guard of the Dictator's has the attacks of his halberd alone (halberd/).
    if (me.down || me.stun || me.lock || me.halberd || me.mode === MODE.RIDE) {
      return false;
    }
    // Where `p` drew them, with their health and lock as they are now.
    const seen = glory(
      me,
      this.enemies(p, view).flatMap(s => {
        const q = this.players().find(o => o.info.id === s.id);
        const { hp, down, lock, mode, crawler, giant, dread, kaze, shrine } = q?.state ?? s;
        // The Dictator only while he is stunned (room/boss/execute.ts), the xeno's bite too.
        // An infiltration's guard taken from behind, whatever his health (room/infiltration.ts).
        const at = q && mayTake(this, p, s.id) ? weigh(this, me, { ...s, hp }) : undefined;
        return at === undefined
          ? []
          : [{ ...s, hp: at, down, lock, mode, crawler, giant, dread, kaze, shrine }];
      }),
      xeno ? this.world : undefined,
    );
    const foe = this.players().find(q => q.info.id === seen?.id);
    if (!seen || !foe) {
      return false;
    }
    // To where he stands now, not where `p` drew him: the lock stops him there, and at a run he is a
    // metre or more past what `p` saw (the user, 2026-12-28). On the very same spot, by its look.
    const way = [foe.state.x - me.x, foe.state.z - me.z];
    const far = Math.hypot(...way);
    const [dx, dz] = far > 1e-3 ? way.map(c => c / far) : forward(me.yaw);
    this.drop(foe.info.id);
    // The two stand apart by their bodies' girth (Kit), so neither goes into the other.
    const girth = (this.kit(p).girth ?? 0) + (this.kit(foe).girth ?? 0);
    const [lock, near] = xeno
      ? [GLORY_TICKS, 1]
      : [EXEC.TICKS, (me.wield ? EXEC.REACH : EXEC.FIST) + girth];
    for (const [a, b, exec] of [
      [p, foe, EXEC.KILLER],
      [foe, p, EXEC.VICTIM],
    ] as const) {
      Object.assign(a.state, { ...FREE, lock, foe: b.info.id, pressed: true });
      Object.assign(a.state, { swing: 0, charge: 0, stun: 0, zap: false, vx: 0, vz: 0 });
      a.state.exec = xeno ? 0 : exec;
    }
    // It dashes in front of him over the lock's first GLORY_DASH ticks (step() in gun.ts), or
    // steps back from him when closer: E pressed on him would leave the two in each other.
    const v = ((far - near) * TICK_HZ) / GLORY_DASH;
    [me.vx, me.vz] = [Math.fround(dx * v), Math.fround(dz * v)];
    return true;
  },
};
