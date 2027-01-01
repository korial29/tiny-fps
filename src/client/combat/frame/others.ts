// Each other player's frame: his shots, cries, charge and dash, cuts, blows and weapons, from what he was.
import { bombIn, hookIn } from '../../ninja/wind';
import { CHARGE_MAX, CHARGE_TAP } from '../../../shared/constants/guns';
import { clawing, strike } from '../../../shared/blade';
import { powerOf } from '../../../shared/gun';
import { reaping } from '../../../shared/ninja/hook';
import { eyeHeight } from '../../../shared/physics';
import { lobbed } from '../../../shared/plasma';
import { rocketed } from '../../../shared/repeater/rounds';
import type { PlayerState } from '../../../shared/types';
import { db } from '../../sfx/audio';
import { blowOf, blowing } from '../../gait/fists';
import { armOff } from '../../ragdoll/off';
import { basis } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Zap } from '../../tesla/types';
import { SOUND } from '../../sfx/sounds';
import { HEAVY_CUE, FIST_CUE, THUD } from '../constants';
import { begun, filled, heat } from '../cues';
import { swept, swung, life, dreadful } from '../events';
import { blast, bucked } from '../flak';
import { handled, loosed } from '../crossbow';
import { launched, loads } from '../rocket';
import { fists } from '../state';
import type { CombatState } from '../state';
import type { Blade } from '../types';
import { arms } from '../../weapons/kit';

/** His rail gun's bolt, and the shot he fired since the last frame (his `shots` went on), heard at `at`. */
const shots = (s: CombatState, p: PlayerState, at: Vec3, zaps: Zap[], dt: number, now: number) => {
  const { audio, tracer, hunter, ninja, gun } = s;
  const { rate, laser, lase, cannon, pulse, discharge, thump, zap, bolt } = s.cues;
  const was = s.seen.get(p.id);
  const zapping = !!p.zapping && !(hunter(p.id) && p.railed);
  // His bolt's thunder crack as it goes out and its tail as it stops, where he is.
  bolt(p.id, zapping, at);
  if (zapping) {
    zap(zaps, p, gun(p), dt, now, at);
  }
  if (was !== undefined && p.shots != was && p.fury) {
    audio.play(SOUND.FURY, at, -1.5);
  }
  if (was !== undefined && p.shots != was && p.flaked && hunter(p.id)) {
    if (rocketed(p)) {
      launched(tracer, audio, gun(p), basis(p.yaw, p.pitch)[2], rate(), at);
    } else {
      pulse(p, gun(p), now, at);
    }
  } else if (was !== undefined && p.shots != was && p.flaked) {
    // His flak shotgun's shot: its balls come with the snapshots.
    const buck = bucked((p.shots - was) & 255);
    blast(tracer, audio, gun(p), basis(p.yaw, p.pitch), buck, p.shells ?? 0, false, at);
  } else if (was !== undefined && p.shots != was && p.rocketed && ninja(p.id)) {
    loosed(tracer, audio, gun(p), rate(), at);
  } else if (was !== undefined && p.shots != was && p.rocketed) {
    launched(tracer, audio, gun(p), basis(p.yaw, p.pitch)[2], rate(), at);
  } else if (was !== undefined && p.shots != was && ninja(p.id) && !p.wield) {
    s.throwCue(p, at);
  } else if (was !== undefined && p.shots != was && lobbed(p)) {
    thump(p, gun(p), now, at);
  } else if (was !== undefined && p.shots != was && hunter(p.id) && p.railed) {
    cannon(p, gun(p), at);
  } else if (was !== undefined && p.shots != was && p.railed) {
    discharge(p, at);
  } else if (was !== undefined && p.shots != was && hunter(p.id) && p.rifled) {
    audio.play(SOUND.HUNTER_DISC_THROW, at, -2.3, rate());
  } else if (was !== undefined && p.shots != was && p.rifled) {
    lase(p, gun(p), now, at);
  } else if (was !== undefined && p.shots != was) {
    // His charge at the last frame gives the strength of the shot.
    const c = s.charges.get(p.id) ?? 0;
    const power = c >= CHARGE_TAP ? Math.min(powerOf(c), CHARGE_MAX) : 1;
    tracer.flash(gun(p), false, heat(power), hunter(p.id) && !!p.sided);
    laser(p.id, at, power, hunter(p.id) && !p.sided);
  }
  s.seen.set(p.id, p.shots);
};

