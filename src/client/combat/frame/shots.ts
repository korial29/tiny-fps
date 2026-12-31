// The own shots of the frame: their flashes, sounds and balls from the own muzzle, and its charge.
import { CHARGE_TAP } from '../../../shared/constants/guns';
import { lobbed } from '../../../shared/plasma';
import { cooled, shotPitch } from '../pistol';
import { rocketed } from '../../../shared/repeater/rounds';
import type { PlayerState } from '../../../shared/types';
import { basis } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { SOUND } from '../../sfx/sounds';
import { filled, heat } from '../cues';
import { muzzleOf } from '../events';
import { blast, bucked } from '../flak';
import { loosed } from '../crossbow';
import { launched } from '../rocket';
import type { CombatState } from '../state';
import type { View } from '../types';
import { arms } from '../../weapons/kit';

/** The own shots since the last frame, from the own muzzle in view `v`, which it returns. */
export const ownShots = (s: CombatState, v: View, now: number): Vec3 => {
  const { audio, tracer, balls, hunter, ninja, throwCue } = s;
  const { rate, laser, lase, cannon, pulse, discharge, thump } = s.cues;
  // The own shots: a flash on the muzzle, and their balls, which leave it.
  const [, u, f] = basis(v.yaw, v.drawn);
  const from = muzzleOf(v);
  tracer.mount(from);
  for (const [k, p] of s.pending.entries()) {
    // A double damage running: its sound over the shot's.
    if (p.fury) {
      audio.play(SOUND.FURY, undefined, -1.5);
    }
    if (p.flaked && hunter(p.id)) {
      if (rocketed(p)) {
        balls.volley?.(p, now);
        launched(tracer, audio, from, f, rate());
      } else {
        pulse(p, from, now, undefined, s.locked);
      }
      continue;
    }
    if (p.flaked) {
      // One barrel's shards or both barrels' pellets, from the barrels that fired.
      const buck = bucked(s.thrown[k]);
      balls.flak?.(p, now, buck);
      blast(tracer, audio, from, basis(v.yaw, v.drawn), buck, p.shells ?? 0, true);
      continue;
    }
    if (p.rocketed && ninja(p.id)) {
      balls.fire(p, now);
      loosed(tracer, audio, from, rate(), undefined, !v.scoped);
      continue;
    }
    if (p.rocketed) {
      balls.volley?.(p, now, p.volley);
      launched(tracer, audio, from, f, rate());
      continue;
    }
    // The Hunter's disc, in the laser rifle's slot (the user, 2026-11-23).
    const discShot = hunter(p.id) && !!p.rifled;
    if (p.wield && !discShot) {
      balls.fire(p, now);
      continue;
    }
    if (ninja(p.id)) {
      // His throws leave his hand, his arrows and darts their bow and tube: no flash.
      balls.fire(p, now);
      throwCue(p);
      continue;
    }
    if (lobbed(p)) {
      // The launcher's mouth, under and behind the rifle's.
      const [dy, dz] = [
        arms.NADE_MUZZLE[1] - arms.RIFLE_MUZZLE[1],
        arms.RIFLE_MUZZLE[2] - arms.NADE_MUZZLE[2],
      ];
      thump(p, from.map((c, i) => c + u[i] * dy + f[i] * dz) as Vec3, now);
      continue;
    }
    if (p.rifled && !discShot) {
      lase(p, from, now);
      continue;
    }
    if (hunter(p.id) && p.railed) {
      // From the shoulder cannon's muzzle as the own view draws it.
      cannon(p, from, undefined, s.locked);
      continue;
    }
    if (p.railed) {
      discharge(p);
      continue;
    }
    // The Hunter's pistol fires plasma, as the marine's gun.
    const harpoon = hunter(p.id) && !discShot && !p.sided;
    balls.fire(p, now, harpoon, discShot);
    if (discShot) {
      audio.play(SOUND.HUNTER_DISC_THROW, undefined, -2.3, rate());
    } else {
      tracer.flash(from, true, heat(p.power), hunter(p.id) && !!p.sided);
      // The marine's keep their pitch, and have no plasma to cool after a series (the user, 2026-12-30).
      const pitch = s.marine(p.id) ? 1 : shotPitch(s.volley, now);
      laser(p.id, undefined, p.power, harpoon, pitch);
    }
  }
  if (cooled(s.volley, now, s.cooled)) {
    audio.play(SOUND.PLASMA_TAIL, undefined, -3, rate());
  }
  return from;
};

/** The own muzzle charging, added to `hot`. */
export const ownHot = (
  s: CombatState,
  from: Vec3 | undefined,
  me: PlayerState | undefined,
  hot: { p: Vec3; k: number }[],
) => {
  // The ninja has no muzzle: his `charge` is a throw's wind-up (shared/ninja/throw.ts) or the yumi's
  // draw, which lights nothing at the arrow's tip (the user, 2026-12-15).
  if (
    from &&
    me &&
    !me.wield &&
    !s.ninja(me.id) &&
    !s.beast(me.id) &&
    (me.charge ?? 0) >= CHARGE_TAP
  ) {
    hot.push({ p: from, k: filled(me.charge) });
  }
};