/** His cry when hurt, a xeno's hiss and shriek, and his muzzle charging, added to `hot`. */
const lifeAndCharge = (s: CombatState, p: PlayerState, at: Vec3, hot: { p: Vec3; k: number }[]) => {
  const { audio, beast } = s;
  const { rate } = s.cues;
  const lived = s.lives.get(p.id);
  if (lived && life(p) < lived[0]) {
    s.cues.cry(p.id, p.down > 0 && !lived[1], at, dreadful({ life: lived[0], vy: lived[2] }, p));
  }
  // An arm the rifle burst off a xeno that lives on (ragdoll/arm.ts).
  const arm = beast(p.id) ? armOff(p) : 0;
  if (lived && arm && arm !== lived[3]) {
    audio.play(SOUND.SEVER, at, -1.5, rate());
  }
  s.lives.set(p.id, [life(p), p.down > 0, p.vy, arm]);
  // Another xeno: a hiss as its tail charges, a shriek as it dashes (its timer went up).
  const charged = s.charges.get(p.id);
  if (charged !== undefined && beast(p.id) && !p.down) {
    if (!charged && !clawing(p) && (p.charge ?? 0) > 0) {
      audio.play(SOUND.XENO_HISS, at, -4.4, rate());
    }
    if (p.dash > (s.dashed.get(p.id) ?? Infinity)) {
      audio.play(SOUND.SHRIEK, at, -1.9, rate());
    }
  }
  if (charged !== undefined && s.ninja(p.id) && hookIn(p) && begun(p.charge, charged)) {
    s.cues.kusari(p, at);
  }
  s.charges.set(p.id, p.charge ?? 0);
  s.dashed.set(p.id, p.dash);
  if (
    (p.charge ?? 0) >= CHARGE_TAP &&
    p.ammo >= 0 &&
    !p.wield &&
    // The ninja has no muzzle: a throw's wind-up or the yumi's draw lights nothing (the user, 2026-12-15).
    !s.ninja(p.id) &&
    !p.down
  ) {
    hot.push({ p: s.gun(p), k: filled(p.charge) });
  }
};

/** His swing's swish, his blow's thud (and its knock on the own player), his weapon drawn or reloaded. */
const hands = (s: CombatState, p: PlayerState, me: PlayerState | undefined, at: Vec3) => {
  const { audio, fx, beast, hunter } = s;
  const { swish, shing, reloads } = s.cues;
  const old = s.blades.get(p.id);
  s.claws.hear(p, old, at);
  const steel = p.wield && !beast(p.id) && !hunter(p.id) && !fists(p);
  // Nor a guard's halberd the katana's swish: his attacks are heard with the caves (sfx/halberd/).
  const c = p.halberd ? -1 : steel ? swept(old, p) : swung(old, p, beast(p.id));
  if (c >= 0) {
    const cue = fists(p) ? FIST_CUE + blowOf(p, beast(p.id)) : c + (p.heavy ? HEAVY_CUE : 0);
    if (!s.sabre?.cut(p, cue, at)) {
      swish(cue, at, hunter(p.id) && cue < FIST_CUE);
    }
  }
  // A blow of his fists the host counted: a thud, and the own player knocked when it is he
  // that the blow reaches.
  if (old && p.hits != old.hits && fists(p) && p.swing) {
    const b = blowOf(p, beast(p.id));
    audio.play(SOUND.TACKLE, at, db(THUD[0][b]), THUD[1]);
    if (me && !me.down && strike(s.world, p, [me], blowing(p, beast(p.id))).length) {
      fx.blow(b, true);
    }
  }
  if (old && p.hits != old.hits && s.ninja(p.id) && reaping(p)) {
    s.cues.bite(at);
  }
  const f = s.fresh(p) ? arms.handOf(p) : -1;
  if (old) {
    const crossbow = !!p.rocketed && s.ninja(p.id);
    if (crossbow) {
      handled(s.audio, old, p, at);
    } else {
      loads(s.audio, old, p, at);
    }
    if (!s.sabre?.hands(p, old, at)) {
      shing(old, p, at, f, hunter(p.id));
    }
    // A ninja's bombs have no battery to swap nor boot; his crossbow has its own sounds (handled()).
    if (!crossbow && !(s.ninja(p.id) && bombIn(p))) {
      reloads(old, p, at, f, hunter(p.id) && !p.sided, s.ninja(p.id), s.marine(p.id));
    }
  }
  // Every field of Blade, or it does not compile: one left out reads as changed at each frame, and
  // its sound plays in a loop.
  const kept: Record<keyof Blade, unknown> & Blade = {
    swing: p.swing,
    cut: p.cut,
    guard: p.guard,
    wield: p.wield,
    blade: p.blade,
    fists: p.fists,
    heavy: p.heavy,
    charge: p.charge,
    down: p.down,
    railed: p.railed,
    ammo: p.ammo,
    reload: p.reload,
    rifled: p.rifled,
    sided: p.sided,
    crossbow: p.crossbow,
    hot: p.hot,
    clip: p.clip,
    flaked: p.flaked,
    flak: p.flak,
    rocketed: p.rocketed,
    rockets: p.rockets,
    tubes: p.tubes,
    loading: p.loading,
    hits: p.hits,
  };
  s.blades.set(p.id, kept);
};

/** Another player's frame: his bolts added to `zaps`, his charging muzzle to `hot`. */
export const otherFrame = (
  s: CombatState,
  p: PlayerState,
  me: PlayerState | undefined,
  hot: { p: Vec3; k: number }[],
  zaps: Zap[],
  dt: number,
  now: number,
) => {
  const at: Vec3 = [p.x, p.y + eyeHeight(p), p.z];
  shots(s, p, at, zaps, dt, now);
  lifeAndCharge(s, p, at, hot);
  hands(s, p, me, at);
  // A runner shocked by the katana crackles; one the Tesla gun shocks has his own (tesla/).
  if (p.zap && p.stun > 0 && !p.slow) {
    s.tracer.crackle([p.x, p.y + 1, p.z]);
  }
};
